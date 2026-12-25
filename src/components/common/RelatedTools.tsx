import React, { useContext, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Layers } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { TOOLS, type ToolItem } from '../../config/tools';
import { relatedToolIds } from '../../config/related';
import { HomeToolCard } from '../home/HomeVariantTools';
import { GuideRegistryContext } from './guideRegistry';
import { useWidePageClass } from '../../lib/ui/pageWidth';

const BY_ID = new Map(TOOLS.map((tool) => [tool.id, tool]));

/** A short "what people open next" row under a tool, so a visitor can carry on without going back to the home page. */
export const RelatedTools: React.FC<{ id: string }> = ({ id }) => {
  const widePage = useWidePageClass();
  const { t } = useTranslation();
  const { wide = false, full = false } = useContext(GuideRegistryContext);
  const tools = useMemo(() => relatedToolIds(id, (other) => BY_ID.get(other)?.isAvailable === true).map((other) => BY_ID.get(other)).filter((tool): tool is ToolItem => Boolean(tool)), [id]);
  const studio = BY_ID.get('master-document-studio');
  const offerStudio = Boolean(studio?.isAvailable) && BY_ID.get(id)?.category === 'pdf' && id !== 'master-document-studio';
  if (tools.length === 0 && !offerStudio) return null;
  const title = t('relatedTools', { defaultValue: 'Related tools' });
  return (
    <div className={`mx-auto w-full ${full ? 'max-w-[96vw]' : wide ? widePage : 'max-w-3xl'} print:hidden`}>
      <section aria-label={title} className="rounded-xl border border-stone-200 bg-white">
        <details open className="group px-4 py-3">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
            <h2 className="text-sm font-bold text-stone-900">{title}</h2>
            <span aria-hidden="true" className="text-lg leading-none text-stone-400 transition group-hover:text-stone-700 group-open:rotate-45">+</span>
          </summary>
          <div className={`mt-3 grid gap-2 sm:grid-cols-2 ${wide ? "lg:grid-cols-3" : ""}`}>
            {tools.map((tool) => <HomeToolCard key={tool.id} tool={tool} compact />)}
            {/* The studio sits in the grid like the other tools, with a light orange tint and a label so it still stands out. */}
            {offerStudio && studio && (
              <Link
                to={studio.path}
                title={t('relatedStudioText', { defaultValue: 'Use {{name}} to bring PDFs, Word files, images and your own pages together in one workspace and export a single PDF.', name: studio.title })}
                className="group flex h-full min-h-11 min-w-0 items-center gap-2.5 rounded-lg border border-orange-200 bg-orange-50/60 px-2.5 py-1.5 shadow-sm transition hover:border-orange-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-orange-700"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-orange-100 text-orange-800"><Layers className="h-4 w-4" aria-hidden="true" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold leading-[1.15rem] text-stone-900">{t('relatedStudioShort', { defaultValue: 'Mix several PDF steps' })}</span>
                  <span className="block truncate text-xs text-stone-600">{studio.title}</span>
                </span>
                <span className="shrink-0 rounded-md bg-white px-1.5 py-0.5 text-xs font-semibold text-orange-800 ring-1 ring-orange-200">{t('relatedStudioTag', { defaultValue: 'All in one' })}</span>
              </Link>
            )}
          </div>
        </details>
      </section>
    </div>
  );
};
