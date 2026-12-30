import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { siteConfig } from '../../config/site';
import { TOOL_CHECKS, longDate } from '../../config/toolSources';
import { useWidePageClass } from '../../lib/ui/pageWidth';
import { GuideRegistryContext } from './guideRegistry';

/** Who made the page, when it was last checked and where its facts come from, under the questions of every tool. The pre-rendered page writes the same words (shellData.ts). */
export const PageCredits: React.FC<{ path: string }> = ({ path }) => {
  const { t } = useTranslation();
  const widePage = useWidePageClass();
  const { wide = false, full = false } = useContext(GuideRegistryContext);
  const check = TOOL_CHECKS[path];
  const sources = check?.sources ?? [];
  const link = 'font-semibold text-orange-800 underline underline-offset-2 hover:text-orange-900';
  return (
    <section aria-label={t('credits.title')} className={`mx-auto w-full print:hidden ${full ? 'max-w-[96vw]' : wide ? widePage : 'max-w-3xl'}`}>
      <div className="rounded-xl border border-stone-200 bg-white p-4 text-[13px] leading-6 text-stone-700">
        <h2 className="text-sm font-bold text-stone-900">{t('credits.title')}</h2>
        <p className="mt-1">
          {t('credits.madeBy', { site: siteConfig.name, place: siteConfig.location })}
          {check && <> {t('credits.checked')} <time dateTime={check.checked} className="font-semibold text-stone-900">{longDate(check.checked)}</time>.</>}
        </p>
        {sources.length > 0 && (
          <ul className="mt-2 divide-y divide-stone-200 border-y border-stone-200">
            {sources.map((source) => (
              <li key={source.name} className="grid gap-x-6 py-1.5 sm:grid-cols-2">
                <span>{source.use}</span>
                {source.url
                  ? <a href={source.url} target="_blank" rel="noopener noreferrer" className={link}>{source.name}<ExternalLink className="ml-1 inline h-3 w-3" aria-hidden="true" /></a>
                  : <span className="text-stone-600">{source.name}</span>}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
          <Link to="/editorial-policy" className={link}>{t('credits.howWeCheck')}</Link>
          <Link to="/contact" className={link}>{t('credits.report')}</Link>
        </p>
      </div>
    </section>
  );
};
