import type { ReactNode } from 'react';
import { HashRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { MatchProvider } from './contexts/MatchContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import AppLayout from './components/AppLayout';
import AdminGate from './components/AdminGate';
import UserSetupPage from './pages/UserSetupPage';
import AuthPage from './pages/AuthPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import NewPasswordPage from './pages/NewPasswordPage';
import AdminPage from './pages/AdminPage';
import MatchListPage from './pages/MatchListPage';
import CreateMatchPage from './pages/CreateMatchPage';
import MatchDetailsPage from './pages/MatchDetailsPage';
import MapPage from './pages/MapPage';
import MyMatchesPage from './pages/MyMatchesPage';
import ProfilePage from './pages/ProfilePage';
import PrivacyPage from './pages/PrivacyPage';
import { DEMO_MODE } from './lib/supabase';
import './App.css';

function Notice({ children }: { children: ReactNode }) {
  return <main className="sport-page sport-notice"><div className="sport-empty">{children}</div></main>;
}

/** Everything about who may see what is decided here. The database enforces it. */
function SignedIn() {
  const { loading, session, profile, profileError, reloadProfile, signOut } = useAuth();
  if (loading) return <Notice><p role="status">Laddar…</p></Notice>;
  if (!session) return <Navigate to="/auth" replace />;
  if (profileError || !profile) return <Notice>
    <h2>Kunde inte hämta din profil</h2><p className="sport-muted">Kontrollera anslutningen och försök igen.</p>
    <button className="sport-button" onClick={reloadProfile}>Försök igen</button>
    <button className="sport-button sport-outline" onClick={() => { signOut().catch(console.error); }}>Logga ut</button>
  </Notice>;
  if (!profile.home_city?.trim()) return <UserSetupPage />;
  return <AppLayout><Outlet /></AppLayout>;
}

function SignedOut() {
  const { loading, session } = useAuth();
  if (loading) return <Notice><p role="status">Laddar…</p></Notice>;
  return session ? <Navigate to="/" replace /> : <Outlet />;
}

function Pages() {
  const { recovering } = useAuth();
  if (recovering) return <NewPasswordPage />;
  return <Routes>
    <Route element={<SignedOut />}>
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/auth/login" element={<LoginPage />} />
      <Route path="/auth/register" element={<RegisterPage />} />
      <Route path="/auth/forgot" element={<ForgotPasswordPage />} />
    </Route>
    <Route element={<SignedIn />}>
      <Route path="/" element={<MatchListPage />} />
      <Route path="/map" element={<MapPage />} />
      <Route path="/create" element={<CreateMatchPage />} />
      <Route path="/matches" element={<MyMatchesPage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/match/:id" element={<MatchDetailsPage />} />
      <Route path="/admin" element={<AdminGate><AdminPage /></AdminGate>} />
    </Route>
    <Route path="/privacy" element={<PrivacyPage />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}

export default function App() {
  return <Router><AuthProvider><MatchProvider>
    {DEMO_MODE && <p className="sport-demo">Testversion med påhittade matcher. Hitta på en e-post och ett lösenord för att logga in.</p>}
    <Pages />
  </MatchProvider></AuthProvider></Router>;
}
