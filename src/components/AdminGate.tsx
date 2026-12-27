import type { ReactNode } from 'react';
import { useAuth } from '../contexts/AuthContext';
// Hides the page only. The database decides what an administrator may do.
export default function AdminGate({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  return profile?.role === 'admin' ? <>{children}</> : <div className="sport-page"><p className="sport-empty">Endast administratörer kan se denna sida.</p></div>;
}
