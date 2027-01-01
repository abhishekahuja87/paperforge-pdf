import { bool, isRecord, num, oneOf, str } from '../screens/read';
import { lookById, lookForTheme } from './looks';
import type { SizeStep, TokenScene } from './paint';

/** The queue token board: counters, calls, who is waiting. No screen code here. */
export interface Counter { id: string; name: string; prefix: string; current: number; back: number[] }
export interface Missed { id: string; counter: string; value: number }
export type Chime = 'bell' | 'ding' | 'none';
export interface TokenBoard {
  heading: string; counters: Counter[];
  /** One queue for all counters (a bank), or own numbers for each counter (doctors). */
  shared: boolean; width: number;
  /** The last number handed out; 0 when nobody counts them. */
  given: number; minutes: number;
  missed: Missed[]; lastCall: string; calls: number;
  look: string; text: SizeStep; logo: string; ticker: string; clock: boolean; next: boolean;
  chime: Chime; voice: boolean; langs: string[]; phrases: Record<string, string>; digits: boolean; repeat: number;
}
export const MAX_COUNTERS = 8;
const counter = (name: string, prefix = '', id = name): Counter => ({ id, name, prefix, current: 0, back: [] });

export interface TokenStarter { id: string; label: string; hint: string; heading: string; look: string; shared: boolean; counters: Array<[string, string?]>; minutes: number; ticker: string }
export const TOKEN_STARTERS: TokenStarter[] = [
  { id: 'clinic', label: 'Clinic, one doctor', hint: 'One doctor, one queue, the number as large as possible.', heading: 'City Care Clinic', look: 'clinic', shared: false, counters: [['Doctor’s room']], minutes: 10, ticker: 'Please keep your phone on silent' },
  { id: 'hospital', label: 'Hospital OPD', hint: 'Each doctor has own numbers with a letter: A 12, B 7, C 21.', heading: 'OPD', look: 'splitblue', shared: false, counters: [['Dr. Mehta', 'A'], ['Dr. Rao', 'B'], ['Dr. Khan', 'C']], minutes: 8, ticker: 'Please keep your file and reports ready' },
  { id: 'bank', label: 'Bank or office', hint: 'One queue, four counters. The next number goes to whichever counter is free.', heading: 'Welcome', look: 'office', shared: true, counters: [['Counter 1'], ['Counter 2'], ['Counter 3'], ['Counter 4']], minutes: 5, ticker: '' },
  { id: 'food', label: 'Food pick-up', hint: 'Shows the order that is ready.', heading: 'Your order is ready', look: 'chalk', shared: true, counters: [['Pick-up counter']], minutes: 4, ticker: 'Please show your bill at the counter' },
  { id: 'lab', label: 'Blood test and pharmacy', hint: 'Test, reports and medicine side by side.', heading: 'Diagnostic Centre', look: 'mintawning', shared: false, counters: [['Blood test', 'T'], ['Reports', 'R'], ['Medicine', 'M']], minutes: 6, ticker: '' },
  { id: 'school', label: 'School or admission', hint: 'Fees, admission and enquiry desks.', heading: 'School Office', look: 'notebook', shared: false, counters: [['Admission', 'A'], ['Fees', 'F'], ['Enquiry', 'E']], minutes: 7, ticker: '' },
  { id: 'salon', label: 'Salon', hint: 'One number for the next free chair.', heading: 'Glow Salon', look: 'blushgold', shared: true, counters: [['Next chair']], minutes: 25, ticker: '' },
  { id: 'service', label: 'Service centre', hint: 'Phone, laptop or vehicle service desks with one queue.', heading: 'Service Centre', look: 'midnight', shared: true, counters: [['Desk 1'], ['Desk 2']], minutes: 12, ticker: '' },
  { id: 'temple', label: 'Temple or prasad', hint: 'A garland design with one large number.', heading: 'Darshan Token', look: 'toran', shared: true, counters: [['Now going in']], minutes: 1, ticker: '' },
  { id: 'camp', label: 'Health camp', hint: 'Registration, doctor and medicine in one line.', heading: 'Free Health Camp', look: 'fresh', shared: false, counters: [['Registration', 'R'], ['Doctor', 'D'], ['Medicine', 'M']], minutes: 5, ticker: '' },
];

export const fromStarter = (starter: TokenStarter, keep?: TokenBoard): TokenBoard => ({
  given: 0, missed: [], lastCall: '', calls: 0, text: 'm', logo: '', clock: true, next: true, chime: 'bell', voice: true, langs: ['en-IN'], phrases: {}, digits: false, repeat: 1, width: 2, ...keep,
  heading: starter.heading, look: starter.look, shared: starter.shared, minutes: starter.minutes, ticker: starter.ticker,
  counters: starter.counters.map(([name, prefix], index) => { const old = keep?.counters[index]; return { ...counter(name, prefix ?? '', `c${index + 1}`), current: old?.current ?? 0, back: old?.back ?? [] }; }),
});
export const starterOf = (board: TokenBoard): string => TOKEN_STARTERS.find((s) => s.heading === board.heading && s.look === board.look && s.shared === board.shared && s.counters.length === board.counters.length && s.counters.every(([name, prefix], i) => board.counters[i]!.name === name && board.counters[i]!.prefix === (prefix ?? '')))?.id ?? '';

