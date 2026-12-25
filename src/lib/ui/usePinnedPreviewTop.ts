import { useLayoutEffect, type RefObject } from 'react';

/** Where the sticky preview panel rests: STICKY_TOP in MakerPreview (4.5rem). */
const PINNED_TOP = 72;

/**
 * Pinned preview layout (see pageWidth.ts): the preview column is taken out of the tool's grid and stretched to the
 * bottom of the page. Its top is set so the panel starts exactly where it stays pinned (72px from the top of the window),
 * so it is in place when the page opens and does not shift when scrolling starts.
 *
 * In focus mode the page ends with the tool (no footer below), so the column runs to the very bottom of the page and the
 * page gets just enough space under the options for their last line to meet the bottom of the panel when scrolled to the
 * end. The panel then never moves, and the two columns end on the same line.
 *
 * Measured again whenever the page box, the panel or the window changes size. Does nothing below 1024px, where the
 * column stays in the normal flow.
 */
export function usePinnedPreviewTop(column: RefObject<HTMLElement | null>, on: boolean, focus = false): void {
  useLayoutEffect(() => {
    const node = column.current;
    const page = node?.offsetParent as HTMLElement | null;
    if (!on || !node || !page) return undefined;
    const panel = node.querySelector<HTMLElement>('.lg\\:sticky');
    const wide = window.matchMedia('(min-width: 1024px)');
    const place = () => {
      if (!wide.matches) {
        node.style.top = ''; node.style.bottom = ''; page.style.paddingBottom = '';
        return;
      }
      node.style.top = `${PINNED_TOP - (page.getBoundingClientRect().top + window.scrollY)}px`;
      if (focus && panel) {
        const below = Math.max(12, Math.round(window.innerHeight - PINNED_TOP - panel.offsetHeight));
        node.style.bottom = '0px';
        if (page.style.paddingBottom !== `${below}px`) page.style.paddingBottom = `${below}px`;
      } else {
        node.style.bottom = ''; page.style.paddingBottom = '';
      }
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(page);
    if (panel) observer.observe(panel);
    wide.addEventListener('change', place);
    window.addEventListener('resize', place);
    return () => {
      observer.disconnect();
      wide.removeEventListener('change', place);
      window.removeEventListener('resize', place);
      node.style.top = ''; node.style.bottom = ''; page.style.paddingBottom = '';
    };
  }, [column, on, focus]);
}
