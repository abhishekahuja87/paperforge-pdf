import quick from '../../locales/packs/quick.catalog.en.json';
import { definePackTool, type PackTool } from './types';

/** Four small tools that do a real job on the device: photo to colouring page, WhatsApp status video splitter, bulk file renamer and organiser, and text to handwriting pages. */
export const QUICK_TOOLS: PackTool[] = [
  definePackTool({
    id: 'photo-to-colouring-page', kind: 'quickPhotoColouring', guideKey: 'photoColouringGuide', wide: true, wideGuide: true, category: 'everyday', icon: 'image', tier: 'more',
    keywords: ['photo to colouring page', 'convert photo to colouring page free', 'photo to outline for kids', 'make a colouring page from a picture', 'photo to line drawing', 'photo to pencil sketch', 'colouring page from my photo', 'turn a photo into a sketch to trace', 'outline of a picture to colour', 'personalised colouring page'],
  }, quick.toolCatalog),
  definePackTool({
    id: 'whatsapp-status-video-splitter', kind: 'quickStatusSplit', guideKey: 'statusSplitterGuide', wide: true, wideGuide: true, category: 'media', icon: 'scissors', tier: 'more',
    keywords: ['whatsapp status video splitter', 'split video into 30 second parts', 'cut long video for whatsapp status', 'video splitter for status', 'split video into equal parts', 'cut video into 30 second clips', 'long video to status clips', 'split video for instagram story', 'video cutter 30 seconds', 'split video under 16 mb'],
  }, quick.toolCatalog),
  definePackTool({
    id: 'bulk-file-renamer-and-organiser', kind: 'quickFolderOrganiser', guideKey: 'fileOrganiserGuide', wide: true, wideGuide: true, category: 'everyday', icon: 'layers', tier: 'more',
    keywords: ['bulk file renamer', 'rename multiple files at once', 'batch rename files online', 'rename photos by date taken', 'sort photos into folders by month', 'find duplicate files in a folder', 'organise files into folders', 'add numbers to file names', 'bulk rename pdf files', 'folder organiser online'],
  }, quick.toolCatalog),
  definePackTool({
    id: 'text-to-handwriting-pages', kind: 'quickHandwriting', guideKey: 'handwritingPagesGuide', wide: true, wideGuide: true, category: 'text', icon: 'type', tier: 'more',
    keywords: ['text to handwriting', 'text to handwriting converter', 'typed text to handwritten pages pdf', 'handwriting generator', 'handwritten notes generator', 'convert text to handwritten letter', 'handwriting style ruled paper pdf', 'text to handwriting a4 page', 'handwritten letter maker', 'write text like handwriting'],
  }, quick.toolCatalog),
];
