/** Sports offered in Setup, each with the positions that fill the "Position" choices of the player list. */
export interface SportSpec { id: string; name: string; positions: string[] }

export const SPORTS: SportSpec[] = [
  { id: 'volleyball', name: 'Volleyball', positions: ['Setter', 'Smasher', 'Libero', 'Defence'] },
  { id: 'cricket', name: 'Cricket', positions: ['Batter', 'Bowler', 'All-rounder', 'Wicketkeeper'] },
  { id: 'football', name: 'Football', positions: ['Goalkeeper', 'Defender', 'Midfielder', 'Forward'] },
  { id: 'kabaddi', name: 'Kabaddi', positions: ['Raider', 'Defender', 'All-rounder'] },
  { id: 'basketball', name: 'Basketball', positions: ['Point guard', 'Shooting guard', 'Small forward', 'Power forward', 'Center'] },
  { id: 'hockey', name: 'Hockey', positions: ['Goalkeeper', 'Defender', 'Midfielder', 'Forward'] },
  { id: 'kho-kho', name: 'Kho-kho', positions: ['Chaser', 'Defender', 'All-rounder'] },
  { id: 'throwball', name: 'Throwball', positions: ['Thrower', 'Catcher', 'Defender'] },
  { id: 'badminton', name: 'Badminton', positions: ['Singles', 'Doubles'] },
  { id: 'other', name: 'Other sport', positions: [] },
];
export const sportById = (id: string): SportSpec | undefined => SPORTS.find((sport) => sport.id === id);
