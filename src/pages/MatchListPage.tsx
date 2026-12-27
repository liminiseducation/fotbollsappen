import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMatches } from '../contexts/MatchContext';
import MatchCard from '../components/MatchCard';
import LoadError from '../components/LoadError';
import Header from '../components/Header';
import { matchesDay, type DayFilter } from '../utils/matchView';
import { useCurrentTime } from '../utils/useCurrentTime';
export default function MatchListPage(){
 const {matches,loading,loadError,currentUser}=useMatches();const [day,setDay]=useState<DayFilter>('Idag');const now=new Date(useCurrentTime());
 const visible=matches.filter(m=>new Date(m.date+'T'+m.time).getTime()>=now.getTime()-2*60*60*1000&&matchesDay(m,day,now)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
 return <div className="sport-page"><Header/><p className="sport-eyebrow">{now.toLocaleDateString('sv-SE',{weekday:'long',day:'numeric',month:'long'})}</p><h1 className="sport-title">Redo att lira?</h1><div className="sport-filters" aria-label="Filtrera matcher">{(['Idag','Imorgon','Helgen','Alla'] as DayFilter[]).map(d=><button key={d} className={'sport-chip '+(day===d?'selected':'')} aria-pressed={day===d} onClick={()=>setDay(d)}>{d}</button>)}</div>
 {loadError&&!matches.length?<LoadError/>:loading?<div className="sport-empty" role="status">Laddar matcher…</div>:visible.length?<><MatchCard match={visible[0]} featured/><div className="sport-section-heading"><h2>Nära dig</h2><Link to="/map" className="sport-text-link">Visa karta</Link></div><p className="sport-muted sport-small">Matcher i {currentUser?.homeCity||'din stad'}</p><div className="sport-stack">{visible.slice(1).map(m=><MatchCard key={m.id} match={m}/>)}{visible.length===1&&<p className="sport-muted">Inga fler matcher den här perioden.</p>}</div></>:<section className="sport-empty"><h2>Planen väntar.</h2><p className="sport-muted">Inga matcher {day==='Alla'?'just nu':'den här perioden'} i {currentUser?.homeCity||'din stad'}. Samla några spelare och starta en egen.</p><Link className="sport-button" to="/create">Skapa match</Link></section>}</div>;
}
