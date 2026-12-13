import { useState } from 'react';
import { readData, localDate, sportSummary } from '../store/hybridData';
import type { Activity } from '../store/hybridData';
import type { AppUser } from '../store/useStore';
import type { UserProfile } from '../types';
import './HybridHub.css';
type Metric='sessions'|'minutes'|'runKm'|'bikeKm'|'swimM'|'strengthSessions'|'volume'|'reps';
const metrics: {key:Metric;label:string;unit:string}[]=[
 {key:'sessions',label:'Activités',unit:'séances'},{key:'minutes',label:'Temps de sport',unit:'min'},
 {key:'runKm',label:'Course',unit:'km'},{key:'bikeKm',label:'Vélo',unit:'km'},{key:'swimM',label:'Natation',unit:'m'},
 {key:'strengthSessions',label:'Force',unit:'séances'},{key:'volume',label:'Volume de force',unit:'kg'},{key:'reps',label:'Répétitions de force',unit:'rép.'}
];
function activities(user:AppUser|undefined):Activity[]{
 if(!user)return [];
 let rows:Activity[]=[];try{rows=readData('hybrid-data-v1:'+user.profile.id).activities;}catch{/* invalid or unavailable local storage */}
 const gym:Activity[]=user.history.filter(h=>Number.isFinite(h.durationMinutes)&&h.durationMinutes>0).map(h=>({id:'gym-'+h.id,date:h.date.slice(0,10),sport:'Force',minutes:h.durationMinutes,note:h.name,strengthSets:h.exercises.filter(e=>e.exercise.category!=='Cardio').flatMap(e=>e.sets.filter(s=>s.completed).map(s=>({exercise:e.exercise.name,reps:s.reps,weight:s.weight})))}));
 return [...rows,...gym];
}
const format=(n:number)=>n.toLocaleString('fr-FR',{maximumFractionDigits:1});
export default function Duel({currentUser,allUsers,cloudActivities}:{currentUser:UserProfile;allUsers:AppUser[];cloudActivities?:Activity[]}){
 const [opponentId,setOpponentId]=useState('self');
 const [period,setPeriod]=useState('month');
 const today=new Date(),end=localDate(today),first=period==='year'?new Date(today.getFullYear(),0,1):new Date(today.getFullYear(),today.getMonth(),1),from=localDate(first);
 const pastStart=period==='year'?new Date(today.getFullYear()-1,0,1):new Date(today.getFullYear(),today.getMonth()-1,1);
 const pastEnd=new Date(pastStart);pastEnd.setDate(pastEnd.getDate()+Math.round((Date.UTC(today.getFullYear(),today.getMonth(),today.getDate())-Date.UTC(first.getFullYear(),first.getMonth(),first.getDate()))/86400000));
 if(pastEnd>=first)pastEnd.setTime(first.getTime()-86400000);
 const me=allUsers.find(u=>u.profile.id===currentUser.id),others=cloudActivities?[]:allUsers.filter(u=>u.profile.id!==currentUser.id),op=others.find(u=>u.profile.id===opponentId);
 const myRows=cloudActivities??activities(me);
 const mine=sportSummary(myRows,from,end),other=op?sportSummary(activities(op),from,end):sportSummary(myRows,localDate(pastStart),localDate(pastEnd));
 return <div className="hy-hub">
  <header className="hy-hero"><small>MES CHALLENGES</small><h2>Duel multisport</h2><p>Comparaison des activités réelles, sans double saisie ni estimation de calories.</p></header>
  <section className="hy-card hy-fields"><label>Comparer avec<select value={op?opponentId:'self'} onChange={e=>setOpponentId(e.target.value)}><option value="self">Moi-même · période précédente</option>{others.map(u=><option key={u.profile.id} value={u.profile.id}>{u.profile.name}</option>)}</select></label><label>Période<select value={period} onChange={e=>setPeriod(e.target.value)}><option value="month">Mois en cours</option><option value="year">Année en cours</option></select></label><small>{from} → {end}{!op?' · comparaison : '+localDate(pastStart)+' → '+localDate(pastEnd):''}</small></section>
  <section className="hy-card"><h3>{op?'Comparaison entre profils':'Moi aujourd’hui vs moi avant'}</h3>{metrics.map(m=>{const a=mine[m.key],b=other[m.key],max=Math.max(a,b,1);return <div className="hy-trend" key={m.key}><b>{m.label}</b><div className="hy-between"><span>{currentUser.name}</span><b>{format(a)} {m.unit}</b></div><progress max={max} value={a}/><div className="hy-between"><span>{op?.profile.name||'Période précédente'}</span><b>{format(b)} {m.unit}</b></div><progress max={max} value={b}/></div>;})}<small>Les totaux décrivent le volume effectué, pas la qualité de la récupération. Il n’est pas nécessaire de dépasser les autres.</small></section>
  <section className="hy-card"><h3>Source des données</h3><p>{cloudActivities?'Activités du compte authentifié. La comparaison entre comptes est désactivée tant qu’un partage volontaire des statistiques n’est pas disponible.':'Journal hybride de ce navigateur et anciennes séances enregistrées.'}</p><small>Aucune donnée cardiaque, note privée ou mesure de santé n'est affichée dans le duel.</small></section>
 </div>;
}
