/**
 * The width of every tool page (25 Dec, settled on Printable Paper Maker and then given to every tool): the whole window
 * on a small laptop, then up to 1600px with a 2.5rem gap at each side. The site header uses the same width on a tool
 * page, so the logo and the menu line up with the page edges.
 *
 * On a computer (1024px and wider) the tool's right-hand panel is pinned: it starts at the top of the page, beside the
 * title, and stays in place to the end of the page, while the title, options, guide and questions use the width to its
 * left. Every shared panel does this by itself through `PinnedPanel` (components/common/PinnedPanel.tsx).
 * Phones and tablets keep the normal one-column page.
 */
export const WIDE_PAGE = 'max-w-6xl lg:max-w-none xl:max-w-[min(1600px,calc(100vw-5rem))]';

/** Tailwind max-width class for a wide tool page. */
export function useWidePageClass(): string {
  return WIDE_PAGE;
}

/**
 * Height of a page drawing inside a pinned panel, so the panel (label, drawing, one row of buttons, the credit and
 * Start again row) ends about 16px above the bottom of the window.
 */
export const PINNED_PREVIEW_HEIGHT = 'calc(100vh - 17.125rem)';
