import React from 'react';

export interface AccordionItem {
  key: string;
  title: string;
  /** Heading level of the title inside the row, so the page outline stays correct. */
  level?: 2 | 3;
  children: React.ReactNode;
}

/**
 * One look for every foldable row on a tool page: the written sections and the questions share this card.
 * Rows start open so all text is visible; the page's "Collapse all" button folds them.
 */
export const AccordionList: React.FC<{ items: AccordionItem[]; lang?: string; columns?: boolean; surface?: boolean }> = ({ items, lang = 'en', columns = false, surface = false }) => surface ? (
  // surface (guide look trial): all rows inside one white card, two columns on a wide page, split by thin lines.
  <div lang={lang} className="rounded-xl border border-stone-200 bg-white px-5 py-1 lg:columns-2 lg:gap-x-10">
    {items.map((item) => {
      const Heading = item.level === 3 ? 'h3' : 'h2';
      return (
        <details key={item.key} open className="group break-inside-avoid border-b border-stone-100 py-3.5 last:border-b-0">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-3 [&::-webkit-details-marker]:hidden">
            <Heading className="text-sm font-bold text-stone-900">{item.title}</Heading>
            <span aria-hidden="true" className="text-lg leading-none text-orange-600 transition group-open:rotate-45">+</span>
          </summary>
          <div className="mt-1.5 space-y-2 text-[13px] leading-6 text-stone-600">{item.children}</div>
        </details>
      );
    })}
  </div>
) : (
  // columns: on a wide page each row is its own card in two columns (one column on smaller screens), so lines stay readable.
  <div lang={lang} className={columns ? 'gap-3 lg:columns-2' : 'divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white'}>
    {items.map((item) => {
      const Heading = item.level === 3 ? 'h3' : 'h2';
      return (
        <details key={item.key} open className={columns ? 'group mb-3 break-inside-avoid rounded-xl border border-stone-200 bg-white px-4 py-3' : 'group px-4 py-3'}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
            <Heading className="text-sm font-semibold text-stone-900">{item.title}</Heading>
            <span aria-hidden="true" className="text-lg leading-none text-orange-600 transition group-open:rotate-45">+</span>
          </summary>
          <div className="mt-2 space-y-2 text-[13px] leading-6 text-stone-700">{item.children}</div>
        </details>
      );
    })}
  </div>
);

export default AccordionList;
