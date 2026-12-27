// Skapar konto med användarnamn och lösenord, utan e-post.
// Körs utan JWT-kontroll eftersom besökaren ännu inte har något konto.
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (code: string, status = 400) =>
  new Response(JSON.stringify({ code }), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

async function sha256(text: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (request.method !== 'POST') return reply('method_not_allowed', 405);

  let body: { username?: unknown; password?: unknown; adult?: unknown };
  try { body = await request.json(); } catch { return reply('invalid_request'); }
  const username = typeof body?.username === 'string' ? body.username.trim().normalize('NFC') : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (username.length < 2 || username.length > 30) return reply('invalid_username');
  if (password.length < 8 || new TextEncoder().encode(password).length > 72) return reply('weak_password');
  if (body.adult !== true) return reply('adult_confirmation_required');

  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, key, { auth: { persistSession: false, autoRefreshToken: false } });

  const { data: free, error: nameError } = await admin.rpc('username_available', { p_username: username });
  if (nameError) { console.error('username_available', nameError.message); return reply('unavailable', 503); }
  if (!free) return reply('username_taken', 409);

  // Bara ett saltat fingeravtryck av IP-adressen sparas, i högst ett dygn.
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
  const { data: allowed, error: limitError } = await admin.rpc('allow_registration', { p_source: await sha256(`${key}:${ip}`) });
  if (limitError) { console.error('allow_registration', limitError.message); return reply('unavailable', 503); }
  if (!allowed) return reply('over_request_rate_limit', 429);

  const email = `${(await sha256(username.toLowerCase())).slice(0, 40)}@fotbollsappen.invalid`;
  const { error } = await admin.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { username, adult_confirmed: true },
  });
  if (error) {
    console.error('createUser', error.code, error.message);
    if (error.code === 'email_exists') return reply('username_taken', 409);
    if (error.code === 'weak_password') return reply('weak_password');
    return reply('unavailable', 503);
  }
  return reply('ok', 201);
});
