/**
 * How-to videos shown on tool pages. The files are in public/videos: <name>-wide.mp4, <name>-tall.mp4, <name>.jpg (the small
 * picture on the page), <name>-thumb.jpg (1280 x 720, for search engines and shared links), <name>-wide.vtt and <name>-tall.vtt (captions).
 */
export interface ToolVideo {
  /** File name in /videos, without the ending. */
  name: string;
  title: string;
  description: string;
  /** Length of the wide video in seconds. */
  seconds: number;
  /** When it was first published, with the time zone. */
  uploaded: string;
  /** The part of the YouTube address after watch?v= . Set it once the video is on our channel: the page then shows Watch on YouTube. */
  youtubeId?: string;
  /** The same for the phone-size video (a Short). A phone gets this link. */
  youtubeShortId?: string;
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
};
