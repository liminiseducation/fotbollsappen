export interface User {
  id: string;
  username?: string;
  homeCity?: string;
  role?: 'user' | 'admin';
}

export interface Player {
  id: string;
  name: string;
}

export interface Match {
  id: string;
  title: string;
  description?: string;
  date: string;
  time: string;
  maxPlayers: number;
  surface: 'Grus' | 'Konstgräs' | 'Naturgräs' | 'Asfalt';
  hasBall: boolean;
  requiresFootballShoes: boolean;
  playStyle?: 'spontanspel' | 'träning' | 'match';
  players: Player[];
  area: string; // Primary location field (e.g. "Lerum", "Kungälv")
  city?: string; // Secondary/optional (e.g. "Göteborg")
  latitude?: number;
  longitude?: number;
  createdBy?: string; // User ID of match creator
  creatorName?: string; // Name of match creator
  isPrivate?: boolean;
  // Age group for the match (stored as a code, e.g. "10_12")
  ageGroup?: string;
  // Referee status for the match (e.g. 'none', 'needed', 'contacted', 'confirmed')
  refereeStatus?: string;
}

/** What the create form sends. The password is never part of a stored match. */
export type NewMatch = Omit<Match, 'id' | 'players' | 'createdBy' | 'creatorName'> & { password?: string };

export interface Team {
  teamA: Player[];
  teamB: Player[];
}
