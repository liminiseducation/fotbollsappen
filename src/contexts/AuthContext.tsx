import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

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
  recovering: boolean;
  reloadProfile: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  /** Resolves to true when the user must confirm the address by email first. */
  signUp: (email: string, password: string, username: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  updateHomeCity: (city: string) => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileError, setProfileError] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const userId = session?.user.id;

  useEffect(() => {
    // The previous version kept a user object here and trusted it on startup.
    try { localStorage.removeItem('grus-gras-user'); } catch { /* storage may be blocked */ }
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      setSessionReady(true);
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
      if (event === 'SIGNED_OUT') { setRecovering(false); setProfile(null); }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    supabase.from('profiles').select('id, username, role, home_city').eq('id', userId).maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        setProfile(data as UserProfile | null);
        setProfileError(!!error || !data);
      });
    return () => { active = false; };
  }, [userId, attempt]);

  const reloadProfile = useCallback(() => { setProfileError(false); setAttempt(n => n + 1); }, []);

  async function signIn(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }

  async function signUp(email: string, password: string, username: string) {
    const { data: available, error: nameError } = await supabase.rpc('username_available', { p_username: username });
    if (nameError) throw nameError;
    if (!available) throw new Error('username_taken');
    const { data, error } = await supabase.auth.signUp({
      email, password, options: { data: { username, adult_confirmed: true }, emailRedirectTo: window.location.origin },
    });
    if (error) throw error;
    return !data.session;
  }

  async function signOut() {
    // Local scope also works without a connection.
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) throw error;
  }

  async function requestPasswordReset(email: string) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
    if (error) throw error;
  }

  async function updatePassword(password: string) {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    setRecovering(false);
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

  return <AuthContext.Provider value={{ session, profile: activeProfile, loading, profileError, recovering, reloadProfile, signIn, signUp, signOut, requestPasswordReset, updatePassword, updateHomeCity, deleteAccount }}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
