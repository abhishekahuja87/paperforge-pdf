import { useLayoutEffect, type RefObject } from 'react';

/** Where the sticky preview panel rests: STICKY_TOP in MakerPreview (4.5rem). */
const PINNED_TOP = 72;

/**
 * Pinned preview layout (see pageWidth.ts): the preview column is taken out of the tool's grid and stretched to the
 * bottom of the page. Its top is set so the panel starts exactly where it stays pinned (72px from the top of the window),
 * so it is in place when the page opens and does not shift when scrolling starts. Measured again whenever the page box
 * changes size. Does nothing below 1024px, where the column stays in the normal flow.
 */
export function usePinnedPreviewTop(column: RefObject<HTMLElement | null>, on: boolean): void {
  useLayoutEffect(() => {
    const node = column.current;
    const page = node?.offsetParent as HTMLElement | null;
    if (!on || !node || !page) return undefined;
    const wide = window.matchMedia('(min-width: 1024px)');
    const place = () => {
      node.style.top = wide.matches ? `${PINNED_TOP - (page.getBoundingClientRect().top + window.scrollY)}px` : '';
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(page);
    wide.addEventListener('change', place);
    return () => { observer.disconnect(); wide.removeEventListener('change', place); node.style.top = ''; };
  }, [column, on]);
}
