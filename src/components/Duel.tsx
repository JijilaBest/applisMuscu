import { useState,useEffect,useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { localDate,reportComparisonRange } from '../store/hybridData';
import type { Activity,ReportPeriod } from '../store/hybridData';
import type { UserProfile } from '../types';
import { challenges, duelTotals, emptyPace, compareMetric, duelScore, formatMetric } from '../store/sportGame';
import type { Arena, DuelTotals } from '../store/sportGame';
import './HybridHub.css';
import FriendChallenges from './FriendChallenges';
type Social={user_id:string;pseudonym:string;invite_code:string};
type Follow={follower_id:string;following_id:string};
const arenas:Arena[]=['Tous les sports','Course','Natation','Vélo','Force'];
export default function Duel({currentUser,cloudActivities=[]}:{currentUser:UserProfile;cloudActivities?:Activity[]}){
 const uid=currentUser.id;
 const [own,setOwn]=useState<Social|null>(null),[people,setPeople]=useState<Social[]>([]),[edges,setEdges]=useState<Follow[]>([]);
 const [loaded,setLoaded]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const [code,setCode]=useState(''),[pseudo,setPseudo]=useState(currentUser.name),[opponent,setOpponent]=useState('self'),[period,setPeriod]=useState<ReportPeriod>('month');
 const [friendStats,setFriendStats]=useState<{key:string;totals:DuelTotals}|null>(null);
 const [arena,setArena]=useState<Arena>('Tous les sports'),[challenge,setChallenge]=useState('all');
 const [refreshVersion,setRefreshVersion]=useState(0);
 const refresh=useCallback(async()=>{
  setLoaded(false);setFriendStats(null);
  try{
   const [p,f]=await Promise.all([supabase.from('hybrid_social_profiles').select('user_id,pseudonym,invite_code').eq('user_id',uid).maybeSingle(),supabase.from('hybrid_follows').select('follower_id,following_id').or('follower_id.eq.'+uid+',following_id.eq.'+uid)]);
   if(p.error||f.error)throw Error('Lecture impossible');
   const links=(f.data||[]) as Follow[],ids=[...new Set(links.map(e=>e.follower_id===uid?e.following_id:e.follower_id))];
   const others=ids.length?await supabase.from('hybrid_social_profiles').select('user_id,pseudonym,invite_code').in('user_id',ids):{data:[],error:null};
   if(others.error)throw others.error;
   setOwn(p.data as Social|null);setEdges(links);setPeople((others.data||[]) as Social[]);setLoaded(true);setRefreshVersion(n=>n+1);
  }catch{setNotice('Réseau d’amis indisponible. Réessayer.');}
 },[uid]);
 useEffect(()=>{void refresh();const onFocus=()=>void refresh();window.addEventListener('focus',onFocus);return()=>window.removeEventListener('focus',onFocus);},[refresh]);
 const following=(id:string)=>edges.some(e=>e.follower_id===uid&&e.following_id===id);
 const follower=(id:string)=>edges.some(e=>e.follower_id===id&&e.following_id===uid);
 const mutual=loaded?people.filter(p=>following(p.user_id)&&follower(p.user_id)):[];
 const op=mutual.find(p=>p.user_id===opponent);
 const now=new Date(),date=localDate(now),ranges=reportComparisonRange(period,now,now);
 const from=ranges.current.from,to=date,key=(op?.user_id||'')+':'+from+':'+to+':'+refreshVersion;
 const mine=duelTotals(cloudActivities,from,to),past=duelTotals(cloudActivities,ranges.previous.from,ranges.previous.to);
 useEffect(()=>{
  let active=true;setFriendStats(null);
  if(!op)return;
  void (async()=>{const {data,error}=await supabase.from('hybrid_duel_daily').select('sessions,minutes,run_km,bike_km,swim_m,strength_sessions,volume,reps,run_paced_km,run_paced_minutes,bike_paced_km,bike_paced_minutes,swim_paced_m,swim_paced_minutes').eq('user_id',op.user_id).gte('day',from).lte('day',to).limit(366);
   if(!active)return;
   if(error){setNotice('Statistiques indisponibles.');return;}
   const totals:DuelTotals={sessions:0,minutes:0,runKm:0,bikeKm:0,swimM:0,strengthSessions:0,volume:0,reps:0,...emptyPace()};
   for(const d of data||[]){totals.sessions+=Number(d.sessions);totals.minutes+=Number(d.minutes);totals.runKm+=Number(d.run_km);totals.bikeKm+=Number(d.bike_km);totals.swimM+=Number(d.swim_m);totals.strengthSessions+=Number(d.strength_sessions);totals.volume+=Number(d.volume);totals.reps+=Number(d.reps);totals.runDistance+=Number(d.run_paced_km);totals.runMinutes+=Number(d.run_paced_minutes);totals.bikeDistance+=Number(d.bike_paced_km);totals.bikeMinutes+=Number(d.bike_paced_minutes);totals.swimDistance+=Number(d.swim_paced_m);totals.swimMinutes+=Number(d.swim_paced_minutes);}
   setFriendStats({key,totals});
  })();
  return()=>{active=false;};
 },[op?.user_id,from,to,key]);
 async function act(action:()=>Promise<void>){if(busy)return;setBusy(true);setNotice('');setFriendStats(null);try{await action();await refresh();}catch(e){setNotice(e instanceof Error?e.message:'Action impossible.');}finally{setBusy(false);}}
 async function followByCode(){await act(async()=>{const value=code.trim();if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value))throw Error('Code ami invalide.');const {data,error}=await supabase.from('hybrid_social_profiles').select('user_id').eq('invite_code',value).maybeSingle();if(error||!data||data.user_id===uid)throw Error('Code ami introuvable.');if(following(data.user_id))throw Error('Abonnement déjà actif.');const res=await supabase.from('hybrid_follows').insert({follower_id:uid,following_id:data.user_id});if(res.error)throw Error('Abonnement impossible.');setCode('');});}
 async function toggle(id:string){await act(async()=>{const result=following(id)?await supabase.from('hybrid_follows').delete().eq('follower_id',uid).eq('following_id',id):await supabase.from('hybrid_follows').insert({follower_id:uid,following_id:id});if(result.error)throw Error('Action impossible.');setOpponent('self');});}
 const other=op?friendStats?.key===key?friendStats.totals:null:past;
 const available=challenges.filter(m=>arena==='Tous les sports'||m.arena===arena);
 const rounds=other?available.filter(m=>challenge==='all'||m.id===challenge).map(m=>compareMetric(m,mine,other)):[];
 const score=duelScore(rounds),opName=op?.pseudonym||'Moi · avant';
 return <div className="hy-hub"><header className="hy-hero"><h2>🏆 Arena des amis</h2><p>Des mini-défis pour bouger ensemble</p></header>
 <details className="hy-card hy-fields"><summary>Gérer mes amis</summary><div className="hy-between"><h3>Amis</h3><button className="hy-link" disabled={busy} onClick={()=>void refresh()}>Actualiser</button></div>
 {!loaded?<small>Chargement / réseau indisponible</small>:!own?<><p>Activer le profil ami : pseudonyme visible par les comptes inscrits au réseau. Seuls les abonnements réciproques donnent accès aux totaux sportifs.</p><label>Pseudonyme<input maxLength={60} value={pseudo} onChange={e=>setPseudo(e.target.value)}/></label><button className="hy-button" disabled={busy||!pseudo.trim()} onClick={()=>void act(async()=>{const {error}=await supabase.from('hybrid_social_profiles').insert({user_id:uid,pseudonym:pseudo.trim()});if(error)throw Error('Activation impossible.');})}>Activer le profil ami</button></>:<>
 <div className="hy-stats"><div><small>Abonnements</small><b>{edges.filter(e=>e.follower_id===uid).length}</b></div><div><small>Abonnés</small><b>{edges.filter(e=>e.following_id===uid).length}</b></div><div><small>Amis réciproques</small><b>{mutual.length}</b></div></div>
 <label>Code ami personnel<input readOnly value={own.invite_code} onFocus={e=>e.target.select()}/></label><button className="hy-button" onClick={()=>void navigator.clipboard.writeText(own.invite_code).then(()=>setNotice('Code copié.')).catch(()=>setNotice('Sélectionner et copier le code manuellement.'))}>Copier le code</button>
 <form className="hy-fields" onSubmit={e=>{e.preventDefault();void followByCode();}}><label>Code d’un ami<input value={code} onChange={e=>setCode(e.target.value)} placeholder="Code ami"/></label><button disabled={busy||!code.trim()} className="hy-button">S’abonner</button></form>
 {people.map(p=><div className="hy-between" key={p.user_id}><div><b>{p.pseudonym}</b><small style={{display:'block'}}>{following(p.user_id)&&follower(p.user_id)?'Ami · Duel disponible':following(p.user_id)?'Abonnement en attente de réciprocité':'Abonné'}</small></div><button className="hy-button" disabled={busy} onClick={()=>void toggle(p.user_id)}>{following(p.user_id)?'Se désabonner':'S’abonner en retour'}</button></div>)}
 <button className="hy-link" disabled={busy} onClick={()=>{if(window.confirm('Désactiver le réseau ami et retirer tous les abonnements et statistiques partagées ?'))void act(async()=>{const {error}=await supabase.from('hybrid_social_profiles').delete().eq('user_id',uid);if(error)throw Error('Désactivation impossible.');setOpponent('self');});}}>Désactiver le profil ami</button></>}
 {notice&&<p role="status">{notice}</p>}</details>
 <section className="hy-card hy-fields"><label>Comparer avec<select value={op?opponent:'self'} onChange={e=>setOpponent(e.target.value)}><option value="self">Moi-même · période précédente</option>{mutual.map(p=><option key={p.user_id} value={p.user_id}>{p.pseudonym}</option>)}</select></label><label>Période<select value={period} onChange={e=>setPeriod(e.target.value as ReportPeriod)}><option value="week">Semaine en cours</option><option value="month">Mois en cours</option><option value="year">Année en cours</option></select></label><small>{from} → {to}{!op?' · '+ranges.previous.from+' → '+ranges.previous.to:''}</small><div className="hy-arena-tabs">{arenas.map(s=><button type="button" className="hy-button" aria-pressed={arena===s} key={s} onClick={()=>{setArena(s);setChallenge('all');}}>{s}</button>)}</div><label>Mini-compétition<select value={challenge} onChange={e=>setChallenge(e.target.value)}><option value="all">Toutes les manches</option>{available.map(m=><option key={m.id} value={m.id}>{m.emoji} {m.title}</option>)}</select></label></section>
 <section className="hy-card hy-game"><h3>{op?'Face-à-face':'Défi personnel'}</h3>
 {other?<><div className="hy-game-score"><div><small>{currentUser.name}</small><strong>{score.left}</strong></div><b>VS</b><div><small>{opName}</small><strong>{score.right}</strong></div></div>
 <p className="hy-game-message">{score.left+score.right+score.ties===0?'La piste est libre ! Pas encore de manche comparable.':score.left===score.right?'Match nul ! Deux athlètes, une belle équipe.':score.left>score.right?'En tête pour le moment !':'L’autre côté mène la danse !'}</p><small>1 point par manche gagnée · {score.ties} égalité(s) · {score.pending} sans résultat comparable.</small>
 {rounds.map(r=>{const {metric:m,left,right,winner}=r;const max=Math.max(left??0,right??0,1);return <article className="hy-game-round" key={m.id}><div className="hy-between"><b>{m.emoji} {m.title}</b><small>{winner==='left'?'🏅 '+currentUser.name:winner==='right'?'🏅 '+opName:winner==='tie'?'Égalité':'En attente'}</small></div><div className="hy-game-lanes"><div><small>{currentUser.name}</small><strong>{formatMetric(m,left)}</strong>{!m.lower&&left!==null&&<progress value={left} max={max}/>}</div><div><small>{opName}</small><strong>{formatMetric(m,right)}</strong>{!m.lower&&right!==null&&<progress value={right} max={max}/>}</div></div>{m.id.includes('pace')||m.id.includes('speed')?<small>Moyenne pondérée des séances avec distance et durée, pas un record ni une course identique.</small>:null}</article>;})}
 <small>Défis amicaux, calculés sur les données enregistrées. Les séances faciles et le repos restent importants ; aucune obligation de s’entraîner pour gagner.</small></>:<small>Chargement des statistiques…</small>}</section>
 <FriendChallenges uid={uid} friends={mutual} refreshVersion={refreshVersion}/>
 </div>;
}
