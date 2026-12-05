import thennow from '../../locales/packs/thennow.catalog.en.json';
import { definePackTool, type PackTool } from './types';

/** Then vs Now Video Maker (components/tools/thennow, logic in src/lib/thennow). Runs in the browser; nothing is saved. */
export const THENNOW_TOOLS: PackTool[] = [
  definePackTool({
    id: 'then-and-now-video-maker', kind: 'thenNow', guideKey: 'thenNowGuide', category: 'media', icon: 'image', tier: 'popular',
    keywords: ['then and now video maker', 'said then says now video', 'before and after video with dates', 'compare two videos side by side', 'split screen comparison video', 'timeline comparison video', 'statement comparison video maker', 'compare two clips', 'price change comparison video', 'progress over time video', 'then vs now video', 'video comparison by date'],
  }, thennow.toolCatalog),
];
