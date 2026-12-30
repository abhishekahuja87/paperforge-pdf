/**
 * Where the court and ground sizes come from. Kept apart from courtData.ts so a page can name the sources without
 * loading the drawings. Open every link again before changing CHECKED_DATE: rule books move, and in December 2026
 * seven of the sixteen links no longer opened. `node scripts/check-sources.mjs` tries them all.
 */
export const CHECKED_DATE = '2026-12-30';

export interface Source {
  name: string;
  /** Left out when the document can no longer be opened anywhere we may link to; the name then says so. */
  url?: string;
  /** What we took from it, in a few words. */
  use: string;
}

export const SOURCES: Record<string, Source> = {
  bwfLaws: { name: 'BWF Laws of Badminton, version 2.1 (in force 29 May 2023)', url: 'https://cob.org/wp-content/uploads/Section-4.1-Laws-of-Badminton-29-May-2023-V2.1.pdf', use: 'Net height, posts and line width' },
  waBadminton: { name: 'Western Australia Sports Dimensions Guide: Badminton', url: 'https://www.cits.wa.gov.au/sport-and-recreation/sports-dimensions-guide/badminton', use: 'Court length and width' },
  bwfFacilities: { name: 'BWF Specifications for International Standard Facilities (14 October 2019, v1.1)', url: 'https://www.badmintonpanam.org/wp-content/uploads/2023/01/3.3.4-Specs-for-Int_l-Standard-Facilities-14-October-2019-V1.1.pdf', use: 'Clear space and hall height' },
  itf: { name: 'ITF Rules of Tennis 2026 (Rule 1 and the space around the court)', url: 'https://www.itftennis.com/media/7221/2026-rules-of-tennis-english.pdf', use: 'Court size and space around it' },
  pickleball: { name: 'Pickleball court dimensions and setup guide (pickleball.com, USA Pickleball sizes)', url: 'https://pickleball.com/docs/en/article/pickleball-court-dimensions-and-setup-complete-guide', use: 'Court, net and playing area' },
  fiba: { name: 'FIBA Official Basketball Rules 2026, Article 2 (v1.1)', url: 'https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2026-v1-1.pdf', use: 'Court size and markings' },
  waBasketball: { name: 'Western Australia Sports Dimensions Guide: Basketball', url: 'https://www.cits.wa.gov.au/sport-and-recreation/sports-dimensions-guide/basketball', use: '3x3 court and clear space' },
  waVolleyball: { name: 'Western Australia Sports Dimensions Guide: Volleyball', url: 'https://www.cits.wa.gov.au/sport-and-recreation/sports-dimensions-guide/volleyball', use: 'Indoor and beach court, net and free zone' },
  ifab: { name: 'IFAB Laws of the Game 2025/26, Law 1 The Field of Play (published by The FA)', url: 'https://www.thefa.com/-/media/files/thefaportal/governance-docs/laws-of-the-game/2025-26/law-1---the-field-of-play.ashx', use: 'Pitch limits, goals and markings' },
  cricketField: { name: 'Cricket field (Wikipedia), citing ICC playing conditions for boundaries', url: 'https://en.wikipedia.org/wiki/Cricket_field', use: 'Boundary distances' },
  cricketPitch: { name: 'Cricket pitch (Wikipedia)', url: 'https://en.wikipedia.org/wiki/Cricket_pitch', use: 'Pitch length and width' },
  fih: { name: 'Field hockey pitch (Wikipedia), summarising the FIH Rules of Hockey', url: 'https://en.wikipedia.org/wiki/Field_hockey_pitch', use: 'Pitch, goals and circles' },
  olympicsKabaddi: { name: 'Olympics.com: Kabaddi rules, how to play', url: 'https://www.olympics.com/en/news/kabaddi-rules-regulations-how-to-play', use: 'Men and women court size, bonus line and lobbies' },
  wikiKabaddi: { name: 'Kabaddi (Wikipedia), citing the federation rules', url: 'https://en.wikipedia.org/wiki/Kabaddi', use: 'Baulk line for men and for women' },
  ikf: { name: 'International Kabaddi Federation Rules v2.1.0, read in November 2026 (the federation has since taken the file off its website)', use: 'Sub-junior court and the ground around the court' },
  olympicsKhoKho: { name: 'Olympics.com: Kho kho history, rules and how to play', url: 'https://www.olympics.com/en/news/kho-kho-history-rules-how-to-play', use: 'Ground, free zones, lanes and poles' },
  wikiKhoKho: { name: 'Kho kho (Wikipedia), citing the federation rules', url: 'https://en.wikipedia.org/wiki/Kho_kho', use: 'Distance between the lanes and from the poles' },
  wikiPitch: { name: 'Pitch, sports field (Wikipedia): table of sizes', url: 'https://en.wikipedia.org/wiki/Pitch_(sports_field)', use: 'Total area with space around the ground' },
  ttLaws: { name: 'Laws of Table Tennis 2026-27 (Table Tennis England)', url: 'https://www.tabletennisengland.co.uk/content/uploads/2026/07/Laws-of-Table-Tennis-2026-27.pdf', use: 'Table and net' },
  ittfSpace: { name: 'ITTF regulations for the playing space, Statutes chapter 3 (2026, HKTTA)', url: 'https://www.hktta.org.hk/referee/application/2026_Statutes_Chapter3.pdf', use: 'Playing space' },
  waSquash: { name: 'Western Australia Sports Dimensions Guide: Squash', url: 'https://www.cits.wa.gov.au/sport-and-recreation/sports-dimensions-guide/squash', use: 'Court, walls and clear height' },
  squashTin: { name: 'Squash court (singles) measurements, dimensions.com', url: 'https://www.dimensions.com/element/squash-court-singles', use: 'Height of the tin' },
};

/** The sources of each sport, for the box under its page. The build stops when this misses one that courtData.ts uses. */
export const SPORT_SOURCES: Record<string, string[]> = {
  badminton: ['bwfLaws', 'waBadminton', 'bwfFacilities'],
  tennis: ['itf'],
  pickleball: ['pickleball'],
  basketball: ['fiba', 'waBasketball'],
  volleyball: ['waVolleyball'],
  football: ['ifab'],
  cricket: ['cricketPitch', 'cricketField'],
  hockey: ['fih'],
  kabaddi: ['olympicsKabaddi', 'wikiKabaddi', 'ikf'],
  khoKho: ['olympicsKhoKho', 'wikiKhoKho', 'wikiPitch'],
  tableTennis: ['ttLaws', 'ittfSpace'],
  squash: ['waSquash', 'squashTin'],
};
