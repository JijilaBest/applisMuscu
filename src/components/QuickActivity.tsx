import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { Activity, Sport, StrengthSet, Event } from '../store/hybridData';
import { SPORTS, activityRate, localDate } from '../store/hybridData';
export type ActivityLink={key:string;title:string;sport:Sport;date:string;minutes?:number;distanceKm?:number};
const n=(s:string)=>s.trim()===''?undefined:Number(s);
const valid=(v:number|undefined)=>v===undefined||Number.isFinite(v)&&v>=0;
const clock=(s:number)=>[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(v=>String(v).padStart(2,'0')).join(':');
export default function QuickActivity({link,existing,onSave,onCancel,inline=false,events=[]}:{link?:ActivityLink;existing?:Activity;onSave:(a:Activity)=>boolean;onCancel:()=>void;inline?:boolean;events?:Event[]}){
 const [sport,setSport]=useState<Sport>(existing?.sport||link?.sport||'Course'),[date,setDate]=useState(existing?.date||link?.date||localDate());
 const [mins,setMins]=useState(existing?String(Math.floor(Math.round(existing.minutes*60)/60)):''),[secs,setSecs]=useState(existing?String(Math.round(existing.minutes*60)%60):'0');
 const [distance,setDistance]=useState(existing?.distance===undefined?'':String(existing.distance)),[effort,setEffort]=useState(existing?.effort===undefined?'':String(existing.effort)),[hr,setHr]=useState(existing?.heartRate===undefined?'':String(existing.heartRate));
 const [pull,setPull]=useState(existing?.pullups===undefined?'':String(existing.pullups)),[swim,setSwim]=useState(existing?.continuousSwim===undefined?'':String(existing.continuousSwim)),[note,setNote]=useState(existing?.note||'');
 const [eventId,setEventId]=useState(existing?.eventId||'');
 const [adapted,setAdapted]=useState(existing?.adapted||false);
 const [sets,setSets]=useState<StrengthSet[]>(existing?.strengthSets||[]);
 const suggestions=link?.title.includes('Full body A')?['Tractions assistées','Squat ou presse','Développé haltères','Soulevé roumain','Rowing','Mollets','Gainage']:link?.title.includes('Full body B')?['Tractions assistées','Hip thrust','Développé militaire','Fentes bulgares','Tirage vertical','Suspension','Gainage']:[];
 const [elapsed,setElapsed]=useState(0),[started,setStarted]=useState<number|null>(null),[now,setNow]=useState(Date.now()),[error,setError]=useState('');
 useEffect(()=>{if(started===null)return;const t=window.setInterval(()=>setNow(Date.now()),250);return()=>window.clearInterval(t);},[started]);
 const live=elapsed+(started===null?0:Math.max(0,Math.floor((now-started)/1000)));
 const total=(n(mins)||0)+(n(secs)||0)/60;
 const d=n(distance),r=n(effort),h=n(hr),p=n(pull),sw=n(swim);
 const raceOptions=events.filter(e=>e.date===date&&!e.tentative&&/semi|adidas|urban trail/i.test(e.title));
 const race=sport==='Course'?raceOptions.find(e=>e.id===eventId):undefined;
 const keepOldSplit=sport==='Course'&&!race&&existing?.benchmark!==undefined&&existing.distance===d&&Math.abs(existing.minutes-total)<0.000001;
 function submit(e:FormEvent){e.preventDefault();setError('');
  if(sport!=='Course'&&started!==null){setError('Arrête le chronomètre avant d’enregistrer.');return;}
  if(!date||date>localDate()||!Number.isFinite(total)||total<=0||![d,r,h,p,sw].every(valid)||r!==undefined&&(r<1||r>10)||h!==undefined&&h<=0||p!==undefined&&!Number.isInteger(p)||sw!==undefined&&(d===undefined||sw>d)){setError('Vérifie la durée et les mesures. Un record doit correspondre à une distance réellement chronométrée.');return;}
  if(sport==='Force'&&sets.some(s=>!s.exercise.trim()||!Number.isInteger(s.reps)||s.reps<=0||!Number.isFinite(s.weight)||s.weight<0)){setError('Vérifie les exercices, répétitions et charges.');return;}
  if(onSave({id:existing?.id||crypto.randomUUID(),date,sport,minutes:total,distance:sport==='Force'?undefined:d,effort:r,heartRate:h,pullups:sport==='Force'?p:undefined,continuousSwim:sport==='Natation'?sw:undefined,benchmark:keepOldSplit?existing?.benchmark:undefined,benchmarkMinutes:keepOldSplit?existing?.benchmarkMinutes:undefined,eventId:race?.id,note:note.trim(),planKey:existing?.planKey||link?.key,adapted,completedMilestones:existing?.completedMilestones,strengthSets:sport==='Force'?sets.map(s=>({...s,exercise:s.exercise.trim()})):undefined})){if(!inline)onCancel();else setError('');}
 }
 return <form className="hy-card hy-fields" onSubmit={submit}>
  <h3>{existing?'Mes résultats enregistrés':link?'Mes résultats':'Nouvelle activité'}</h3>
  {link&&<small>{link.title} · prévu : {link.minutes??'—'} min{link.distanceKm!==undefined?' · '+link.distanceKm+' km':''}</small>}
  {!link&&<><label>Discipline<select disabled={!!link||!!existing?.planKey} value={sport} onChange={e=>{setSport(e.target.value as Sport);setStarted(null);setElapsed(0);setDistance('');setEventId('');setSwim('');}}>{SPORTS.map(s=><option key={s}>{s}</option>)}</select></label>
  <label>Date<input type="date" disabled={!!link||!!existing?.planKey} required max={localDate()} value={date} onChange={e=>{setDate(e.target.value);setEventId('');}}/></label></>}
  {sport!=='Course'&&<div className="hy-guide"><strong style={{fontSize:'1.7rem',fontVariantNumeric:'tabular-nums'}}>{clock(live)}</strong><div className="hy-actions"><button type="button" className="hy-button" onClick={()=>{if(started===null){const t=Date.now();setNow(t);setStarted(t);}else{setElapsed(elapsed+Math.max(0,Math.floor((Date.now()-started)/1000)));setStarted(null);}}}>{started===null?'Démarrer / reprendre':'Pause'}</button><button type="button" className="hy-button" disabled={started!==null||live===0} onClick={()=>{setMins(String(Math.floor(live/60)));setSecs(String(live%60));}}>Utiliser ce temps</button></div><small>Chrono facultatif. Pour une séance déjà faite, saisis directement la durée.</small></div>}
  <div className="hy-stats"><label>Minutes<input required type="number" min="0" step="1" value={mins} onChange={e=>setMins(e.target.value)}/></label><label>Secondes<input required type="number" min="0" max="59" step="1" value={secs} onChange={e=>setSecs(e.target.value)}/></label></div>
  {sport!=='Force'&&<label>Distance ({sport==='Natation'?'m':'km'})<input required type="number" min="0.001" step="any" value={distance} onChange={e=>setDistance(e.target.value)}/></label>}
  {total>0&&d!==undefined&&d>0&&sport!=='Force'&&<p><b>{activityRate({id:'',date,sport,minutes:total,distance:d,note:''})}</b> · calcul automatique</p>}
  {sport==='Force'&&<><details open={sets.length>0}><summary>Exercices et séries (facultatif)</summary><div className="hy-fields">{suggestions.length>0&&<div className="hy-actions">{suggestions.map(name=><button type="button" className="hy-button" key={name} onClick={()=>setSets(old=>[...old,{exercise:name,reps:0,weight:0}])}>+ {name}</button>)}</div>}{sets.map((s,i)=><div className="hy-card" key={i}><label>Exercice<input value={s.exercise} required onChange={e=>setSets(old=>old.map((v,j)=>j===i?{...v,exercise:e.target.value}:v))}/></label><div className="hy-stats"><label>Répétitions<input type="number" min="1" required value={s.reps||''} onChange={e=>setSets(old=>old.map((v,j)=>j===i?{...v,reps:Number(e.target.value)}:v))}/></label><label>Charge (kg)<input type="number" min="0" step="any" required value={s.weight} onChange={e=>setSets(old=>old.map((v,j)=>j===i?{...v,weight:Number(e.target.value)}:v))}/></label></div><div className="hy-actions"><button type="button" className="hy-button" onClick={()=>setSets(old=>[...old.slice(0,i+1),{...s},...old.slice(i+1)])}>+ Série identique</button><button type="button" className="hy-link" onClick={()=>setSets(old=>old.filter((_,j)=>j!==i))}>Retirer</button></div></div>)}<button type="button" className="hy-button" onClick={()=>setSets(old=>[...old,{exercise:'',reps:0,weight:0}])}>+ Ajouter un exercice / une série</button><small>Charge 0 pour un exercice au poids du corps. Seules les séries effectivement réalisées sont à renseigner.</small></div></details><label>Meilleure série de tractions libres (facultatif)<input type="number" min="0" step="1" value={pull} onChange={e=>setPull(e.target.value)}/></label></>}
  {sport==='Natation'&&<label>Plus longue distance sans pause (m, facultatif)<input type="number" min="0" step="any" value={swim} onChange={e=>setSwim(e.target.value)}/></label>}
  {sport==='Course'&&raceOptions.length>0&&<label>Résultat d’une compétition (temps officiel total)<select value={eventId} onChange={e=>setEventId(e.target.value)}><option value="">Entraînement / autre activité</option>{raceOptions.map(e=><option key={e.id} value={e.id}>{e.title}</option>)}</select></label>}
  <details><summary>Autres données facultatives</summary><div className="hy-fields"><label>Effort ressenti (1–10)<input type="number" min="1" max="10" value={effort} onChange={e=>setEffort(e.target.value)}/></label><label>Fréquence cardiaque moyenne (bpm)<input type="number" min="1" max="250" value={hr} onChange={e=>setHr(e.target.value)}/></label><label>Notes<textarea rows={2} value={note} onChange={e=>setNote(e.target.value)}/></label></div></details>
  {(link||existing?.planKey)&&<label className="hy-check"><input type="checkbox" checked={adapted} onChange={e=>setAdapted(e.target.checked)}/> Séance adaptée par rapport au plan</label>}
  {error&&<p role="alert">{error}</p>}
  <button className="hy-button hy-primary" type="submit">{existing?'Mettre à jour mes résultats':'Valider ma séance'}</button>{!inline&&<button type="button" className="hy-button" onClick={onCancel}>Annuler</button>}
 </form>;
}
