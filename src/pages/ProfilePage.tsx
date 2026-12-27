import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMatches } from '../contexts/MatchContext';
import { useAuth } from '../contexts/AuthContext';
import CityChangeModal from '../components/CityChangeModal';
import Header from '../components/Header';
import { errorText } from '../utils/errors';
import { isParticipant } from '../utils/matchView';
export default function ProfilePage(){
  const {currentUser,myMatches,loading}=useMatches();
  const {signOut,updateHomeCity}=useAuth();
  const [params,setParams]=useSearchParams();
  const editing=params.get('stad')==='byt';
  const [error,setError]=useState('');
  const [saving,setSaving]=useState(false);
  const name=currentUser?.username||'Spelare';
  const joined=myMatches.filter(m=>isParticipant(m,currentUser)).length;
  function setEditing(open:boolean){setError('');setParams(open?{stad:'byt'}:{},{replace:true});}
  async function saveCity(city:string){
    if(saving)return;
    setError('');
    setSaving(true);
    try {await updateHomeCity(city);setEditing(false);}
    catch(err){setError(errorText(err,'Kunde inte spara din stad. Försök igen.'));}
    finally {setSaving(false);}
  }
  async function logout(){try{await signOut();}catch{setError('Kunde inte logga ut. Försök igen.');}}
  return <div className="sport-page"><Header/><section className="sport-profile"><div className="sport-profile-avatar">{name.slice(0,2).toUpperCase()}</div><h1 className="sport-title">{name}</h1><p className="sport-muted">{currentUser?.homeCity}</p></section><div className="sport-panel"><p className="sport-eyebrow">Din fotboll</p><h2>{loading?'Laddar matcher…':`${joined} ${joined===1?'anmäld match':'anmälda matcher'}`}</h2><Link to="/matches" className="sport-text-link">Visa mina matcher</Link></div><div className="sport-panel sport-stack"><h2>Din profil</h2><p className="sport-muted">Användarnamn: {currentUser?.username}</p><button className="sport-button sport-secondary" onClick={()=>setEditing(true)}>Ändra hemstad</button>{currentUser?.role==='admin'&&<Link className="sport-button sport-secondary" to="/admin">Administration</Link>}</div>{error&&!editing&&<p className="sport-error" role="alert">{error}</p>}<button className="sport-button sport-outline" onClick={logout}>Logga ut</button>{editing&&<CityChangeModal busy={saving} error={error} initialCity={currentUser?.homeCity} onClose={()=>setEditing(false)} onSave={saveCity}/>}</div>;
}
