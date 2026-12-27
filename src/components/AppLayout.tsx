import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import SportIcon from './SportIcon';
import './AppLayout.css';
export default function AppLayout({ children }: { children: ReactNode }) {
  return <div className="app-layout"><div className="app-container"><main className="sport-main">{children}</main><nav className="sport-nav" aria-label="Huvudmeny"><NavLink to="/" end><SportIcon name="home"/><span>Hem</span></NavLink><NavLink to="/map"><SportIcon name="map"/><span>Karta</span></NavLink><NavLink to="/create" className="sport-create-link" aria-label="Skapa match"><SportIcon name="plus"/></NavLink><NavLink to="/matches"><SportIcon name="ball"/><span>Matcher</span></NavLink><NavLink to="/profile"><SportIcon name="user"/><span>Profil</span></NavLink></nav></div></div>;
}
