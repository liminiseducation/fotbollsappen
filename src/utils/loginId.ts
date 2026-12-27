/** Supabase Auth needs an address. This one is derived from the username, is never
    shown and cannot receive mail (.invalid is reserved). Keep in step with
    supabase/functions/register/index.ts. */
export async function loginId(username: string) {
  const name = username.trim().normalize('NFC').toLowerCase();
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(name));
  const hex = [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 40)}@fotbollsappen.invalid`;
}
