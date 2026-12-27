import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMatches } from '../contexts/MatchContext';
import Header from '../components/Header';
import LoadError from '../components/LoadError';
import SportIcon from '../components/SportIcon';
import type { Match } from '../types';
import { matchDateLabel } from '../utils/matchView';
import { useCurrentTime } from '../utils/useCurrentTime';
function coordinates(m: Match){return typeof m.latitude==='number'&&typeof m.longitude==='number'&&Number.isFinite(m.latitude)&&Number.isFinite(m.longitude)&&Math.abs(m.latitude)<=90&&Math.abs(m.longitude)<=180;}
export default function MapPage(){
  const {matches,loading,loadError}=useMatches();
  const [selected,setSelected]=useState('');
  const now=useCurrentTime();
  const upcoming=matches.filter(m=>new Date(`${m.date}T${m.time}`).getTime()>=now-2*60*60*1000).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  const match=upcoming.find(m=>m.id===selected)||upcoming[0];
  const hasCoordinates=match&&coordinates(match);
  const embed=hasCoordinates?`https://www.openstreetmap.org/export/embed.html?bbox=${match.longitude!-0.012},${match.latitude!-0.008},${match.longitude!+0.012},${match.latitude!+0.008}&layer=mapnik&marker=${match.latitude},${match.longitude}`:'';
  return <div className="sport-page"><Header/><p className="sport-eyebrow">Hitta planen</p><h1 className="sport-title">Karta</h1>
    {loadError&&!matches.length?<LoadError/>:hasCoordinates?<iframe className="sport-map" title={`Karta över ${match.title}`} src={embed} loading="lazy" referrerPolicy="no-referrer"/>:<div className="sport-map-empty"><SportIcon name="map"/><h2>{loading?'Laddar matcher…':'Välj var du vill lira'}</h2><p className="sport-muted">{upcoming.length?'De här matcherna saknar sparad kartposition. Öppna platsen i kartan för att hitta rätt.':'Här visas kartan när det finns matcher med en sparad position.'}</p></div>}
    <div className="sport-stack">{upcoming.map(m=><article key={m.id} className="sport-panel"><button className="sport-map-pick" onClick={()=>setSelected(m.id)} aria-pressed={match?.id===m.id}><strong>{m.title}</strong><span>{m.area} · {matchDateLabel(m)} · {m.time.slice(0,5)}</span></button><div className="sport-row sport-wrap"><Link to={`/match/${m.id}`} className="sport-text-link">Visa match</Link><a className="sport-text-link" href={`https://www.openstreetmap.org/search?query=${encodeURIComponent([m.title,m.area,m.city,'Sverige'].filter(Boolean).join(', '))}`} target="_blank" rel="noreferrer">Öppna karta</a></div></article>)}</div>
  </div>;
}