export const label = (board: TokenBoard, prefix: string, value: number): string => { const number = String(value).padStart(board.width, '0'), before = prefix.trim(); return before ? `${before}${/[\p{L}\p{N}]$/u.test(before) ? ' ' : ''}${number}` : number; };
export const tokenOf = (board: TokenBoard, c: Counter): string => (c.current ? label(board, c.prefix, c.current) : '–');
/** The highest number called so far in the queue this counter belongs to. */
export const reached = (board: TokenBoard, c: Counter): number => (board.shared ? Math.max(0, ...board.counters.flatMap((one) => [one.current, ...one.back])) : Math.max(c.current, ...c.back, 0));
const called = (board: TokenBoard, id: string): TokenBoard => ({ ...board, lastCall: id, calls: board.calls + 1 });

export function callNumber(board: TokenBoard, id: string, value: number): TokenBoard {
  return called({ ...board, missed: board.missed.filter((m) => !(m.value === value && (board.shared || m.counter === id))), counters: board.counters.map((c) => (c.id === id ? { ...c, current: value, back: [c.current, ...c.back].filter((v) => v > 0).slice(0, 12) } : c)) }, id);
}
export const callNextAt = (board: TokenBoard, id: string): TokenBoard => { const c = board.counters.find((one) => one.id === id); return c ? callNumber(board, id, Math.min(99999, reached(board, c) + 1)) : board; };
export const callAgain = (board: TokenBoard, id: string): TokenBoard => called(board, id);
export const stepBack = (board: TokenBoard, id: string): TokenBoard => ({ ...board, counters: board.counters.map((c) => (c.id === id ? { ...c, current: c.back[0] ?? 0, back: c.back.slice(1) } : c)) });
/** The person did not come: the number goes on a list and can be called later. */
export function notHere(board: TokenBoard, id: string): TokenBoard {
  const c = board.counters.find((one) => one.id === id); if (!c?.current || board.missed.some((m) => m.value === c.current && (board.shared || m.counter === id))) return board;
  return { ...board, missed: [...board.missed, { id: `${id}-${c.current}`, counter: id, value: c.current }].slice(-12) };
}

export function waiting(board: TokenBoard): { people: number; minutes: number } | null {
  if (!board.given || (!board.shared && board.counters.length > 1)) return null;
  const people = Math.max(0, board.given - reached(board, board.counters[0]!)), desks = board.shared ? board.counters.length : 1;
  return { people, minutes: Math.ceil((people * board.minutes) / desks) };
}
export const waitText = (minutes: number): string => (minutes < 60 ? `about ${minutes} min` : `about ${Math.floor(minutes / 60)} h ${minutes % 60 ? `${minutes % 60} min` : ''}`.trim());

export function tokenScene(board: TokenBoard): TokenScene {
  const wait = waiting(board), one = board.shared || board.counters.length === 1, first = board.counters[0], facts: string[] = [];
  if (board.next && one && first) { const from = reached(board, first), list = [1, 2, 3].map((by) => from + by).filter((value) => !board.given || value <= board.given); if (list.length) facts.push(`Next: ${list.map((value) => label(board, first.prefix, value)).join(', ')}`); }
  if (wait) facts.push(`Waiting: ${wait.people}${wait.people && board.minutes ? `, ${waitText(wait.minutes)}` : ''}`);
  if (board.missed.length) facts.push(`Missed: ${board.missed.slice(-5).map((m) => label(board, board.counters.find((c) => c.id === m.counter)?.prefix ?? '', m.value)).join(', ')}`);
  return { kind: 'token', look: board.look, seconds: 3600, logo: board.logo || undefined, text: board.text, heading: board.heading, facts, calling: board.calls > 0, counters: board.counters.map((c) => ({ name: c.name, token: tokenOf(board, c), hot: board.counters.length === 1 ? c.current > 0 : c.id === board.lastCall && c.current > 0 })) };
}

