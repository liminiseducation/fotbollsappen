/* Testdata för förhandsvisning och automatiska tester. Ingår inte i produktionsbygget.
   Svarar på samma anrop som Supabase, men sparar bara i den egna webbläsaren. */
import { loginId } from '../utils/loginId';
import { normalizeArea } from '../utils/normalizeArea';
import { localDate } from '../utils/matchView';

type Row = Record<string, unknown>;
type Player = { id: string; match_id: string; player_id: string; player_name: string };
type DemoMatch = Row & { id: string; max_players: number; is_private?: boolean; created_by: string };
type Account = { id: string; email: string; username: string; role: string; home_city: string | null };
type State = { users: Account[]; matches: DemoMatch[]; players: Player[]; current: string | null };

const KEY = 'fotbollsappen-demo';

function seed(): State {
  const now = new Date();
  const start = new Date(now.getTime() + 3 * 3600_000);
  const tomorrow = new Date(now); tomorrow.setDate(now.getDate() + 1);
  const later = new Date(now); later.setDate(now.getDate() + 5);
  const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
  const base = { area: 'Stockholm', city: 'Stockholm', city_key: 'stockholm', created_by: 'host', creator_name: 'Elin', surface: 'Konstgräs', has_ball: true, requires_football_shoes: false, play_style: 'spontanspel', age_group: '18_plus', referee_status: 'none', is_private: false };
  const today = { date: localDate(start), time: `${String(start.getHours()).padStart(2, '0')}:00` };
  const matches: DemoMatch[] = [
    { ...base, ...today, id: 'zinken', title: 'Kvällslir på Zinken', max_players: 14, description: 'Avslappnat spel, alla nivåer är välkomna.', latitude: 59.317, longitude: 18.05 },
    { ...base, ...today, id: 'privat', title: 'Privat kvällslir', max_players: 10, is_private: true, description: 'Testlösenord: boll' },
    { ...base, ...today, id: 'full', title: 'Fullbokad fyrmanna', max_players: 4, surface: 'Grus' },
    { ...base, id: 'imorgon', title: 'Gärdet plan 3', date: localDate(tomorrow), time: '18:00', max_players: 10, surface: 'Naturgräs', latitude: 59.3427, longitude: 18.1 },
    { ...base, id: 'senare', title: 'Torsdagsträning', date: localDate(later), time: '19:30', max_players: 16, play_style: 'träning' },
    { ...base, id: 'historik', title: 'Gårdagens match', date: localDate(yesterday), time: '18:00', max_players: 10 },
  ];
  const squad: Record<string, string[]> = { zinken: ['Elin', 'Amir', 'Jonas', 'Sara', 'Leo', 'Nora'], privat: ['Elin', 'Amir'], full: ['Elin', 'Amir', 'Jonas', 'Sara'], imorgon: ['Elin', 'Leo', 'Nora'], senare: ['Elin'], historik: ['Elin'] };
  const players = Object.entries(squad).flatMap(([match_id, names]) => names.map(name => ({ id: `${match_id}-${name}`, match_id, player_id: name === 'Elin' ? 'host' : name, player_name: name })));
  return { users: [], matches, players, current: null };
}

let memory: State | null = null;
function load(): State {
  if (memory) return memory;
  try { memory = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* use fresh data */ }
  return memory ??= seed();
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch { /* memory only */ } }

