import { Link } from 'react-router-dom';
import PitchArt from '../components/PitchArt';
export default function AuthPage(){
 return <main className="sport-welcome"><div className="sport-brand">FOTBOLLS<span>APPEN</span></div><PitchArt/><p className="sport-eyebrow">Spontanfotboll nära dig</p><h1>DIN PLAN.<br/>DITT LAG.<br/>NU KÖR VI.</h1><p className="sport-muted">Hitta matcher, samla spelare och lira där du är.</p><div className="sport-welcome-actions"><Link className="sport-button" to="/auth/login">Logga in</Link><Link className="sport-button sport-secondary" to="/auth/register">Skapa konto</Link></div></main>;
}
