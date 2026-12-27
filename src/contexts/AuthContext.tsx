import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { FunctionsHttpError, type Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { loginId } from '../utils/loginId';

export interface UserProfile {
  id: string;
  username: string;
  role: 'admin' | 'user';
  home_city: string | null;
}

interface AuthContextType {
  session: Session | null;
  profile: UserProfile | null;
  loading: boolean;
  profileError: boolean;
  reloadProfile: () => void;
  signIn: (username: string, password: string) => Promise<void>;
  signUp: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateHomeCity: (city: string) => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileError, setProfileError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const userId = session?.user.id;

  useEffect(() => {
    // The previous version kept a user object here and trusted it on startup.
    try { localStorage.removeItem('grus-gras-user'); } catch { /* storage may be blocked */ }
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      setSessionReady(true);
      if (event === 'SIGNED_OUT') setProfile(null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    supabase.from('profiles').select('id, username, role, home_city').eq('id', userId).maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        // A failed background refresh keeps the profile that is already shown.
        if (error) { setProfileError(true); return; }
        setProfile(data as UserProfile | null);
        setProfileError(!data);
      });
    return () => { active = false; };
  }, [userId, attempt]);

  const reloadProfile = useCallback(() => { setProfileError(false); setAttempt(n => n + 1); }, []);

  // Role and city can change elsewhere while the app is open on a phone.
  useEffect(() => {
    if (!userId) return;
    const refresh = () => { if (document.visibilityState === 'visible') reloadProfile(); };
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, [userId, reloadProfile]);

  async function signIn(username: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({ email: await loginId(username), password });
    if (error) throw error;
  }

  async function signUp(username: string, password: string) {
    const { error } = await supabase.functions.invoke('register', { body: { username, password, adult: true } });
    if (error instanceof FunctionsHttpError) throw await error.context.json();
    if (error) throw error;
    await signIn(username, password);
  }

  async function signOut() {
    // Local scope also works without a connection.
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) throw error;
  }

  async function updateHomeCity(city: string) {
    if (!userId) throw new Error('not_authenticated');
    const { data, error } = await supabase.from('profiles').update({ home_city: city }).eq('id', userId)
      .select('id, username, role, home_city').single();
    if (error) throw error;
    setProfile(data as UserProfile);
  }

  async function deleteAccount() {
    const { error } = await supabase.rpc('delete_my_account');
    if (error) throw error;
    await signOut();
  }

  const activeProfile = profile && profile.id === userId ? profile : null;
  const loading = !sessionReady || (!!userId && !activeProfile && !profileError);

  return <AuthContext.Provider value={{ session, profile: activeProfile, loading, profileError, reloadProfile, signIn, signUp, signOut, updateHomeCity, deleteAccount }}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
