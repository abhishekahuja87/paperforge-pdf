/**
 * How-to videos of the tools. They are on our YouTube channel and play inside our page, so no video file is kept in this project.
 * One entry here gives the videos to the tile at the top of the tool (VideoTile), search engines their details (structuredData.ts)
 * and shared links their picture (scripts/prerender-shell.mjs).
 * Pictures go in public/videos: <name>-thumb.jpg (1280 x 720), <name>-card.jpg and, with a short film, <name>-quick-card.jpg (the cards 640 x 400,
 * drawn with a few very large words so they can be read at 110px wide).
 */
export interface QuickFilm { title: string; seconds: number; youtubeId: string; /** One short line on its card. */ card: string }

export interface ToolVideo {
  /** File name of the two pictures, without the ending. */
  name: string;
  title: string;
  description: string;
  /** Length of the wide video in seconds. */
  seconds: number;
  /** Length of the phone-size video, when it is clearly shorter. Shown on a phone, where that one plays. */
  shortSeconds?: number;
  /** When it was first published, with the time zone. */
  uploaded: string;
  /** The part of the YouTube address after youtu.be/ . The wide video plays on a computer. Leave it out when there is only a phone-size film. */
  youtubeId?: string;
  /** The phone-size video (a Short). It plays on a phone. */
  youtubeShortId: string;
  /** The 25-second film (a Short), if there is one. It stands beside the how-to video as "Quick look". */
  quick?: QuickFilm;
  /** Another short film for an option of a display tool, by the part of the address after the #. Picture: <name>-<option>-card.jpg. */
  quickFor?: Record<string, QuickFilm>;
  /** One short line on the card of the how-to video. */
  card: string;
}

export const TOOL_VIDEOS: Record<string, ToolVideo> = {
  '/whatsapp-chat-to-pdf': {
    name: 'whatsapp-chat-to-pdf',
    title: 'How to turn a WhatsApp chat into a PDF',
    description: 'Export a WhatsApp chat, drop the file into the page and save a PDF with photos. Find words, hide names, add your own page or make a numbered record. Free, and nothing is uploaded.',
    seconds: 72,
    uploaded: '2026-12-30T12:00:00+05:30',
    youtubeId: 'pEihbI0kijU',
    youtubeShortId: 'LU-KffA9ZqM',
    quick: { title: 'Put a WhatsApp chat on paper in 3 steps', seconds: 30, youtubeId: 'BYdBZvbydW4', card: 'Export the chat, add the file, save the PDF.' },
    card: 'Every step, plus hiding names and finding words.',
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
  '/tv-display-maker': {
    name: 'tv-display-maker',
    title: 'Digital menu board, token display and notice board on any TV',
    description: 'Make a menu board, a token display with voice, a notice board or an office dashboard for your TV. See three ways to get it there: a video on a pen drive, pictures in a slideshow, or a saved copy opened on the laptop joined to the TV. Free, and nothing is uploaded.',
    seconds: 143,
    shortSeconds: 66,
    uploaded: '2027-01-02T01:00:00+05:30',
    youtubeId: '-U7w8O2Od-E',
    youtubeShortId: 'j2Zk9ZJqxEU',
    quick: { title: 'Tea price changed again? Put your menu on the TV', seconds: 28, youtubeId: '8lXFswCBY5g', card: 'Change a price once and the shop TV shows it.' },
    quickFor: {
      token: { title: 'Stop shouting numbers: a token display with voice', seconds: 29, youtubeId: 'BQaSRqC4eaQ', card: 'Press one button; the TV rings and says the number.' },
      office: { title: '4 office TV display ideas', seconds: 31, youtubeId: '3_KxVhhYExU', card: 'Sales numbers, stars of the month, visitors, today.' },
    },
    card: 'Every board, and three ways to get it onto the TV.',
  },
  '/online-scoreboard': {
    name: 'online-scoreboard',
    title: 'Online scoreboard for cricket, badminton, basketball and teams',
    description: 'Score cricket ball by ball, badminton and volleyball by their own rules, basketball and football with a timer, team points for a quiz, and run a player auction. Free, with no sign-up.',
    seconds: 76,
    shortSeconds: 42,
    uploaded: '2027-01-02T16:00:00+05:30',
    youtubeId: 'AwhG-nw9NiU',
    youtubeShortId: 'VfRcPJzKHbA',
    quick: { title: 'Six! But who is keeping the score?', seconds: 25, youtubeId: 'RQ9t5Ozmzzo', card: 'Tap the runs; it counts overs, run rate and target.' },
    card: 'All five scoreboards, from cricket to player auction.',
  },
  '/big-screen-timer': {
    name: 'big-screen-timer',
    title: 'Big screen timer for workouts, yoga, routines and exams',
    description: 'Put a timer on a TV or projector: Tabata and HIIT rounds with sound, yoga and routine steps with pictures, a full workout, and an exam clock with extra time. Free, with no sign-up.',
    seconds: 79,
    shortSeconds: 44,
    uploaded: '2027-01-02T16:00:00+05:30',
    youtubeId: 'VdODSfUyj84',
    youtubeShortId: 'I6NNNHCae3c',
    quick: { title: 'One TV, one day, 5 free timers', seconds: 31, youtubeId: 'o-ajpYXthDE', card: 'Gym at six, an exam later, yoga at eight.' },
    card: 'All four timers, step by step.',
  },
  '/class-and-event-games': {
    name: 'class-and-event-games',
    title: 'Spinner wheel, lucky draw, name picker, quiz and tambola',
    description: 'Eight free games and draws for a class, a party or an event: spinner wheel, lucky draw, name picker, team maker, class quiz, spelling bee, tambola and seating plan. Nothing to install.',
    seconds: 89,
    shortSeconds: 46,
    uploaded: '2027-01-02T16:00:00+05:30',
    youtubeId: 'GdsxEIrkMnE',
    youtubeShortId: 'YgWUGRP_i4s',
    quick: { title: '5 classroom games for a sleepy last period', seconds: 29, youtubeId: 'kWHukInU5Ng', card: 'Wake up a tired class with a wheel, teams and a quiz.' },
    card: 'All eight games, from the wheel to tambola.',
  },
};
