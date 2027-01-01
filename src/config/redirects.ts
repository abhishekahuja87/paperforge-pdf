import { DISPLAY_REDIRECTS } from './displayTools';

/**
 * Old addresses that were merged into another page. Google keeps showing an old address for weeks after a page goes,
 * so every removed address that was ever in the sitemap is sent to the page that replaced it:
 * - in the app, `App.tsx` turns each entry into a redirect route;
 * - at build time, `scripts/prerender-shell.mjs` writes a small page at the old address with a canonical link and an
 *   instant refresh to the new one (static hosting cannot send a real 301 from the repository), and leaves it out of
 *   the sitemap.
 * The new address may end in # and an option of a display tool (/tv-display-maker#token); the canonical link leaves that out.
 * When a page is removed or merged, add its old address here. Never point an entry at another entry.
 */
export const REDIRECTS: Record<string, string> = {
  // 23 display pages that became options of four tools (1 Jan 2027).
  ...DISPLAY_REDIRECTS,
  '/resize-image-to-20kb': '/image-resizer',
  '/resize-image-to-30kb': '/image-resizer',
  '/resize-image-to-50kb': '/image-resizer',
  '/resize-image-to-100kb': '/image-resizer',
  '/resize-image-to-200kb': '/image-resizer',
  '/signature-resizer': '/image-resizer',
  '/passport-photo-resizer': '/image-resizer',
  '/exam-photo-resizer': '/image-resizer',
  '/double-sided-flashcards-printable': '/printable-flashcard-maker',
  '/resume-word-maker': '/resume-builder',
  '/yoga-class-display': '/big-screen-timer#routine',
  '/omr-answer-sheet-printable': '/omr-scanner-and-grader',
  '/math-worksheet-generator': '/math-worksheet-generator-printable',
};
