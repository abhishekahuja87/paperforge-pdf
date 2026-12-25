import { useLocation } from 'react-router-dom';

/**
 * Width of the wide tool page. Trial (2026-12-25): the pages listed here use the header's width (max-w-7xl, 1280px),
 * so the tool lines up with the logo and the menu; every other wide page keeps max-w-6xl (1152px).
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

/** True when the current route has the wider page, so a maker can give its preview panel the extra room. */
export function useWiderPage(): boolean {
  return isWiderPage(useLocation().pathname);
}
