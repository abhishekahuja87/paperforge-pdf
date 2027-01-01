import { shuffled } from '../toolkit/pick';

/** Classroom seating plan logic. A plan is a grid of seats; each seat holds a name or is empty ('' ). */
export type SeatMode = 'listed' | 'shuffled' | 'alphabetical';

export function seatNames(names: readonly string[], mode: SeatMode): string[] {
  if (mode === 'shuffled') return shuffled(names);
  if (mode === 'alphabetical') return [...names].sort((a, b) => a.localeCompare(b));
  return [...names];
}

/** Fills rows left to right; the last row may have empty seats. Seats are numbered from the front row. */
export function seatGrid(names: readonly string[], columns: number): string[][] {
  const width = Math.max(1, Math.min(12, Math.floor(columns)));
  const rows: string[][] = [];
  for (let start = 0; start < names.length; start += width) {
    const row = names.slice(start, start + width);
    while (row.length < width) row.push('');
    rows.push(row);
  }
  return rows;
}

/**
 * Lays the same plan out again after the names or the seats in a row change, keeping every seat the person already
 * chose or swapped. A name still in the list keeps its seat. A name that is gone frees its seat, and a new or retyped
 * name takes the first freed seat (so fixing a spelling does not move the student), then any extra names go at the end.
 */
export function reflowSeats(grid: readonly string[][], names: readonly string[], columns: number): string[][] {
  const left = new Map<string, number>();
  for (const name of names) left.set(name, (left.get(name) ?? 0) + 1);
  const kept: Array<string | null> = grid.flat().map((seat) => {
    const count = seat ? left.get(seat) ?? 0 : 0;
    if (count > 0) { left.set(seat, count - 1); return seat; }
    return null;
  });
  const unplaced: string[] = [];
  for (const name of names) {
    const count = left.get(name) ?? 0;
    if (count > 0) { unplaced.push(name); left.set(name, count - 1); }
  }
  const out: string[] = [];
  let next = 0;
  for (const seat of kept) {
    if (seat !== null) out.push(seat);
    else if (next < unplaced.length) out.push(unplaced[next++]!);
  }
  while (next < unplaced.length) out.push(unplaced[next++]!);
  return seatGrid(out, columns);
}

/** The plan as the class sees it, or turned round for the teacher, who looks at the class from the front. */
export const seatView = (grid: readonly string[][], flip: boolean): string[][] => (flip ? grid.map((row) => [...row].reverse()).reverse() : grid.map((row) => [...row]));

/** True when there is a walking space before this seat: after every `aisle` seats, counted from the left of the class. */
export const aisleBefore = (index: number, across: number, aisle: number, flip = false): boolean => aisle > 0 && index > 0 && (flip ? across - index : index) % aisle === 0;

/** Swaps two seats and returns a new grid. */
export function swapSeats(grid: readonly string[][], a: [number, number], b: [number, number]): string[][] {
  const copy = grid.map((row) => [...row]);
  const first = copy[a[0]]?.[a[1]];
  const second = copy[b[0]]?.[b[1]];
  if (first === undefined || second === undefined) return copy;
  copy[a[0]]![a[1]] = second;
  copy[b[0]]![b[1]] = first;
  return copy;
}

/** A plain text plan, one line per row. */
export function seatText(grid: readonly string[][]): string {
  return grid.map((row, index) => `Row ${index + 1}: ${row.map((name) => name || '—').join(' | ')}`).join('\n');
}
