/**
 * One size scale for every tool page (25 Dec). The rules are written out in AGENTS.md ("Sizes, corners and spacing");
 * reuse these instead of writing new heights, corners or paddings.
 *
 * Heights:  40px (min-h-10) for every field, choice and action button inside a tool, the main Download included;
 *           36px (h-9) for small tool buttons: Pin, Focus mode, the ⋯ menu, Full screen, page arrows.
 * Corners:  8px (rounded-lg) for every control; 12px (rounded-xl) for sections and the preview panel.
 * Text:     14px (text-sm) bold on the one main button and in typed fields; 12px (text-xs) semibold on every other button.
 * Spacing:  16px inside sections and the preview panel, 12px between sections and between stacked fields,
 *           24px between two columns of fields, 8px between buttons in a row, 6px from a label to its control.
 */
export const toolbarButton = 'inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-700 transition hover:border-stone-500 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700 print:hidden';
