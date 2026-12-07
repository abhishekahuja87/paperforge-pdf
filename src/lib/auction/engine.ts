import { cleanDate } from './dates';
/**
 * Player auction rules for a small community auction (no React here, so it can be tested alone).
 * Every team has a purse and a squad size. A team may never bid more than its "max bid", which keeps base price for every empty slot:
 *   max bid = purse left - base price x (empty slots - 1)
 */

export interface AuctionSettings { purse: number; base: number; step: number; squad: number; retained: number }
export interface Team { id: string; name: string; manager: string; retained: string[] }
export type PlayerStatus = 'pending' | 'sold' | 'unsold';
export interface Player {
  id: string; name: string; set: string; notes: string;
  status: PlayerStatus; team: string | null; price: number;
  /** 1 for the main round, 2 for the second round of unsold players. */
  round: 1 | 2;
  /** Put straight into a team at a price (for example a playing manager at base price) instead of being bid for. */
  direct: boolean;
}
export interface Bid { team: string; price: number }
export interface AuctionState {
  version: 1;
  title: string;
  organisers: string;
  /** Dates as YYYY-MM-DD: the day or days of the auction, and of the matches. The end is optional. */
  auctionFrom: string;
  auctionTo: string;
  playFrom: string;
  playTo: string;
  /** The sport (an id from sports.ts) and the positions players can have in it, in the order they come up. */
  sport: string;
  positions: string[];
  settings: AuctionSettings;
  teams: Team[];
  players: Player[];
  /** The order of the sets (for example Setters, Attackers, Middles, Back). */
  setsOrder: string[];
  /** Player ids in the order they come up. */
  order: string[];
  round: 1 | 2;
  current: string | null;
  bids: Bid[];
}

export const DEFAULT_SETTINGS: AuctionSettings = { purse: 6000, base: 200, step: 200, squad: 8, retained: 1 };

