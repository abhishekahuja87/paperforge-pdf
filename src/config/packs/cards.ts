import cards from '../../locales/packs/cards.catalog.en.json';
import { definePackTool, type PackTool } from './types';

/** Printable greeting cards, envelopes and colouring pages for children. The pictures are drawn in the browser as plain lines. */
export const CARDS_TOOLS: PackTool[] = [
  definePackTool({
    id: 'greeting-card-maker-for-kids', kind: 'kidsCardMaker', guideKey: 'kidsCardMakerGuide', wide: true, wideGuide: true, category: 'everyday', icon: 'image', tier: 'more',
    keywords: ['greeting card maker for kids', 'printable birthday card to colour', 'diwali card to colour printable', 'raksha bandhan card for kids', 'holi card printable', 'eid card to colour', 'christmas card printable for kids', 'fold your own greeting card', 'diy greeting card for kids', 'mothers day card printable', 'teachers day card printable', 'thank you card printable for kids'],
  }, cards.toolCatalog),
  definePackTool({
    id: 'envelope-template-printable', kind: 'kidsEnvelopeMaker', guideKey: 'envelopeTemplateGuide', wide: true, wideGuide: true, category: 'everyday', icon: 'file-text', tier: 'more',
    keywords: ['envelope template printable', 'envelope template a6', 'make an envelope from paper', 'printable envelope to cut and fold', 'envelope for greeting card', 'diy envelope template', 'square envelope template', 'envelope template with stamp box', 'a5 envelope template', 'envelope for kids craft'],
  }, cards.toolCatalog),
  definePackTool({
    id: 'colouring-greeting-card-printable', kind: 'kidsColouringCard', guideKey: 'colouringGreetingCardGuide', wide: true, wideGuide: true, category: 'everyday', icon: 'image', tier: 'more',
    keywords: ['colouring page diwali', 'holi colouring page printable', 'eid colouring page', 'birthday colouring page printable', 'festival colouring pages for kids', 'colouring greeting card', 'trace and colour greeting', 'rakhi colouring page', 'christmas colouring page printable', 'free colouring pages india'],
  }, cards.toolCatalog),
  definePackTool({
    id: 'pop-up-card-printable', kind: 'kidsPopUpCard', guideKey: 'popUpCardGuide', wide: true, wideGuide: true, category: 'everyday', icon: 'image', tier: 'more',
    keywords: ['pop up card template printable', 'pop up birthday card for kids', 'easy pop up card', 'diy pop up card with steps', 'pop up cake card', 'pop up card for kids to make', 'box pop up card template', 'simple 3d greeting card', 'pop up heart card', 'pop up gift card craft'],
  }, cards.toolCatalog),
];
