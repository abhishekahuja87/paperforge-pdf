import { assignDirect, emptyAuction, newPlayer, withPool, type AuctionState } from './engine';

/** The Mantri Volleyball auction: five teams of eight (one retained, seven bought), a 6,000 purse and a base price of 200. */
const POOL: Array<[string, string]> = [
  ['Dev', 'Smasher'], ['Dani', 'Smasher'], ['Akku', 'Smasher'], ['Ankit', 'Smasher'], ['Kishan', 'Smasher'], ['Ragesh', 'Smasher'], ['Gaaurav', 'Smasher'],
  ['Ajay Viswanath', 'Setter'], ['Lakshmi', 'Setter'], ['Arun', 'Setter'], ['Sunil', 'Setter'], ['Jithu', 'Setter'],
  ['Venkat', 'Libero'], ['Gouri', 'Libero'], ['Sajeev', 'Libero'], ['Naveen P3', 'Libero'], ['Mohit', 'Libero'], ['Soum', 'Libero'], ['Nishanth', 'Libero'], ['Pradeep', 'Libero'], ['Vijay patil', 'Libero'],
  ['Jeffin', 'Defence'], ['Ajay Negi', 'Defence'], ['Utkarsh', 'Defence'], ['Sandeep', 'Defence'], ['Anirudh', 'Defence'], ['Mac', 'Defence'], ['Akshay', 'Defence'], ['Samuvel', 'Defence'],
  ['Sherin', 'Defence'], ['Hari', 'Defence'], ['Anil', 'Defence'], ['Bhargav', 'Defence'], ['Blessen', 'Defence'], ['Hari Das', 'Defence'],
];
const MANAGERS = ['Haridas', 'Ratheesh', 'Blessen', 'Jayaprakash (JP)', 'Akshay'];
/** Managers who play are in the pool and join their own team at the base price. */
const PLAYING_MANAGERS: Array<[string, number]> = [['Hari Das', 0], ['Blessen', 2]];

export function myAuction(): AuctionState {
  const blank = emptyAuction(5);
  const teams = blank.teams.map((team, index) => ({ ...team, name: `Team ${index + 1}`, manager: MANAGERS[index]!, retained: [''] }));
  let state = withPool({ ...blank, title: 'Mantri Volleyball Auction', organisers: 'Pradeep, Sunil', sport: 'volleyball', positions: ['Setter', 'Smasher', 'Libero', 'Defence'], teams, setsOrder: ['Setter', 'Smasher', 'Libero', 'Defence'] }, POOL.map(([name, set]) => newPlayer(name, set)));
  for (const [name, teamIndex] of PLAYING_MANAGERS) {
    const player = state.players.find((item) => item.name === name);
    if (player) state = assignDirect(state, player.id, state.teams[teamIndex]!.id, state.settings.base);
  }
  return state;
}
