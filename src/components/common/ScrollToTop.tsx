import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Scrolls to the top when the address changes, like a normal page load. A link can opt out by passing
 * `state={{ keepScroll: true }}`, for example a maker whose kinds have their own addresses (Monthly, Weekly, Daily):
 * switching kind is a choice inside the same tool, so the page should stay where the person is working.
 */
export const ScrollToTop = () => {
  const { pathname, state } = useLocation();
  const keep = Boolean((state as { keepScroll?: boolean } | null)?.keepScroll);

  useEffect(() => {
    if (keep) return;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    // Only the address decides; the state is read for the same change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return null;
};

export default ScrollToTop;
