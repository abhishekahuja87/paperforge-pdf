import { useLocation } from 'react-router-dom';

/**
 * Width of the wide tool page. Trial (2026-12-25): the pages listed here use the header's width (max-w-7xl, 1280px),
 * so the tool lines up with the logo and the menu; every other wide page keeps max-w-6xl (1152px). The preview panel keeps
 * its width, so all the extra room goes to the options column.
 * To roll it out, return WIDER for every page and remove the list.
 */
const TRIAL_PATHS = new Set(['/printable-paper-maker']);
const WIDE = 'max-w-6xl';
const WIDER = 'max-w-7xl';

export const isWiderPage = (pathname: string): boolean => TRIAL_PATHS.has(pathname.replace(/\/+$/, '') || '/');

/** Tailwind max-width class for a wide tool page on the current route. */
export function useWidePageClass(): string {
  const { pathname } = useLocation();
  return isWiderPage(pathname) ? WIDER : WIDE;
}


/**
 * Trial (2026-12-25): on a computer the live preview stays pinned on the right down to the end of the page, and the guide,
 * questions, article and related tools sit in the left column beside it. ToolLayout makes room on the right; the maker
 * stretches its preview column down to the end of the page (`PREVIEW_RAIL_COLUMN`). Phones are unchanged.
 */
const RAIL_PATHS = new Set(['/printable-paper-maker']);

export function usePreviewRail(): boolean {
  const { pathname } = useLocation();
  return RAIL_PATHS.has(pathname.replace(/\/+$/, '') || '/');
}

/** ToolLayout's page box when the preview rail is on: everything below the tool leaves room for the 26rem panel and the gap. */
export const PREVIEW_RAIL_PAGE = 'relative lg:[&>*:not(header):not(.tool-workshop-controls)]:pr-[27rem]';
/** The maker's preview column when the rail is on: from its place beside the options down to the bottom of the page. */
export const PREVIEW_RAIL_COLUMN = 'lg:absolute lg:bottom-8 lg:right-4 lg:w-[26rem] print:static';
