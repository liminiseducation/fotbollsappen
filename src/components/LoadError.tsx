import { useMatches } from '../contexts/MatchContext';
export default function LoadError(){
  const {refreshMatches}=useMatches();
  return <div className="sport-empty" role="alert"><h2>Kunde inte hämta matcher</h2><p className="sport-muted">Kontrollera anslutningen och försök igen.</p><button className="sport-button" onClick={refreshMatches}>Försök igen</button></div>;
}
