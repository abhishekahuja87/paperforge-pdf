import React, { useContext } from 'react';
import { Check, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { siteConfig } from '../../config/site';
import { useToolContent } from '../../locales/contentLoader';
import { AccordionList } from './AccordionList';
import { FoldToggle } from './FoldToggle';
import { GuideRegistryContext } from './guideRegistry';
import { useWidePageClass } from '../../lib/ui/pageWidth';

/** A small table in a written section: quicker to read than sentences when things are compared. */
export interface ArticleTable { columns: string[]; rows: string[][] }

export interface ArticleSection {
  heading: string;
  paragraphs: string[];
  table?: ArticleTable;
  /** The option of a display tool this is about (config/displayTools.ts). */
  part?: string;
}

/** What is about the option that is open (#token) stands first; everything else follows in its own order, and nothing is hidden. */
export const openPartFirst = <T extends { part?: string }>(items: T[], hash: string): T[] => (hash.length < 2 ? items : [...items.filter((item) => `#${item.part}` === hash), ...items.filter((item) => `#${item.part}` !== hash)]);

function isSection(value: unknown): value is ArticleSection {
  if (!value || typeof value !== 'object') return false;
  const { heading, paragraphs } = value as Record<string, unknown>;
  return typeof heading === 'string' && Array.isArray(paragraphs) && paragraphs.every((item) => typeof item === 'string');
}

/** A cell that starts with Yes or No gets a tick or a cross, so the answer is seen before it is read. */
const Cell: React.FC<{ text: string }> = ({ text }) => {
  const answer = /^(Yes|No)(?=$|[,. ])/.exec(text)?.[1];
  if (!answer) return <>{text}</>;
  return <span className="inline-flex items-start gap-1.5">{answer === 'Yes' ? <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" /> : <X className="mt-1 h-3.5 w-3.5 shrink-0 text-red-700" aria-hidden="true" />}<span>{text}</span></span>;
};

/** The table of a section. On a phone each row becomes a small block, with the column name before each value. */
export const SectionTable: React.FC<{ table?: ArticleTable }> = ({ table }) => (!table || !Array.isArray(table.rows) ? null : (
  <table className="w-full text-left text-[13px] leading-5">
    <thead className="hidden sm:table-header-group"><tr>{table.columns.map((name) => <th key={name} scope="col" className="bg-stone-100 px-2.5 py-2 text-xs font-bold text-stone-900 first:rounded-l-lg last:rounded-r-lg">{name}</th>)}</tr></thead>
    <tbody>
      {table.rows.map((row) => (
        <tr key={row[0]} className="block border-b border-stone-200 py-2 last:border-0 sm:table-row sm:py-0">
          {row.map((cell, n) => (n === 0
            ? <th key={n} scope="row" className="block font-semibold text-stone-900 sm:table-cell sm:px-2.5 sm:py-2 sm:align-top">{cell}</th>
            : <td key={n} className="block sm:table-cell sm:px-2.5 sm:py-2 sm:align-top"><span className="font-semibold text-stone-700 sm:hidden">{table.columns[n]}: </span><Cell text={cell} /></td>))}
        </tr>
      ))}
    </tbody>
  </table>
));

/**
 * Written sections for a tool, keyed by route path without the leading slash (for example `merge-pdf`).
 * Copy lives in the `toolArticles` resource. The text is English only for now; other languages fall back to it.
 */
export function useArticleSections(id: string): ArticleSection[] {
  const { t } = useTranslation();
  useToolContent(id);
  const raw = t(`toolArticles.${id}.sections`, { returnObjects: true, siteName: siteConfig.name, defaultValue: [] }) as unknown;
  return Array.isArray(raw) ? raw.filter(isSection) : [];
}

/**
 * Longer written explanation for a tool, shown under the tool itself. When a guide on the page shows the same
 * sections together with its questions, this renders nothing so the text appears once.
 */
export const ToolArticle: React.FC<{ id: string }> = ({ id }) => {
  const widePage = useWidePageClass();
  const sections = useArticleSections(id);
  const { guideShowsArticle, wide = false, full = false } = useContext(GuideRegistryContext);
  if (sections.length === 0 || guideShowsArticle) return null;

  return (
    <article className={`print:hidden mx-auto w-full ${full ? 'max-w-[96vw]' : wide ? widePage : 'max-w-3xl'}`}>
      <div className="mb-1 flex justify-end"><FoldToggle /></div>
      <AccordionList
        items={sections.map((section) => ({
          key: section.heading,
          title: section.heading,
          children: <>{section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}<SectionTable table={section.table} /></>,
        }))}
        columns={wide}
      />
    </article>
  );
};

export default ToolArticle;
