import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { getCollections, getMostUsedTools, getNewToolIds, getSearchResults, getWorkspaceTools } from '../../lib/homePageVariants';
import { Link } from 'react-router-dom';
import { GUIDES } from '../../content/guides';
import { UPDATES, formatUpdateDate, isRecent } from '../../config/updates';
import { HomeCollectionPanel } from './HomeCollectionPanel';
import { HomePopularTile, HomeToolCard, HomeWorkspaceCard } from './HomeVariantTools';
import { WIDE_PAGE } from '../../lib/ui/pageWidth';

interface HomeToolsGridProps {
  query: string;
}

const FEATURED_GUIDE_SLUGS = [
  'old-vs-new-tax-regime-fy-2026-27',
  'reduce-image-size-for-online-forms',
  'how-emi-works-and-how-to-reduce-interest',
  'how-to-check-a-tool-keeps-your-files-private',
];

const sectionTitle = 'text-xl font-bold tracking-tight text-stone-900';

const infoCard = 'rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5';
const infoTitle = 'text-lg font-bold tracking-tight text-stone-900';
const infoMore = 'shrink-0 text-sm font-medium text-orange-800 hover:underline';
const infoList = 'mt-2 divide-y divide-stone-200';

export const HomeToolsGrid: React.FC<HomeToolsGridProps> = ({ query }) => {
  const { t, i18n } = useTranslation();
  const isSearching = query.trim().length > 0;

  const mostUsed = useMemo(() => getMostUsedTools(), []);
  const newIds = useMemo(() => getNewToolIds(), []);
  const workspaces = useMemo(() => getWorkspaceTools(i18n.language), [i18n.language]);
  const collections = useMemo(() => getCollections(), []);
  const recentUpdates = useMemo(() => UPDATES.filter((update) => isRecent(update)).slice(0, 3), []);
  // A fixed, varied pick: money, files, study and everyday, so the home page shows range.
  const featuredGuides = useMemo(() => FEATURED_GUIDE_SLUGS.map((slug) => GUIDES.find((guide) => guide.slug === slug)).filter((guide): guide is (typeof GUIDES)[number] => Boolean(guide)), []);
  const results = useMemo(
    () => (isSearching ? getSearchResults(query, i18n.language) : []),
    [isSearching, query, i18n.language],
  );

  if (isSearching) {
    return (
      <section className={`mx-auto ${WIDE_PAGE} px-4 pb-8`} aria-label={t('searchResults')}>
        {results.length === 0 ? (
          <p className="rounded-xl border border-stone-200 bg-white p-6 text-center text-sm text-stone-500">
            {t('noResults', { query })}
          </p>
        ) : (
          <div className="space-y-3">
            <h2 className={sectionTitle}>{t('searchResults')}</h2>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((tool) => <HomeToolCard key={tool.id} tool={tool} />)}
            </div>
          </div>
        )}
      </section>
    );
  }

  return (
    <div className={`mx-auto ${WIDE_PAGE} space-y-10 px-4 pb-8`}>
      <nav aria-label={t('homeSections.jumpTo')} className="-mt-2 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:hidden">
        {collections.map((group) => (
          <a key={group.id} href={`#topic-${group.id}`} className="shrink-0 whitespace-nowrap rounded-full border border-stone-200 bg-white/90 px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:border-orange-300 hover:text-orange-800">
            {t(`homeCollections.${group.id}.name`)}
          </a>
        ))}
      </nav>

      <section aria-label={t('mostUsed')} className="space-y-3">
        <h2 className={sectionTitle}>{t('mostUsed')}</h2>
        <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
          {mostUsed.map((tool) => <HomePopularTile key={tool.id} tool={tool} />)}
        </div>
      </section>

      <section aria-label={t('workspaces')} className="space-y-2.5">
        <h2 className={sectionTitle}>{t('workspaces')}</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {workspaces.map(({ tool, info }) => <HomeWorkspaceCard key={tool.id} tool={tool} info={info} />)}
        </div>
      </section>

      <section aria-label={t('moreTools')} className="space-y-3">
        <h2 className={sectionTitle}>{t('moreTools')}</h2>
        <div className="space-y-8">
          {collections.map((group) => <HomeCollectionPanel key={group.id} collection={group} newIds={newIds} />)}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        {recentUpdates.length > 0 && (
          <section aria-label={t('whatsNew')} className={infoCard}>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className={infoTitle}>{t('whatsNew')}</h2>
              <Link to="/whats-new" className={infoMore}>{t('homeSections.allUpdates', { defaultValue: 'All updates' })} &rarr;</Link>
            </div>
            <ul lang="en" className={infoList}>
              {recentUpdates.map((update) => (
                <li key={`${update.path}-${update.title}`}>
                  <Link to={update.path} className="block py-2.5 text-sm leading-5 text-stone-700 hover:text-orange-800">
                    <span className="font-semibold text-stone-900">{update.tool}</span>: {update.title} <span className="whitespace-nowrap text-stone-500">({formatUpdateDate(update.date)})</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section aria-label="Guides" className={infoCard}>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className={infoTitle}>Guides</h2>
            <Link to="/guides" className={infoMore}>All {GUIDES.length} guides &rarr;</Link>
          </div>
          <ul lang="en" className={infoList}>
            {featuredGuides.map((guide) => (
              <li key={guide.slug}>
                <Link to={`/guides/${guide.slug}`} className="block py-2.5 text-sm font-medium leading-5 text-stone-900 hover:text-orange-800">{guide.title}</Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <p className="max-w-4xl text-sm leading-6 text-stone-600">{t('homeDescription')}</p>
    </div>
  );
};
