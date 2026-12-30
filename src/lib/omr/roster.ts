/** The class list: roll numbers and names pasted from a sheet, matched to the answer sheets. */
export interface Student { roll: string; name: string }
export interface Roster { students: Student[]; /** Lines with no roll number that could not be used. */ skipped: number; /** True when the list had names only, so they were numbered 1, 2, 3 in order. */ numbered: boolean }

/** 007 and 7 are the same student. */
export const sameRoll = (roll: string): string => (/^\d+$/.test(roll) ? roll.replace(/^0+(?=\d)/, '') : roll);

/** Reads lines such as "101 Asha Rao", "101, Asha Rao", "Asha Rao [tab] 101" or names only. */
export function parseRoster(text: string, maxDigits: number): Roster {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean), students: Student[] = [], taken = new Set<string>(); let skipped = 0;
  const readLine = (line: string): Student | null => {
    const first = /^(\d+)(?:\s*[.):,;|\t-]+\s*|\s+|$)(.*)$/.exec(line), last = first ? null : /^(.*?)[\s,;|:\t-]+(\d+)$/.exec(line);
    const roll = first?.[1] ?? last?.[2]; if (!roll || sameRoll(roll).length > maxDigits) return null;
    return { roll: sameRoll(roll), name: (first?.[2] ?? last?.[1] ?? '').replace(/[\t,;|]+/g, ' ').replace(/\s+/g, ' ').trim() };
  };
  if (lines.length > 0 && !lines.some((line) => /\d/.test(line))) return { students: lines.map((name, n) => ({ roll: String(n + 1), name: name.replace(/\s+/g, ' ') })), skipped: 0, numbered: true };
  for (const line of lines) {
    const student = readLine(line);
    if (!student || taken.has(student.roll)) { skipped += 1; continue; }
    taken.add(student.roll); students.push(student);
  }
  // A heading line such as "Roll no, Name" is not a student that was missed.
  if (skipped > 0 && lines[0] && !readLine(lines[0]) && /roll|name|no\b/i.test(lines[0])) skipped -= 1;
  return { students, skipped, numbered: false };
}

/** The absent students whose number fits a half-read roll number such as 1?3. */
export const rollGuesses = (read: string, absent: Student[]): Student[] => {
  if (!read.includes('?')) return [];
  const pattern = new RegExp(`^${read.replace(/\?/g, '\\d')}$`);
  return absent.filter((s) => /^\d+$/.test(s.roll) && pattern.test(s.roll.padStart(read.length, '0'))).slice(0, 4);
};