let counter = 0;
export const newId = () => `${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export function emptyAuction(teamCount = 5): AuctionState {
  return {
    version: 1, title: '', organisers: '', auctionFrom: '', auctionTo: '', playFrom: '', playTo: '', sport: '', positions: [], settings: { ...DEFAULT_SETTINGS },
    teams: Array.from({ length: teamCount }, (_, index) => ({ id: newId(), name: `Team ${index + 1}`, manager: '', retained: [] })),
    players: [], setsOrder: [], order: [], round: 1, current: null, bids: [],
  };
}

export type Rng = () => number;
export const randomRng: Rng = () => {
  const buffer = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buffer);
  return buffer[0]! / 4294967296;
};

export function shuffled<T>(items: T[], rng: Rng = randomRng): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

const playerById = (state: AuctionState, id: string | null) => state.players.find((player) => player.id === id) ?? null;
export const currentPlayer = (state: AuctionState) => playerById(state, state.current);

// ---- money ----
export const boughtBy = (state: AuctionState, teamId: string) => state.players.filter((player) => player.status === 'sold' && player.team === teamId);
export const spentBy = (state: AuctionState, teamId: string) => boughtBy(state, teamId).reduce((total, player) => total + player.price, 0);
export const purseLeft = (state: AuctionState, teamId: string) => state.settings.purse - spentBy(state, teamId);
/** Retained players of a team: the names typed for it (one a line), but never fewer than the places kept for them in the rules. */
export const retainedNames = (team: Team): string[] => team.retained.map((name) => name.trim()).filter(Boolean);
export const retainedCount = (state: AuctionState, teamId: string): number => Math.max(state.settings.retained, retainedNames(state.teams.find((team) => team.id === teamId) ?? { id: '', name: '', manager: '', retained: [] }).length);
export const slotsLeft = (state: AuctionState, teamId: string) => Math.max(0, state.settings.squad - retainedCount(state, teamId) - boughtBy(state, teamId).length);
/** The most a team may bid now: the purse left, less the base price for each of the other empty slots. */
export function maxBid(state: AuctionState, teamId: string): number {
  const slots = slotsLeft(state, teamId);
  if (slots <= 0) return 0;
  return Math.max(0, purseLeft(state, teamId) - state.settings.base * (slots - 1));
}

// ---- the bidding ----
export const leaderId = (state: AuctionState): string | null => state.bids.length ? state.bids[state.bids.length - 1]!.team : null;
export const currentBid = (state: AuctionState): number => state.bids.length ? state.bids[state.bids.length - 1]!.price : 0;
/** What the next bid would be: the base price for the first bid, then one step above the last. */
export const nextBidPrice = (state: AuctionState): number => (state.bids.length ? currentBid(state) + state.settings.step : state.settings.base);

export type BidCheck = { ok: true; price: number } | { ok: false; reason: 'noPlayer' | 'leading' | 'full' | 'limit' };
export function checkBid(state: AuctionState, teamId: string): BidCheck {
  if (!currentPlayer(state)) return { ok: false, reason: 'noPlayer' };
  if (leaderId(state) === teamId) return { ok: false, reason: 'leading' };
  if (slotsLeft(state, teamId) <= 0) return { ok: false, reason: 'full' };
  const price = nextBidPrice(state);
  if (price > maxBid(state, teamId)) return { ok: false, reason: 'limit' };
  return { ok: true, price };
}

export function placeBid(state: AuctionState, teamId: string): AuctionState {
  const check = checkBid(state, teamId);
  if (!check.ok) return state;
  return { ...state, bids: [...state.bids, { team: teamId, price: check.price }] };
}
export const undoBid = (state: AuctionState): AuctionState => (state.bids.length ? { ...state, bids: state.bids.slice(0, -1) } : state);

const patchPlayer = (state: AuctionState, id: string, patch: Partial<Player>): AuctionState => ({ ...state, players: state.players.map((player) => (player.id === id ? { ...player, ...patch } : player)) });

/** Pending players of this round in the order they come up. */
export const queue = (state: AuctionState): Player[] => state.order.map((id) => playerById(state, id)).filter((player): player is Player => player !== null && player.status === 'pending' && player.round === state.round);

export function nextLot(state: AuctionState, after: string | null = state.current): AuctionState {
  const waiting = queue(state).filter((player) => player.id !== after);
  return { ...state, current: waiting[0]?.id ?? null, bids: [] };
}
/** The player has been dealt with: the block stays empty until someone brings the next player. */
const clearBlock = (state: AuctionState): AuctionState => ({ ...state, current: null, bids: [] });
export function bringToBlock(state: AuctionState, id: string): AuctionState {
  const player = playerById(state, id);
  if (!player || player.status !== 'pending') return state;
  return { ...state, current: id, bids: [] };
}

export function sell(state: AuctionState): AuctionState {
  const player = currentPlayer(state);
  const leader = leaderId(state);
  if (!player || !leader) return state;
  const next = patchPlayer(state, player.id, { status: 'sold', team: leader, price: currentBid(state), direct: false });
  return nextLot(next, player.id);
}
export type SellCheck = { ok: true } | { ok: false; reason: 'noPlayer' | 'noTeam' | 'full' | 'price' | 'limit' };
/** Finish the lot by typing the buyer and the price (instead of tapping the bids). */
export function checkSellTo(state: AuctionState, teamId: string, price: number): SellCheck {
  if (!currentPlayer(state)) return { ok: false, reason: 'noPlayer' };
  if (!state.teams.some((team) => team.id === teamId)) return { ok: false, reason: 'noTeam' };
  if (slotsLeft(state, teamId) <= 0) return { ok: false, reason: 'full' };
  if (!Number.isFinite(price) || price < state.settings.base) return { ok: false, reason: 'price' };
  if (price > maxBid(state, teamId)) return { ok: false, reason: 'limit' };
  return { ok: true };
}
export function sellTo(state: AuctionState, teamId: string, price: number): AuctionState {
  const player = currentPlayer(state);
  if (!player || !checkSellTo(state, teamId, price).ok) return state;
  return clearBlock(patchPlayer(state, player.id, { status: 'sold', team: teamId, price, direct: false }));
}

export function markUnsold(state: AuctionState): AuctionState {
  const player = currentPlayer(state);
  if (!player || state.bids.length) return state;
  return clearBlock(patchPlayer(state, player.id, { status: 'unsold', team: null, price: 0, direct: false }));
}

/** Put a player into a team at a price without bidding (for example a playing manager at the base price). */
export function assignDirect(state: AuctionState, id: string, teamId: string, price: number): AuctionState {
  const player = playerById(state, id);
  if (!player || price < state.settings.base) return state;
  const wasCurrent = state.current === id;
  const next = patchPlayer(state, id, { status: 'sold', team: teamId, price, direct: true });
  return wasCurrent ? clearBlock(next) : next;
}
/** Take a player back out of a team (or off the unsold list) and put them back in the queue. */
export function returnToPool(state: AuctionState, id: string): AuctionState {
  const player = playerById(state, id);
  if (!player || player.status === 'pending') return state;
  return patchPlayer(state, id, { status: 'pending', team: null, price: 0, direct: false, round: state.round });
}

// ---- the final screen: changes after the auction, with no limit on squad size ----
/** Move a bought player to another team. The price goes with the player, so both purses change. */
export function moveToTeam(state: AuctionState, id: string, teamId: string): AuctionState {
  const player = playerById(state, id);
  if (!player || player.status !== 'sold' || player.team === teamId || !state.teams.some((team) => team.id === teamId)) return state;
  return patchPlayer(state, id, { team: teamId, direct: true });
}
/** Two bought players change teams. Each keeps their own price. */
export function swapPlayers(state: AuctionState, aId: string, bId: string): AuctionState {
  const a = playerById(state, aId);
  const b = playerById(state, bId);
  if (!a || !b || a.status !== 'sold' || b.status !== 'sold' || a.team === b.team) return state;
  return { ...state, players: state.players.map((player) => (player.id === aId ? { ...player, team: b.team, direct: true } : player.id === bId ? { ...player, team: a.team, direct: true } : player)) };
}
/** A retained name goes to another team's retained list. */
export function moveRetained(state: AuctionState, fromTeamId: string, name: string, toTeamId: string): AuctionState {
  if (fromTeamId === toTeamId) return state;
  return { ...state, teams: state.teams.map((team) => (team.id === fromTeamId ? { ...team, retained: team.retained.filter((item) => item !== name) } : team.id === toTeamId ? { ...team, retained: [...retainedNames(team), name] } : team)) };
}
/** Add a player to a team even when the squad is already full: an existing pool player, or a new name. */
export function addToTeam(state: AuctionState, teamId: string, who: { id: string } | { name: string }, price: number): AuctionState {
  if (!state.teams.some((team) => team.id === teamId) || !Number.isFinite(price) || price < 0) return state;
  if ('id' in who) {
    const player = playerById(state, who.id);
    if (!player || player.status === 'sold') return state;
    return { ...state, players: state.players.map((item) => (item.id === who.id ? { ...item, status: 'sold', team: teamId, price, direct: true } : item)), current: state.current === who.id ? null : state.current, bids: state.current === who.id ? [] : state.bids };
  }
  const name = who.name.trim().slice(0, 80);
  if (!name) return state;
  const player: Player = { ...newPlayer(name), status: 'sold', team: teamId, price, direct: true };
  return { ...state, players: [...state.players, player], order: [...state.order, player.id] };
}

export const countByStatus = (state: AuctionState, status: PlayerStatus) => state.players.filter((player) => player.status === status).length;
export const teamsNeedingPlayers = (state: AuctionState) => state.teams.filter((team) => slotsLeft(state, team.id) > 0);
export const canStartSecondRound = (state: AuctionState) => state.round === 1 && queue(state).length === 0 && countByStatus(state, 'unsold') > 0 && teamsNeedingPlayers(state).length > 0;
export function startSecondRound(state: AuctionState): AuctionState {
  if (!canStartSecondRound(state)) return state;
  const players = state.players.map((player) => (player.status === 'unsold' ? { ...player, status: 'pending' as const, round: 2 as const } : player));
  return { ...state, players, round: 2, current: null, bids: [] };
}
export const isFinished = (state: AuctionState) => state.players.length > 0 && queue(state).length === 0 && !currentPlayer(state) && !canStartSecondRound(state);
/** A team that will end the auction short of a full squad (not enough players left for everyone). */
export const playersStillNeeded = (state: AuctionState) => state.teams.reduce((total, team) => total + slotsLeft(state, team.id), 0);

// ---- the pool ----
export function orderFor(players: Player[], setsOrder: string[], rng: Rng = randomRng): string[] {
  const sets = [...setsOrder, ...players.map((player) => player.set).filter((set, index, all) => !setsOrder.includes(set) && all.indexOf(set) === index)];
  return sets.flatMap((set) => shuffled(players.filter((player) => player.set === set), rng).map((player) => player.id));
}
export const setsOf = (players: Player[], setsOrder: string[]): string[] => {
  const present = players.map((player) => player.set).filter((set, index, all) => all.indexOf(set) === index);
  return [...setsOrder.filter((set) => present.includes(set)), ...present.filter((set) => !setsOrder.includes(set))];
};

/** Rebuild the order after the pool changes. Before the auction starts the order is re-drawn; afterwards new players join the end of their set. */
export function withPool(state: AuctionState, players: Player[], rng: Rng = randomRng): AuctionState {
  const setsOrder = setsOf(players, state.setsOrder);
  const started = players.some((player) => player.status !== 'pending');
  const kept = state.order.filter((id) => players.some((player) => player.id === id));
  const order = started ? [...kept, ...orderFor(players.filter((player) => !kept.includes(player.id)), setsOrder, rng)] : orderFor(players, setsOrder, rng);
  const current = players.some((player) => player.id === state.current && player.status === 'pending') ? state.current : null;
  return { ...state, players, setsOrder, order, current, bids: current === state.current ? state.bids : [] };
}
/** Put one position first: players of that position come up before the others (the order inside each position is kept). */
export function startWithSet(state: AuctionState, set: string): AuctionState {
  const present = setsOf(state.players, state.setsOrder);
  if (!present.includes(set)) return state;
  const setsOrder = [set, ...present.filter((item) => item !== set)];
  const rank = (id: string) => setsOrder.indexOf(playerById(state, id)?.set ?? '');
  const order = state.order.map((id, index) => ({ id, index })).sort((a, b) => rank(a.id) - rank(b.id) || a.index - b.index).map((item) => item.id);
  return { ...state, setsOrder, order };
}
/** True when the auction already has results: a player sold, left unsold or on the block, a bid, or a second round. */
export const hasResults = (state: AuctionState) => state.round === 2 || state.current !== null || state.bids.length > 0 || state.players.some((player) => player.status !== 'pending');
/** Wipe the results and keep the setup (rules, teams, retained players, the player list and positions). The order is shuffled afresh. */
export function resetResults(state: AuctionState, rng: Rng = randomRng): AuctionState {
  const players = state.players.map((player) => ({ ...player, status: 'pending' as const, team: null, price: 0, round: 1 as const, direct: false }));
  return { ...state, players, round: 1, current: null, bids: [], order: orderFor(players, state.setsOrder, rng) };
}
export const reshuffle = (state: AuctionState, rng: Rng = randomRng): AuctionState => ({ ...state, order: orderFor(state.players, state.setsOrder, rng), current: null, bids: [] });

export function newPlayer(name: string, set = '', notes = ''): Player {
  return { id: newId(), name, set, notes, status: 'pending', team: null, price: 0, round: 1, direct: false };
}

/** Read a pasted list: one player a line, as "Name, Set" or "Name<TAB>Set<TAB>Notes" (what Excel gives). A header line is skipped. */
export function parsePlayerList(text: string): Player[] {
  const rows = text.split(/\r?\n/).map((line) => line.split(/\t|,|;/).map((cell) => cell.trim())).filter((cells) => cells[0]);
  const body = rows[0] && /^(player|name|player name)$/i.test(rows[0][0]!) ? rows.slice(1) : rows;
  return body.slice(0, 500).map((cells) => newPlayer(cells[0]!.slice(0, 80), (cells[1] ?? '').slice(0, 40), (cells[2] ?? '').slice(0, 200)));
}

/** Places still to fill across all teams, and how many more players the pool needs to cover them. */
export const placesToFill = (state: AuctionState): number => state.teams.reduce((total, team) => total + Math.max(0, state.settings.squad - retainedCount(state, team.id)), 0);
export const playersMissing = (state: AuctionState): number => Math.max(0, placesToFill(state) - state.players.length);

/** Add placeholder players ("Player 36"...) until the pool covers every empty place, spread over the positions of the sport. */
export function fillPool(state: AuctionState, rng: Rng = randomRng): AuctionState {
  const missing = playersMissing(state);
  if (!missing) return state;
  const positions = state.positions.length ? state.positions : [''];
  const have = (position: string) => state.players.filter((player) => player.set === position).length;
  const added: Player[] = [];
  for (let i = 0; i < missing; i += 1) {
    const counts = positions.map((position) => have(position) + added.filter((player) => player.set === position).length);
    const position = positions[counts.indexOf(Math.min(...counts))]!;
    added.push(newPlayer(`Player ${state.players.length + i + 1}`, position));
  }
  return withPool(state, [...state.players, ...added], rng);
}
/** Choose a sport: its positions become the positions of the auction, in order. */
export function setSport(state: AuctionState, sport: string, positions: string[], rng: Rng = randomRng): AuctionState {
  return withPool({ ...state, sport, positions, setsOrder: positions }, state.players, rng);
}

// ---- checks and output ----
export interface Warning { kind: 'poolShort' | 'poolLong' | 'noPlayers' | 'dupes' | 'baseVsPurse'; detail?: string }
export function setupWarnings(state: AuctionState): Warning[] {
  const out: Warning[] = [];
  const { settings } = state;
  if (!state.players.length) out.push({ kind: 'noPlayers' });
  const need = state.teams.reduce((total, team) => total + settings.squad - retainedCount(state, team.id), 0) - state.players.filter((player) => player.status === 'sold' && player.direct).length;
  if (state.players.length && state.players.filter((player) => player.status === 'pending').length < need - 0 && state.round === 1 && countByStatus(state, 'sold') === state.players.filter((player) => player.direct).length) {
    const places = state.teams.reduce((total, team) => total + settings.squad - retainedCount(state, team.id), 0);
    if (state.players.length < places) out.push({ kind: 'poolShort', detail: `${state.players.length}/${places}` });
  }
  const names = state.players.map((player) => player.name.trim().toLowerCase());
  const dupes = names.filter((name, index) => names.indexOf(name) !== index);
  if (dupes.length) out.push({ kind: 'dupes', detail: [...new Set(dupes)].join(', ') });
  if (settings.base * (settings.squad - settings.retained) > settings.purse) out.push({ kind: 'baseVsPurse' });
  return out;
}

const cell = (value: string | number) => {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};
const csv = (rows: Array<Array<string | number>>) => `﻿${rows.map((row) => row.map(cell).join(',')).join('\r\n')}\r\n`;

/** One row per player: for opening in Excel. */
export function poolCsv(state: AuctionState): string {
  const name = (id: string | null) => state.teams.find((team) => team.id === id)?.name ?? '';
  const rows: Array<Array<string | number>> = [['Lot', 'Player', 'Set', 'Status', 'Team', 'Price', 'Round', 'Notes']];
  state.order.map((id) => playerById(state, id)).filter((player): player is Player => player !== null).forEach((player, index) => rows.push([index + 1, player.name, player.set, player.status === 'sold' ? 'Sold' : player.status === 'unsold' ? 'Unsold' : 'Pending', name(player.team), player.status === 'sold' ? player.price : '', player.round, player.notes]));
  return csv(rows);
}
/** The squads, one block per team: retained players first, then each player bought. */
export function squadsCsv(state: AuctionState): string {
  const rows: Array<Array<string | number>> = [['Team', 'Manager', 'Slot', 'Player', 'Price']];
  state.teams.forEach((team) => {
    retainedNames(team).forEach((name, index) => rows.push([team.name, team.manager, `Retained ${index + 1}`, name, 0]));
    boughtBy(state, team.id).forEach((player, index) => rows.push([team.name, team.manager, index + 1, player.name, player.price]));
    rows.push([team.name, team.manager, 'Total spent', '', spentBy(state, team.id)], [team.name, team.manager, 'Purse left', '', purseLeft(state, team.id)]);
  });
  return csv(rows);
}

// ---- saving ----
export const FILE_KIND = 'mydailyutils-auction';
const isObj = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const text = (value: unknown, max: number) => (typeof value === 'string' ? value.slice(0, max) : '');
const whole = (value: unknown, fallback: number, min: number, max: number) => (typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback);

/** Make anything read from storage or a backup file safe to use, or null when it is not an auction. */
export function cleanAuction(raw: unknown): AuctionState | null {
  if (!isObj(raw) || !Array.isArray(raw.teams) || !Array.isArray(raw.players) || !isObj(raw.settings)) return null;
  const s = raw.settings;
  const settings: AuctionSettings = {
    purse: whole(s.purse, DEFAULT_SETTINGS.purse, 1, 100000000), base: whole(s.base, DEFAULT_SETTINGS.base, 1, 100000000), step: whole(s.step, DEFAULT_SETTINGS.step, 1, 100000000),
    squad: whole(s.squad, DEFAULT_SETTINGS.squad, 1, 40), retained: whole(s.retained, DEFAULT_SETTINGS.retained, 0, 20),
  };
  const teams: Team[] = raw.teams.slice(0, 30).filter(isObj).map((team) => ({ id: text(team.id, 40) || newId(), name: text(team.name, 60), manager: text(team.manager, 60), retained: Array.isArray(team.retained) ? team.retained.slice(0, 20).map((name) => text(name, 80)) : [] }));
  if (!teams.length) return null;
  const teamIds = new Set(teams.map((team) => team.id));
  const players: Player[] = raw.players.slice(0, 1000).filter(isObj).map((player) => {
    const status: PlayerStatus = player.status === 'sold' || player.status === 'unsold' ? player.status : 'pending';
    const team = typeof player.team === 'string' && teamIds.has(player.team) ? player.team : null;
    const sold = status === 'sold' && team !== null;
    return { id: text(player.id, 40) || newId(), name: text(player.name, 80), set: text(player.set, 40), notes: text(player.notes, 200), status: sold ? 'sold' : status === 'sold' ? 'pending' : status, team: sold ? team : null, price: sold ? whole(player.price, settings.base, 0, 1000000000) : 0, round: player.round === 2 ? 2 : 1, direct: sold && player.direct === true };
  });
  const ids = new Set(players.map((player) => player.id));
  const setsOrder = Array.isArray(raw.setsOrder) ? raw.setsOrder.slice(0, 50).map((set) => text(set, 40)) : [];
  const order = Array.isArray(raw.order) ? raw.order.filter((id): id is string => typeof id === 'string' && ids.has(id)) : [];
  const missing = players.filter((player) => !order.includes(player.id)).map((player) => player.id);
  const current = typeof raw.current === 'string' && players.some((player) => player.id === raw.current && player.status === 'pending') ? raw.current : null;
  const bids: Bid[] = current && Array.isArray(raw.bids) ? raw.bids.slice(0, 500).filter(isObj).filter((bid) => typeof bid.team === 'string' && teamIds.has(bid.team) && typeof bid.price === 'number').map((bid) => ({ team: bid.team as string, price: bid.price as number })) : [];
  return { version: 1, title: text(raw.title, 100), organisers: text(raw.organisers, 200), auctionFrom: cleanDate(raw.auctionFrom), auctionTo: cleanDate(raw.auctionTo), playFrom: cleanDate(raw.playFrom), playTo: cleanDate(raw.playTo), sport: text(raw.sport, 30), positions: Array.isArray(raw.positions) ? raw.positions.slice(0, 20).map((position) => text(position, 40)).filter(Boolean) : [], settings, teams, players, setsOrder, order: [...order, ...missing], round: raw.round === 2 ? 2 : 1, current, bids };
}

export const exportAuction = (state: AuctionState, now = new Date()) => JSON.stringify({ app: FILE_KIND, exported: now.toISOString(), ...state }, null, 2);
export function parseAuction(textValue: string): AuctionState | null {
  try {
    const raw: unknown = JSON.parse(textValue);
    return isObj(raw) && raw.app === FILE_KIND ? cleanAuction(raw) : null;
  } catch { return null; }
}

/** A made-up sample (5 teams, 35 players in 4 sets) so a new organiser can see how it works. */
export function sampleAuction(rng: Rng = randomRng): AuctionState {
  const base = emptyAuction(5);
  const sets = ['Setter', 'Smasher', 'Libero', 'Defence'];
  const counts = [6, 10, 10, 9];
  const players = sets.flatMap((set, index) => Array.from({ length: counts[index]! }, (_, n) => newPlayer(`${set} ${n + 1}`, set)));
  return withPool({ ...base, title: 'Sample auction', sport: 'volleyball', positions: sets, setsOrder: sets, teams: base.teams.map((team, index) => ({ ...team, manager: `Manager ${index + 1}`, retained: [`Captain ${index + 1}`] })) }, players, rng);
}
