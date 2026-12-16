import { TOOLS, type ToolItem } from '../config/tools';
import { searchTermsFor } from '../config/searchTerms';
import { COLLECTIONS, MOST_USED, NEW_TOOLS, SIZE_PRESET_PATTERN, WORKSPACES, type CollectionSpec } from '../config/homeSections';
import { getListedTopics, WORKSPACES_TOPIC } from '../config/topics';
import { getFeaturedCopy, getToolCopy, isFeaturedId } from './localizedTool';

export interface FeaturedTool {
  id: string;
  title: string;
  useCase: string;
  description: string;
  highlights: string[];
}

/** Colour of each topic's icon badge on the home page. Every topic has its own hue, and none is orange, the colour of the Most used and Workspace tiles above. */
export const HOME_COLLECTION_STYLES: Record<string, string> = {
  sports: 'bg-sky-100 text-sky-800',
  present: 'bg-indigo-100 text-indigo-800',
  pdf: 'bg-red-100 text-red-800',
  images: 'bg-cyan-100 text-cyan-800',
  tax: 'bg-emerald-100 text-emerald-800',
  invest: 'bg-teal-100 text-teal-800',
  everyday: 'bg-blue-100 text-blue-800',
  printables: 'bg-fuchsia-100 text-fuchsia-800',
  work: 'bg-amber-100 text-amber-900',
  excel: 'bg-green-100 text-green-800',
  word: 'bg-purple-100 text-purple-800',
  ppt: 'bg-orange-100 text-orange-800',
  study: 'bg-lime-100 text-lime-900',
  kids: 'bg-rose-100 text-rose-800',
  sharing: 'bg-violet-100 text-violet-800',
  dev: 'bg-slate-100 text-slate-800',
  media: 'bg-yellow-100 text-yellow-900',
  other: 'bg-stone-100 text-stone-800',
};

/** Soft ground of a topic: its tile in the hero and the panel its tools sit on. */
export const HOME_COLLECTION_TINT: Record<string, string> = {
  sports: 'bg-sky-50 border-sky-200',
  present: 'bg-indigo-50 border-indigo-200',
  pdf: 'bg-red-50 border-red-200',
  images: 'bg-cyan-50 border-cyan-200',
  tax: 'bg-emerald-50 border-emerald-200',
  invest: 'bg-teal-50 border-teal-200',
  everyday: 'bg-blue-50 border-blue-200',
  printables: 'bg-fuchsia-50 border-fuchsia-200',
  work: 'bg-amber-50 border-amber-200',
  excel: 'bg-green-50 border-green-200',
  word: 'bg-purple-50 border-purple-200',
  ppt: 'bg-orange-50 border-orange-200',
  study: 'bg-lime-50 border-lime-200',
  kids: 'bg-rose-50 border-rose-200',
  sharing: 'bg-violet-50 border-violet-200',
  dev: 'bg-slate-100 border-slate-200',
  media: 'bg-yellow-50 border-yellow-200',
  other: 'bg-stone-100 border-stone-200',
};

/** Solid icon badge of a topic, white on its own colour. */
export const HOME_COLLECTION_SOLID: Record<string, string> = {
  sports: 'bg-sky-700 text-white',
  present: 'bg-indigo-700 text-white',
  pdf: 'bg-red-700 text-white',
  images: 'bg-cyan-700 text-white',
  tax: 'bg-emerald-700 text-white',
  invest: 'bg-teal-700 text-white',
  everyday: 'bg-blue-700 text-white',
  printables: 'bg-fuchsia-700 text-white',
  work: 'bg-amber-800 text-white',
  excel: 'bg-green-700 text-white',
  word: 'bg-purple-700 text-white',
  ppt: 'bg-orange-700 text-white',
  study: 'bg-lime-800 text-white',
  kids: 'bg-rose-700 text-white',
  sharing: 'bg-violet-700 text-white',
  dev: 'bg-slate-700 text-white',
  media: 'bg-yellow-800 text-white',
  other: 'bg-stone-700 text-white',
};

