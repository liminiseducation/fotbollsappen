import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMatches } from '../contexts/MatchContext';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import CityChangeModal from '../components/CityChangeModal';
import Header from '../components/Header';
import { isParticipant } from '../utils/matchView';
export default function ProfilePage(){
  const {currentUser,setCurrentUser,matches,setSelectedArea}=useMatches();
  const {signOut}=useAuth();
  const navigate=useNavigate();
  const [editing,setEditing]=useState(false);
  const [error,setError]=useState('');
  const [saving,setSaving]=useState(false);
  const name=currentUser?.name||currentUser?.username||'Spelare';
  const joined=matches.filter(m=>isParticipant(m,currentUser)).length;
  async function saveCity(city:string){
    if(!currentUser || saving)return;
    setError('');
    setSaving(true);
    try {
      const {error:saveError}=await supabase.from('users').update({home_city:city}).eq('id',currentUser.id);
      if(saveError) throw saveError;
      setCurrentUser({...currentUser,homeCity:city});setSelectedArea(city);setEditing(false);
    } catch {setError('Kunde inte spara din stad. Försök igen.');}
    finally {setSaving(false);}
  }
  async function logout(){try{await signOut();setCurrentUser(null);navigate('/auth',{replace:true});}catch{setError('Kunde inte logga ut. Försök igen.');}}
  return <div className="sport-page"><Header/><section className="sport-profile"><div className="sport-profile-avatar">{name.slice(0,2).toUpperCase()}</div><h1 className="sport-title">{name}</h1><p className="sport-muted">{currentUser?.homeCity}</p></section><div className="sport-panel"><p className="sport-eyebrow">Din fotboll i {currentUser?.homeCity}</p><h2>{joined} anmälda matcher</h2><Link to="/matches" className="sport-text-link">Visa mina matcher</Link></div><div className="sport-panel sport-stack"><h2>Din profil</h2><p className="sport-muted">Användarnamn: {currentUser?.username}</p><button className="sport-button sport-secondary" onClick={()=>setEditing(true)}>Ändra hemstad</button>{currentUser?.role==='admin'&&<Link className="sport-button sport-secondary" to="/admin">Administration</Link>}</div>{error&&<p className="sport-error" role="alert">{error}</p>}<button className="sport-button sport-outline" onClick={logout}>Logga ut</button><CityChangeModal busy={saving} error={error} open={editing} initialCity={currentUser?.homeCity} onClose={()=>setEditing(false)} onSave={saveCity}/></div>;
}
