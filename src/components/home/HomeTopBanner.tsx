import React, { useMemo } from 'react';
import { ArrowRight, Baby, Briefcase, Calculator, Code2, Music, Dumbbell, FileText, GraduationCap, Image as ImageIcon, MonitorPlay, Plus, Presentation, Printer, Receipt, Search, Share2, Table2, TrendingUp, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { COLLECTIONS } from '../../config/homeSections';
import { HERO_TILES, type HeroTile } from '../../config/heroTiles';
import { HeroArt } from './HeroArt';
import { PromiseTags } from '../common/PromiseTags';
import { TOOLS } from '../../config/tools';
import { HOME_COLLECTION_CARD, HOME_COLLECTION_SOLID } from '../../lib/homePageVariants';
import { WIDE_PAGE } from '../../lib/ui/pageWidth';

interface HomeTopBannerProps {
  query: string;
  onQueryChange: (query: string) => void;
}

const ICONS: Record<HeroTile['icon'], LucideIcon> = {
  file: FileText, image: ImageIcon, receipt: Receipt, trend: TrendingUp, calculator: Calculator, sport: Dumbbell, print: Printer,
  briefcase: Briefcase, display: Presentation, school: GraduationCap, kids: Baby, share: Share2, code: Code2, audio: Music, excel: Table2, word: FileText, ppt: MonitorPlay,
};

export const HomeTopBanner: React.FC<HomeTopBannerProps> = ({ query, onQueryChange }) => {
  const { t } = useTranslation();
  const searching = query.trim() !== '';
  // Every working tool page: the main tools plus the ready-made sheets and templates (the same list that fills the sitemap), rounded down to ten.
  const { counts, toolTotal } = useMemo(() => {
    const available = new Set(TOOLS.filter((tool) => tool.isAvailable).map((tool) => tool.id));
    const perGroup = new Map(COLLECTIONS.map((collection) => [collection.id, collection.tools.filter((id) => available.has(id)).length]));
    return { counts: perGroup, toolTotal: Math.floor(available.size / 10) * 10 };
  }, []);

  return (
    <section aria-label={t('findTool')}>
      <div className={`bg-orange-800 pt-8 sm:pt-10 ${searching ? 'pb-8 sm:pb-10' : 'pb-24 sm:pb-28'}`}>
        <div className={`mx-auto grid ${WIDE_PAGE} items-center gap-10 px-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]`}>
        <div className="min-w-0">
          <h1 className="text-balance text-[1.75rem] font-bold leading-[1.15] tracking-[-0.025em] text-white sm:text-[2.5rem]">
            {t('homeHeading')} {t('homeHeadingAccent')}
          </h1>

          <label className="relative mt-6 block max-w-2xl">
            <span className="sr-only">{t('searchTools')}</span>
            <Search className="absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-500" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder={t('searchPlaceholder')}
              className="h-14 w-full rounded-xl border border-transparent bg-white pl-13 pr-4 text-base text-stone-900 shadow-lg shadow-orange-950/30 outline-none transition placeholder:text-stone-500 focus:ring-4 focus:ring-orange-300"
            />
          </label>

          <PromiseTags className="mt-5" onDark />
          <p className="mt-3 text-sm text-orange-100">
            {t('homeOffline.text', { defaultValue: 'Need the tools with no internet?' })}{' '}
            <Link to="/offline-website-version" className="font-semibold text-white underline underline-offset-2">{t('homeOffline.link', { defaultValue: 'Get the offline website version' })}</Link>
          </p>
        </div>
        <HeroArt className="hidden h-auto w-full max-w-[30rem] justify-self-end lg:block" />
        </div>
      </div>

        <nav hidden={searching} className={`mx-auto -mt-16 ${WIDE_PAGE} px-4 sm:-mt-20`} aria-label={`Browse ${toolTotal}+ tools and templates`}>
          <p className="mb-3 text-lg font-bold tracking-tight text-white">
            {t('homeBrowse.heading', { defaultValue: 'Browse' })} {toolTotal}+ {t('homeBrowse.tools', { defaultValue: 'tools and templates' })}
          </p>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-6">
            {HERO_TILES.map((tile) => {
              const Icon = ICONS[tile.icon];
              return (
                <li key={tile.to}>
                  <Link to={tile.to} className={`group flex h-full flex-col gap-2 rounded-xl border ${HOME_COLLECTION_CARD[tile.collection] ?? HOME_COLLECTION_CARD.other} bg-white p-3 shadow-sm transition hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700`}>
                    <span className="flex items-center justify-between">
                      <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${HOME_COLLECTION_SOLID[tile.collection] ?? HOME_COLLECTION_SOLID.other}`}><Icon className="h-4 w-4" aria-hidden="true" /></span>
                      <span className="text-sm tabular-nums text-stone-500">{counts.get(tile.collection) ?? 0}</span>
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold leading-5 text-stone-900">{t(`homeCollections.${tile.collection}.name`, { defaultValue: tile.label })}</span>
                      <span className="mt-0.5 hidden text-xs leading-4 text-stone-700 sm:block">{t(`homeCollections.${tile.collection}.blurb`, { defaultValue: tile.blurb })}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
            <li>
              <Link to="/contact" className="group flex h-full flex-col justify-between gap-2 rounded-xl bg-orange-700 p-3 text-white shadow-md transition hover:bg-orange-800 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700">
                <span className="flex items-center justify-between">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-orange-700"><Plus className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" /></span>
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-bold leading-5">{t('requestPrompt')}</span>
                  <span className="mt-0.5 block text-xs font-medium leading-4">{t('requestLink')}</span>
                </span>
              </Link>
            </li>
          </ul>
        </nav>
    </section>
  );
};
