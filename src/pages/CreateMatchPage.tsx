import { useState, useEffect, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMatches } from '../contexts/MatchContext';
import type { User } from '../types';
import { errorText } from '../utils/errors';
import { findPlaces, type Place } from '../utils/places';
import { localDate } from '../utils/matchView';
import './CreateMatchPage.css';

// Predefined location suggestions removed for public/native release.

type CreateMatchFormState = {
  title: string;
  area: string;
  date: string;
  time: string;
  maxPlayers: string;
  surface: 'Grus' | 'Konstgräs' | 'Naturgräs' | 'Asfalt';
  hasBall: boolean;
  requiresFootballShoes: boolean;
  playStyle: '' | 'spontanspel' | 'träning' | 'match';
  description: string;
  privateMatch?: boolean;
  password?: string;
  ageGroup: '' | '6_9' | '10_12' | '13_15' | '16_18' | '18_plus' | 'all';
  refereeStatus: '' | 'none' | 'needed' | 'contacted' | 'confirmed';
};

function CreateMatchPage() {
  const navigate = useNavigate();
  const { addMatch, currentUser } = useMatches();

  const user: User | null = currentUser || null;
  const homeCity = user?.homeCity || '';

  const STORAGE_KEY = 'createMatchForm';

  const defaultForm: CreateMatchFormState = {
    title: '',
    area: homeCity,
    date: '',
    time: '',
    maxPlayers: '10',
    surface: 'Konstgräs' as 'Grus' | 'Konstgräs' | 'Naturgräs' | 'Asfalt',
    hasBall: false,
    requiresFootballShoes: false,
    playStyle: '' as '' | 'spontanspel' | 'träning' | 'match',
    description: '',
    privateMatch: false,
    password: '',
    ageGroup: '',
    refereeStatus: '',
  };

  const [formData, setFormData] = useState<CreateMatchFormState>(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<CreateMatchFormState>;
        return { ...defaultForm, ...parsed } as CreateMatchFormState;
      }
    } catch {
      // ignore parse errors
    }
    return defaultForm;
  });
  // For training-specific numeric input: allow empty while typing and
  // represent value as number | null per requirements.
  const [trainingParticipants, setTrainingParticipants] = useState<number | null>(null);

  const [ageGroupTouched, setAgeGroupTouched] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const [placeError, setPlaceError] = useState('');
  const [searching, setSearching] = useState(false);

  // A position belongs to the text it was found for.
  function changePlace(field: 'area' | 'title', value: string) {
    setFormData(prev => ({ ...prev, [field]: value }));
    setPlace(null); setPlaces(null); setPlaceError('');
  }
  async function searchPlace() {
    if (searching) return;
    if (!formData.title.trim() || !formData.area.trim()) { setPlaceError('Fyll i ort och platsnamn först.'); return; }
    setSearching(true); setPlaceError(''); setPlace(null);
    try { setPlaces(await findPlaces(formData.title.trim(), formData.area.trim())); }
    catch { setPlaceError('Kunde inte söka just nu. Du kan publicera matchen ändå.'); }
    finally { setSearching(false); }
  }

  // Persist form to sessionStorage on change so it survives remounts/refreshes
  useEffect(() => {
    try {
      // The match password stays out of browser storage.
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...formData, password: '' }));
    } catch {
      // ignore storage errors
    }
  }, [formData]);

  const clearSavedForm = () => {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    if (!formData.ageGroup) { setAgeGroupTouched(true); setError('Välj en åldersgrupp.'); return; }
    const training = formData.playStyle === 'träning';
    const maxPlayers = training ? trainingParticipants : parseInt(formData.maxPlayers, 10);
    if (!maxPlayers || maxPlayers < 2 || maxPlayers > 50) { setError('Ange 2–50 deltagare för träningen.'); return; }
    const password = formData.privateMatch ? formData.password || '' : '';
    if (formData.privateMatch && password.length < 4) { setError('Lösenordet till en privat match måste ha minst 4 tecken.'); return; }
    if (new Date(`${formData.date}T${formData.time}`).getTime() < Date.now()) { setError('Tiden har redan passerat. Välj en senare tid.'); return; }

    setSubmitting(true);
    try {
      const id = await addMatch({
        title: formData.title.trim(), area: formData.area.trim(), date: formData.date, time: formData.time,
        maxPlayers, surface: formData.surface, hasBall: formData.hasBall,
        requiresFootballShoes: formData.requiresFootballShoes, playStyle: formData.playStyle || undefined,
        description: formData.description.trim() || undefined, ageGroup: formData.ageGroup,
        refereeStatus: training ? undefined : formData.refereeStatus || undefined,
        isPrivate: !!formData.privateMatch, password: password || undefined,
        latitude: place?.latitude, longitude: place?.longitude,
      });
      clearSavedForm();
      navigate(`/match/${id}`, { replace: true });
    } catch (err) {
      setError(errorText(err, 'Kunde inte skapa matchen. Försök igen.'));
    } finally {
      setSubmitting(false);
    }
  };

  // When user navigates back/cancels, clear the saved draft
  const handleCancel = () => {
    clearSavedForm();
    navigate(-1);
  };

  return (
    <div className="create-match-page">
        <header className="create-header">
        <button onClick={handleCancel} className="back-button">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M12.5 15L7.5 10L12.5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Tillbaka
        </button>
        <h1 className="create-title">Skapa match</h1>
      </header>

      <form onSubmit={handleSubmit} className="create-form">
        
        <section className="form-section">
          <h2 className="section-heading">Plats</h2>
          
          <div className="form-field">
            <label htmlFor="area" className="field-label">
              Stad eller ort <span className="field-required">*</span>
            </label>
            <input
              type="text"
              id="area"
              name="area"
              className="text-input"
              value={formData.area}
              onChange={(e) => changePlace('area', e.target.value)}
              placeholder="t.ex. Lerum, Floda, Kungälv"
              maxLength={50}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="title" className="field-label">
              Platsnamn
            </label>
            <input
              type="text"
              id="title"
              name="title"
              className="text-input"
              value={formData.title}
              onChange={(e) => changePlace('title', e.target.value)}
              placeholder="T.ex. Vasaparken Plan 2"
              maxLength={100}
              required
            />
          </div>

          <div className="form-field">
            <button type="button" className="sport-button sport-secondary sport-find" disabled={searching} onClick={searchPlace}>{searching ? 'Söker…' : 'Hitta platsen på kartan'}</button>
            {placeError && <p className="sport-error" role="alert">{placeError}</p>}
            {place ? <p className="field-helper" role="status">Vald plats: {place.name}</p>
              : places?.length ? <div className="sport-places">{places.map(item => <button type="button" key={item.id} onClick={() => setPlace(item)}>{item.name}</button>)}</div>
              : places ? <p className="field-helper" role="status">Ingen träff. Prova ett annat namn, eller publicera utan karta.</p>
              : <p className="field-helper">Valfritt. Visar matchen på kartan.</p>}
            {!!places?.length && <p className="field-helper">Platsdata © <a className="sport-text-link" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a></p>}
          </div>

          <div className="form-field">
            <label className="field-label">
              <input
                type="checkbox"
                name="privateMatch"
                checked={!!formData.privateMatch}
                onChange={(e) => setFormData((prev) => ({ ...prev, privateMatch: e.target.checked }))}
                style={{ marginRight: 8 }}
              />
              Privat match
            </label>
            {formData.privateMatch && (
              <input
                type="password"
                id="matchPassword"
                name="matchPassword"
                className="text-input"
                value={formData.password}
                onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))}
                placeholder="Minst 4 tecken"
                aria-label="Lösenord för privat match"
                autoComplete="off"
                minLength={4}
                maxLength={72}
                required
              />
            )}
          </div>
        </section>

        <section className="form-section">
          <h2 className="section-heading">Tid</h2>
          
          <div className="form-row">
            <div className="form-field">
              <label htmlFor="date" className="field-label">
                Datum
              </label>
              <input
                type="date"
                id="date"
                name="date"
                className="date-input"
                value={formData.date}
                onChange={(e) => setFormData((prev: CreateMatchFormState) => ({ ...prev, date: e.target.value }))}
                min={localDate(new Date())}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="time" className="field-label">
                Tid
              </label>
              <input
                type="time"
                id="time"
                name="time"
                className="time-input"
                value={formData.time}
                onChange={(e) => setFormData((prev: CreateMatchFormState) => ({ ...prev, time: e.target.value }))}
                required
              />
            </div>
          </div>
        </section>

        <section className="form-section">
          <h2 className="section-heading">Detaljer</h2>

          <div className="form-field">
            <label htmlFor="playStyle" className="field-label">
              Spelstil (valfritt)
            </label>
            <select
              id="playStyle"
              name="playStyle"
              className="select-input"
              value={formData.playStyle}
              onChange={(e) => setFormData((prev: CreateMatchFormState) => ({ ...prev, playStyle: e.target.value as '' | 'spontanspel' | 'träning' | 'match' }))}
            >
              <option value="">Ingen vald</option>
              <option value="spontanspel">Spontanspel</option>
              <option value="träning">Träning</option>
              <option value="match">Match</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="ageGroup" className="field-label">
              Åldersgrupp <span className="field-required">*</span>
            </label>
            <select
              id="ageGroup"
              name="ageGroup"
              className="select-input"
              value={formData.ageGroup}
              onChange={(e) => {
                setFormData((prev: CreateMatchFormState) => ({ ...prev, ageGroup: e.target.value as CreateMatchFormState['ageGroup'] }));
                setAgeGroupTouched(true);
              }}
              onBlur={() => setAgeGroupTouched(true)}
              required
            >
              <option value="">Välj åldersgrupp</option>
              <option value="6_9">6–9 år</option>
              <option value="10_12">10–12 år</option>
              <option value="13_15">13–15 år</option>
              <option value="16_18">16–18 år</option>
              <option value="18_plus">18+</option>
              <option value="all">Alla åldrar</option>
            </select>
            {ageGroupTouched && !formData.ageGroup && (
              <p className="field-error">Välj en åldersgrupp för att fortsätta.</p>
            )}
          </div>

          <div className="form-field">
            {formData.playStyle !== 'träning' && (
              <>
                <label htmlFor="refereeStatus" className="field-label">Domare</label>
                <select
                  id="refereeStatus"
                  name="refereeStatus"
                  className="select-input"
                  value={formData.refereeStatus}
                  onChange={(e) => setFormData((prev: CreateMatchFormState) => ({ ...prev, refereeStatus: e.target.value as CreateMatchFormState['refereeStatus'] }))}
                >
                  <option value="">Ingen vald</option>
                  <option value="none">Ingen domare (spontanspel)</option>
                  <option value="needed">Domare behövs</option>
                  <option value="contacted">Domare är kontaktad</option>
                  <option value="confirmed">Domare är klar</option>
                </select>
                <p className="field-helper">Valfritt</p>
              </>
            )}
          </div>

          {/* Player selection: behavior depends on selected `playStyle` */}
          <div className="form-field">
            <label htmlFor="maxPlayers" className="field-label">Spelare</label>
            {formData.playStyle === 'träning' ? (
              <div>
                <input
                  id="maxPlayers"
                  name="maxPlayers"
                  type="number"
                  className="text-input"
                  min={2}
                  max={50}
                  value={trainingParticipants ?? ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '') {
                      setTrainingParticipants(null);
                    } else {
                      const n = Number(val);
                      if (!Number.isNaN(n)) setTrainingParticipants(n);
                    }
                  }}
                />
                <p className="field-helper">Ange totalt antal deltagare vid träning.</p>
              </div>
            ) : (
              <select
                id="maxPlayers"
                name="maxPlayers"
                className="select-input"
                value={formData.maxPlayers}
                onChange={(e) => setFormData((prev: CreateMatchFormState) => ({ ...prev, maxPlayers: e.target.value }))}
                required
              >
                <option value="4">4 spelare (2 mot 2)</option>
                <option value="6">6 spelare (3 mot 3)</option>
                <option value="10">10 spelare (5 mot 5)</option>
                <option value="14">14 spelare (7 mot 7)</option>
                <option value="18">18 spelare (9 mot 9)</option>
                <option value="22">22 spelare (11 mot 11)</option>
              </select>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="surface" className="field-label">
              Underlag
            </label>
            <select
              id="surface"
              name="surface"
              className="select-input"
              value={formData.surface}
              onChange={(e) => setFormData((prev: CreateMatchFormState) => ({ ...prev, surface: e.target.value as 'Grus' | 'Konstgräs' | 'Naturgräs' | 'Asfalt' }))}
              required
            >
              <option value="Konstgräs">Konstgräs</option>
              <option value="Naturgräs">Naturgräs</option>
              <option value="Grus">Grus</option>
              <option value="Asfalt">Asfalt</option>
            </select>
          </div>

          <label className="checkbox-field">
            <input
              type="checkbox"
              name="hasBall"
              checked={formData.hasBall}
              onChange={(e) => setFormData((prev: CreateMatchFormState) => ({ ...prev, hasBall: e.target.checked }))}
              className="checkbox-input"
            />
            <span className="checkbox-label">Fotboll finns</span>
          </label>

          <div className="checkbox-field-wrapper">
            <label className={`checkbox-field ${(formData.surface === 'Konstgräs' || formData.surface === 'Naturgräs') && !formData.requiresFootballShoes ? 'checkbox-field-suggested' : ''}`}>
              <input
                type="checkbox"
                name="requiresFootballShoes"
                checked={formData.requiresFootballShoes}
                onChange={(e) => setFormData((prev: CreateMatchFormState) => ({ ...prev, requiresFootballShoes: e.target.checked }))}
                className="checkbox-input"
              />
              <span className="checkbox-label">Fotbollsskor krävs</span>
            </label>
            {(formData.surface === 'Konstgräs' || formData.surface === 'Naturgräs') && !formData.requiresFootballShoes && (
              <p className="checkbox-suggestion">Rekommenderas på gräs och konstgräs</p>
            )}
          </div>
        </section>

        <section className="form-section">
          <h2 className="section-heading">Meddelande (valfritt)</h2>
          
          <div className="form-field">
            <label htmlFor="description" className="field-label">
              Beskriv matchen
            </label>
            <textarea
              id="description"
              name="description"
              className="textarea-input"
              value={formData.description}
              onChange={(e) => setFormData((prev: CreateMatchFormState) => ({ ...prev, description: e.target.value }))}
              placeholder="T.ex. Avslappnad match, alla nivåer välkomna!"
              rows={3}
              maxLength={1000}
            />
          </div>
        </section>

        {error && <p className="sport-error" role="alert">{error}</p>}
        <div className="form-actions">
          <button type="button" className="cancel-button" onClick={handleCancel}>Avbryt</button>
          <button type="submit" className="submit-button" disabled={submitting}>{submitting ? 'Skapar match…' : 'Publicera match'}</button>
        </div>
      </form>
    </div>
  );
}

export default CreateMatchPage;
