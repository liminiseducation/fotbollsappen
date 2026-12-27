import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthForm from '../components/AuthForm';
import Field from '../components/Field';
import { useAuth } from '../contexts/AuthContext';
import { errorText } from '../utils/errors';

export default function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  async function submit() {
    setError(''); setBusy(true);
    try { await requestPasswordReset(email.trim()); setSent(true); }
    catch (err) { setError(errorText(err, 'Kunde inte skicka mejlet. Försök igen om en stund.')); }
    finally { setBusy(false); }
  }
  if (sent) return <main className="sport-page sport-notice"><div className="sport-empty"><h2>Kolla mejlen</h2><p className="sport-muted">Om adressen har ett konto får du snart en länk. Öppna den i den här webbläsaren.</p><Link className="sport-button" to="/auth/login">Till inloggningen</Link></div></main>;
  return <AuthForm title="Glömt lösenordet?" error={error} busy={busy} submitLabel="Skicka länk" busyLabel="Skickar…" onSubmit={submit}
    footer={<p className="login-footer"><Link to="/auth/login" className="login-link">Till inloggningen</Link></p>}>
    <Field id="email" label="E-post" type="email" autoComplete="email" inputMode="email" required value={email} onValue={setEmail}/>
  </AuthForm>;
}
