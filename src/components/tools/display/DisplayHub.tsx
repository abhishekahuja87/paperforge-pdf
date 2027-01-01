import React, { lazy, Suspense, useDeferredValue, useEffect, type ComponentType, type LazyExoticComponent } from 'react';
import { Award, BarChart3, CalendarClock, Clock3, Dices, Dumbbell, Gavel, Grid3x3, Hash, LayoutGrid, ListOrdered, Medal, Megaphone, MessageCircleQuestion, Presentation, SpellCheck, Ticket, Timer, Trophy, UserCheck, Users, UtensilsCrossed, Volleyball, type LucideIcon } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { displayOptionOf, displayToolOf } from '../../../config/displayTools';
import { PrivateFields } from '../../../lib/shareState';
import { VideoTile } from '../../common/HowToVideo';
import { JobSwitch } from '../../common/JobSwitch';

type Load = () => Promise<{ default: ComponentType }>;
interface Part { icon: LucideIcon; load: Load; Screen: LazyExoticComponent<ComponentType> }
const part = (icon: LucideIcon, load: Load): Part => ({ icon, load, Screen: lazy(load) });

/** The screen of every option in config/displayTools.ts, by the id of the tool and the id of the option. */
const PARTS: Record<string, Record<string, Part>> = {
  'tv-display-maker': {
    menu: part(UtensilsCrossed, () => import('../screens/MenuBoard')),
    token: part(Hash, () => import('../screens/QueueToken')),
    notice: part(Megaphone, () => import('../screens/NoticeBoard')),
    office: part(BarChart3, () => import('../screens/OfficeBoard')),
    timings: part(CalendarClock, () => import('../screens/TimingsBoard')),
    slides: part(Presentation, () => import('../DisplayStudio').then((file) => ({ default: file.DisplayStudio }))),
  },
  'big-screen-timer': {
    rounds: part(Timer, () => import('../screens/IntervalTimer')),
    routine: part(ListOrdered, () => import('../screens/RoutineDisplay')),
    workout: part(Dumbbell, () => import('../fitness/WorkoutPlanner')),
    exam: part(Clock3, () => import('../screens/ExamHall')),
  },
  'class-and-event-games': {
    wheel: part(Dices, () => import('../screens/SpinnerWheel')),
    draw: part(Award, () => import('../screens/LuckyDraw')),
    names: part(UserCheck, () => import('../toolkit/RandomPicker')),
    teams: part(Users, () => import('../toolkit/TeamMaker')),
    quiz: part(MessageCircleQuestion, () => import('../classroom/QuizMaker')),
    spelling: part(SpellCheck, () => import('../screens/SpellingBee')),
    tambola: part(Ticket, () => import('../kids/tambola/TambolaTool')),
    seats: part(Grid3x3, () => import('../screens/SeatingPlan')),
  },
  'online-scoreboard': {
    cricket: part(Medal, () => import('../sports/CricketScorer')),
    rally: part(Volleyball, () => import('../sports/MatchScoreKeeper')),
    goals: part(Trophy, () => import('../sports/QuickScoreboard')),
    teams: part(LayoutGrid, () => import('../screens/Scoreboard')),
    auction: part(Gavel, () => import('../auction/AuctionBoard')),
  },
};

/**
 * One of the four display tools: its videos (config/toolVideos.ts), the question with a card for each option, and below it the screen of the option in the
 * address. Each option keeps what it saved under its own key, so switching loses nothing. The fields inside are private
 * (PrivateFields), because several options share one address and must not fill in each other's choices.
 */
export const DisplayHub: React.FC = () => {
  const { pathname, hash } = useLocation(), tool = displayToolOf(pathname)!, now = displayOptionOf(tool, hash).id, parts = PARTS[tool.id]!;
  // The option on the screen stays until the next one has loaded, so nothing jumps.
  const shown = useDeferredValue(now), Screen = (parts[shown] ?? parts[now]!).Screen;
  // The other options are fetched one after the other a little later, so they also open when the internet is off.
  useEffect(() => {
    let stop = false;
    const timer = window.setTimeout(() => { void (async () => { for (const { load } of Object.values(parts)) { if (stop) return; await load().catch(() => undefined); } })(); }, 3000);
    return () => { stop = true; window.clearTimeout(timer); };
  }, [parts]);
  return (
    <>
      <div className="mb-2.5 empty:hidden"><VideoTile /></div>
      <div className="mb-2.5"><JobSwitch question={tool.question} value={now} openNow="Open now" openThis="Tap to open" jobs={tool.options.map(({ id, label, when }, at) => ({ id, label, when, hint: when, icon: parts[id]!.icon, to: `/${tool.id}${at ? `#${id}` : ''}` }))} /></div>
      <PrivateFields><Suspense fallback={<div className="min-h-[60vh]" role="status"><span className="sr-only">Loading…</span></div>}><Screen key={shown} /></Suspense></PrivateFields>
    </>
  );
};

export default DisplayHub;
