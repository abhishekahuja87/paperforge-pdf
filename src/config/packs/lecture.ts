import lecture from '../../locales/packs/lecture.catalog.en.json';
import { definePackTool, type PackTool } from './types';

/** Lecture Video to Notes PDF (components/tools/lecturenotes, logic in src/lib/lecturenotes). Runs in the browser; nothing is saved. */
export const LECTURE_TOOLS: PackTool[] = [
  definePackTool({
    id: 'lecture-video-to-notes-pdf', kind: 'lectureNotes', guideKey: 'lectureNotesGuide', category: 'media', icon: 'file-text', tier: 'popular',
    keywords: ['lecture video to notes pdf', 'video to slides pdf', 'extract slides from video', 'screenshots from lecture video', 'online class recording to pdf', 'whiteboard video to notes', 'video to pdf notes', 'lecture slides from recording', 'class recording to notes', 'save slides from a video', 'video frames to pdf', 'webinar slides pdf'],
  }, lecture.toolCatalog),
];
