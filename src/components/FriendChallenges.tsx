import { useState,useEffect,useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { modes,metricLabels,units,resultFor,trophies,canClose } from '../store/friendGame';
import type { FriendMatch,GameMode,GameMetric,MatchScore } from '../store/friendGame';
type Friend={user_id:string;pseudonym:string};
const fmt=(n:number|null)=>n===null?'—':Number(n).toLocaleString('fr-FR',{maximumFractionDigits:2});
const labels={pending:'Invitation',accepted:'En cours',declined:'Refusé',cancelled:'Annulé',finished:'Terminé'};
const results={pending:'En attente',none:'Objectif non atteint / données insuffisantes',together:'Mission réussie ensemble !',tie:'Égalité',win:'Victoire',loss:'Défaite'};
const todayParis=()=>new Intl.DateTimeFormat('fr-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export default function FriendChallenges({uid,friends,refreshVersion}:{uid:string;friends:Friend[];refreshVersion:number}){
 const [rows,setRows]=useState<FriendMatch[]>([]),[scores,setScores]=useState<Record<string,MatchScore>>({}),[error,setError]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true);
 const [friend,setFriend]=useState(''),[mode,setMode]=useState<GameMode>('custom'),[metric,setMetric]=useState<GameMetric>('run'),[target,setTarget]=useState('30'),[days,setDays]=useState(30);
 const [tab,setTab]=useState<'play'|'history'|'trophies'>('play');
 const name=(m:FriendMatch)=>friends.find(p=>p.user_id===(m.creator_id===uid?m.friend_id:m.creator_id))?.pseudonym||'Ami';
 const load=useCallback(async()=>{
  setLoading(true);setError('');setScores({});
  try{const res=await supabase.from('hybrid_matches').select('*').order('created_at',{ascending:false}).limit(200);if(res.error)throw res.error;
   const list=(res.data||[]) as FriendMatch[];setRows(list);
   const live=await Promise.all(list.filter(m=>m.status==='accepted').map(async m=>{const r=await supabase.rpc('hybrid_match_score',{p_id:m.id});if(r.error)throw r.error;return [m.id,r.data] as const;}));
   setScores(Object.fromEntries(live));
  }catch{setError('Défis indisponibles. Actualiser pour réessayer.');}finally{setLoading(false);}
 },[]);
 useEffect(()=>{void load();},[load,refreshVersion]);
 async function act(fn:()=>Promise<void>){if(busy)return;setBusy(true);setError('');try{await fn();await load();}catch{setError('Action refusée ou indisponible. Vérifier la réciprocité et les dates.');}finally{setBusy(false);}}
 async function create(f:string,m:GameMode,k:GameMetric,t:number,d:number){
  await act(async()=>{const r=await supabase.from('hybrid_matches').insert({creator_id:uid,friend_id:f,mode:m,metric:k,target:t,duration_days:d});if(r.error)throw r.error;setTab('play');});
 }
 async function transition(m:FriendMatch,status:FriendMatch['status']){
  await act(async()=>{const r=await supabase.from('hybrid_matches').update({status}).eq('id',m.id).eq('status',m.status).select('id').single();if(r.error)throw r.error;});
 }
 const validFriend=friends.some(f=>f.user_id===friend),needsTarget=mode==='custom'||mode==='coop';
 const validTarget=!needsTarget||(Number.isFinite(Number(target))&&Number(target)>0&&Number(target)<=100000);
 const history=rows.filter(m=>['finished','declined','cancelled'].includes(m.status));
 const visibleRows=rows.filter(m=>friends.some(f=>f.user_id===(m.creator_id===uid?m.friend_id:m.creator_id)));
 const earned=trophies(visibleRows,uid);
 const active=visibleRows.filter(m=>m.status==='pending'||m.status==='accepted');
 function renderMatch(m:FriendMatch){
  const score=m.status==='finished'?m.result:scores[m.id];
  const own=m.creator_id===uid,unit=m.mode==='revelation'?'%':units[m.metric],mine=own?score?.left:score?.right,other=own?score?.right:score?.left;
  const expired=Date.now()-Date.parse(m.created_at)>7*86400000;
  const progress=(v:number|null|undefined)=>Math.max(0,Math.min(m.target,v??0));
  return <article className="hy-game-round" key={m.id}><div className="hy-between"><b>{modes[m.mode]}</b><small>{labels[m.status]}</small></div><strong>{name(m)}</strong><small>{metricLabels[m.metric]} · {m.duration_days} jours{m.target>0?' · objectif '+fmt(Number(m.target))+' '+unit:''}</small>
   {m.starts_on&&<small>{m.starts_on} → {m.ends_on} · heure de Paris</small>}
   {m.status==='pending'&&<><small>{expired?'Invitation expirée':own?'Invitation envoyée · en attente':'Invitation reçue'}</small><div className="hy-actions">{!own&&!expired&&<button className="hy-button hy-primary" disabled={busy} onClick={()=>void transition(m,'accepted')}>Accepter</button>}<button className="hy-button" disabled={busy} onClick={()=>void transition(m,own?'cancelled':'declined')}>{own?'Retirer':'Refuser'}</button></div></>}
   {score&&<><div className="hy-game-lanes"><div><small>Moi</small><strong>{fmt(mine??null)} {unit}</strong>{m.target>0&&m.mode!=='coop'&&<progress value={progress(mine)} max={m.target}/>}</div><div><small>{name(m)}</small><strong>{fmt(other??null)} {unit}</strong>{m.target>0&&m.mode!=='coop'&&<progress value={progress(other)} max={m.target}/>}</div></div>{m.mode==='coop'&&<><b>Ensemble : {fmt((mine??0)+(other??0))} / {fmt(m.target)} {unit}</b><progress value={progress((mine??0)+(other??0))} max={m.target}/></>}{m.mode==='champion'&&<details><summary>Détail des manches</summary>{score.rounds.map(r=><div key={r.metric} className="hy-between"><span>{({sessions:'Activités',run:'Distance course',runpace:'Allure course (s/km)',swim:'Distance natation',swimpace:'Allure natation (s/100 m)',bike:'Distance vélo',bikespeed:'Vitesse vélo',strength:'Séances force',volume:'Charge cumulée'} as Record<string,string>)[r.metric]}</span><b>{fmt(own?r.left:r.right)} / {fmt(own?r.right:r.left)}</b></div>)}</details>}{m.status==='finished'?<b>{results[resultFor(m,uid)]}</b>:<small>Résultats provisoires · le repos reste essentiel.</small>}</>}
   {m.status==='accepted'&&<div className="hy-actions">{canClose(m,todayParis())&&<button disabled={busy} className="hy-button hy-primary" onClick={()=>void transition(m,'finished')}>Clôturer et enregistrer</button>}<button disabled={busy} className="hy-link" onClick={()=>{if(window.confirm('Annuler ce défi pour les deux participants ?'))void transition(m,'cancelled');}}>Abandonner le défi</button></div>}
   {m.status==='finished'&&<button className="hy-button" disabled={busy} onClick={()=>void create(own?m.friend_id:m.creator_id,m.mode,m.metric,Number(m.target),m.duration_days)}>🔄 Revanche · inviter</button>}
  </article>;
 }
 return <section className="hy-card hy-game"><div className="hy-between"><h3>🎮 Club des défis</h3><button className="hy-link" disabled={busy||loading} onClick={()=>void load()}>Actualiser</button></div>
 <div className="hy-arena-tabs">{(['play','history','trophies'] as const).map(t=><button type="button" className="hy-button" aria-pressed={tab===t} key={t} onClick={()=>setTab(t)}>{t==='play'?'Défis':t==='history'?'Palmarès':'Trophées'}</button>)}</div>
 {error&&<p role="alert">{error}</p>}{loading&&<small>Actualisation…</small>}
 {tab==='play'&&<><details className="hy-fields"><summary>➕ Créer un défi</summary>{friends.length===0?<small>Ajouter un ami réciproque pour l’inviter.</small>:<><label>Inviter<select value={friend} onChange={e=>setFriend(e.target.value)}><option value="">Choisir un ami</option>{friends.map(f=><option key={f.user_id} value={f.user_id}>{f.pseudonym}</option>)}</select></label><label>Mode de jeu<select value={mode} onChange={e=>setMode(e.target.value as GameMode)}>{Object.entries(modes).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>
 {needsTarget?<><label>Discipline<select value={metric} onChange={e=>setMetric(e.target.value as GameMetric)}>{Object.entries(metricLabels).filter(([k])=>k!=='multi').map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><label>Objectif {mode==='coop'?'commun':'par personne'} ({units[metric]})<input type="number" min="0.1" max="100000" step="any" value={target} onChange={e=>setTarget(e.target.value)}/></label><label>Durée<select value={days} onChange={e=>setDays(Number(e.target.value))}>{[7,14,30,60,90].map(d=><option key={d}>{d}</option>)}</select></label><small>{mode==='coop'?'Additionner les résultats pour réussir ensemble.':'Chaque ami peut atteindre l’objectif ; dépasser la cible ne rapporte rien de plus.'}</small></>:<small>{mode==='champion'?'30 jours, neuf manches, un point par victoire.':mode==='revelation'?'30 jours, progression du nombre de jours actifs par rapport à la période précédente ; référence requise.':'Défi de 7 jours choisi selon la semaine de création.'}</small>}
 <small>Début le lendemain de l’acceptation. Clôture possible après un jour complet de rattrapage. Invitation valable 7 jours.</small><button className="hy-button hy-primary" disabled={busy||!validFriend||!validTarget} onClick={()=>void create(friend,mode,metric,needsTarget?Number(target):0,days)}>Envoyer l’invitation</button></>}</details>
 {active.length?active.map(renderMatch):<small>Aucun défi en cours.</small>}</>}
 {tab==='history'&&<><div className="hy-stats">{(['win','tie','together'] as const).map(k=><div key={k}><small>{k==='win'?'Victoires':k==='tie'?'Égalités':'Missions réussies'}</small><b>{visibleRows.filter(m=>resultFor(m,uid)===k).length}</b></div>)}</div>{history.filter(m=>visibleRows.includes(m)).map(renderMatch)}{!history.length&&<small>Le palmarès se remplit à la clôture des défis.</small>}</>}
 {tab==='trophies'&&<div className="hy-adventure-grid">{earned.map(t=><article className="hy-adventure-card" key={t.title} style={{opacity:t.earned?1:.6}}><span className="hy-adventure-emoji">{t.emoji}</span><b>{t.title}</b><small>{t.earned?'Débloqué':'À débloquer'}</small></article>)}</div>}
 <small>Les défis et trophées restent visibles entre amis réciproques. Les résultats proviennent du journal, pas d’un contrôle anti-triche. Pas de récompense liée au poids ou aux calories. Historique limité aux 200 derniers défis accessibles.</small></section>;
}
