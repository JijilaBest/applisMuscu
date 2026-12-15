import { useState } from 'react';
import AppleSyncKey from './AppleSyncKey';
import { classifyImported, readAppleWorkouts } from '../store/appleImport';
import { localDate, withActivityIndicators } from '../store/hybridData';
import type { Activity, HybridData } from '../store/hybridData';

export default function ActivityConnections({data,save,userId}:{data:HybridData;save:(data:HybridData)=>boolean;userId:string}){
 const [parsed,setParsed]=useState<{activities:Activity[];ignored:number}|null>(null);
 const [notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[consent,setConsent]=useState(false);
 const [from,setFrom]=useState(''),[to,setTo]=useState(localDate());
 async function read(file:File){
  setParsed(null);setConsent(false);setNotice('');setBusy(true);
  try{
   if(file.size>100*1024*1024)throw Error('Fichier trop volumineux (100 Mo maximum).');
   setParsed(readAppleWorkouts(await file.text()));
  }catch(e){setNotice(e instanceof Error?e.message:'Lecture impossible.');}
  finally{setBusy(false);}
 }
 const filtered=parsed?.activities.filter(a=>(!from||a.date>=from)&&a.date<=to)||[];
 const {accepted,skipped}=classifyImported(data.activities,filtered);
 function confirmImport(){
  if(!consent||!accepted.length)return;
  if(save(withActivityIndicators({...data,activities:[...data.activities,...accepted]}))){
   setNotice(accepted.length+' activité(s) enregistrée(s) sur cet appareil. Vérifier la confirmation de synchronisation.');
   setParsed(null);setConsent(false);
  }else setNotice('Import non enregistré. Vérifier la synchronisation.');
 }
 return <section className="hy-card hy-fields">
  <h3>Connexions sportives</h3>
  <AppleSyncKey userId={userId}/><hr/>
  <div><h4>Apple Santé</h4><p>Importer les entraînements depuis un export XML. Le fichier complet est lu uniquement sur cet appareil. Seuls la discipline, la date, la durée et la distance des séances importées sont enregistrés avec le journal.</p>
   <small>Santé → Profil → Exporter toutes les données de Santé. Décompresser le ZIP puis sélectionner export.xml.</small></div>
  <label>Fichier export.xml<input type="file" accept=".xml,text/xml,application/xml" disabled={busy} onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void read(f);}}/></label>
  {busy&&<p role="status">Lecture du fichier…</p>}
  {parsed&&<>
   <label>Depuis (facultatif)<input type="date" value={from} max={to} onChange={e=>{setFrom(e.target.value);setConsent(false);}}/></label>
   <label>Jusqu’au<input type="date" value={to} min={from||undefined} max={localDate()} onChange={e=>{setTo(e.target.value);setConsent(false);}}/></label>
   <p>{accepted.length} à importer · {skipped.length} doublon(s) possible(s) ignoré(s) · {parsed.ignored} entraînement(s) non pris en charge ou incomplet(s) dans le fichier.</p>
   <details><summary>Vérifier les séances à importer</summary><div style={{maxHeight:280,overflowY:'auto'}}>{accepted.map(a=><div className="hy-between" key={a.id}><span>{a.date} · {a.sport}</span><small>{a.minutes.toFixed(1)} min {a.distance!==undefined?' · '+a.distance.toFixed(a.sport==='Natation'?0:2)+(a.sport==='Natation'?' m':' km'):''}</small></div>)}</div></details>
   {skipped.length>0&&<details><summary>Voir les séances ignorées</summary><div style={{maxHeight:240,overflowY:'auto'}}>{skipped.map((a,i)=><div key={a.id+':'+i}><small>{a.date} · {a.sport} · {a.minutes.toFixed(1)} min {a.distance!==undefined?' · '+a.distance.toFixed(a.sport==='Natation'?0:2)+(a.sport==='Natation'?' m':' km'):''}</small></div>)}</div><small>La détection par date, durée et distance peut aussi écarter deux séances distinctes similaires.</small></details>}
   <label className="hy-check"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> Autoriser l’ajout au compte et aux bilans. Si le réseau ami est activé, les totaux sportifs peuvent être visibles par les amis réciproques.</label>
   <button className="hy-button hy-primary" disabled={!consent||!accepted.length||!to} onClick={confirmImport}>Importer {accepted.length} activité(s)</button>
   <button className="hy-link" onClick={()=>{setParsed(null);setConsent(false);}}>Annuler</button>
  </>}
  {notice&&<p role="status">{notice}</p>}
  <hr/>
  <div><h4>Strava</h4><p>Connexion automatique non disponible. La configuration de l’application API et de son accès sécurisé est nécessaire.</p><a href="https://www.strava.com/settings/api" target="_blank" rel="noreferrer">Paramètres API Strava</a></div>
 </section>;
}
