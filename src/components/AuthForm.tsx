import type { FormEvent, ReactNode } from 'react';
import '../pages/LoginPage.css';

interface Props {
  title: string; error?: string; busy: boolean; submitLabel: string; busyLabel: string;
  onSubmit: () => void; children: ReactNode; footer?: ReactNode;
}
export default function AuthForm({ title, error, busy, submitLabel, busyLabel, onSubmit, children, footer }: Props) {
  function submit(event: FormEvent) { event.preventDefault(); if (!busy) onSubmit(); }
  return <div className="login-page"><div className="login-container">
    <div className="login-header"><h1>Fotbollsappen</h1><p className="login-tagline">Hitta match. Spela boll.</p></div>
    <form onSubmit={submit} className="login-form">
      <h2>{title}</h2>
      {error && <div className="error-message" role="alert">{error}</div>}
      {children}
      <button type="submit" className="login-button" disabled={busy}>{busy ? busyLabel : submitLabel}</button>
      {footer}
    </form>
  </div></div>;
}
