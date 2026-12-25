import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

/**
 * Breadcrumb above the title on pinned-preview tool pages (25 Dec): All tools › topic › this tool. It matches the
 * BreadcrumbList in the page data. The tool's own name (before any ":") is the last, unlinked step and is left out on
 * a phone, where the title is right below and the trail would wrap. ToolLayout puts the green PromisePill badge at the
 * right end of the same row.
 */
export const ToolCrumbs: React.FC<{ allTools: string; parent: { path: string; label: string } | null; title: string }> = ({ allTools, parent, title }) => {
  const sep = <ChevronRight className="h-3.5 w-3.5 shrink-0 text-stone-400" aria-hidden="true" />;
  const link = 'rounded transition hover:text-orange-800 hover:underline hover:underline-offset-2';
  return (
    <nav aria-label="Breadcrumb" className="min-w-0 print:hidden">
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs font-semibold text-stone-500">
        <li><Link to="/" className={link}>{allTools}</Link></li>
        {parent && <li className="flex min-w-0 items-center gap-1.5">{sep}<Link to={parent.path} className={link}>{parent.label}</Link></li>}
        <li className="hidden min-w-0 items-center gap-1.5 sm:flex">{sep}<span aria-current="page" className="truncate text-stone-800">{title.split(':')[0]}</span></li>
      </ol>
    </nav>
  );
};
