import type { ToolCategory, ToolIconName, ToolItem, ToolTier } from '../tools';
import type { PageGuideId } from '../../lib/usePageGuide';

/**
 * One tool that belongs to a pack (a group of tools built for one kind of person). A pack lives in its own
 * file in this folder, its text in src/locales/packs, and its screens in src/components/tools/<pack>.
 */
export interface PackTool {
  /** Catalogue entry shown on the home page, footer and search. Built from the pack's text by definePackTool. */
  tool: ToolItem;
  /** Key that PackToolPage uses to find the screen in src/components/tools/packRegistry.ts. */
  kind: string;
  /** Key in pageGuides (the FAQ and heading copy for the page). */
  guideKey: PageGuideId;
  /** Show the "copy link to this calculation" bar. Only for tools whose inputs are plain numbers, dates and choices. */
  shareable: boolean;
  /** Give the screen the wide page (two columns on a computer). For interactive tools that should fit on one screen. */
  wide: boolean;
  /** The guide and questions under the tool are as wide as the tool (see ToolLayout wideGuide). */
  wideGuide?: boolean;
}

interface PackToolSpec {
  id: string;
  kind: string;
  guideKey: PageGuideId;
  category: ToolCategory;
  icon: ToolIconName;
  tier: ToolTier;
  keywords: string[];
  shareable?: boolean;
  wide?: boolean;
  wideGuide?: boolean;
}

/**
 * Kinds drawn by the shared printable makers (paper, planner and meal planner, care sheets, record sheets and their
 * families) and the big-screen display tools (screen... and classroom..., but not screenRec, the screen recorder) and the developer tools (dev...). They get the wide page
 * and the wide guide, the same look as the calendar maker. The prefixes match exactly the kinds in those registries.
 */
const MAKER_KIND = /^(paper|planner|meal|care|rec|sh|mk|classroom|dev|screen(?!Rec))[A-Z]/;

/** Builds a PackTool whose title and description come from the pack's text file, so the wording lives in one place. */
export function definePackTool(spec: PackToolSpec, catalog: Record<string, string[]>): PackTool {
  const [title, description] = catalog[spec.id] ?? [spec.id, ''];
  return {
    kind: spec.kind,
    guideKey: spec.guideKey,
    shareable: spec.shareable ?? false,
    wide: spec.wide ?? MAKER_KIND.test(spec.kind),
    wideGuide: spec.wideGuide ?? MAKER_KIND.test(spec.kind),
    tool: { id: spec.id, title, description, category: spec.category, path: `/${spec.id}`, icon: spec.icon, isAvailable: true, tier: spec.tier, keywords: spec.keywords },
  };
}
