import React, { useContext } from 'react';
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
}

function isSection(value: unknown): value is ArticleSection {
  if (!value || typeof value !== 'object') return false;
  const { heading, paragraphs } = value as Record<string, unknown>;
  return typeof heading === 'string' && Array.isArray(paragraphs) && paragraphs.every((item) => typeof item === 'string');
}

/** The table of a section. On a phone each row becomes a small block, with the column name before each value. */
export const SectionTable: React.FC<{ table?: ArticleTable }> = ({ table }) => (!table || !Array.isArray(table.rows) ? null : (
  <table className="w-full text-left text-xs leading-5">
    <thead className="hidden sm:table-header-group"><tr>{table.columns.map((name) => <th key={name} scope="col" className="border-b border-stone-300 py-1.5 pr-3 font-bold text-stone-900">{name}</th>)}</tr></thead>
    <tbody>
      {table.rows.map((row) => (
        <tr key={row[0]} className="block border-b border-stone-200 py-2 last:border-0 sm:table-row sm:py-0">
          {row.map((cell, n) => (n === 0
            ? <th key={n} scope="row" className="block font-semibold text-stone-900 sm:table-cell sm:py-1.5 sm:pr-3 sm:align-top">{cell}</th>
            : <td key={n} className="block sm:table-cell sm:py-1.5 sm:pr-3 sm:align-top"><span className="font-semibold text-stone-700 sm:hidden">{table.columns[n]}: </span>{cell}</td>))}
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
