import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useAuth } from './AuthContext';
import type { Match, NewMatch, User } from '../types';
import { normalizeArea } from '../utils/normalizeArea';
import { supabase } from '../lib/supabase';

interface MatchContextType {
  /** Matches in the user's home city. */
  matches: Match[];
  /** Matches the user has joined or organises, in any city. */
  myMatches: Match[];
  loading: boolean;
  loadError: boolean;
  currentUser: User | null;
  refreshMatches: () => Promise<void>;
  addMatch: (match: NewMatch) => Promise<string>;
  joinMatch: (matchId: string, password?: string) => Promise<void>;
  leaveMatch: (matchId: string) => Promise<void>;
  deleteMatch: (matchId: string) => Promise<void>;
  getMatchById: (id: string) => Promise<Match | null>;
}

interface MatchRow {
  id: string; title: string; description: string | null; date: string; time: string; max_players: number;
  surface: Match['surface']; has_ball: boolean | null; requires_football_shoes: boolean | null;
  play_style: Match['playStyle'] | null; area: string | null; city: string | null;
  latitude: number | string | null; longitude: number | string | null;
  created_by: string; creator_name: string | null; age_group: string | null; referee_status: string | null;
  is_private: boolean | null; match_players: { player_id: string; player_name: string }[] | null;
}

const COLUMNS = 'id, title, description, date, time, max_players, surface, has_ball, requires_football_shoes, play_style, area, city, latitude, longitude, created_by, creator_name, age_group, referee_status, is_private, match_players(player_id, player_name)';
const POLL_MS = 40_000;

const coordinate = (value: number | string | null) => value === null || value === undefined ? undefined : Number(value);

function toMatch(row: MatchRow): Match {
  return {
    id: row.id, title: row.title, description: row.description || undefined, date: row.date, time: row.time,
    maxPlayers: row.max_players, surface: row.surface, hasBall: !!row.has_ball,
    requiresFootballShoes: !!row.requires_football_shoes, playStyle: row.play_style || undefined,
    players: (row.match_players || []).map(p => ({ id: p.player_id, name: p.player_name })),
    area: row.area || row.city || '', city: row.city || undefined,
    latitude: coordinate(row.latitude), longitude: coordinate(row.longitude),
    createdBy: row.created_by, creatorName: row.creator_name || undefined,
    ageGroup: row.age_group || undefined, refereeStatus: row.referee_status || undefined, isPrivate: !!row.is_private,
  };
}

async function fetchCity(cityKey: string) {
  const { data, error } = await supabase.from('matches').select(COLUMNS).eq('city_key', cityKey);
  if (error) throw error;
  return (data as unknown as MatchRow[]).map(toMatch);
}

async function fetchMine(userId: string) {
  const { data: joined, error: joinedError } = await supabase.from('match_players').select('match_id').eq('player_id', userId);
  if (joinedError) throw joinedError;
  const ids = (joined || []).map(row => row.match_id as string);
  const [own, member] = await Promise.all([
    supabase.from('matches').select(COLUMNS).eq('created_by', userId),
    ids.length ? supabase.from('matches').select(COLUMNS).in('id', ids) : Promise.resolve({ data: [], error: null }),
  ]);
  if (own.error) throw own.error;
  if (member.error) throw member.error;
  const rows = [...(own.data as unknown as MatchRow[]), ...(member.data as unknown as MatchRow[])];
  return [...new Map(rows.map(row => [row.id, toMatch(row)])).values()];
}

const MatchContext = createContext<MatchContextType | undefined>(undefined);

export function MatchProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  const userId = profile?.id;
  const city = profile?.home_city || '';
  const cityKey = normalizeArea(city);
  const scope = userId && cityKey ? `${userId}:${cityKey}` : '';
  const [result, setResult] = useState<{ scope: string; matches: Match[]; mine: Match[] }>({ scope: '', matches: [], mine: [] });
  const [failedScope, setFailedScope] = useState('');
  const latest = useRef(0);

  const currentUser = useMemo<User | null>(() => profile
    ? { id: profile.id, username: profile.username, role: profile.role, homeCity: profile.home_city || undefined }
    : null, [profile]);

  const refreshMatches = useCallback(async () => {
    if (!userId || !scope) return;
    // Only the newest request may write, so a slow reply cannot restore an old list.
    const request = ++latest.current;
    try {
      const [matches, mine] = await Promise.all([fetchCity(cityKey), fetchMine(userId)]);
      if (request !== latest.current) return;
      setResult({ scope, matches, mine });
      setFailedScope('');
    } catch (error) {
      console.error('Kunde inte hämta matcher:', error);
      if (request === latest.current) setFailedScope(scope);
    }
  }, [cityKey, scope, userId]);

  useEffect(() => {
    if (!scope) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the request
    void refreshMatches();
    const refreshVisible = () => { if (document.visibilityState === 'visible') void refreshMatches(); };
    const timer = window.setInterval(refreshVisible, POLL_MS);
    document.addEventListener('visibilitychange', refreshVisible);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', refreshVisible); };
  }, [scope, refreshMatches]);

  async function addMatch(match: NewMatch) {
    const { data, error } = await supabase.rpc('create_match', {
      p_match: {
        title: match.title, description: match.description, date: match.date, time: match.time,
        max_players: match.maxPlayers, surface: match.surface, has_ball: match.hasBall,
        requires_football_shoes: match.requiresFootballShoes, play_style: match.playStyle,
        age_group: match.ageGroup, referee_status: match.refereeStatus,
        area: match.area.trim(), city_key: normalizeArea(match.area), is_private: match.isPrivate,
        latitude: match.latitude ?? null, longitude: match.longitude ?? null,
      },
      p_password: match.password || null,
    });
    if (error) throw error;
    await refreshMatches();
    return data as string;
  }

  async function joinMatch(matchId: string, password?: string) {
    const { error } = await supabase.rpc('join_match_secure', { p_match_id: matchId, p_password: password ?? null });
    if (error) throw error;
    await refreshMatches();
  }

  async function leaveMatch(matchId: string) {
    if (!userId) throw new Error('not_authenticated');
    const { error } = await supabase.from('match_players').delete().eq('match_id', matchId).eq('player_id', userId);
    if (error) throw error;
    await refreshMatches();
  }

  async function deleteMatch(matchId: string) {
    // RLS hides rows the user may not delete, so an empty reply means "not allowed".
    const { data, error } = await supabase.from('matches').delete().eq('id', matchId).select('id');
    if (error) throw error;
    if (!data?.length) throw new Error('not_authorized');
    await refreshMatches();
  }

  const getMatchById = useCallback(async (id: string) => {
    const { data, error } = await supabase.from('matches').select(COLUMNS).eq('id', id).maybeSingle();
    // 22P02: the id in the link is not a valid uuid, so there is no such match.
    if (error && error.code !== '22P02') throw error;
    return data ? toMatch(data as unknown as MatchRow) : null;
  }, []);

  const current = result.scope === scope;
  const loadError = !!scope && failedScope === scope;

  return <MatchContext.Provider value={{
    matches: current ? result.matches : [], myMatches: current ? result.mine : [],
    loading: !!scope && !current && !loadError, loadError,
    currentUser, refreshMatches, addMatch, joinMatch, leaveMatch, deleteMatch, getMatchById,
  }}>{children}</MatchContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useMatches() {
  const context = useContext(MatchContext);
  if (!context) throw new Error('useMatches must be used within MatchProvider');
  return context;
}
