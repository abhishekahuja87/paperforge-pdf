/**
 * Helpers for the one-line summary under a closed numbered section (`MakerSection summary`), so a person on a phone
 * can see what a closed step holds without opening it.
 */

/** The label a choice shows, from the same name map its buttons use. */
export const labelOf = (map: Record<string, string>, key: string | number): string => map[String(key)] ?? '';

/** The parts that are set, joined with a middle dot. */
export const joinSummary = (...parts: (string | false | null | undefined | 0)[]): string => parts.filter(Boolean).join(' · ');
