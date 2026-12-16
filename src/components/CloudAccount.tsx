import { useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { useCloudSync } from '../store/cloudSync';
import { readData, emptyData, parseData } from '../store/hybridData';
import type { HybridData } from '../store/hybridData';
import Layout from './Layout';
import HybridHub from './HybridHub';
import Duel from './Duel';
import ActivityConnections from './ActivityConnections';
import AthleteSetup from './AthleteSetup';
import BackupHistory from './BackupHistory';
import { legacyPlan,monday,plannedSessions,sessionKey,addDays } from './HybridPlanner';
import { suggestLink,canAutoLink,attachActivity } from '../store/coach';
import { localDate } from '../store/hybridData';
import './HybridHub.css';

function exportCopy(data:HybridData,label:string){
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='hybrid-'+label+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function legacyChoices(){
 try{
  const active=localStorage.getItem('baddys-current-user-id');
  const ids=new Set<string>();
  for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k?.startsWith('hybrid-data-v1:'))ids.add(k.slice('hybrid-data-v1:'.length));if(k?.startsWith('hybrid-week-v1:')){const parts=k.split(':');if(parts[1])ids.add(parts[1]);}}
  const local=JSON.parse(localStorage.getItem('hybrid-local-profiles-v1')||'[]');
  return [...ids].map(id=>({id,label:(Array.isArray(local)?local.find(u=>u?.profile?.id===id)?.profile?.name:undefined)||(id===active?'Ancien profil actif':'Ancien profil '+id.slice(-6)),active:id===active})).sort((a,b)=>Number(b.active)-Number(a.active));
 }catch{return [];}
}
export default function CloudAccount({user,onLogout}:{user:User;onLogout:()=>Promise<void>}){
 const sync=useCloudSync(user.id);
 const [tab,setTab]=useState('hybrid'),[nav,setNav]=useState(0),[choice,setChoice]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const [choices]=useState(legacyChoices);
 const initialized=useRef(false);
 useEffect(()=>{if(sync.status==='ready'&&sync.revision===0&&!sync.hasPending&&!initialized.current){initialized.current=true;sync.save(emptyData());}},[sync.status,sync.revision,sync.hasPending,sync.save]);
 useEffect(()=>{
  if(sync.status!=='ready'||sync.hasPending||!sync.data.autoLinkApple)return;
  const now=new Date(),date=localDate(now),start=addDays(now,-7);let next=sync.data;
  for(let w=monday(start);localDate(w)<=date;w=addDays(w,7)){
   const records=next.plan??{},sessions=plannedSessions(w,records,next.competitionPreset===1,next.athleteProfiles);
   for(const s of sessions){const d=localDate(addDays(w,s.day));if(d<localDate(start)||d>date)continue;
    const c=suggestLink(next.activities,next.plan??{},s,sessionKey(w,s.id),d,sessions);if(!c)continue;
    const a=next.activities.find(a=>a.id===c.id);if(a&&canAutoLink(a,s,c,next.plan??{}))next=attachActivity(next,c);
   }
  }
  if(next!==sync.data)sync.save(next);
 },[sync.data,sync.status,sync.hasPending,sync.save]);
 const profile={id:user.id,name:typeof user.user_metadata?.display_name==='string'&&user.user_metadata.display_name.trim()?user.user_metadata.display_name.slice(0,60):'Athlète',joinedDate:user.created_at.slice(0,10),workoutsCompleted:sync.data.activities.length};
 function navigate(t:string){setTab(t);if(t==='hybrid'||t==='new-session')setNav(n=>n+1);window.scrollTo({top:0,behavior:'instant'});}
 async function logout(){if(sync.hasPending&&!window.confirm('Des modifications ne sont pas encore synchronisées. Elles restent en attente sur cet appareil. Se déconnecter ?'))return;setBusy(true);try{await onLogout();}catch{setNotice('Déconnexion non confirmée. Réessayer.');}finally{setBusy(false);}}
 async function importFile(file:File){try{if(file.size>20000000)throw Error('Fichier trop volumineux');const data=parseData(JSON.parse(await file.text()));if(window.confirm('Remplacer les données actuelles de ce compte par cette sauvegarde ? Exporter une copie du journal actuel avant de continuer.')){if(!sync.save(data))setNotice('Restauration non enregistrée.');else setNotice('Restauration demandée.');}}catch{setNotice('Sauvegarde invalide. Aucun changement effectué.');}}
 function migrate(){if(!choice)return;try{const data=readData('hybrid-data-v1:'+choice);const next={...data,plan:{...legacyPlan(choice),...data.plan}};if(window.confirm('Remplacer les données actuelles par celles de cet ancien profil personnel ? Exporter une copie du journal actuel avant de continuer. L’ancienne copie reste sur cet appareil.'))sync.save(next);}catch{setNotice('Lecture de l’ancien profil impossible. Utiliser une sauvegarde JSON.');}}
 if(sync.status==='loading'||sync.status==='error')return <main className="container hy-hub"><section className="hy-card"><h2>Compte Hybrid Athlete</h2><p role="status">{sync.message}</p><button className="hy-button" onClick={sync.retry}>Réessayer</button><button className="hy-button" onClick={()=>void logout()} disabled={busy}>Déconnexion</button></section></main>;
 return <Layout activeTab={tab} setActiveTab={navigate} currentUser={profile} onLogout={()=>void logout()}>
 <div className="hy-hub">
 {(sync.status==='offline'||sync.status==='saving')&&<div className="hy-sync-line" role="status">{sync.status==='saving'?'Enregistrement en cours…':'Modifications en attente de connexion.'}{sync.status==='offline'&&<button className="hy-link" onClick={sync.retry}>Réessayer</button>}</div>}
 {notice&&<p role="status">{notice}</p>}
 {sync.status==='conflict'?<section className="hy-card"><h3>Deux versions des données</h3><p>Une modification sur un autre appareil a été détectée. Exporter les deux copies avant de choisir. Aucune fusion ou suppression automatique.</p><button className="hy-button" onClick={()=>exportCopy(sync.data,'local')}>Exporter la version de cet appareil</button>{sync.remote&&<button className="hy-button" onClick={()=>exportCopy(sync.remote!.data,'supabase')}>Exporter la version Supabase</button>}<button className="hy-button" onClick={()=>{if(window.confirm('Remplacer la copie en attente par la version Supabase ?'))sync.chooseRemote();}}>Charger la version Supabase</button><button className="hy-button" onClick={()=>{if(window.confirm('Remplacer la version Supabase par la copie de cet appareil ?'))sync.chooseLocal();}}>Conserver la version de cet appareil</button></section>

 :<>{(tab==='hybrid'||tab==='new-session')&&<HybridHub key={user.id+':'+nav+':'+tab} userId={user.id} displayName={profile.name==='Athlète'?undefined:profile.name} initialTab={tab==='new-session'?'Journal':'Aujourd’hui'} cloud={{data:sync.data,save:sync.save}}/>}
 {tab==='duel'&&<Duel currentUser={profile} cloudActivities={sync.data.activities}/>}
 {tab==='profile'&&<><AthleteSetup data={sync.data} save={sync.save}/><ActivityConnections data={sync.data} save={sync.save} userId={user.id}/><section className="hy-card"><h3>Mon coach automatique</h3><label className="hy-check"><input type="checkbox" checked={!!sync.data.autoLinkApple} onChange={e=>sync.save({...sync.data,autoLinkApple:e.target.checked})}/> Associer automatiquement les entraînements Apple Santé évidents au planning</label><small>Sur les 7 derniers jours, seulement si le jour, le sport et les mesures correspondent sans ambiguïté. Les séances différentes nécessitent une confirmation. Une association peut être annulée dans le journal.</small></section><section className="hy-card"><h3>Compte personnel</h3><p>{user.email}</p><small>{sync.data.activities.length} activités enregistrées</small><div className="hy-between"><small>{sync.status==='ready'&&sync.revision>0?'Données à jour':sync.status==='saving'?'Enregistrement…':'Synchronisation à vérifier'}</small><button className="hy-link" disabled={sync.status==='saving'} onClick={sync.retry}>Actualiser</button></div><details className="hy-private-tools"><summary>Sauvegarde et récupération</summary><div className="hy-fields"><button className="hy-button" onClick={()=>exportCopy(sync.data,'sauvegarde')}>Exporter une sauvegarde</button><BackupHistory uid={user.id}/><label>Restaurer une sauvegarde JSON<input type="file" accept=".json,application/json" onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void importFile(file);}}/></label>{choices.length>0&&<><label>Récupérer un ancien profil<select value={choice} onChange={e=>setChoice(e.target.value)}><option value="">Sélectionner un profil</option>{choices.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></label><button className="hy-button" disabled={!choice} onClick={migrate}>Restaurer les données sélectionnées</button></>}<small>Une restauration remplace les données actuelles. Exporter une copie avant de continuer.</small></div></details><button className="hy-button" onClick={()=>void logout()} disabled={busy}>Se déconnecter</button><small>Mesures personnelles privées · partage des totaux sportifs uniquement avec les amis réciproques.</small></section></>}</>}
 </div></Layout>;
}
