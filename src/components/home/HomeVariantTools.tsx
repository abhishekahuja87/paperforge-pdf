import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HERO_TILES } from '../../config/heroTiles';
import type { ToolItem } from '../../config/tools';
import { DEFAULT_WORKSPACE_STYLE, HOME_COLLECTION_CARD, HOME_COLLECTION_SOLID, HOME_COLLECTION_STYLES, WORKSPACE_STYLES, homeTitle, topicOfTool, type FeaturedTool, type HomeCollection } from '../../lib/homePageVariants';
import { ToolIcon } from '../common/ToolIcon';
import { useTranslation } from 'react-i18next';
import { getToolCopy } from '../../lib/localizedTool';

export const HomeToolCard: React.FC<{
  tool: ToolItem;
  compact?: boolean;
  isNew?: boolean;
}> = ({ tool, compact = false, isNew = false }) => {
  const { t, i18n } = useTranslation();
  const copy = getToolCopy(tool, i18n.language);
  const topic = topicOfTool(tool.id);
  return (
  <Link
    to={tool.path}
    title={copy.description}
    className={`group flex h-full min-w-0 items-center gap-2.5 rounded-lg border bg-white shadow-sm transition hover:shadow-md focus-visible:outline-2 focus-visible:outline-orange-700 ${compact ? 'min-h-11 px-2.5 py-1.5' : 'min-h-16 px-3 py-2.5'} ${HOME_COLLECTION_CARD[topic] ?? HOME_COLLECTION_CARD.other}`}
  >
    <span className={`flex ${compact ? 'h-7 w-7' : 'h-8 w-8'} shrink-0 items-center justify-center rounded-md ${HOME_COLLECTION_STYLES[topic] ?? HOME_COLLECTION_STYLES.other}`}><ToolIcon name={tool.icon} className="h-4 w-4" /></span>
    <span lang={copy.language} className="min-w-0 flex-1">
      <span className={`block font-semibold text-stone-900 ${compact ? 'text-sm leading-[1.15rem]' : 'text-sm leading-5'}`}>{homeTitle(copy.title)}</span>
      {!compact && <span className="mt-0.5 line-clamp-2 block text-xs leading-snug text-stone-600">{copy.description}</span>}
    </span>
    {isNew && <span className="shrink-0 text-xs font-semibold text-orange-700">{t('homeSections.newBadge')}</span>}
  </Link>
  );
};

/** Tile for the "Our popular tools" row: icon and title side by side, then a one-line description, the same shape as the Workspace cards. */
export const HomePopularTile: React.FC<{ tool: ToolItem }> = ({ tool }) => {
  const { i18n } = useTranslation();
  const copy = getToolCopy(tool, i18n.language);
  const topic = topicOfTool(tool.id);
  return (
    <Link
      to={tool.path}
      className={`group flex min-w-0 flex-col gap-1.5 rounded-lg border bg-white p-3 shadow-sm transition hover:shadow-md ${HOME_COLLECTION_CARD[topic] ?? HOME_COLLECTION_CARD.other} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700`}
    >
      <div className="flex items-center gap-2.5">
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${HOME_COLLECTION_STYLES[topic] ?? HOME_COLLECTION_STYLES.other}`}>
          <ToolIcon name={tool.icon} className="h-4 w-4" />
        </span>
        <h3 lang={copy.language} className="min-w-0 line-clamp-2 text-sm font-semibold leading-tight text-stone-900 group-hover:text-orange-800">{homeTitle(copy.title)}</h3>
      </div>
      <p lang={copy.language} className="hidden text-xs leading-snug text-stone-600 sm:line-clamp-2">{copy.description}</p>
    </Link>
  );
};

/** Card for the "Workspaces" row: name, what it is for, and a description that covers what the tool can do. */
export const HomeWorkspaceCard: React.FC<{ tool: ToolItem; info: FeaturedTool }> = ({ tool, info }) => {
  const style = WORKSPACE_STYLES[tool.id] ?? DEFAULT_WORKSPACE_STYLE;
  return (
    <Link
      to={tool.path}
      className={`group flex min-w-0 flex-col gap-2 rounded-xl border bg-white p-4 shadow-sm transition hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 border-stone-200 hover:border-stone-500 ${style.focus}`}
    >
      <div className="flex items-center gap-2.5">
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${style.icon}`}>
          <ToolIcon name={tool.icon} className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className={`truncate text-xs ${style.label}`}>{info.useCase}</p>
          <h3 className="text-base font-semibold leading-tight text-stone-900">{info.title}</h3>
        </div>
      </div>
      <p className="text-sm leading-5 text-stone-600">{info.description}</p>
    </Link>
  );
};

/** Heading of one topic panel: icon, name, short description and tool count. */
export const HomeCollectionHeading: React.FC<{ collection: HomeCollection; count: number }> = ({ collection, count }) => {
  const { t } = useTranslation();
  const page = HERO_TILES.find((tile) => tile.collection === collection.id)?.to;
  return (
    <header className="mb-3">
      <div className="flex items-center gap-2.5">
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${HOME_COLLECTION_SOLID[collection.id] ?? HOME_COLLECTION_SOLID.other}`}>
          <ToolIcon name={collection.icon} className="h-4 w-4" />
        </span>
        <h3 className="min-w-0 text-base font-bold leading-5 text-stone-900 sm:text-lg sm:leading-6">{t(`homeCollections.${collection.id}.name`)}</h3>
        {page ? (
          <Link to={page} className="group ml-auto inline-flex shrink-0 items-center gap-1 py-1 text-sm font-medium text-stone-600 hover:text-orange-800">
            {t('homeSections.toolCount', { count })}
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        ) : <span className="ml-auto shrink-0 text-sm text-stone-600">{t('homeSections.toolCount', { count })}</span>}
      </div>
      <p className="mt-1.5 line-clamp-2 text-sm leading-5 text-stone-600 sm:line-clamp-none">{t(`homeCollections.${collection.id}.description`)}</p>
    </header>
  );
};
