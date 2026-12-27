import { useState } from 'react';
import AuthForm from '../components/AuthForm';
import Field from '../components/Field';
import { useAuth } from '../contexts/AuthContext';
import { errorText } from '../utils/errors';

export default function NewPasswordPage() {
  const { updatePassword } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit() {
    setError(''); setBusy(true);
    try { await updatePassword(password); }
    catch (err) { setError(errorText(err, 'Kunde inte spara lösenordet. Försök igen.')); }
    finally { setBusy(false); }
  }
  return <AuthForm title="Välj nytt lösenord" error={error} busy={busy} submitLabel="Spara lösenord" busyLabel="Sparar…" onSubmit={submit}>
    <Field id="password" label="Nytt lösenord" type="password" autoComplete="new-password" required minLength={8} value={password} onValue={setPassword} help="Minst 8 tecken."/>
  </AuthForm>;
}
