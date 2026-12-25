import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { PROMISE, hasNoLimitBadge } from '../../config/promise';

interface PromisePillProps {
  /** Tool id (the path without slashes). Omit for the home page, which uses the full wording. */
  toolId?: string;
  /** badge: a small green pill at the end of the breadcrumb row on pinned pages; text: the plain line used everywhere else. */
  look?: 'text' | 'badge';
}

/**
 * The one place the site says what it promises. Same look everywhere; tools that handle files with no cap set by this site
 * say "Free · No limits · Stays on your device", every other tool says only that it stays in the browser.
 */
export const PromisePill: React.FC<PromisePillProps> = ({ toolId, look = 'text' }) => {
  const full = toolId === undefined || hasNoLimitBadge(toolId);
  return (
    <Link
      to={full ? '/free-no-limits' : '/why-trust-us'}
      className={look === 'badge'
        ? 'inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 transition hover:border-emerald-400 print:hidden'
        : 'inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 transition hover:text-orange-800 print:hidden'}
    >
      <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
      {full ? PROMISE.badge : PROMISE.stays}
    </Link>
  );
};
