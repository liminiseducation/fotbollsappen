import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { useMatches } from '../contexts/MatchContext';
import PlayerAvatar from '../components/PlayerAvatar';
import PasswordModal from '../components/PasswordModal';
import PitchArt from '../components/PitchArt';
import SportIcon from '../components/SportIcon';
import { isFinished, isParticipant, matchFormat, matchDateLabel } from '../utils/matchView';
import { errorText } from '../utils/errors';
import type { Match } from '../types';

const freeSpots = (count: number) => count === 1 ? 'En plats kvar. Häng med!' : count + ' platser kvar. Häng med!';

export default function MatchDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { matches, myMatches, loading, currentUser, getMatchById, joinMatch, leaveMatch, deleteMatch } = useMatches();
  const match = matches.find(m => m.id === id) || myMatches.find(m => m.id === id);
  const [fetched, setFetched] = useState<Match | null>(null);
  const [fetching, setFetching] = useState(false);
  const [fetchError, setFetchError] = useState(false);
  const [busy, setBusy] = useState(false);
  const actionPending = useRef(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [error, setError] = useState('');
  // Context methods change identity on provider renders. Use the latest method
  // without repeatedly fetching the same missing match.
  const fetchRef = useRef(getMatchById);
  useEffect(() => { fetchRef.current = getMatchById; }, [getMatchById]);
  useEffect(() => {
    let active = true;
    setFetched(null);
    setError('');
    if (!id || match || loading) return;
    setFetching(true);
    setFetchError(false);
    fetchRef.current(id).then(result => {
      if (active) setFetched(result);
    }).catch(() => {
      if (active) setFetchError(true);
    }).finally(() => { if (active) setFetching(false); });
    return () => { active = false; };
  }, [id, match, loading]);

  const selected = match || (fetched?.id === id ? fetched : null);
  const member = selected ? isParticipant(selected, currentUser) : false;
  const creator = !!selected && !!currentUser && selected.createdBy === currentUser.id;
  const players = selected?.players || [];
  const finished = !!selected && isFinished(selected);
  const full = !!selected && players.length >= selected.maxPlayers;

  async function perform(action: 'join' | 'leave' | 'delete', password?: string) {
    if (!selected || !currentUser || actionPending.current) return;
    if (action === 'delete' && !window.confirm('Radera matchen? Det går inte att ångra.')) return;
    actionPending.current = true;
    setBusy(true);
    setError('');
    try {
      if (action === 'join') {
        await joinMatch(selected.id, password);
        setShowPasswordModal(false);
      } else if (action === 'leave') {
        await leaveMatch(selected.id);
      } else {
        await deleteMatch(selected.id);
        navigate('/');
        return;
      }
      // A shared match may belong to a different city than the active list.
      if (!match) setFetched(await fetchRef.current(selected.id).catch(() => selected));
    } catch (err) {
      setError(errorText(err, action === 'join' ? 'Kunde inte gå med i matchen. Försök igen.'
        : action === 'leave' ? 'Kunde inte lämna matchen. Försök igen.'
        : 'Kunde inte radera matchen. Försök igen.'));
    } finally {
      actionPending.current = false;
      setBusy(false);
    }
  }

  return <div className="sport-page">
    <section className="sport-detail-hero">
      <button className="sport-back" aria-label="Tillbaka till matcher" onClick={() => navigate('/')}><SportIcon name="back"/></button>
      <PitchArt compact/>
      <p className="sport-eyebrow">{selected ? matchDateLabel(selected) + ' · ' + selected.time.slice(0,5) : 'Matchdetaljer'}</p>
      <h1 className="sport-details-title">{selected?.title || (loading || fetching ? 'Laddar match…' : 'Matchen hittades inte')}</h1>
    </section>
    {!selected && !loading && !fetching && <div className="sport-empty"><p className="sport-muted">{fetchError ? 'Kunde inte hämta matchen. Försök igen om en stund.' : 'Matchen kan ha tagits bort eller så är länken felaktig.'}</p><button className="sport-button" onClick={() => navigate('/')}>Hitta en match</button></div>}
    {selected && <>
      <div className="sport-info-grid">
        <div className="sport-info-cell"><span>Plats</span><strong>{selected.area || selected.city}</strong></div>
        <div className="sport-info-cell"><span>Spelform</span><strong>{matchFormat(selected)}</strong></div>
        <div className="sport-info-cell"><span>Underlag</span><strong>{selected.surface}</strong></div>
        <div className="sport-info-cell"><span>Platser kvar</span><strong>{Math.max(0, selected.maxPlayers - players.length)} av {selected.maxPlayers}</strong></div>
      </div>
      <section className="sport-panel">
        <p className="sport-eyebrow">{selected.isPrivate ? 'Privat match' : 'Öppen match'}</p>
        <h2>Om matchen</h2>
        <p className="sport-muted">{selected.description || 'Kom och lira! Ingen extra beskrivning har lagts till.'}</p>
        <div className="sport-stack sport-small">
          <span>{selected.hasBall ? 'Boll finns på plats' : 'Ta med boll'}</span>
          <span>{selected.requiresFootballShoes ? 'Fotbollsskor krävs' : 'Fotbollsskor behövs inte'}</span>
          {selected.ageGroup && <span>Åldersgrupp: {selected.ageGroup === 'all' ? 'alla åldrar' : selected.ageGroup === '18_plus' ? '18+' : selected.ageGroup.replace('_', '–') + ' år'}</span>}
          {selected.refereeStatus && <span>{{none:'Spontanspel utan domare',needed:'Domare behövs',contacted:'Domare är kontaktad',confirmed:'Domare är klar'}[selected.refereeStatus] || selected.refereeStatus}</span>}
          {selected.creatorName && <span className="sport-muted">Arrangör: {selected.creatorName}</span>}
        </div>
      </section>
      <section className="sport-panel">
        <div className="sport-row sport-between"><h2>Spelare</h2><strong>{players.length}/{selected.maxPlayers}</strong></div>
        <div className="sport-progress" role="progressbar" aria-label="Anmälda spelare" aria-valuenow={players.length} aria-valuemax={selected.maxPlayers}><span style={{width:Math.min(100,players.length / Math.max(1,selected.maxPlayers)*100)+'%'}}/></div>
        <div className="sport-players">{players.map((player,index) => <div className="sport-player" key={player.id || index}><PlayerAvatar name={player.name}/><span>{player.name}{player.id === currentUser?.id ? ' · du' : ''}</span></div>)}</div>
        <p className="sport-muted sport-small">{finished ? 'Matchen är spelad' : full ? 'Matchen är full' : freeSpots(selected.maxPlayers - players.length)}</p>
      </section>
      {error && !showPasswordModal && <p className="sport-error" role="alert">{error}</p>}
      <div className="sport-action-panel">
        {member ? <><p className="sport-eyebrow">Du är anmäld</p><button className="sport-button sport-secondary" disabled={busy} onClick={() => perform('leave')}>{busy ? 'Vänta…' : 'Lämna match'}</button></>
          : <button className="sport-button" disabled={full || finished || busy || !currentUser} onClick={() => selected.isPrivate ? setShowPasswordModal(true) : perform('join')}>{busy ? 'Vänta…' : finished ? 'Matchen är spelad' : full ? 'Matchen är full' : 'Gå med i match'}</button>}
        {creator && <button className="sport-button sport-danger" disabled={busy} onClick={() => perform('delete')}>Radera match</button>}
      </div>
    </>}
    {showPasswordModal && <PasswordModal busy={busy} onSubmit={password => perform('join',password)} onClose={() => {if(!busy){setShowPasswordModal(false);setError('');}}} errorText={error || null}/>}
  </div>;
}
