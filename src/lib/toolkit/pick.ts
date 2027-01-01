/** Fair random helpers for the name picker and team maker. They use the browser's secure random numbers. */

/** A whole number from 0 up to but not including `n`, without the bias of a plain modulo. */
export function randomInt(n: number): number {
  if (n <= 1) return 0;
  const limit = Math.floor(0x100000000 / n) * n;
  const buffer = new Uint32Array(1);
  do { globalThis.crypto.getRandomValues(buffer); } while (buffer[0]! >= limit);
  return buffer[0]! % n;
}

/** A shuffled copy (Fisher-Yates). */
export function shuffled<T>(items: readonly T[]): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Names from a box: one per line or separated by commas, blanks dropped. Repeats are kept, because two people can share a name. */
export function parseList(text: string): string[] {
  return text.split(/[\n,;]+/).map((item) => item.trim()).filter(Boolean).slice(0, 500);
}

/** The names in a line such as "Asha, Rahul" as positions in the list. `missing` holds names that are not in the list. */
export function groupsOf(text: string, people: readonly string[]): { groups: number[][]; missing: string[] } {
  const at = new Map<string, number>();
  people.forEach((name, index) => { const key = name.toLowerCase(); if (!at.has(key)) at.set(key, index); });
  const missing: string[] = [];
  const groups = text.split(/\r?\n/).map((line) => line.split(/[,;]+/).map((name) => name.trim()).filter(Boolean)).filter((line) => line.length > 0).map((line) => {
    const found = new Set<number>();
    for (const name of line) { const index = at.get(name.toLowerCase()); if (index === undefined) missing.push(name); else found.add(index); }
    return [...found];
  }).filter((group) => group.length > 1);
  return { groups, missing };
}

/**
 * Random teams of equal size (one person more at most) in which some people stay together and some never meet.
 * Returns null when no such split was found, for example when more people must stay apart than there are teams.
 */
export function splitTeamsWith(people: readonly string[], teams: number, together: readonly number[][], apart: readonly number[][]): string[][] | null {
  const count = Math.max(1, Math.min(Math.floor(teams), people.length || 1));
  const block = people.map((_, index) => index); // which block a person belongs to
  for (const group of together) { const keep = block[group[0]!]!; for (const person of group) { const old = block[person]!; if (old !== keep) block.forEach((value, index) => { if (value === old) block[index] = keep; }); } }
  const blocks = new Map<number, number[]>();
  block.forEach((id, person) => blocks.set(id, [...(blocks.get(id) ?? []), person]));
  const enemies = people.map(() => new Set<number>());
  for (const group of apart) for (const a of group) for (const b of group) if (a !== b) { if (block[a] === block[b]) return null; enemies[a]!.add(b); }
  const base = Math.floor(people.length / count), larger = people.length % count;
  for (let attempt = 0; attempt < 400; attempt += 1) {
    const room = shuffled(Array.from({ length: count }, (_, index) => base + (index < larger ? 1 : 0)));
    const made: number[][] = room.map(() => []);
    const order = shuffled([...blocks.values()]).sort((a, b) => b.length - a.length || b.reduce((sum, p) => sum + enemies[p]!.size, 0) - a.reduce((sum, p) => sum + enemies[p]!.size, 0));
    const done = order.every((members) => {
      const open = made.map((_, index) => index).filter((index) => made[index]!.length + members.length <= room[index]! && !members.some((person) => made[index]!.some((other) => enemies[person]!.has(other))));
      if (!open.length) return false;
      made[open[randomInt(open.length)]!]!.push(...members);
      return true;
    });
    if (done) return made.map((members) => shuffled(members).map((person) => people[person]!));
  }
  return null;
}

/** Splits people into `teams` groups whose sizes differ by at most one. */
export function splitTeams(people: readonly string[], teams: number): string[][] {
  const count = Math.max(1, Math.min(Math.floor(teams), people.length || 1));
  const groups: string[][] = Array.from({ length: count }, () => []);
  shuffled(people).forEach((person, index) => groups[index % count]!.push(person));
  return groups;
}
