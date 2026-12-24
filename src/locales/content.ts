import baseContent from './content/base.en.json';
import careers from './packs/careers.en.json';
import students from './packs/students.en.json';
import freelancers from './packs/freelancers.en.json';
import stationery from './packs/stationery.en.json';
import planners from './packs/planners.en.json';
import care from './packs/care.en.json';
import records from './packs/records.en.json';
import secure from './packs/secure.en.json';
import teach from './packs/teach.en.json';
import clean from './packs/clean.en.json';
import sheets from './packs/sheets.en.json';
import makers from './packs/makers.en.json';
import docs from './packs/docs.en.json';
import toolkit from './packs/toolkit.en.json';
import safeshare from './packs/safeshare.en.json';
import unlimited from './packs/unlimited.en.json';
import devtools from './packs/devtools.en.json';
import more from './packs/more.en.json';
import globe from './packs/globe.en.json';
import globePages from './packs/globe.pages.en.json';
import writing from './packs/writing.en.json';
import sequence from './packs/sequence.en.json';
import slides from './packs/slides.en.json';
import regionmap from './packs/regionmap.en.json';
import chartvideo from './packs/chartvideo.en.json';
import photostory from './packs/photostory.en.json';
import tapcaptions from './packs/tapcaptions.en.json';
import audioclip from './packs/audioclip.en.json';
import audiotools from './packs/audiotools.en.json';
import appdemo from './packs/appdemo.en.json';
import speakcaptions from './packs/speakcaptions.en.json';
import qr from './packs/qr.en.json';
import vcard from './packs/vcard.en.json';
import flashcards from './packs/flashcards.en.json';
import privacy from './packs/privacy.en.json';
import shops from './packs/shops.en.json';
import household from './packs/household.en.json';
import sports from './packs/sports.en.json';
import fitness from './packs/fitness.en.json';
import screens from './packs/screens.en.json';
import classroom from './packs/classroom.en.json';
import explainers from './packs/explainers.en.json';
import bizcards from './packs/bizcards.en.json';
import hiring from './packs/hiring.en.json';
import kids from './packs/kids.en.json';
import videocompress from './packs/videocompress.en.json';
import subtitleburn from './packs/subtitleburn.en.json';
import voiceclean from './packs/voiceclean.en.json';
import bgremove from './packs/bgremove.en.json';
import screenrec from './packs/screenrec.en.json';
import whatsappchat from './packs/whatsappchat.en.json';
import teleprompter from './packs/teleprompter.en.json';
import whiteboardrec from './packs/whiteboardrec.en.json';
import beforeafter from './packs/beforeafter.en.json';
import compare from './packs/compare.en.json';
import thennow from './packs/thennow.en.json';
import lecture from './packs/lecture.en.json';
import desk from './packs/desk.en.json';
import bulkcertificates from './packs/bulkcertificates.en.json';
import reportcards from './packs/reportcards.en.json';
import pdftable from './packs/pdftable.en.json';
import omrgrader from './packs/omrgrader.en.json';
import videoblur from './packs/videoblur.en.json';
import reviewsign from './packs/reviewsign.en.json';
import bulkletters from './packs/bulkletters.en.json';
import workbooks from './packs/workbooks.en.json';
import worddocs from './packs/worddocs.en.json';
import invites from './packs/invites.en.json';
import cards from './packs/cards.en.json';
import quick from './packs/quick.en.json';
import catalogue from './packs/catalogue.en.json';
import ppt from './packs/ppt.en.json';
import coreDepth from './depth/core.en.json';
import thinDepth from './depth/thin.en.json';
import indexingDepth from './depth/indexing.en.json';
import optionsDepth from './depth/options.en.json';
import featuresDepth from './depth/features.en.json';

/**
 * The long English text for each tool page: guide steps, FAQs and articles. It is a separate chunk (see
 * contentLoader.ts) because the home page does not need it. Each pack has one file in ./packs holding these three
 * sections keyed by tool id or guide key, so adding a pack never touches the base file.
 * To add a pack: create ./packs/<name>.en.json (and its catalog file, see core.ts), import it here and add it to PACKS.
 */
const PACKS = [careers, students, freelancers, stationery, planners, care, records, secure, qr, vcard, flashcards, quick, privacy, shops, household, sports, fitness, screens, classroom, explainers, bizcards, hiring, kids, teach, clean, sheets, makers, docs, toolkit, safeshare, unlimited, devtools, more, globe, globePages, writing, sequence, slides, regionmap, chartvideo, photostory, tapcaptions, audioclip, audiotools, appdemo, speakcaptions, videocompress, subtitleburn, voiceclean, bgremove, screenrec, whatsappchat, teleprompter, whiteboardrec, beforeafter, compare, thennow, lecture, desk, bulkcertificates, reportcards, pdftable, omrgrader, videoblur, reviewsign, bulkletters, workbooks, worddocs, ppt, invites, catalogue, cards];
type Pack = (typeof PACKS)[number];

type UnionToIntersection<U> = (U extends unknown ? (value: U) => void : never) extends (value: infer I) => void ? I : never;
type Section = 'guideSteps' | 'pageGuides' | 'toolArticles';
type Merged<K extends Section> = (typeof baseContent)[K] & UnionToIntersection<Pack[K]>;

const merge = <K extends Section>(key: K): Merged<K> => Object.assign({}, baseContent[key], ...PACKS.map((pack) => pack[key])) as Merged<K>;

/**
 * Extra content for tools whose page was short: more article sections and FAQs, kept in ./depth so the
 * original text files stay untouched. New sections and questions go before the closing privacy entry.
 */
interface Depth {
  toolArticles: Record<string, { sections: { heading: string; paragraphs: string[] }[] }>;
  pageGuides?: Record<string, { faq: string[][] }>;
}
const DEPTH: Depth[] = [coreDepth, thinDepth, indexingDepth, optionsDepth, featuresDepth];

/** Keeps the closing privacy section or question last, and puts the new material before it. */
const insertBeforeLast = <T,>(existing: T[], extra: T[]): T[] => [...existing.slice(0, -1), ...extra, ...existing.slice(-1)];

const withDepth = (articles: Merged<'toolArticles'>, guides: Merged<'pageGuides'>) => {
  const nextArticles: Record<string, { sections: unknown[] }> = { ...articles };
  const nextGuides: Record<string, { faq: unknown[] }> = { ...guides };
  for (const depth of DEPTH) {
    for (const [id, extra] of Object.entries(depth.toolArticles)) {
      const current = nextArticles[id];
      if (current) nextArticles[id] = { ...current, sections: insertBeforeLast(current.sections, extra.sections) };
    }
    for (const [key, extra] of Object.entries(depth.pageGuides ?? {})) {
      const current = nextGuides[key];
      if (current) nextGuides[key] = { ...current, faq: insertBeforeLast(current.faq, extra.faq) };
    }
  }
  return { articles: nextArticles as Merged<'toolArticles'>, guides: nextGuides as Merged<'pageGuides'> };
};

const deep = withDepth(merge('toolArticles'), merge('pageGuides'));

export const content = {
  guideSteps: merge('guideSteps'),
  pageGuides: deep.guides,
  toolArticles: deep.articles,
};

export type Content = typeof content;
