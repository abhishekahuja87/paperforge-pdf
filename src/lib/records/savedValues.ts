import type { SheetDef, Values } from './types';

/**
 * Typed values kept in this browser for a few low-risk sheets (worksheets, menus, timetables, cleaning checklists),
 * so a refresh does not wipe them. This is an allow-list: a sheet that is not named here is never saved.
 * Sheets that hold names, addresses, money, health, IDs, passwords or customer details must NOT be added.
 * A list field marked `noSave` (names of children, say) is skipped even on a saved sheet.
 * Dates are not kept (they would be stale tomorrow). Files and photos are never kept.
 */
const SAVEABLE = new Set([
  'math-worksheet-generator-printable', 'times-table-worksheet-printable', 'word-search-generator-printable', 'maze-generator-printable',
  'sudoku-puzzle-printable', 'handwriting-tracing-sheet-printable', 'name-tracing-worksheet-printable', 'pre-writing-practice-sheet-printable', 'bingo-card-generator-printable', 'omr-answer-sheet-printable',
  'rangoli-dot-grid-printable', 'recipe-card-printable', 'restaurant-menu-card-printable', 'question-paper-template-printable',
  'weekly-lesson-plan-printable', 'class-timetable-printable', 'office-cleaning-checklist-printable', 'washroom-cleaning-checklist-printable',
  'lift-cleaning-checklist-printable', 'room-cleaning-checklist-printable', 'pantry-kitchen-cleaning-checklist-printable',
  'society-common-area-cleaning-checklist-printable', 'weekly-cleaning-schedule-printable', 'deep-cleaning-planner-printable',
]);

const key = (id: string) => `mdu_saved_sheet_${id}_v1`;
export const canSave = (id: string): boolean => SAVEABLE.has(id);

/** Saved values for one sheet, checked field by field against the sheet's own defaults. Anything odd is ignored. */
export function loadSavedValues(def: SheetDef): Values | null {
  if (!canSave(def.id)) return null;
  try {
    const raw = window.localStorage.getItem(key(def.id));
    if (!raw) return null;
    const data = JSON.parse(raw) as unknown;
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    const out: Values = { ...def.defaults };
    for (const field of def.fields) {
      if (field.type === 'date' || (field.type === 'list' && field.noSave)) continue;
      const mine = def.defaults[field.key];
      const theirs = (data as Record<string, unknown>)[field.key];
      if (theirs === undefined || typeof theirs !== typeof mine) continue;
      if (typeof theirs === 'string' && theirs.length > 4000) continue;
      out[field.key] = theirs as string | number | boolean;
    }
    return out;
  } catch { return null; }
}

export function saveValues(def: SheetDef, values: Values): void {
  if (!canSave(def.id)) return;
  try {
    const keep: Values = {};
    for (const field of def.fields) if (field.type !== 'date' && !(field.type === 'list' && field.noSave) && values[field.key] !== undefined) keep[field.key] = values[field.key]!;
    window.localStorage.setItem(key(def.id), JSON.stringify(keep));
  } catch { /* storage full or blocked: skip */ }
}

export function clearSavedValues(family: { sheets: SheetDef[] }): void {
  try { for (const sheet of family.sheets) if (canSave(sheet.id)) window.localStorage.removeItem(key(sheet.id)); } catch { /* ignore */ }
}
