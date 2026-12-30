/**
 * How-to videos of the tools. They are on our YouTube channel and play inside our page, so no video file is kept in this project.
 * One entry here is all a tool needs: the start screen shows the video first in "What you will get" (StartGuide), search engines
 * get its details (structuredData.ts) and shared links get its picture (scripts/prerender-shell.mjs).
 * Two pictures go in public/videos: <name>.jpg (page shape, 420 x 594) and <name>-thumb.jpg (1280 x 720).
 */
export interface ToolVideo {
  /** File name of the two pictures, without the ending. */
  name: string;
  title: string;
  description: string;
  /** Length of the wide video in seconds. */
  seconds: number;
  /** When it was first published, with the time zone. */
  uploaded: string;
  /** The part of the YouTube address after youtu.be/ . The wide video plays on a computer. */
  youtubeId: string;
  /** The phone-size video (a Short). It plays on a phone. */
  youtubeShortId: string;
  /** The 25-second film (a Short), if there is one. It stands beside the how-to video as "Quick look" and needs its own picture, <name>-quick.jpg (420 x 594). */
  quick?: { title: string; seconds: number; youtubeId: string; /** As `card`, with the picture <name>-quick-card.jpg. */ card?: string };
  /** For a tool with two jobs (JobSwitch): the short line on the video card. It needs its own simple picture, <name>-card.jpg (640 x 400), drawn large enough to read at 160px wide. */
  card?: string;
}

export const TOOL_VIDEOS: Record<string, ToolVideo> = {
  '/whatsapp-chat-to-pdf': {
    name: 'whatsapp-chat-to-pdf',
    title: 'How to turn a WhatsApp chat into a PDF',
    description: 'Export a WhatsApp chat, drop the file into the page and save a PDF with photos. Find words, hide names, add your own page or make a numbered record. Free, and nothing is uploaded.',
    seconds: 57,
    uploaded: '2026-12-29T12:00:00+05:30',
    youtubeId: 'Oin-m8G483c',
    youtubeShortId: 'cElU96TX1Ag',
  },
  '/omr-scanner-and-grader': {
    name: 'omr-scanner-and-grader',
    title: 'How to print and mark OMR answer sheets',
    description: 'Print your own OMR sheets, add photos or one scanned PDF of the filled ones, type the answer key and save names, marks and ranks in Excel. Free, and nothing is uploaded.',
    seconds: 87,
    uploaded: '2026-12-30T12:00:00+05:30',
    youtubeId: 'zJkTHBzwZpU',
    youtubeShortId: 'Aq9BNwboDIw',
    quick: { title: 'Mark OMR sheets with your phone', seconds: 26, youtubeId: 'hntscO2WieU', card: 'Take photos of the sheets, get the marks.' },
    card: 'Print the sheets, add photos, save the marks in Excel.',
  },
};
