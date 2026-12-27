import { Link } from 'react-router-dom';
import type { Match } from '../types';
import { useMatches } from '../contexts/MatchContext';
import { isParticipant, matchDateLabel, matchFormat } from '../utils/matchView';
import PitchArt from './PitchArt';
export default function MatchCard({match,featured=false}:{match:Match;featured?:boolean}){
 const {currentUser}=useMatches();const joined=isParticipant(match,currentUser);const full=match.players.length>=match.maxPlayers;const progress=match.maxPlayers>0?Math.min(100,match.players.length/match.maxPlayers*100):0;
 return <article className={'sport-match-card '+(featured?'sport-featured':'')}>
 {featured&&<Link to={'/match/'+match.id} className="sport-match-art" tabIndex={-1} aria-hidden="true"><PitchArt compact/><span className="sport-badge">{joined?'Du är med':full?'Fullbokad':'Nästa avspark'}</span></Link>}
 <div className="sport-match-content"><Link to={'/match/'+match.id} className="sport-match-title"><h2>{match.title}</h2></Link><p className="sport-meta">{matchDateLabel(match)} · {match.time.slice(0,5)} · {match.area||match.city}</p><p className="sport-meta">{matchFormat(match)} · {match.surface}{match.isPrivate?' · Privat':''}</p><div className="sport-progress" role="progressbar" aria-label="Anmälda spelare" aria-valuenow={match.players.length} aria-valuemax={match.maxPlayers} aria-valuemin={0}><span style={{width:progress+'%'}}/></div><div className="sport-row sport-between"><span className="sport-muted sport-small">{match.players.length}/{match.maxPlayers} spelare</span><Link to={'/match/'+match.id} className="sport-button sport-small-button">{joined||full?'Visa match':'Gå med'}</Link></div></div></article>;
}
