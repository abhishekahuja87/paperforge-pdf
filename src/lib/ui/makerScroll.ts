import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Scrolling helpers shared by the printable makers (planner, paper, meal planner, care and record sheets).
 * On a phone or tablet the live preview sits above the options; these bring it back into view after a choice that
 * changes the page, and keep the scroll position when a choice moves to another address of the same maker.
 */

/** True on screens narrower than the two-column layout (phones and tablets), where the preview sits above the options. */
export const isNarrow = (): boolean => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && !window.matchMedia('(min-width: 1024px)').matches;

/** Brings the preview panel that holds the element with this id just below the sticky site header. */
export const showPreviewOf = (printId: string): void => {
  const panel = document.getElementById(printId)?.closest('.rounded-xl');
  if (!panel) return;
  const header = document.querySelector('header')?.getBoundingClientRect().height ?? 60;
  window.scrollTo({ top: panel.getBoundingClientRect().top + window.scrollY - header - 8, behavior: 'smooth' });
};

/** Router state for a link to another kind of the same maker: keep the scroll, and on a phone show the preview on arrival. */
export const kindLinkState = <T,>(carry: T) => ({ carry, keepScroll: true, showPreview: isNarrow() });

/** After arriving from such a link on a phone, shows the preview once the new page has drawn. */
export function useShowPreviewOnArrival(printId: string): void {
  const location = useLocation();
  const arrived = Boolean((location.state as { showPreview?: boolean } | null)?.showPreview);
  useEffect(() => {
    if (!arrived) return undefined;
    const frame = window.requestAnimationFrame(() => showPreviewOf(printId));
    return () => window.cancelAnimationFrame(frame);
  }, [arrived, printId]);
}

/** For a same-address switch (no navigation): on a phone, show the preview after the change has drawn. */
export const showPreviewSoon = (printId: string): void => {
  if (isNarrow()) window.requestAnimationFrame(() => showPreviewOf(printId));
};
