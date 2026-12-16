import React from 'react';
import { Link } from 'react-router-dom';
import type { ToolItem } from '../../config/tools';
import { DEFAULT_WORKSPACE_STYLE, HOME_COLLECTION_STYLES, WORKSPACE_STYLES, homeTitle, topicOfTool, type FeaturedTool, type HomeCollection } from '../../lib/homePageVariants';
import { ToolIcon } from '../common/ToolIcon';
import { useTranslation } from 'react-i18next';
import { getToolCopy } from '../../lib/localizedTool';

export const HomeToolCard: React.FC<{
  tool: ToolItem;
  compact?: boolean;
  isNew?: boolean;
  /** Icon colours for the large tile. Without it the tile uses its topic's colour. */
  tone?: string;
}> = ({ tool, compact = false, isNew = false, tone }) => {
  const { t, i18n } = useTranslation();
  const copy = getToolCopy(tool, i18n.language);
  return (
  <Link
    to={tool.path}
    title={copy.description}
    className={`group flex min-w-0 items-center gap-2 border transition focus-visible:outline-2 focus-visible:outline-orange-700 ${compact ? 'min-h-10 rounded-lg border-transparent px-2 py-1.5 hover:bg-stone-100' : 'min-h-[72px] rounded-xl border-stone-200 bg-white px-3.5 py-3 hover:border-stone-400'}`}
  >
    {compact
      ? <ToolIcon name={tool.icon} className="h-4 w-4 shrink-0 text-stone-500 group-hover:text-orange-700" />
      : <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tone ?? HOME_COLLECTION_STYLES[topicOfTool(tool.id)] ?? HOME_COLLECTION_STYLES.other}`}><ToolIcon name={tool.icon} className="h-4 w-4" /></span>}
    <span lang={copy.language} className="min-w-0 flex-1">
      <span className={`block text-sm text-stone-900 group-hover:text-orange-800 ${compact ? 'leading-5' : 'font-semibold'}`}>{homeTitle(copy.title)}</span>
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
      className="group flex min-w-0 flex-col gap-2 rounded-xl border border-stone-200 bg-white p-3.5 transition hover:border-stone-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700"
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
      className={`group flex min-w-0 flex-col gap-2 rounded-xl border border-stone-200 bg-white p-4 transition hover:border-stone-400 focus-visible:outline-2 focus-visible:outline-offset-2 ${style.focus}`}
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
  return (
    <header className="mb-3 lg:mb-0">
      <div className="flex items-center gap-2.5">
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${HOME_COLLECTION_STYLES[collection.id] ?? HOME_COLLECTION_STYLES.other}`}>
          <ToolIcon name={collection.icon} className="h-4 w-4" />
        </span>
        <h3 className="min-w-0 text-base font-bold leading-5 text-stone-900">{t(`homeCollections.${collection.id}.name`)}</h3>
      </div>
      <p className="mt-2 line-clamp-2 text-sm leading-5 text-stone-600 lg:line-clamp-none">{t(`homeCollections.${collection.id}.description`)}</p>
      <p className="mt-2 text-xs text-stone-500">{t('homeSections.toolCount', { count })}</p>
    </header>
  );
};
