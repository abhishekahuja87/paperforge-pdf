import { useLayoutEffect, type RefObject } from 'react';

/**
 * Trial helper for the preview rail (see PREVIEW_RAIL_COLUMN in pageWidth.ts). The preview column is taken out of the tool's
 * grid and stretched to the bottom of the page, so its top has to be set to where the tool's grid starts. Measured again
 * whenever the page box changes size. Does nothing below the lg breakpoint, where the column stays in the normal flow.
 */
export function usePreviewRailTop(column: RefObject<HTMLElement | null>, on: boolean, fromPageTop = false): void {
  useLayoutEffect(() => {
    const node = column.current;
    const page = node?.offsetParent as HTMLElement | null;
    const grid = node?.parentElement;
    if (!on || !node || !page || !grid) return undefined;
    const wide = window.matchMedia('(min-width: 1024px)');
    const place = () => {
      node.style.top = !wide.matches ? '' : fromPageTop ? getComputedStyle(page).paddingTop : `${grid.getBoundingClientRect().top - page.getBoundingClientRect().top}px`;
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(page);
    wide.addEventListener('change', place);
    return () => { observer.disconnect(); wide.removeEventListener('change', place); node.style.top = ''; };
  }, [column, on, fromPageTop]);
}
