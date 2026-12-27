import type { Match, User } from '../types';
export function isParticipant(match: Match, user: User | null) {
  if (!user) return false;
  return match.players.some(p => p.id === user.id);
}
export function localDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
export type DayFilter = 'Alla' | 'Idag' | 'Imorgon' | 'Helgen';
export function matchesDay(match: Match, filter: DayFilter, now = new Date()) {
  if (filter === 'Alla') return true;
  if (filter === 'Idag') return match.date === localDate(now);
  const tomorrow = new Date(now); tomorrow.setDate(now.getDate()+1);
  if (filter === 'Imorgon') return match.date === localDate(tomorrow);
  const saturday = new Date(now); saturday.setHours(0,0,0,0);
  saturday.setDate(now.getDate() + (now.getDay() === 0 ? -1 : (6-now.getDay()+7)%7));
  const monday = new Date(saturday); monday.setDate(saturday.getDate()+2);
  const date = new Date(`${match.date}T12:00:00`);
  return date >= saturday && date < monday;
}
export function matchFormat(match: Match) {
  return match.playStyle === 'träning' ? 'Träning' : match.maxPlayers % 2 === 0 ? `${match.maxPlayers/2} mot ${match.maxPlayers/2}` : `${match.maxPlayers} platser`;
}
export function matchDateLabel(match: Match) {
  const date = new Date(`${match.date}T12:00:00`);
  return Number.isNaN(date.getTime()) ? match.date : date.toLocaleDateString('sv-SE',{day:'numeric',month:'short'});
}
/** Same limit as join_match_secure: a match can be joined until two hours after kick-off. */
export function isFinished(match: Match, now = Date.now()) {
  return new Date(`${match.date}T${match.time}`).getTime() < now - 2 * 60 * 60 * 1000;
}
