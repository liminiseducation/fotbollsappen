import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useMatches } from '../contexts/MatchContext';
import type { UserProfile } from '../contexts/AuthContext';
import type { Match } from '../types';
import Header from '../components/Header';
import { matchDateLabel } from '../utils/matchView';
import { errorText } from '../utils/errors';

export default function AdminPage() {
  const { matches, currentUser, deleteMatch, refreshMatches } = useMatches();
  const [matchFilter, setMatchFilter] = useState('');
  const [userFilter, setUserFilter] = useState('');
  const [users, setUsers] = useState<UserProfile[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    supabase.from('profiles').select('id, username, role, home_city').order('username').then(({ data, error: loadError }) => {
      if (!active) return;
      setUsers((data || []) as UserProfile[]);
      if (loadError) setError('Kunde inte hämta användare.');
    });
    return () => { active = false; };
  }, []);

  async function removeMatch(match: Match) {
    if (!window.confirm(`Radera ”${match.title}”? Det går inte att ångra.`)) return;
    setError('');
    try { await deleteMatch(match.id); } catch (err) { setError(errorText(err, 'Kunde inte radera matchen.')); }
  }
  async function removeUser(user: UserProfile) {
    if (!window.confirm(`Radera kontot ${user.username} och alla matcher som kontot har skapat? Det går inte att ångra.`)) return;
    setError('');
    const { error: removeError } = await supabase.rpc('admin_delete_user', { p_user_id: user.id });
    if (removeError) { setError(errorText(removeError, 'Kunde inte radera användaren.')); return; }
    setUsers(list => (list || []).filter(item => item.id !== user.id));
    await refreshMatches();
  }

  const find = (text: string, query: string) => text.toLowerCase().includes(query.trim().toLowerCase());
  return <div className="sport-page"><Header/><h1 className="sport-title">Administration</h1>
    {error && <p className="sport-error" role="alert">{error}</p>}
    <section className="sport-panel sport-stack"><h2>Matcher i {currentUser?.homeCity}</h2>
      <input aria-label="Sök match" placeholder="Sök match" value={matchFilter} onChange={e => setMatchFilter(e.target.value)}/>
      {matches.filter(m => find(m.title, matchFilter)).map(m => <div className="sport-row sport-between" key={m.id}><span className="sport-admin-name">{m.title}<br/><span className="sport-muted sport-small">{matchDateLabel(m)} · {m.time.slice(0,5)}</span></span><button className="sport-button sport-danger sport-small-button" onClick={() => removeMatch(m)}>Radera</button></div>)}
    </section>
    <section className="sport-panel sport-stack"><h2>Användare</h2>
      <input aria-label="Sök användare" placeholder="Sök användare" value={userFilter} onChange={e => setUserFilter(e.target.value)}/>
      {!users ? <p role="status">Laddar…</p> : users.filter(u => find(u.username, userFilter)).map(u => <div className="sport-row sport-between" key={u.id}><span className="sport-admin-name">{u.username}<br/><span className="sport-muted sport-small">{u.role === 'admin' ? 'Administratör' : 'Spelare'}{u.home_city ? ' · ' + u.home_city : ''}</span></span>{u.id !== currentUser?.id && <button className="sport-button sport-danger sport-small-button" onClick={() => removeUser(u)}>Radera</button>}</div>)}
    </section>
  </div>;
}
