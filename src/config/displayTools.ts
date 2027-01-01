/**
 * The four display tools and the options inside them (1 Jan 2027). Until then every option was a page of its own: 23 short
 * pages that did similar things. Now there are four pages, and an option is the part of the address after the #, for example
 * /tv-display-maker#token. Google reads only the four pages; the old addresses (`from`) are forwarded by redirects.ts.
 * The screens stand in components/tools/display/DisplayHub.tsx. Plain data, also used at build time.
 * To add a display option: one line here, one in DisplayHub.tsx, and its words in locales/packs/display.en.json.
 */
export interface DisplayOption {
  /** The part after the #. Never change it once it is live. */
  id: string;
  /** The page it had before. */
  from: string;
  label: string;
  /** Who uses it, a few words under the label. */
  when: string;
  /** Uses nearly the whole window width (ToolLayout full). */
  full?: boolean;
}
export interface DisplayTool { id: string; question: string; options: DisplayOption[] }

export const DISPLAY_TOOLS: DisplayTool[] = [
  { id: 'tv-display-maker', question: 'What do you want to show on the TV?', options: [
    { id: 'menu', from: '/menu-board-display', label: 'Menu and prices', when: 'Cafe, shop, salon' },
    { id: 'token', from: '/queue-token-display', label: 'Token numbers', when: 'Clinic, bank, counter' },
    { id: 'notice', from: '/notice-board-display', label: 'Notices and news', when: 'School, event, home' },
    { id: 'office', from: '/office-tv-display', label: 'Office numbers', when: 'Agency, builder, team' },
    { id: 'timings', from: '/daily-timings-board', label: 'Timings today', when: 'Temple, hall, event' },
    { id: 'slides', from: '/display-studio', label: 'My own slides', when: 'PowerPoint, PDF, photos' },
  ] },
  { id: 'big-screen-timer', question: 'What do you want to time?', options: [
    { id: 'rounds', from: '/interval-circuit-timer', label: 'Work and rest rounds', when: 'Tabata, boxing, study' },
    { id: 'routine', from: '/step-by-step-routine-display', label: 'Steps with pictures', when: 'Yoga, stretch, cooking' },
    { id: 'workout', from: '/workout-planner', label: 'Full workout', when: 'Gym, home, class' },
    { id: 'exam', from: '/exam-hall-display', label: 'Exam clock', when: 'School, coaching' },
  ] },
  { id: 'class-and-event-games', question: 'What do you want to do?', options: [
    { id: 'wheel', from: '/spinner-wheel-display', label: 'Spin a wheel', when: 'Names, prizes, choices' },
    { id: 'draw', from: '/lucky-draw-display', label: 'Lucky draw', when: 'Tickets and prizes' },
    { id: 'names', from: '/random-name-picker', label: 'Pick names', when: 'One or several' },
    { id: 'teams', from: '/random-team-generator', label: 'Make teams', when: 'Class, sports, office' },
    { id: 'quiz', from: '/classroom-quiz-display', label: 'Class quiz', when: 'Questions and answers' },
    { id: 'spelling', from: '/spelling-bee-display', label: 'Spelling bee', when: 'Words and clues' },
    { id: 'tambola', from: '/tambola-ticket-generator', label: 'Tambola', when: 'Tickets and caller' },
    { id: 'seats', from: '/classroom-seating-plan-display', label: 'Seating plan', when: 'Who sits where' },
  ] },
  { id: 'online-scoreboard', question: 'What do you want to score?', options: [
    { id: 'cricket', from: '/cricket-scorer', label: 'Cricket', when: 'Ball by ball' },
    { id: 'rally', from: '/match-score-keeper', label: 'Badminton, tennis', when: 'Also volleyball, table tennis' },
    { id: 'goals', from: '/quick-scoreboard', label: 'Football, basketball', when: 'Also kabaddi, hockey' },
    { id: 'teams', from: '/team-scoreboard-display', label: 'Teams and houses', when: 'Quiz, sports day' },
    { id: 'auction', from: '/player-auction-board', label: 'Player auction', when: 'Club and society league', full: true },
  ] },
];

export const displayToolOf = (path: string): DisplayTool | undefined => DISPLAY_TOOLS.find((tool) => tool.id === path.replace(/^\/+|\/+$/g, ''));

/** The option an address opens: the part after the #, or the first option. */
export const displayOptionOf = (tool: DisplayTool, hash: string): DisplayOption => tool.options.find((option) => `#${option.id}` === hash) ?? tool.options[0]!;

/** Old page -> the option that replaced it. */
export const DISPLAY_REDIRECTS: Record<string, string> = Object.fromEntries(DISPLAY_TOOLS.flatMap((tool) => tool.options.map((option) => [option.from, `/${tool.id}#${option.id}`])));