/** A tool card takes its topic colour on hover. */
export const HOME_COLLECTION_CARD: Record<string, string> = {
  sports: 'border-sky-200 hover:border-sky-700',
  present: 'border-indigo-200 hover:border-indigo-700',
  pdf: 'border-red-200 hover:border-red-700',
  images: 'border-cyan-200 hover:border-cyan-700',
  tax: 'border-emerald-200 hover:border-emerald-700',
  invest: 'border-teal-200 hover:border-teal-700',
  everyday: 'border-blue-200 hover:border-blue-700',
  printables: 'border-fuchsia-200 hover:border-fuchsia-700',
  work: 'border-amber-200 hover:border-amber-800',
  excel: 'border-green-200 hover:border-green-700',
  word: 'border-purple-200 hover:border-purple-700',
  ppt: 'border-orange-200 hover:border-orange-700',
  study: 'border-lime-200 hover:border-lime-800',
  kids: 'border-rose-200 hover:border-rose-700',
  sharing: 'border-violet-200 hover:border-violet-700',
  dev: 'border-slate-200 hover:border-slate-700',
  media: 'border-yellow-200 hover:border-yellow-800',
  other: 'border-stone-200 hover:border-stone-700',
};

/** The topic a tool is listed under, so "Most used" tiles can wear their topic's colour. Tools in no topic use "other". */
export function topicOfTool(toolId: string): string {
  return COLLECTIONS.find((spec) => spec.tools.includes(toolId))?.id ?? 'other';
}

export interface WorkspaceStyle {
  card: string;
  icon: string;
  label: string;
  focus: string;
}

/** Each workspace card has its own colour, different from the topic colours. Full class names so Tailwind can see them. */
export const WORKSPACE_STYLES: Record<string, WorkspaceStyle> = {
  'master-document-studio': { card: 'border-orange-200 from-white to-orange-50/70 hover:border-orange-400', icon: 'bg-orange-100 text-orange-800 group-hover:bg-orange-600 group-hover:text-white', label: 'text-orange-700', focus: 'focus-visible:outline-orange-600' },
  'pos-invoice-studio': { card: 'border-rose-200 from-white to-rose-50/70 hover:border-rose-400', icon: 'bg-rose-100 text-rose-800 group-hover:bg-rose-600 group-hover:text-white', label: 'text-rose-700', focus: 'focus-visible:outline-rose-600' },
};
export const DEFAULT_WORKSPACE_STYLE = WORKSPACE_STYLES['master-document-studio'];

export interface HomeCollection {
  id: string;
  icon: CollectionSpec['icon'];
  /** Tools shown as cards, in the configured order. */
  tools: ToolItem[];
  /** Exact-size image presets, shown as chips with their size in KB. */
  presets: { tool: ToolItem; kb: number }[];
}

