/**
 * Which pages Google may show. A page that is NOT listed here still works for visitors and stays linked on the
 * website, but it carries a noindex tag and is left out of the sitemap.
 *
 * Owner's rule (29 Dec 2026): a tool is open to Google only when the rivals were looked at and
 *   - paid: rivals charge, need an account, add a mark or stop at a small limit, and ours does not; or
 *   - rare: we found no online tool that does the same job; or
 *   - better: ours is clearly a step or more better, and we can say in one line how; or
 *   - shown: Google already shows it on the first page to many people (100 views or more), and the owner agreed; or
 *   - next: it is one of the next tools on the improvement list (research/PLAN.md).
 * A few views in Search Console are never a reason. Google, AI or the phone answering it is a reason to stay out.
 *
 * To open a page: add one line here with the reason and the month the rivals were checked, open its topic page below
 * if it is the first tool of that topic, and after the deploy ask Google to index it (Search Console, URL Inspection).
 * Look through the hidden pages again when a tool is finished and with every new Search Console export.
 * Never block a hidden page in robots.txt: Google must be able to read the page to see the tag.
 * `scripts/prerender-shell.mjs` writes the tags and the sitemap from this list and stops the build when it is wrong.
 */
export type OpenReason = 'paid' | 'rare' | 'better' | 'shown' | 'next';

export const OPEN_TOOLS: Record<string, OpenReason> = {
  // The improvement list
  '/whatsapp-chat-to-pdf': 'better', // Dec 2026: rivals charge from $7; finished
  '/omr-scanner-and-grader': 'next', // Dec 2026: rivals cap sheets, charge or need an account; the free phone app has no free web scanning
  '/make-pdf-fillable': 'next', // Dec 2026: two strong free rivals, needs its extra
  '/whatsapp-status-video-splitter': 'next', // Dec 2026: few web tools set length and size for every part
  '/pdf-booklet-maker': 'next', // Dec 2026: four free rivals, needs its extra

  // Already on Google's first page (owner agreed, Dec 2026)
  '/revision-planner-printable': 'shown', // 215 views at position 8 in three months

  // The four display tools (Jan 2027). They took in 23 pages, 9 of them open before; see displayTools.ts
  '/tv-display-maker': 'paid', // Databox and Rise Vision need an account, Yodeck gives 1 screen free with one; a token machine is bought. Ours: none of that, and a pen drive video
  '/big-screen-timer': 'better', // Plain timers are free elsewhere (online-stopwatch). Ours joins rounds, 339 moves with pictures, a gym TV plan and an exam clock with rules
  '/class-and-event-games': 'better', // Wheels are free elsewhere (Wheel of Names: wheel only). Ours has eight games for one class or event; no single site with all of them was found
  '/online-scoreboard': 'paid', // PlayBid from ₹300, CricSmart from ₹999 for auctions. ScoreCounter is free, for team scores with a timer and fouls

  // Paid, marked or limited elsewhere (Dec 2026)
  '/bulk-certificate-maker': 'paid', // 5 marked samples until you give work details, or a plan
  '/bulk-qr-code-generator': 'paid', // 50 a month free, or a trial; ours 500 at a time
  '/question-paper-template-printable': 'paid', // one free paper, or paid export
  '/tournament-fixtures-maker': 'paid', // first tournament free, or 25 teams free
  '/lecture-video-to-notes-pdf': 'paid', // 5 slides free, 200 MB, or an account and an upload
  '/audio-clip-video-maker': 'paid', // Headliner 1 clean video a month, Wavve from $10
  '/speak-to-captions-video-maker': 'paid', // 1 hour a month with a mark, or 4 minutes
  '/product-comparison-video-maker': 'paid', // mark on free exports, or an account
  '/region-map-video-maker': 'paid', // no mark only on the Pro plan
  '/app-demo-video-maker': 'paid', // free with a mark, $24 a month without
  '/blur-faces-or-plates-in-video': 'paid', // number plates only on upload sites with plans

  // Rare: no online tool found that does the same job (Dec 2026)
  '/sequence-diagram-video-maker': 'rare',
  '/whiteboard-lesson-recorder': 'rare',
  '/upload-file-checker': 'rare',
  '/lock-a-file-with-password': 'rare',
  '/kids-money-shop': 'rare',
  '/shadow-explorer-for-kids': 'rare',
  '/wedding-shagun-register-printable': 'rare',
  '/milk-maid-attendance-calendar-printable': 'rare',
  '/kitty-party-tracker-printable': 'rare',
  '/udhaar-credit-ledger-printable': 'rare',
  '/society-maintenance-collection-register-printable': 'rare',
  '/parking-slot-allotment-register-printable': 'rare',
  '/society-complaint-register-printable': 'rare',
  '/key-register-printable': 'rare',
  '/sports-court-size-guide': 'rare',
  '/kho-kho-court-size': 'rare',
  '/kabaddi-court-size': 'rare',
};

/** Topic pages with at least one open tool. The build stops when this does not match OPEN_TOOLS. */
export const OPEN_TOPICS: string[] = [
  '/pdf-tools', '/student-and-writing-tools', '/audio-and-video-tools', '/sports-and-fitness-tools',
  '/display-and-presentation-tools', '/printables-and-templates', '/qr-and-sharing-tools',
  '/jobs-and-business-tools', '/kids-learning-tools',
];

/** Pages every website needs, so people and Google can trust it. */
export const OPEN_SITE_PAGES = [
  '/', '/about', '/editorial-policy', '/why-trust-us', '/free-no-limits', '/offline-website-version',
  '/whats-new', '/contact', '/privacy', '/terms',
];

const OPEN = new Set([...Object.keys(OPEN_TOOLS), ...OPEN_TOPICS, ...OPEN_SITE_PAGES]);

/** True when Google may show this address. */
export function isOpenToGoogle(path: string): boolean {
  return OPEN.has(path === '/' ? path : path.replace(/\/+$/, ''));
}
