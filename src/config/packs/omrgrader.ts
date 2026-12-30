import omrgrader from '../../locales/packs/omrgrader.catalog.en.json';
import { definePackTool, type PackTool } from './types';

/** OMR Sheet Scanner and Maker (components/tools/omr, logic in src/lib/omr). Runs in the browser. */
export const OMR_TOOLS: PackTool[] = [
  definePackTool({
    id: 'omr-scanner-and-grader', wide: true, wideGuide: true, kind: 'omrGrader', guideKey: 'omrGraderGuide', category: 'everyday', icon: 'grid', tier: 'popular',
    keywords: ['omr sheet checker online free', 'omr sheet scanner online free', 'omr sheet maker', 'omr sheet generator and scanner', 'omr sheet pdf download', 'omr sheet 50 questions pdf', 'omr sheet 100 questions pdf', 'check omr sheet with answer key', 'omr scanner', 'omr grader', 'mcq answer sheet', 'bubble sheet scanner free', 'bubble sheet generator', 'bubble answer sheet pdf', 'answer sheet scanner online'],
  }, omrgrader.toolCatalog),
];
