import compare from '../../locales/packs/compare.catalog.en.json';
import { definePackTool, type PackTool } from './types';

/** Product Comparison Video Maker (components/tools/compare, logic in src/lib/compare). Runs in the browser. */
export const COMPARE_TOOLS: PackTool[] = [
  definePackTool({
    id: 'product-comparison-video-maker', kind: 'productCompare', guideKey: 'productCompareGuide', category: 'media', icon: 'image', tier: 'popular',
    keywords: ['product comparison video maker', 'compare two products video', 'phone vs phone comparison video', 'versus video maker', 'product comparison reel', 'compare products side by side video', 'specs comparison video', 'product review comparison video', 'comparison video maker free', 'compare up to 4 products', 'laptop comparison video', 'a vs b video maker'],
  }, compare.toolCatalog),
];
