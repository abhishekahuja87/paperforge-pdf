/**
 * When a tool page was last checked, and where the facts on it come from. Shown under the tool (PageCredits), written
 * into the ready-made HTML and given to Google (structuredData.ts). Every page open to Google needs an entry
 * (scripts/check-hub-coverage.mjs).
 *
 * Rules: name a source only after opening it and finding the fact in it. Never link a page you could not read. Change
 * `checked` only after opening the tool and every link again (`node scripts/check-sources.mjs`). A page that uses no
 * facts from outside has no `sources`; do not invent one.
 */
import { COURT_PAGES } from './courtPages';
import { CHECKED_DATE, SOURCES, SPORT_SOURCES, type Source } from '../lib/sports/courtSources';

export interface ToolCheck {
  /** ISO date the page was last opened, tried and compared with its sources. */
  checked: string;
  sources?: Source[];
}

const whatsappExport: Source = { name: 'WhatsApp Help Center: How to export your chat history', url: 'https://faq.whatsapp.com/1180414079177245/?cms_platform=android', use: 'How to export a chat, and what the export leaves out' };
const youtubeRatio: Source = { name: 'YouTube Help: Video resolution and aspect ratios', url: 'https://support.google.com/youtube/answer/6375112?hl=en', use: 'The 16:9 shape and the 1080p and 4K sizes' };
const youtubeShorts: Source = { name: 'YouTube Help: Three-minute YouTube Shorts', url: 'https://support.google.com/youtube/answer/15424877?hl=en', use: 'Upright and square videos up to 3 minutes count as Shorts' };

const lgUsb: Source = { name: 'LG Support: Supported video codecs for connected USB devices', url: 'https://www.lg.com/us/support/help-library/lg-tv-supported-video-codecs-for-connected-usb-devices-CT10000030-20153095976198', use: 'TVs that play MP4 video with H.264 from a USB drive' };
const samsungUsb: Source = { name: 'Samsung Support: Play media files from USB devices', url: 'https://www.samsung.com/nz/support/tv-audio-video/play-usb-on-tv', use: 'Which USB drive formats a TV reads, and no USB hub' };

const DAY = '2026-12-30';
const own: ToolCheck = { checked: DAY };

