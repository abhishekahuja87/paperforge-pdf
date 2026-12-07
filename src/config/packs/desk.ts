import desk from '../../locales/packs/desk.catalog.en.json';
import { definePackTool, type PackTool } from './types';

/** MyDailyUtilsDesk (components/tools/desk, logic in src/lib/desk). A bookmarkable desk kept in this browser; Notes first, more tabs later. */
export const DESK_TOOLS: PackTool[] = [
  definePackTool({
    id: 'my-daily-utils-desk', kind: 'desk', guideKey: 'deskGuide', category: 'everyday', icon: 'grid', tier: 'workspace', wide: true, wideGuide: true,
    keywords: ['desk', 'my daily utils desk', 'sticky notes', 'notes app', 'to do list', 'shopping list', 'reminder notes', 'browser notes', 'personal dashboard', 'start page', 'home page notes', 'notepad online'],
  }, desk.toolCatalog),
];
