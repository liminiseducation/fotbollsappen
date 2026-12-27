import { createClient } from '@supabase/supabase-js';
import { demoFetch } from '../demo/demoBackend';

// Demo builds never contact a real backend. Vite replaces the flag at build
// time, so the demo code is left out of every other build.
export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

const url = DEMO_MODE ? 'https://demo.invalid' : import.meta.env.VITE_SUPABASE_URL;
const key = DEMO_MODE ? 'demo' : import.meta.env.VITE_SUPABASE_ANON_KEY;
if (!url || !key) {
  throw new Error('VITE_SUPABASE_URL och VITE_SUPABASE_ANON_KEY saknas. Se SUPABASE_SETUP.md.');
}

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: !DEMO_MODE, detectSessionInUrl: false },
  global: DEMO_MODE ? { fetch: demoFetch } : {},
});