const CHECKS: Record<string, ToolCheck> = {
  '/whatsapp-chat-to-pdf': { checked: DAY, sources: [
    whatsappExport,
    { name: 'SCC Times: Supreme Court on section 63(4) of the Bharatiya Sakshya Adhiniyam (8 July 2026)', url: 'https://www.scconline.com/blog/post/2026/07/08/sc-upholds-admissibility-of-electronic-evidence-under-section-63-4-bsa/', use: 'The court certificate and its hash value' },
    { name: 'Taxmann: Section 63 BSA certificate, Part A and Part B', url: 'https://www.taxmann.com/post/blog/section-63-bsa-certificate', use: 'What the certificate asks for' },
  ] },
  '/omr-scanner-and-grader': { checked: DAY, sources: [
    { name: 'Medical Dialogues: NEET 2026 exam pattern', url: 'https://medicaldialogues.in/amp/news/education/medical-admissions/neet-2026-on-may-3-check-exam-pattern-for-mbbs-entrance-test-165456', use: 'The number of questions in NEET 2026' },
  ] },
  '/make-pdf-fillable': { checked: DAY, sources: [
    { name: 'Adobe Acrobat Help: Create PDF forms', url: 'https://helpx.adobe.com/acrobat/desktop/work-with-pdf-forms/create-forms/create.html', use: 'What a fillable PDF form is' },
  ] },
  '/whatsapp-status-video-splitter': { checked: DAY, sources: [
    { name: 'WhatsApp Help Center: Can’t send longer videos', url: 'https://faq.whatsapp.com/823886715479103/', use: 'Status videos up to 90 seconds, and the size limits for a video you send' },
  ] },
  '/pdf-booklet-maker': { checked: DAY, sources: [
    { name: 'Adobe Acrobat Help: Print booklets', url: 'https://helpx.adobe.com/acrobat/desktop/print-documents/booklets-posters-banners/print-booklets.html', use: 'Page order and the Booklet option in Acrobat' },
  ] },
  '/revision-planner-printable': { checked: DAY, sources: [
    { name: 'Dunlosky and others (2013), Improving Students’ Learning With Effective Learning Techniques', url: 'https://scholars.duke.edu/publication/954654', use: 'Spreading revision over time works better than one long session' },
  ] },
  '/bulk-qr-code-generator': { checked: DAY, sources: [
    { name: 'DENSO WAVE (the inventor of the QR code): the margin a code needs', url: 'https://www.qrcode.com/en/howto/code.html', use: 'The blank space to keep around a printed code' },
  ] },
  '/tournament-fixtures-maker': { checked: DAY, sources: [
    { name: 'Round-robin tournament (Wikipedia): the circle method', url: 'https://en.wikipedia.org/wiki/Round-robin_tournament', use: 'The method that pairs every team with every other' },
  ] },
  '/audio-clip-video-maker': { checked: DAY, sources: [
    { name: 'YouTube Help: Supported file formats', url: 'https://support.google.com/youtube/troubleshooter/2888402?hl=en', use: 'YouTube does not take audio files on their own' },
    youtubeRatio, youtubeShorts,
  ] },
  '/speak-to-captions-video-maker': { checked: DAY, sources: [
    { name: 'MDN Web Docs: SpeechRecognition', url: 'https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition', use: 'Some browsers send the voice to a web service to turn it into words' },
  ] },
  '/region-map-video-maker': { checked: DAY, sources: [youtubeRatio, youtubeShorts] },
  '/sequence-diagram-video-maker': { checked: DAY, sources: [youtubeRatio, youtubeShorts] },
  '/app-demo-video-maker': { checked: DAY, sources: [youtubeRatio, youtubeShorts] },
  '/whiteboard-lesson-recorder': { checked: DAY, sources: [
    { name: 'MDN Web Docs: getDisplayMedia, browser support', url: 'https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getDisplayMedia', use: 'Which phone browsers can record the screen' },
  ] },
  '/lock-a-file-with-password': { checked: DAY, sources: [
    { name: 'OWASP Password Storage Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html', use: 'Asks for at least 600,000 rounds of PBKDF2-SHA-256; this tool uses 1,200,000' },
    { name: 'NIST SP 800-38D, Galois/Counter Mode (GCM)', url: 'https://csrc.nist.gov/pubs/sp/800/38/d/final', use: 'The AES-GCM lock itself' },
  ] },
  '/shadow-explorer-for-kids': { checked: DAY, sources: [
    { name: 'UCAR Center for Science Education: Sunshine and Shadows', url: 'https://scied.ucar.edu/activity/sunshine-shadows', use: 'High sun, short shadow; low sun, long shadow' },
  ] },
  '/kitty-party-tracker-printable': { checked: DAY, sources: [
    { name: 'Reserve Bank of India: FAQ on NBFCs (question 27, chit funds)', url: 'https://www.rbi.org.in/Scripts/FAQView.aspx?Id=92', use: 'What counts as a chit fund, which has its own law' },
  ] },
  '/sports-court-size-guide': { checked: CHECKED_DATE, sources: Object.values(SOURCES) },
  '/tv-display-maker': { checked: '2027-01-01', sources: [lgUsb, samsungUsb,
    { name: 'Wikipedia: Vegetarian and vegan symbolism', url: 'https://en.wikipedia.org/wiki/Vegetarian_and_vegan_symbolism', use: 'The green dot and brown triangle marks on food in India' },
    { name: 'Press Information Bureau, Government of India: Regulation for Online Legal Services (9 August 2024)', url: 'https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=2043470', use: 'Rule 36: an advocate in India may not advertise or solicit work' },
  ] },
  '/class-and-event-games': { checked: '2027-01-01', sources: [
    { name: 'Bingo, British version (Wikipedia): strips of six tickets', url: 'https://en.wikipedia.org/wiki/Bingo_(British_version)', use: 'Six tambola tickets together hold every number from 1 to 90' },
  ] },
  '/big-screen-timer': { checked: '2027-01-01', sources: [] }, '/online-scoreboard': { checked: '2027-01-01', sources: [] },
  // Pages that use no rule, limit or figure from outside.
  '/bulk-certificate-maker': own, '/question-paper-template-printable': own, '/lecture-video-to-notes-pdf': own,
  '/product-comparison-video-maker': own, '/blur-faces-or-plates-in-video': own, '/upload-file-checker': own,
  '/kids-money-shop': own,
  '/wedding-shagun-register-printable': own, '/milk-maid-attendance-calendar-printable': own, '/udhaar-credit-ledger-printable': own,
  '/society-maintenance-collection-register-printable': own, '/parking-slot-allotment-register-printable': own,
  '/society-complaint-register-printable': own, '/key-register-printable': own,
};
for (const page of COURT_PAGES) CHECKS[page.path] = { checked: CHECKED_DATE, sources: SPORT_SOURCES[page.sportId].map((id) => SOURCES[id]) };

export const TOOL_CHECKS: Readonly<Record<string, ToolCheck>> = CHECKS;

/** 2026-12-30 as "30 December 2026". */
export const longDate = (iso: string): string => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
