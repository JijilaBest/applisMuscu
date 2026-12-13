import { useState,useEffect } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabase';
import CloudAccount from './components/CloudAccount';
import './components/HybridHub.css';

function App(){
 const [session,setSession]=useState<Session|null>(null),[loading,setLoading]=useState(true);
 const [mode,setMode]=useState<'login'|'signup'|'reset'|'recovery'>('login');
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[name,setName]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 useEffect(()=>{
  let active=true;
  const {data:{subscription}}=supabase.auth.onAuthStateChange((event,next)=>{
   if(!active)return;
   setSession(next);setLoading(false);
   if(event==='PASSWORD_RECOVERY')setMode('recovery');
   if(event==='SIGNED_OUT'){setMode('login');setPassword('');}
  });
  void supabase.auth.getSession().then(({data,error})=>{if(active){if(error)setNotice('Session indisponible. Se reconnecter.');setSession(data.session);setLoading(false);}});
  return()=>{active=false;subscription.unsubscribe();};
 },[]);
 async function submit(e:React.FormEvent){
  e.preventDefault();setBusy(true);setNotice('');
  try{
   if(mode==='signup'){
    const {data,error}=await supabase.auth.signUp({email:email.trim(),password,options:{data:{display_name:name.trim()},emailRedirectTo:window.location.origin}});
    if(error)throw error;
    if(!data.session){setNotice('Vérifier la boîte mail et confirmer l’adresse, puis se connecter.');setMode('login');}
   }else if(mode==='reset'){
    const {error}=await supabase.auth.resetPasswordForEmail(email.trim(),{redirectTo:window.location.origin});if(error)throw error;
    setNotice('Si le compte existe, un lien de réinitialisation peut être envoyé à cette adresse.');setMode('login');
   }else if(mode==='recovery'){
    const {error}=await supabase.auth.updateUser({password});if(error)throw error;setMode('login');
   }else{
    const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});if(error)throw error;
   }
   setPassword('');
  }catch(err){const message=err instanceof Error?err.message:'';setNotice(mode==='login'?'Connexion impossible. Vérifier l’adresse, le mot de passe et la confirmation de l’adresse mail.':message||'Opération impossible. Réessayer.');}
  finally{setBusy(false);}
 }
 if(loading)return <main className="container hy-hub"><section className="hy-card"><h2>Hybrid Athlete</h2><p>Vérification de la session…</p></section></main>;
 if(session&&!session.user.is_anonymous&&mode!=='recovery')return <CloudAccount key={session.user.id} user={session.user} onLogout={async()=>{const {error}=await supabase.auth.signOut({scope:'local'});if(error)throw error;setSession(null);}}/>;
 return <main className="container hy-hub" style={{maxWidth:460,padding:'2rem 1rem'}}><header className="hy-hero"><h2>Hybrid Athlete</h2><p>Compte personnel · synchronisation sécurisée</p></header>
 <section className="hy-card"><h3>{mode==='signup'?'Créer un compte':mode==='reset'?'Réinitialiser le mot de passe':mode==='recovery'?'Nouveau mot de passe':'Connexion'}</h3>
 <form className="hy-fields" onSubmit={submit}>{mode==='signup'&&<label>Prénom ou pseudonyme<input required maxLength={60} value={name} onChange={e=>setName(e.target.value)} autoComplete="nickname"/></label>}
 {mode!=='recovery'&&<label>Adresse e-mail<input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label>}
 {mode!=='reset'&&<label>Mot de passe<input type="password" required minLength={mode==='login'?1:12} autoComplete={mode==='login'?'current-password':'new-password'} value={password} onChange={e=>setPassword(e.target.value)}/></label>}
 {mode==='signup'&&<small>Au moins 12 caractères. Un lien de confirmation peut être demandé.</small>}
 <button type="submit" className="hy-button hy-primary" disabled={busy}>{busy?'En cours…':mode==='signup'?'Créer le compte':mode==='reset'?'Envoyer le lien':mode==='recovery'?'Enregistrer le mot de passe':'Se connecter'}</button></form>
 {notice&&<p role="status">{notice}</p>}
 {mode==='login'?<><button className="hy-button" onClick={()=>{setMode('signup');setNotice('');}}>Créer un compte</button><button className="hy-link" onClick={()=>{setMode('reset');setNotice('');}}>Mot de passe oublié</button></>:mode!=='recovery'&&<button className="hy-link" onClick={()=>{setMode('login');setNotice('');}}>Retour à la connexion</button>}
 <small>Les anciens profils par prénom et PIN ne permettent plus d’accéder aux données en ligne. Après connexion, les données de l’ancien navigateur peuvent être importées dans le compte.</small></section></main>;
}
export default App;
