import { useLocation } from 'react-router-dom';

/**
 * Pinned preview layout (2026-12-25), on the pages listed here, on a computer (1024px and wider) only:
 * - the page is wider: the whole window on a small laptop, then up to 1536px with a 2.5rem gap at each side;
 * - the live preview keeps its 26rem width and stays pinned on the right from the top of the page (just below the site
 *   header) to the end of the page, without moving when the page scrolls;
 * - the title, buttons, options, guide, questions and article sit to its left and get all the extra width.
 * Phones and tablets are unchanged. To use it on another maker, add its address and give its preview column
 * `PINNED_COLUMN` with `usePinnedPreviewTop` (see PaperMaker).
 */
const PINNED_PATHS = new Set(['/printable-paper-maker']);

export const isPinnedPreviewPage = (pathname: string): boolean => PINNED_PATHS.has(pathname.replace(/\/+$/, '') || '/');

export function usePinnedPreview(): boolean {
  const { pathname } = useLocation();
  return isPinnedPreviewPage(pathname);
}

/** Tailwind max-width class for a wide tool page on the current address. */
export function useWidePageClass(): string {
  return usePinnedPreview() ? 'max-w-6xl lg:max-w-none xl:max-w-[min(1536px,calc(100vw-5rem))]' : 'max-w-6xl';
}

/** ToolLayout's page box on a pinned page: everything except the tool itself leaves room for the preview and the gap. */
export const PINNED_PAGE = 'relative lg:[&>*:not(.tool-workshop-controls)]:pr-[27rem]';
/** The maker's preview column on a pinned page: from the top of the page down to its bottom. */
export const PINNED_COLUMN = 'lg:absolute lg:bottom-8 lg:right-4 lg:w-[26rem] print:static';
/** Height of the page drawing on a pinned page, so the panel ends about 16px above the bottom of the window. */
export const PINNED_PREVIEW_HEIGHT = 'calc(100vh - 17.125rem)';
