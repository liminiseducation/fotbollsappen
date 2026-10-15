import { createClient } from '@supabase/supabase-js';

export default async function handler(request, response) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return response.status(405).json({ ok: false });
  }

  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || request.headers.authorization !== `Bearer ${cronSecret}`) {
    return response.status(401).json({ ok: false });
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;
  const activityEmail = process.env.SUPABASE_ACTIVITY_EMAIL;
  const activityPassword = process.env.SUPABASE_ACTIVITY_PASSWORD;

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error('Keep-alive: missing Supabase project configuration');
    return response.status(500).json({ ok: false });
  }

  if (!activityEmail || !activityPassword) {
    console.error('Keep-alive: missing activity user credentials');
    return response.status(500).json({ ok: false });
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: activityEmail,
      password: activityPassword,
    });

    if (authError || !authData?.user) {
      console.error('Keep-alive: activity user authentication failed', authError);
      return response.status(401).json({ ok: false });
    }

    const { data: matchesData, error: matchesError } = await supabase
      .from('matches')
      .select('id')
      .limit(1);

    if (matchesError) {
      console.error('Keep-alive: matches query failed', matchesError);
      return response.status(502).json({ ok: false });
    }

    const { data: matchPlayersData, error: matchPlayersError } = await supabase
      .from('match_players')
      .select('match_id')
      .limit(1);

    if (matchPlayersError) {
      console.error('Keep-alive: match_players query failed', matchPlayersError);
      return response.status(502).json({ ok: false });
    }

    const { data: profilesData, error: profilesError } = await supabase
      .from('profiles')
      .select('id')
      .limit(1);

    if (profilesError) {
      console.error('Keep-alive: profiles query failed', profilesError);
      return response.status(502).json({ ok: false });
    }

    return response.status(200).json({
      ok: true,
      authenticated: true,
      matches: matchesData?.length ?? 0,
      matchPlayers: matchPlayersData?.length ?? 0,
      profiles: profilesData?.length ?? 0,
    });
  } catch (error) {
    console.error('Keep-alive: authenticated activity failed', error);
    return response.status(502).json({ ok: false });
  }
}
