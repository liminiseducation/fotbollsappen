import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthForm from '../components/AuthForm';
import Field from '../components/Field';
import { useAuth } from '../contexts/AuthContext';
import { errorText } from '../utils/errors';

export default function RegisterPage() {
  const { signUp } = useAuth();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adult, setAdult] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState('');
  async function submit() {
    const name = username.trim();
    if (name.length < 2) { setError('Användarnamnet måste ha minst 2 tecken.'); return; }
    setError(''); setBusy(true);
    try { if (await signUp(email.trim(), password, name)) setSentTo(email.trim()); }
    catch (err) { setError(errorText(err, 'Kunde inte skapa kontot. Försök igen om en stund.')); }
    finally { setBusy(false); }
  }
  if (sentTo) return <main className="sport-page sport-notice"><div className="sport-empty"><h2>Kolla mejlen</h2><p className="sport-muted">Vi har skickat en länk till {sentTo}. Öppna den i den här webbläsaren för att aktivera kontot.</p><Link className="sport-button" to="/auth/login">Till inloggningen</Link></div></main>;
  return <AuthForm title="Skapa konto" error={error} busy={busy} submitLabel="Skapa konto" busyLabel="Skapar konto…" onSubmit={submit}
    footer={<p className="login-footer">Har du redan ett konto? <Link to="/auth/login" className="login-link">Logga in</Link></p>}>
    <Field id="username" label="Användarnamn" autoComplete="nickname" required maxLength={30} value={username} onValue={setUsername} help="Visas för andra spelare."/>
    <Field id="email" label="E-post" type="email" autoComplete="email" inputMode="email" required value={email} onValue={setEmail} help="Visas inte för andra spelare."/>
    <Field id="password" label="Lösenord" type="password" autoComplete="new-password" required minLength={8} value={password} onValue={setPassword} help="Minst 8 tecken."/>
    <label className="sport-check"><input type="checkbox" required checked={adult} onChange={e => setAdult(e.target.checked)}/><span>Jag är minst 18 år</span></label>
    <p className="sport-muted sport-small">Så hanterar vi dina uppgifter: <Link to="/privacy" className="login-link">integritetspolicy</Link></p>
  </AuthForm>;
}