const reply = (body: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const fail = (message: string, status = 400) => reply({ message, msg: message, error_code: message, code: message }, status);

function session(user: Account) {
  const account = { id: user.id, aud: 'authenticated', email: user.email, user_metadata: { username: user.username }, app_metadata: {}, created_at: new Date().toISOString() };
  const part = (value: unknown) => btoa(JSON.stringify(value)).replace(/=+$/, '');
  const expires_at = Math.floor(Date.now() / 1000) + 31536000;
  return { access_token: `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ sub: user.id, exp: expires_at })}.ZGVtbw`, token_type: 'bearer', expires_in: 31536000, expires_at, refresh_token: 'demo', user: account };
}

function addAccount(state: State, email: string, username: string, home_city: string | null) {
  const user: Account = { id: crypto.randomUUID(), email, username, role: 'user', home_city };
  state.users.push(user);
  return user;
}

export async function demoFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  await new Promise(resolve => setTimeout(resolve, 120));
  // Lets the automated tests check how the app handles a lost connection.
  if ((window as { __demoOffline?: boolean }).__demoOffline) throw new TypeError('Failed to fetch');
  const state = load();
  const url = new URL(input instanceof Request ? input.url : String(input));
  const method = (init.method || 'GET').toUpperCase();
  const body = init.body ? JSON.parse(String(init.body)) : {};
  const eq = (name: string) => url.searchParams.get(name)?.replace(/^eq\./, '');
  const path = url.pathname.replace(/^\/(auth|rest|functions)\/v1\//, '');
  const me = state.users.find(user => user.id === state.current);

  if (path === 'register') {
    if (['elin', ...state.users.map(user => user.username.toLowerCase())].includes(String(body.username).toLowerCase())) return fail('username_taken', 409);
    addAccount(state, await loginId(body.username), body.username, null); save();
    return reply({ code: 'ok' }, 201);
  }
  if (path === 'token') {
    if (body.password === 'fel') return fail('invalid_credentials');
    const user = state.users.find(item => item.email === body.email) || addAccount(state, body.email, 'Testspelare', 'Stockholm');
    state.current = user.id; save();
    return reply(session(user));
  }
  if (path === 'logout') { state.current = null; save(); return reply(null, 204); }
  if (!me) return fail('not_authenticated', 401);
  if (path === 'user') return reply(session(me).user);

  if (path === 'profiles') {
    // Lets the automated tests change the role while the app is open.
    me.role = (window as { __demoRole?: string }).__demoRole ?? me.role;
    if (method === 'PATCH') { me.home_city = body.home_city; save(); }
    const single = new Headers(init.headers).get('Accept')?.includes('pgrst.object');
    return reply(single ? me : [me]);
  }
  if (path === 'matches') {
    const id = eq('id');
    if (method === 'DELETE') {
      const removed = state.matches.filter(match => match.id === id && match.created_by === me.id);
      state.matches = state.matches.filter(match => !removed.includes(match)); save();
      return reply(removed.map(match => ({ id: match.id })));
    }
    const city = eq('city_key');
    const ids = url.searchParams.get('id')?.match(/^in\.\((.*)\)$/)?.[1].split(',').map(value => value.replaceAll('"', ''));
    const creator = eq('created_by');
    const rows = state.matches
      .filter(match => creator ? match.created_by === creator : ids ? ids.includes(match.id) : id ? match.id === id : !city || match.city_key === city)
      .map(match => ({ ...match, match_players: state.players.filter(player => player.match_id === match.id) }));
    return reply(rows);
  }
  if (path === 'match_players') {
    if (method === 'DELETE') {
      state.players = state.players.filter(player => !(player.match_id === eq('match_id') && player.player_id === me.id)); save();
      return reply(null, 204);
    }
    return reply(state.players.filter(player => player.player_id === me.id));
  }
  if (path === 'rpc/delete_my_account') {
    state.users = state.users.filter(user => user !== me);
    state.matches = state.matches.filter(match => match.created_by !== me.id);
    state.players = state.players.filter(player => player.player_id !== me.id);
    state.current = null; save();
    return reply(null, 204);
  }
  if (path === 'rpc/create_match') {
    const id = crypto.randomUUID();
    state.matches.push({ ...body.p_match, id, city: body.p_match.area, city_key: normalizeArea(body.p_match.area), created_by: me.id, creator_name: me.username });
    state.players.push({ id: crypto.randomUUID(), match_id: id, player_id: me.id, player_name: me.username }); save();
    return reply(id);
  }
  if (path === 'rpc/join_match_secure') {
    const match = state.matches.find(item => item.id === body.p_match_id);
    if (!match) return fail('match_not_found');
    if (match.is_private && match.created_by !== me.id && body.p_password !== 'boll') return fail('invalid_password');
    const squad = state.players.filter(player => player.match_id === match.id);
    if (squad.length >= match.max_players) return fail('match_full');
    if (!squad.some(player => player.player_id === me.id)) state.players.push({ id: crypto.randomUUID(), match_id: match.id, player_id: me.id, player_name: me.username });
    save();
    return reply(null, 204);
  }
  return fail('not_found', 404);
}
