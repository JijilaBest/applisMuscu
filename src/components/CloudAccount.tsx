import { useState, useEffect } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { useCloudSync } from '../store/cloudSync';
import { readData, emptyData, parseData } from '../store/hybridData';
import type { HybridData } from '../store/hybridData';
import Layout from './Layout';
import HybridHub from './HybridHub';
import Duel from './Duel';
import { legacyPlan } from './HybridPlanner';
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
 const profile={id:user.id,name:typeof user.user_metadata?.display_name==='string'&&user.user_metadata.display_name.trim()?user.user_metadata.display_name.slice(0,60):'Athlète',joinedDate:user.created_at.slice(0,10),workoutsCompleted:sync.data.activities.length};
 function navigate(t:string){setTab(t);if(t==='hybrid'||t==='new-session')setNav(n=>n+1);window.scrollTo({top:0,behavior:'instant'});}
 async function logout(){if(sync.hasPending&&!window.confirm('Des modifications ne sont pas encore synchronisées. Elles restent en attente sur cet appareil. Se déconnecter ?'))return;setBusy(true);try{await onLogout();}catch{setNotice('Déconnexion non confirmée. Réessayer.');}finally{setBusy(false);}}
 async function importFile(file:File){try{if(file.size>20000000)throw Error('Fichier trop volumineux');const data=parseData(JSON.parse(await file.text()));if(window.confirm('Importer cette sauvegarde dans ce compte ?'))sync.save(data);}catch{setNotice('Sauvegarde invalide. Aucun changement effectué.');}}
 function migrate(){if(!choice)return;try{const data=readData('hybrid-data-v1:'+choice);const next={...data,plan:{...legacyPlan(choice),...data.plan}};if(window.confirm('Confirmer que ces données appartiennent au titulaire de ce compte ? L’ancienne copie reste sur cet appareil.'))sync.save(next);}catch{setNotice('Lecture de l’ancien profil impossible. Utiliser une sauvegarde JSON.');}}
 if(sync.status==='loading'||sync.status==='error')return <main className="container hy-hub"><section className="hy-card"><h2>Compte Hybrid Athlete</h2><p role="status">{sync.message}</p><button className="hy-button" onClick={sync.retry}>Réessayer</button><button className="hy-button" onClick={()=>void logout()} disabled={busy}>Déconnexion</button></section></main>;
 return <Layout activeTab={tab} setActiveTab={navigate} currentUser={profile} onLogout={()=>void logout()}>
 <div className="hy-hub"><section className="hy-card"><div className="hy-between"><strong>Synchronisation Supabase</strong><small>{sync.status==='ready'&&sync.revision>0?'● Synchronisé':sync.status==='saving'?'En cours…':sync.status==='conflict'?'Conflit':sync.status==='offline'?'En attente':'Nouveau compte'}</small></div><p role="status">{sync.message}</p>{sync.status==='offline'&&<button className="hy-button" onClick={sync.retry}>Réessayer la synchronisation</button>}{notice&&<p role="alert">{notice}</p>}</section>
 {sync.status==='conflict'?<section className="hy-card"><h3>Deux versions des données</h3><p>Une modification sur un autre appareil a été détectée. Exporter les deux copies avant de choisir. Aucune fusion ou suppression automatique.</p><button className="hy-button" onClick={()=>exportCopy(sync.data,'local')}>Exporter la version de cet appareil</button>{sync.remote&&<button className="hy-button" onClick={()=>exportCopy(sync.remote!.data,'supabase')}>Exporter la version Supabase</button>}<button className="hy-button" onClick={()=>{if(window.confirm('Remplacer la copie en attente par la version Supabase ?'))sync.chooseRemote();}}>Charger la version Supabase</button><button className="hy-button" onClick={()=>{if(window.confirm('Remplacer la version Supabase par la copie de cet appareil ?'))sync.chooseLocal();}}>Conserver la version de cet appareil</button></section>
 :sync.revision===0&&!sync.hasPending?<section className="hy-card hy-fields"><h3>Initialiser le compte</h3><p>Récupérer uniquement les données personnelles de l’ancien profil ou démarrer un nouveau journal. Aucun profil historique n’est attribué automatiquement sur la base de son nom.</p>{choices.length>0&&<><label>Anciennes données de ce navigateur<select value={choice} onChange={e=>setChoice(e.target.value)}><option value="">Sélectionner un ancien profil personnel</option>{choices.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></label><button className="hy-button hy-primary" disabled={!choice} onClick={migrate}>Migrer les données sélectionnées</button></>}<label>Importer une sauvegarde JSON<input type="file" accept=".json,application/json" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void importFile(f);}}/></label><button className="hy-button" onClick={()=>{if(window.confirm('Démarrer un nouveau journal vide ?'))sync.save(emptyData());}}>Démarrer un nouveau journal</button><small>Les anciennes données ne sont pas effacées.</small></section>
 :<>{(tab==='hybrid'||tab==='new-session')&&<HybridHub key={user.id+':'+nav+':'+tab} userId={user.id} initialTab={tab==='new-session'?'Journal':'Aujourd’hui'} cloud={{data:sync.data,save:sync.save}}/>}
 {tab==='duel'&&<Duel currentUser={profile} allUsers={[]} cloudActivities={sync.data.activities}/>}
 {tab==='profile'&&<section className="hy-card"><h3>Compte personnel</h3><p>{user.email}</p><small>Compte authentifié · {sync.data.activities.length} activités</small><button className="hy-button" onClick={()=>exportCopy(sync.data,'sauvegarde')}>Exporter les données</button><button className="hy-button" onClick={()=>void logout()} disabled={busy}>Se déconnecter</button><small>Les données sportives et les mesures personnelles ne sont accessibles qu’au compte propriétaire. Le Duel personnel reste disponible.</small></section>}</>}
 </div></Layout>;
}
