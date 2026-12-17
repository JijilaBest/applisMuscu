import { useState,useEffect } from 'react';
import { supabase } from '../lib/supabase';

const endpoint='https://vrtjjhdndamqmzjubhmo.supabase.co/functions/v1/hybrid-apple-sync';
const shortcutURL=String(import.meta.env.VITE_APPLE_SYNC_SHORTCUT_URL||'https://www.icloud.com/shortcuts/3b0115f5ed5f416786db8093782d64c5').trim();
const installURL=/^https:\/\/(?:www\.)?icloud\.com\/shortcuts\/[a-f0-9]{32}\/?$/i.test(shortcutURL)?shortcutURL:'';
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
  <div className="hy-between"><h4>Connecter Apple Santé</h4><small>{!loaded?'Vérification…':active?'Clé active':'Non configuré'}</small></div>
  <p>Une seule configuration, puis les entraînements peuvent être envoyés automatiquement.</p>
  <div className="hy-setup-step"><span>1</span><div className="hy-fields"><strong>Installer Actions</strong><small>Installer l’app gratuite et l’ouvrir une fois.</small><a className="hy-button" href="https://apps.apple.com/fr/app/actions/id1586435171" target="_blank" rel="noreferrer">Installer Actions</a></div></div>
  <div className="hy-setup-step"><span>2</span><div className="hy-fields"><strong>Obtenir ma clé</strong>
  {!active&&<><label className="hy-check"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> Autoriser l’import de mes entraînements.</label><button className="hy-button hy-primary" disabled={!loaded||busy||!consent} onClick={()=>void generate()}>Générer ma clé</button></>}
  {active&&!key&&<small>Une clé existe déjà. Si le raccourci fonctionne, ne rien changer. Sinon, renouveler la clé dans les options avancées.</small>}
  {key&&<><button className="hy-button hy-primary" onClick={()=>void copy(key)}>Copier ma clé</button><details><summary>Afficher la clé</summary><input aria-label="Clé personnelle" readOnly value={key} onFocus={e=>e.target.select()}/></details><small>Copier la clé avant de quitter cette page.</small></>}
  <small>La clé est personnelle et permet d’ajouter des séances. Les totaux sportifs peuvent être partagés avec les amis réciproques si le réseau ami est activé.</small></div></div>
  <div className="hy-setup-step"><span>3</span><div className="hy-fields"><strong>Ajouter le raccourci</strong><small>Sur l’iPhone, appuyer sur Ajouter Hybrid Athlete Sync, puis Configurer le raccourci si proposé. Coller la clé personnelle copiée à l’étape 2 et valider.</small>{installURL?<a className="hy-button hy-primary" href={installURL} target="_blank" rel="noreferrer">Ajouter Hybrid Athlete Sync</a>:<small>Le lien d’installation universel n’est pas encore publié. Le raccourci déjà installé reste utilisable.</small>}</div></div>
  <div className="hy-setup-step"><span>4</span><div className="hy-fields"><strong>Autoriser et tester</strong><small>Lancer le raccourci une fois. Autoriser la lecture des entraînements dans Santé et l’envoi à Hybrid Athlete. Actualiser le journal pour vérifier la dernière séance.</small></div></div>
  <div className="hy-setup-step"><span>5</span><div className="hy-fields"><strong>Activer l’envoi automatique</strong><small>Ouvrir le raccourci importé. Si le déclencheur Exercice est déjà présent, vérifier Tous les exercices → Est terminé et activer Automatisation. Sinon, ajouter ce déclencheur.</small><details><summary>Besoin d’aide ?</summary><p>Selon la version d’iOS, le déclencheur peut aussi être dans l’onglet Automatisation. Choisir Exécuter immédiatement si proposé. Tester avec l’iPhone verrouillé après une séance.</p><a href="https://support.apple.com/fr-fr/guide/shortcuts/welcome/ios" target="_blank" rel="noreferrer">Guide Apple</a></details></div></div>
  <details><summary>Options avancées</summary><div className="hy-fields">
  {active&&<><label className="hy-check"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> Autoriser le renouvellement de ma clé.</label><button className="hy-button" disabled={!loaded||busy||!consent} onClick={()=>void generate()}>Renouveler la clé</button><button className="hy-link" disabled={busy} onClick={()=>void revoke()}>Révoquer la clé</button></>}
  <label>URL de réception<input readOnly value={endpoint} onFocus={e=>e.target.select()}/></label><button className="hy-button" onClick={()=>void copy(endpoint)}>Copier l’URL</button>
  <small>POST · JSON · X-Hybrid-Key. Ne jamais partager un raccourci qui contient sa clé personnelle. Une clé active ne confirme pas que la synchronisation fonctionne. Le renouvellement désactive l’ancienne clé.</small></div></details>
  {notice&&<p role="status">{notice}</p>}
 </div>;
}
