import { useState, type FormEvent } from 'react';
import './UserSetupPage.css';
import { useAuth } from '../contexts/AuthContext';
import { errorText } from '../utils/errors';

export default function UserSetupPage() {
  const { updateHomeCity } = useAuth();
  const [homeCity, setHomeCity] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !homeCity.trim()) return;
    setError(''); setBusy(true);
    try { await updateHomeCity(homeCity.trim()); }
    catch (err) { setError(errorText(err, 'Kunde inte spara din stad. Försök igen.')); setBusy(false); }
  }
  return <div className="user-setup-page"><div className="user-setup-container"><div className="user-setup-content">
    <h1 className="user-setup-headline">Vilken stad eller ort bor du i?</h1>
    <p className="user-setup-description">Vi visar matcher nära dig först</p>
    <form onSubmit={submit} className="user-setup-form">
      <input type="text" value={homeCity} onChange={e => setHomeCity(e.target.value)} placeholder="t.ex. Lerum, Rydsgård, Floda" className="user-setup-input" aria-label="Stad eller ort" autoFocus maxLength={50} required/>
      {error && <p className="sport-error" role="alert">{error}</p>}
      <button type="submit" className="user-setup-button" disabled={busy || !homeCity.trim()}>{busy ? 'Sparar…' : 'Fortsätt'}</button>
    </form>
  </div></div></div>;
}