// ---- Voice ----
export interface Lang { id: string; name: string; phrase: string }
export const LANGS: Lang[] = [
  { id: 'en-IN', name: 'English', phrase: 'Token number {number}, please come to {counter}' },
  { id: 'hi-IN', name: 'Hindi', phrase: 'टोकन नंबर {number}, कृपया {counter} पर आइए' },
  { id: 'mr-IN', name: 'Marathi', phrase: 'टोकन क्रमांक {number}, कृपया {counter} येथे या' },
  { id: 'gu-IN', name: 'Gujarati', phrase: 'ટોકન નંબર {number}, કૃપા કરીને {counter} પર આવો' },
  { id: 'bn-IN', name: 'Bengali', phrase: 'টোকেন নম্বর {number}, অনুগ্রহ করে {counter} এ আসুন' },
  { id: 'ta-IN', name: 'Tamil', phrase: 'டோக்கன் எண் {number}, தயவுசெய்து {counter} வாருங்கள்' },
  { id: 'te-IN', name: 'Telugu', phrase: 'టోకెన్ నంబర్ {number}, దయచేసి {counter} వద్దకు రండి' },
  { id: 'kn-IN', name: 'Kannada', phrase: 'ಟೋಕನ್ ಸಂಖ್ಯೆ {number}, ದಯವಿಟ್ಟು {counter} ಬಳಿ ಬನ್ನಿ' },
  { id: 'ml-IN', name: 'Malayalam', phrase: 'ടോക്കൺ നമ്പർ {number}, ദയവായി {counter} ലേക്ക് വരൂ' },
  { id: 'ur-PK', name: 'Urdu', phrase: 'ٹوکن نمبر {number}، براہ کرم {counter} پر تشریف لائیں' },
  { id: 'ar-SA', name: 'Arabic', phrase: 'الرقم {number}، يرجى التوجه إلى {counter}' },
  { id: 'es-ES', name: 'Spanish', phrase: 'Turno número {number}, por favor pase a {counter}' },
  { id: 'fr-FR', name: 'French', phrase: 'Numéro {number}, veuillez vous présenter à {counter}' },
  { id: 'pt-BR', name: 'Portuguese', phrase: 'Senha número {number}, por favor dirija-se a {counter}' },
  { id: 'id-ID', name: 'Indonesian', phrase: 'Nomor antrean {number}, silakan ke {counter}' },
  { id: 'de-DE', name: 'German', phrase: 'Nummer {number}, bitte zu {counter}' },
];
export const phraseOf = (board: TokenBoard, lang: string): string => board.phrases[lang] ?? LANGS.find((l) => l.id === lang)?.phrase ?? LANGS[0]!.phrase;
/** The words of a call. Digit by digit is easier to understand in a loud hall: "1 2 4" instead of "one hundred twenty-four". */
export function spoken(board: TokenBoard, c: Counter, lang: string): string {
  const number = board.digits ? String(c.current).padStart(board.width, '0').split('').join(' ') : String(c.current), prefix = c.prefix.trim().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ');
  return phraseOf(board, lang).replace('{number}', `${prefix} ${number}`.trim()).replace('{counter}', c.name.trim());
}

// ---- Reading saved boards, also those saved by the first version of the tool ----
export function readBoard(value: unknown): TokenBoard | null {
  if (!isRecord(value)) return null;
  const base = fromStarter(TOKEN_STARTERS[0]!);
  if (isRecord(value.state)) {
    const old = value.state, last = Array.isArray(old.last) ? old.last.filter((n): n is number => typeof n === 'number') : [];
    return { ...base, heading: '', ticker: '', width: Math.min(5, Math.max(1, num(value.width, 2))), chime: bool(value.sound, true) ? 'bell' : 'none', voice: false, look: lookForTheme(str(value.theme)), logo: str(value.logo), counters: [{ id: 'c1', name: str(old.counter) || 'Now serving', prefix: str(old.prefix), current: Math.max(0, num(old.current, 0)), back: last }] };
  }
  if (!Array.isArray(value.counters)) return null;
  const counters = value.counters.filter(isRecord).slice(0, MAX_COUNTERS).map((c, i): Counter => ({ id: str(c.id, `c${i + 1}`), name: str(c.name), prefix: str(c.prefix), current: Math.max(0, num(c.current, 0)), back: Array.isArray(c.back) ? c.back.filter((n): n is number => typeof n === 'number').slice(0, 12) : [] }));
  if (!counters.length) return null;
  const phrases: Record<string, string> = {}; if (isRecord(value.phrases)) for (const [key, text] of Object.entries(value.phrases)) if (typeof text === 'string') phrases[key] = text;
  const langs = Array.isArray(value.langs) ? value.langs.filter((l): l is string => LANGS.some((one) => one.id === l)).slice(0, 2) : [];
  return {
    heading: str(value.heading), counters, shared: bool(value.shared, false), width: Math.min(5, Math.max(1, num(value.width, 2))), given: Math.max(0, num(value.given, 0)), minutes: Math.min(240, Math.max(0, num(value.minutes, 5))),
    missed: Array.isArray(value.missed) ? value.missed.filter(isRecord).map((m) => ({ id: str(m.id), counter: str(m.counter), value: num(m.value, 0) })).filter((m) => m.value > 0) : [], lastCall: str(value.lastCall), calls: num(value.calls, 0),
    look: lookById(str(value.look)).id, text: oneOf(value.text, ['s', 'm', 'l'], 'm'), logo: str(value.logo), ticker: str(value.ticker), clock: bool(value.clock, true), next: bool(value.next, true),
    chime: oneOf(value.chime, ['bell', 'ding', 'none'], 'bell'), voice: bool(value.voice, true), langs: langs.length ? langs : ['en-IN'], phrases, digits: bool(value.digits, false), repeat: num(value.repeat, 1) === 2 ? 2 : 1,
  };
}
