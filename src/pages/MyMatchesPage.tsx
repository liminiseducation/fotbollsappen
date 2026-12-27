import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMatches } from '../contexts/MatchContext';
import Header from '../components/Header';
import MatchCard from '../components/MatchCard';
import LoadError from '../components/LoadError';
import { useCurrentTime } from '../utils/useCurrentTime';
export default function MyMatchesPage(){
  const { myMatches,loading,loadError }=useMatches();
  const [past,setPast]=useState(false);
  const now=useCurrentTime();
  const mine=myMatches.filter(m=>((new Date(`${m.date}T${m.time}`).getTime()<now)===past)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)*(past?-1:1));
  return <div className="sport-page"><Header /><p className="sport-eyebrow">Din fotboll</p><h1 className="sport-title">Mina matcher</h1><p className="sport-muted">Matcher du är anmäld till eller ordnar</p><div className="sport-tabs"><button aria-pressed={!past} className={!past?'selected':''} onClick={()=>setPast(false)}>Kommande</button><button aria-pressed={past} className={past?'selected':''} onClick={()=>setPast(true)}>Historik</button></div><div className="sport-stack">{loadError&&!myMatches.length?<LoadError/>:loading?<p role="status">Laddar…</p>:mine.length?mine.map(m=><MatchCard key={m.id} match={m}/>):<div className="sport-empty"><h2>{past?'Ingen historik här ännu':'Dags för nästa match?'}</h2><p className="sport-muted">{past?'Matcher du har spelat visas här.':'Hitta en match eller samla ditt eget lag.'}</p><Link className="sport-button" to="/">Hitta match</Link></div>}</div></div>;
}
