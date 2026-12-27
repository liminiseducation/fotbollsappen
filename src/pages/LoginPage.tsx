import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthForm from '../components/AuthForm';
import Field from '../components/Field';
import { useAuth } from '../contexts/AuthContext';
import { errorText } from '../utils/errors';

export default function LoginPage() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit() {
    setError(''); setBusy(true);
    // The router moves on by itself once the session exists.
    try { await signIn(email.trim(), password); }
    catch (err) { setError(errorText(err, 'Kunde inte logga in. Kontrollera anslutningen och försök igen.')); }
    finally { setBusy(false); }
  }
  return <AuthForm title="Logga in" error={error} busy={busy} submitLabel="Logga in" busyLabel="Loggar in…" onSubmit={submit}
    footer={<><p className="login-footer"><Link to="/auth/forgot" className="login-link">Glömt lösenordet?</Link></p><p className="login-footer">Har du inget konto? <Link to="/auth/register" className="login-link">Skapa konto</Link></p></>}>
    <Field id="email" label="E-post" type="email" autoComplete="email" inputMode="email" required value={email} onValue={setEmail}/>
    <Field id="password" label="Lösenord" type="password" autoComplete="current-password" required value={password} onValue={setPassword}/>
  </AuthForm>;
}