function matchesQuery(tool: ToolItem, query: string, language: string): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;
  const localized = getToolCopy(tool, language);
  const haystack = [tool.title, tool.description, localized.title, localized.description, ...searchTermsFor(tool.id, tool.keywords)].join(' | ').toLowerCase();
  // A very short query ("emi", "qr") must start a word, so it does not match the middle of "semi" or "hexagon".
  if (normalized.length <= 3) return new RegExp(`(^|[^\\p{L}\\p{N}])${normalized.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'u').test(haystack);
  if (haystack.includes(normalized)) return true;
  // Every word of the query must appear somewhere, so "reduce pdf size" finds a tool that lists "reduce", "pdf" and "size".
  const words = normalized.split(/\s+/).filter((word) => word.length > 2);
  return words.length > 1 && words.every((word) => haystack.includes(word));
}

function orderedTools(ids: string[]): ToolItem[] {
  return ids.flatMap((id) => {
    const tool = TOOLS.find((item) => item.id === id);
    return tool?.isAvailable ? [tool] : [];
  });
}

function featuredInfo(tool: ToolItem, language: string): FeaturedTool {
  if (!isFeaturedId(tool.id)) throw new Error(`Missing featured tool copy: ${tool.id}`);
  return { id: tool.id, ...getFeaturedCopy(tool.id, language) };
}

/** Short name for tiles: tool titles are written for search and can be long ("Name: what it does"), so cards use the part before the colon. */
export const homeTitle = (title: string): string => title.split(':')[0]!.trim() || title;

/** Tiles for the "Most used" row. */
export const getMostUsedTools = (): ToolItem[] => orderedTools(MOST_USED);

/** A few popular tools for pages such as the 404 page. */
export const getPopularTools = (): ToolItem[] => getMostUsedTools().slice(0, 8);

/** Ids of recently added tools, which get a "New" tag. */
export const getNewToolIds = (): Set<string> => new Set(NEW_TOOLS);

/** Larger studio-style tools shown in the slim "Workspaces" row, with their featured copy. */
export function getWorkspaceTools(language = 'en'): Array<{ tool: ToolItem; info: FeaturedTool }> {
  return orderedTools(WORKSPACES).map((tool) => ({ tool, info: featuredInfo(tool, language) }));
}

/**
 * Every tool by topic. Tools that are not in a configured topic (and are not workspaces) are collected under
 * "other", so adding a tool without editing the home configuration still makes it visible.
 */
export function getCollections(): HomeCollection[] {
  const build = (id: string, icon: CollectionSpec['icon'], tools: ToolItem[]): HomeCollection => ({
    id,
    icon,
    tools: tools.filter((tool) => !SIZE_PRESET_PATTERN.test(tool.id)),
    presets: tools.flatMap((tool) => {
      const match = SIZE_PRESET_PATTERN.exec(tool.id);
      return match ? [{ tool, kb: Number(match[1]) }] : [];
    }).sort((a, b) => a.kb - b.kb),
  });
  // The groups come from getListedTopics(), the one list also used by the "Explore tools" menu.
  return getListedTopics()
    .filter((topic) => topic.id !== WORKSPACES_TOPIC)
    .map((topic) => build(topic.id, COLLECTIONS.find((spec) => spec.id === topic.id)?.icon ?? 'layers', topic.tools))
    .filter((group) => group.tools.length + group.presets.length > 0);
}

/** Escapes text so it can be placed inside a regular expression. */
const escapeForRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * How well a tool matches a search, lower is better:
 * 0 the tool's name, 1 a search phrase or keyword written for finding it, 2 only its description or workspace text, 3 no match.
 * A query has to start a word ("merge" matches "Merge PDF" but not "emerge"), or every word of a longer query has to appear.
 */
function searchTier(tool: ToolItem, query: string, language: string): number {
  const startsWord = (text: string): boolean => new RegExp(`(^|[^\\p{L}\\p{N}])${escapeForRegExp(query)}`, 'u').test(text.toLowerCase());
  const words = query.split(/\s+/).filter((word) => word.length > 2);
  const hasAllWords = (text: string): boolean => words.length > 1 && words.every((word) => text.toLowerCase().includes(word));
  const fits = (text: string): boolean => startsWord(text) || hasAllWords(text);
  const localized = getToolCopy(tool, language);
  if ([tool.title, localized.title].some(fits)) return 0;
  if (searchTermsFor(tool.id, tool.keywords).some(fits)) return 1;
  if (matchesQuery(tool, query, language)) return 2;
  if (!WORKSPACES.includes(tool.id) || !isFeaturedId(tool.id)) return 3;
  const featured = [featuredInfo(tool, language), getFeaturedCopy(tool.id, 'en')];
  if (featured.some((copy) => fits(copy.title))) return 1;
  return featured.some((copy) => [copy.useCase, copy.description, ...copy.highlights].some((text) => text.toLowerCase().includes(query))) ? 2 : 3;
}

/**
 * Search across every available tool so a tool is always findable, including workspace tools by their featured wording.
 * Tools whose name or search phrases match come first; tools that only mention the word in their description are listed
 * only when nothing better matched, so "merge" shows Merge PDF and its close relatives, not every page that says "merge".
 */
export function getSearchResults(query: string, language = 'en'): ToolItem[] {
  const normalized = query.trim().toLowerCase();
  const scored = TOOLS.filter((tool) => tool.isAvailable).map((tool, index) => ({
    tool,
    index,
    tier: normalized ? searchTier(tool, normalized, language) : 0,
    // Inside the name tier: the name that starts with the query first, then the shorter name.
    exact: normalized && homeTitle(tool.title).toLowerCase().startsWith(normalized) ? 0 : 1,
  })).filter((entry) => entry.tier < 3);
  const best = scored.filter((entry) => entry.tier < 2);
  const shown = best.length > 0 ? best : scored;
  return shown.sort((a, b) => a.tier - b.tier || a.exact - b.exact || a.index - b.index).map((entry) => entry.tool);
}
