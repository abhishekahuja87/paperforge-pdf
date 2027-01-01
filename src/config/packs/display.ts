import display from '../../locales/packs/display.catalog.en.json';
import { definePackTool, type PackTool } from './types';

/** The four display tools. Their options (menu, token, quiz, cricket...) are listed in config/displayTools.ts; the screens stand in components/tools/display. */
export const DISPLAY_TOOLS_PACK: PackTool[] = [
  definePackTool({
    id: 'tv-display-maker', kind: 'displayTv', guideKey: 'displayTv', category: 'display', icon: 'presentation', tier: 'popular',
    keywords: ['tv display', 'digital menu board', 'token display system with voice', 'digital notice board', 'office tv display', 'timings board', 'digital signage free', 'menu on tv using usb', 'price list on tv', 'queue number display', 'clinic token system', 'now serving display', 'company dashboard on tv', 'client logo wall', 'welcome screen', 'temple timings board', 'present powerpoint without powerpoint', 'slideshow for tv', 'menu video for pen drive', 'reception display screen'],
  }, display.toolCatalog),
  definePackTool({
    id: 'big-screen-timer', kind: 'displayTimer', guideKey: 'displayTimer', category: 'display', icon: 'clock', tier: 'popular',
    keywords: ['big screen timer', 'interval timer', 'tabata timer', 'hiit timer', 'boxing round timer', 'gym timer for tv', 'exam hall clock', 'exam timer for classroom', 'yoga sequence timer', 'routine timer with pictures', 'workout planner', 'gym workout display', 'station rotation timer', 'invigilator clock', 'study sprint timer', 'daily workout plan'],
  }, display.toolCatalog),
  definePackTool({
    id: 'class-and-event-games', kind: 'displayGames', guideKey: 'displayGames', category: 'display', icon: 'rotate', tier: 'popular',
    keywords: ['spinner wheel', 'wheel of names', 'lucky draw', 'raffle draw online', 'random name picker', 'random team generator', 'classroom quiz', 'mcq quiz on projector', 'spelling bee', 'tambola ticket generator', 'housie tickets printable', 'tambola number caller', 'classroom seating plan', 'seating chart maker', 'group maker for class', 'party games', 'classroom games'],
  }, display.toolCatalog),
  definePackTool({
    id: 'online-scoreboard', kind: 'displayScores', guideKey: 'displayScores', category: 'display', icon: 'hash', tier: 'popular',
    keywords: ['online scoreboard', 'cricket scorer', 'ball by ball cricket score', 'badminton score counter', 'tennis score counter', 'volleyball scoreboard', 'table tennis scoreboard', 'basketball scoreboard', 'football scoreboard', 'kabaddi scoreboard', 'team scoreboard', 'house points', 'quiz scoreboard', 'player auction', 'cricket auction software', 'pickleball score keeper'],
  }, display.toolCatalog),
];
