import { Link } from 'react-router-dom';
import { useMatches } from '../contexts/MatchContext';
import SportIcon from './SportIcon';
export default function Header(){
 const {currentUser}=useMatches();const name=currentUser?.username||'Spelare';
 return <header className="sport-header"><div><Link to="/" className="sport-brand">FOTBOLLS<span>APPEN</span></Link><Link to="/profile?stad=byt" className="sport-location" aria-label={'Byt stad, nu '+(currentUser?.homeCity||'ingen vald')}><SportIcon name="pin"/>{currentUser?.homeCity||'Välj stad'}</Link></div><Link to="/profile" className="sport-avatar" aria-label="Öppna din profil">{name.trim().slice(0,2).toUpperCase()}</Link></header>;
}
