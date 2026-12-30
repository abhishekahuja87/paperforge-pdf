import React, { useLayoutEffect, useRef, type RefObject } from 'react';
import { useFocusMode } from '../../lib/focusMode';

/** Where the panel rests: just below the site header (STICKY_TOP in MakerPreview, 4.5rem). */
const PINNED_TOP = 72;

/**
 * Pinned panel (25 Dec, see lib/ui/pageWidth.ts). On a computer the panel is lifted out of its grid column and placed
 * over that column from the top of the tool page (the box ToolLayout marks with `data-pin-page`) to its bottom, so it
 * starts beside the title and the sticky panel inside it stays in place to the end of the page. The page then gives
 * everything outside the tool (title, guide, questions, related tools) a right padding as wide as the panel, through
 * the `--pin-pad` rule in index.css. The grid column stays in place and keeps the options to its left.
 *
 * In focus mode the page ends 8px below the longer of the two columns, so there is no empty strip at the bottom and no
 * scroll bar when everything already fits (29 Dec).
 *
 * It does nothing below 1024px, outside a tool page, when something between the panel and the page is positioned (the
 * panel then stays sticky in its column, as before), or when the page already has a pinned panel.
 */
export function usePinnedPanel(ref: RefObject<HTMLElement | null>, focus: boolean): void {
  useLayoutEffect(() => {
    const node = ref.current;
    const cell = node?.parentElement;
    const page = node?.closest<HTMLElement>('[data-pin-page]');
    if (!node || !cell || !page) return undefined;
    if (page.dataset.pinOn === 'on') return undefined;
    for (let element: HTMLElement | null = cell; element && element !== page; element = element.parentElement) {
      if (getComputedStyle(element).position !== 'static') return undefined;
    }
    const panel = node.firstElementChild as HTMLElement | null;
    const tool = page.querySelector<HTMLElement>(':scope > .tool-workshop-controls');
    const wide = window.matchMedia('(min-width: 1024px)');
    // Anything the tool shows outside its two columns (a share bar, notes or links under the grid) would sit under the
    // panel, so it gets a right margin that ends it where the options column ends.
    let moved = new Set<HTMLElement>();
    const clearSides = () => { moved.forEach((element) => { element.style.marginRight = ''; }); moved = new Set(); };
    const sides = (edge: number) => {
      const next = new Map<HTMLElement, number>();
      for (let element = cell.parentElement; element && element !== tool && element !== page; element = element.parentElement) {
        const parent = element.parentElement;
        if (!parent) break;
        const parentBox = parent.getBoundingClientRect();
        const room = Math.round(parentBox.right - parseFloat(getComputedStyle(parent).paddingRight) - edge);
        for (const sibling of Array.from(parent.children) as HTMLElement[]) {
          if (sibling === element) continue;
          const look = getComputedStyle(sibling);
          if (look.position === 'absolute' || look.position === 'fixed' || look.display === 'none' || look.display === 'contents') continue;
          if (room > 0) next.set(sibling, room);
        }
        if (parent === tool) break;
      }
      moved.forEach((element) => { if (!next.has(element)) element.style.marginRight = ''; });
      next.forEach((room, element) => { if (element.style.marginRight !== `${room}px`) element.style.marginRight = `${room}px`; });
      moved = new Set(next.keys());
    };
    const reset = () => {
      clearSides();
      delete node.dataset.pinned;
      node.style.top = ''; node.style.bottom = ''; node.style.left = ''; node.style.width = '';
      delete page.dataset.pinOn;
      page.style.removeProperty('--pin-pad');
      page.style.paddingBottom = '';
    };
    const place = () => {
      if (!wide.matches) { reset(); return; }
      const box = page.getBoundingClientRect();
      const column = cell.getBoundingClientRect();
      if (column.width === 0) { reset(); return; }
      node.dataset.pinned = 'on';
      page.dataset.pinOn = 'on';
      node.style.top = `${PINNED_TOP - (box.top + window.scrollY)}px`;
      node.style.left = `${Math.round(column.left - box.left)}px`;
      node.style.width = `${Math.round(column.width)}px`;
      page.style.setProperty('--pin-pad', `${Math.round(box.right - column.left)}px`);
      sides(column.left - 16);
      if (focus && panel) {
        // Measured without the space added here before, so the same window always gives the same answer.
        const optionsEnd = box.bottom + window.scrollY - (parseFloat(getComputedStyle(page).paddingBottom) || 0);
        const below = Math.max(8, Math.ceil(PINNED_TOP + panel.offsetHeight + 8 - optionsEnd));
        node.style.bottom = '0px';
        if (page.style.paddingBottom !== `${below}px`) page.style.paddingBottom = `${below}px`;
      } else {
        node.style.bottom = getComputedStyle(page).paddingBottom;
        page.style.paddingBottom = '';
      }
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(page);
    observer.observe(cell);
    if (panel) observer.observe(panel);
    wide.addEventListener('change', place);
    window.addEventListener('resize', place);
    return () => {
      observer.disconnect();
      wide.removeEventListener('change', place);
      window.removeEventListener('resize', place);
      reset();
    };
  }, [ref, focus]);
}

/**
 * Wrap the content of a tool's right-hand panel (the white card with the green label) in this. It must be the only
 * child of the grid column that holds it. MakerPreview, ScreenPanel, OfficePanel, MediaPanel and ResultPanel already do.
 */
export const PinnedPanel: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => {
  const ref = useRef<HTMLDivElement>(null);
  const { active: focus } = useFocusMode();
  usePinnedPanel(ref, focus);
  return <div ref={ref} className={`lg:h-full print:static ${className}`}>{children}</div>;
};

export default PinnedPanel;
