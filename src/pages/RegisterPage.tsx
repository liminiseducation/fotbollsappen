import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthForm from '../components/AuthForm';
import Field from '../components/Field';
import { useAuth } from '../contexts/AuthContext';
import { errorText } from '../utils/errors';

export default function RegisterPage() {
  const { signUp } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [adult, setAdult] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit() {
    const name = username.trim();
    if (name.length < 2) { setError('Användarnamnet måste ha minst 2 tecken.'); return; }
    setError(''); setBusy(true);
    try { await signUp(name, password); }
    catch (err) { setError(errorText(err, 'Kunde inte skapa kontot. Försök igen om en stund.')); }
    finally { setBusy(false); }
  }
  return <AuthForm title="Skapa konto" error={error} busy={busy} submitLabel="Skapa konto" busyLabel="Skapar konto…" onSubmit={submit}
    footer={<p className="login-footer">Har du redan ett konto? <Link to="/auth/login" className="login-link">Logga in</Link></p>}>
    <Field id="username" label="Användarnamn" autoComplete="username" autoCapitalize="none" required maxLength={30} value={username} onValue={setUsername} help="Visas för andra spelare."/>
    <Field id="password" label="Lösenord" type="password" autoComplete="new-password" required minLength={8} value={password} onValue={setPassword} help="Minst 8 tecken. Spara det, för det går inte att återställa."/>
    <label className="sport-check"><input type="checkbox" required checked={adult} onChange={e => setAdult(e.target.checked)}/><span>Jag är minst 18 år</span></label>
    <p className="sport-muted sport-small">Så hanterar vi dina uppgifter: <Link to="/privacy" className="login-link">integritetspolicy</Link></p>
  </AuthForm>;
}
