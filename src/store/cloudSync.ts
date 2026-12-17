import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { emptyData, parseData, withCompetitionGoals } from './hybridData';
import type { HybridData } from './hybridData';

type Remote={data:HybridData;revision:number};
type Pending={data:HybridData;base:number};
type State={data:HybridData;revision:number;status:'loading'|'ready'|'saving'|'offline'|'conflict'|'error';message:string;remote?:Remote};
const clean=(data:HybridData)=>parseData(JSON.parse(JSON.stringify(data)));
const normalize=(data:HybridData)=>data.competitionPreset===1?withCompetitionGoals(data):data;
async function readRemote(uid:string):Promise<Remote>{
 const {data,error}=await supabase.from('hybrid_accounts').select('snapshot,revision').eq('user_id',uid).abortSignal(AbortSignal.timeout(15000)).maybeSingle();
 if(error)throw error;
 return data?{data:normalize(parseData(data.snapshot)),revision:Number(data.revision)}:{data:emptyData(),revision:0};
}
async function writeRemote(uid:string,pending:Pending):Promise<boolean>{
 const payload={snapshot:pending.data,revision:pending.base+1,updated_at:new Date().toISOString()};
 const response=pending.base===0
 ?await supabase.from('hybrid_accounts').insert({user_id:uid,...payload}).select('revision').abortSignal(AbortSignal.timeout(15000)).maybeSingle()
 :await supabase.from('hybrid_accounts').update(payload).eq('user_id',uid).eq('revision',pending.base).select('revision').abortSignal(AbortSignal.timeout(15000)).maybeSingle();
 if(response.error){if(response.error.code==='23505')return false;throw response.error;}
 return !!response.data;
}
export function useCloudSync(uid:string){
 const key='hybrid-cloud-pending-v1:'+uid;
 const [state,setState]=useState<State>({data:emptyData(),revision:0,status:'loading',message:'Chargement du compte…'});
 const current=useRef(state),pending=useRef<Pending|null>(null),running=useRef(false),alive=useRef(false);
 const set=useCallback((patch:Partial<State>)=>{current.current={...current.current,...patch};if(alive.current)setState(current.current);},[]);
 const persist=useCallback((p:Pending|null)=>{try{if(p)localStorage.setItem(key,JSON.stringify(p));else localStorage.removeItem(key);return true;}catch{return false;}},[key]);
 const flush=useCallback(async()=>{
  if(running.current||!pending.current||!alive.current||current.current.status==='conflict')return;
  running.current=true;
  try{
   while(pending.current&&alive.current){
    const p:Pending=pending.current;set({status:'saving',message:'Synchronisation en cours…'});
    const ok=await writeRemote(uid,p);
    if(!alive.current)break;
    if(!ok){
     const remote=await readRemote(uid);
     // A previous request may have committed even if the network response was lost.
     if(remote.revision===p.base+1&&JSON.stringify(clean(remote.data))===JSON.stringify(clean(p.data))){
       // Continue as successful below.
     }else{set({status:'conflict',remote,message:'Une autre version existe en ligne. Choisir la version à conserver après avoir exporté une copie.'});break;}
    }
    const rev=p.base+1;
    if(pending.current===p){pending.current=null;persist(null);set({revision:rev,status:'ready',message:'Synchronisé avec Supabase.',remote:undefined});}
    else{pending.current={data:pending.current.data,base:rev};persist(pending.current);set({revision:rev});}
   }
  }catch{set({status:'offline',message:'Synchronisation non confirmée. Les modifications restent sur cet appareil ; réessayer avant de se déconnecter.'});}
  finally{running.current=false;}
 },[uid,set,persist]);
 const load=useCallback(async()=>{
  if(running.current)return;
  running.current=true;
  try{
   const remote=await readRemote(uid);
   if(!alive.current)return;
   if(pending.current){
    const p=pending.current;
    if(p.base===remote.revision){set({data:p.data,revision:p.base,status:'saving',message:'Reprise de la synchronisation…',remote:undefined});}
    else if(JSON.stringify(clean(p.data))===JSON.stringify(clean(remote.data))){pending.current=null;persist(null);set({data:remote.data,revision:remote.revision,status:'ready',message:'Synchronisé avec Supabase.',remote:undefined});}
    else{set({data:p.data,revision:p.base,status:'conflict',remote,message:'Une version en ligne diffère de la copie en attente. Aucun écrasement automatique.'});}
   }else set({data:remote.data,revision:remote.revision,status:'ready',message:remote.revision?'Synchronisé avec Supabase.':'Nouveau compte · choisir les données de départ.',remote:undefined});
  }catch{set({status:pending.current?'offline':'error',message:'Impossible de lire la sauvegarde Supabase. Vérifier la connexion et réessayer.'});}
  finally{running.current=false;}
  if(pending.current&&current.current.status==='saving')void flush();
 },[uid,set,persist,flush]);
 useEffect(()=>{
  alive.current=true;
  try{const raw=localStorage.getItem(key);if(raw){const p=JSON.parse(raw);if(!Number.isSafeInteger(p.base)||p.base<0)throw Error('Révision invalide');pending.current={data:parseData(p.data),base:p.base};set({data:pending.current.data,revision:p.base});}}catch{set({status:'error',message:'Copie locale en attente illisible. Ne pas supprimer le stockage du navigateur.'});return()=>{alive.current=false;};}
  void load();
  const refresh=()=>{if(!running.current){if(pending.current){if(current.current.status!=='conflict')void flush();}else void load();}};
  window.addEventListener('focus',refresh);window.addEventListener('online',refresh);
  const timer=window.setInterval(()=>{if(document.visibilityState==='visible'&&!pending.current&&!running.current)void load();},60000);
  return()=>{alive.current=false;window.clearInterval(timer);window.removeEventListener('focus',refresh);window.removeEventListener('online',refresh);};
 },[key,load,flush,set]);
 const save=(data:HybridData)=>{
  if(['loading','error','conflict'].includes(current.current.status))return false;
  try{const next=clean(data),p={data:next,base:pending.current?.base??current.current.revision};
   if(!persist(p)){set({message:'Stockage local indisponible : modification non enregistrée.'});return false;}
   pending.current=p;set({data:next,status:'saving',message:'Enregistré sur cet appareil · synchronisation…'});void flush();return true;
  }catch{set({message:'Données non valides : modification non enregistrée.'});return false;}
 };
 function chooseRemote(){
  if(!current.current.remote)return;
  const remote=current.current.remote;
  if(!persist(null))return;
  pending.current=null;set({data:remote.data,revision:remote.revision,status:'ready',remote:undefined,message:'Version Supabase chargée.'});
 }
 function chooseLocal(){
  const remote=current.current.remote;if(!remote||!pending.current)return;
  const p={data:pending.current.data,base:remote.revision};if(!persist(p))return;
  pending.current=p;set({revision:remote.revision,status:'saving',remote:undefined,message:'Synchronisation de la version choisie…'});void flush();
 }
 return {...state,save,retry:()=>{if(pending.current)void flush();else void load();},chooseRemote,chooseLocal,hasPending:!!pending.current};
}
