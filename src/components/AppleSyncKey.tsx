import { useState,useEffect } from 'react';
import { supabase } from '../lib/supabase';

const endpoint='https://vrtjjhdndamqmzjubhmo.supabase.co/functions/v1/hybrid-apple-sync';
export default function AppleSyncKey({userId}:{userId:string}){
 const [active,setActive]=useState(false),[loaded,setLoaded]=useState(false),[busy,setBusy]=useState(false),[consent,setConsent]=useState(false),[key,setKey]=useState(''),[notice,setNotice]=useState('');
 useEffect(()=>{let mounted=true;void (async()=>{const {data,error}=await supabase.from('hybrid_apple_sync_tokens').select('created_at').eq('user_id',userId).maybeSingle();if(!mounted)return;if(error){setNotice('Impossible de vérifier la connexion. Recharger la page.');return;}setActive(!!data);setLoaded(true);})();return()=>{mounted=false;};},[userId]);
 async function generate(){
  if(!consent||busy||!loaded)return;
  if(active&&!window.confirm('Remplacer la clé existante ? L’ancien raccourci ne pourra plus envoyer de séances.'))return;
  setBusy(true);setNotice('');setKey('');
  try{
   const hex=(bytes:Uint8Array)=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
   const secret=hex(crypto.getRandomValues(new Uint8Array(32)));
   const digest=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(secret))));
   const {error}=await supabase.from('hybrid_apple_sync_tokens').upsert({user_id:userId,token_hash:digest,created_at:new Date().toISOString()},{onConflict:'user_id'});
   if(error)throw error;
   setKey(secret);setActive(true);setConsent(false);setNotice('Clé créée. Copier dans le raccourci personnel avant de quitter cette page.');
  }catch{setNotice('Création de la clé impossible. Réessayer depuis localhost ou HTTPS.');}finally{setBusy(false);}
 }
 async function revoke(){
  if(busy||!window.confirm('Désactiver les nouveaux envois Apple Santé ? Les séances déjà importées sont conservées.'))return;
  setBusy(true);setNotice('');
  try{const {error}=await supabase.from('hybrid_apple_sync_tokens').delete().eq('user_id',userId);if(error)throw error;setKey('');setActive(false);setNotice('Clé révoquée.');}catch{setNotice('Révocation non confirmée. Réessayer.');}finally{setBusy(false);}
 }
 async function copy(value:string){try{await navigator.clipboard.writeText(value);setNotice('Copié.');}catch{setNotice('Copie automatique indisponible. Sélectionner le texte manuellement.');}}
 return <div className="hy-fields">
  <h4>Synchronisation Apple Santé · Raccourcis iPhone</h4>
  <p>{!loaded?'Vérification…':active?'Clé active':'Aucune clé active'}</p>
  <small>Autorise uniquement l’ajout de séances au journal personnel. Les totaux sportifs peuvent être visibles par les amis réciproques si le réseau ami est activé. La fréquence cardiaque reste privée. Ne pas partager le raccourci contenant la clé.</small>
  <label className="hy-check"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> Autoriser la synchronisation des entraînements.</label>
  <button className="hy-button hy-primary" disabled={!loaded||busy||!consent} onClick={()=>void generate()}>{active?'Renouveler la clé':'Générer une clé de synchronisation'}</button>
  {key&&<><label>Clé personnelle (affichée uniquement à la création)<input readOnly value={key} onFocus={e=>e.target.select()}/></label><button className="hy-button" onClick={()=>void copy(key)}>Copier la clé personnelle</button></>}
  <label>URL de réception<input readOnly value={endpoint} onFocus={e=>e.target.select()}/></label><button className="hy-button" onClick={()=>void copy(endpoint)}>Copier l’URL</button>
  <small>Dans Raccourcis : POST, JSON, en-tête X-Hybrid-Key = clé personnelle. Initialiser le journal avant le premier envoi.</small>
  {active&&<button className="hy-link" disabled={busy} onClick={()=>void revoke()}>Révoquer la clé</button>}
  {notice&&<p role="status">{notice}</p>}
 </div>;
}
