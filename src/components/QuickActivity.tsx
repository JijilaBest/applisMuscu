import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { Activity, Sport } from '../store/hybridData';
import { SPORTS, activityRate, localDate } from '../store/hybridData';
export type ActivityLink={key:string;title:string;sport:Sport;date:string};
const n=(s:string)=>s.trim()===''?undefined:Number(s);
const valid=(v:number|undefined)=>v===undefined||Number.isFinite(v)&&v>=0;
const clock=(s:number)=>[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(v=>String(v).padStart(2,'0')).join(':');
export default function QuickActivity({link,existing,onSave,onCancel}:{link?:ActivityLink;existing?:Activity;onSave:(a:Activity)=>boolean;onCancel:()=>void}){
 const [sport,setSport]=useState<Sport>(existing?.sport||link?.sport||'Course'),[date,setDate]=useState(existing?.date||link?.date||localDate());
 const [mins,setMins]=useState(existing?String(Math.floor(existing.minutes)):''),[secs,setSecs]=useState(existing?String(Math.round(existing.minutes%1*60)):'0');
 const [distance,setDistance]=useState(existing?.distance===undefined?'':String(existing.distance)),[effort,setEffort]=useState(existing?.effort===undefined?'':String(existing.effort)),[hr,setHr]=useState(existing?.heartRate===undefined?'':String(existing.heartRate));
 const [pull,setPull]=useState(existing?.pullups===undefined?'':String(existing.pullups)),[swim,setSwim]=useState(existing?.continuousSwim===undefined?'':String(existing.continuousSwim)),[note,setNote]=useState(existing?.note||'');
 const [benchmark,setBenchmark]=useState<Activity['benchmark']>(existing?.benchmark),[bm,setBm]=useState(existing?.benchmarkMinutes===undefined?'':String(existing.benchmarkMinutes)),[adapted,setAdapted]=useState(existing?.adapted||false);
 const [elapsed,setElapsed]=useState(0),[started,setStarted]=useState<number|null>(null),[now,setNow]=useState(Date.now()),[error,setError]=useState('');
 useEffect(()=>{if(started===null)return;const t=window.setInterval(()=>setNow(Date.now()),250);return()=>window.clearInterval(t);},[started]);
 const live=elapsed+(started===null?0:Math.max(0,Math.floor((now-started)/1000)));
 const total=(n(mins)||0)+(n(secs)||0)/60;
 const d=n(distance),r=n(effort),h=n(hr),p=n(pull),sw=n(swim),b=n(bm);
 const eligible=sport==='Course'&&benchmark;
 function submit(e:FormEvent){e.preventDefault();setError('');
  if(started!==null){setError('Arrête le chronomètre avant d’enregistrer.');return;}
  if(!date||date>localDate()||!Number.isFinite(total)||total<=0||![d,r,h,p,sw,b].every(valid)||r!==undefined&&(r<1||r>10)||h!==undefined&&h<=0||p!==undefined&&!Number.isInteger(p)||sw!==undefined&&(d===undefined||sw>d)||eligible&&(b===undefined||b<=0||b>total||d===undefined||d<(benchmark==='5k'?5:benchmark==='10k'?10:21.0975))){setError('Vérifie la durée et les mesures. Un record doit correspondre à une distance réellement chronométrée.');return;}
  if(onSave({id:existing?.id||crypto.randomUUID(),date,sport,minutes:total,distance:sport==='Force'?undefined:d,effort:r,heartRate:h,pullups:sport==='Force'?p:undefined,continuousSwim:sport==='Natation'?sw:undefined,benchmark:eligible?benchmark:undefined,benchmarkMinutes:eligible?b:undefined,note:note.trim(),planKey:existing?.planKey||link?.key,adapted,completedMilestones:existing?.completedMilestones}))onCancel();
 }
 return <form className="hy-card hy-fields" onSubmit={submit}>
  <h3>{existing?'Modifier mon résultat':link?.title||'Nouvelle activité'}</h3>
  {link&&<small>Liée à ton planning · {link.date}</small>}
  <label>Discipline<select disabled={!!link||!!existing?.planKey} value={sport} onChange={e=>{setSport(e.target.value as Sport);setDistance('');setBenchmark(undefined);setBm('');setSwim('');}}>{SPORTS.map(s=><option key={s}>{s}</option>)}</select></label>
  <label>Date<input type="date" disabled={!!link||!!existing?.planKey} required max={localDate()} value={date} onChange={e=>setDate(e.target.value)}/></label>
  <div className="hy-guide"><strong style={{fontSize:'1.7rem',fontVariantNumeric:'tabular-nums'}}>{clock(live)}</strong><div className="hy-actions"><button type="button" className="hy-button" onClick={()=>{if(started===null){const t=Date.now();setNow(t);setStarted(t);}else{setElapsed(elapsed+Math.max(0,Math.floor((Date.now()-started)/1000)));setStarted(null);}}}>{started===null?'Démarrer / reprendre':'Pause'}</button><button type="button" className="hy-button" disabled={started!==null||live===0} onClick={()=>{setMins(String(Math.floor(live/60)));setSecs(String(live%60));}}>Utiliser ce temps</button></div><small>Chrono facultatif. Pour une séance déjà faite, saisis directement la durée.</small></div>
  <div className="hy-stats"><label>Minutes<input required type="number" min="0" step="1" value={mins} onChange={e=>setMins(e.target.value)}/></label><label>Secondes<input required type="number" min="0" max="59" step="1" value={secs} onChange={e=>setSecs(e.target.value)}/></label></div>
  {sport!=='Force'&&<label>Distance ({sport==='Natation'?'m':'km'})<input required type="number" min="0.001" step="any" value={distance} onChange={e=>setDistance(e.target.value)}/></label>}
  {total>0&&d!==undefined&&d>0&&sport!=='Force'&&<p><b>{activityRate({id:'',date,sport,minutes:total,distance:d,note:''})}</b> · calcul automatique</p>}
  {sport==='Force'&&<label>Meilleure série de tractions libres (facultatif)<input type="number" min="0" step="1" value={pull} onChange={e=>setPull(e.target.value)}/></label>}
  {sport==='Natation'&&<label>Plus longue distance sans pause (m, facultatif)<input type="number" min="0" step="any" value={swim} onChange={e=>setSwim(e.target.value)}/></label>}
  {sport==='Course'&&<details><summary>J’ai chronométré une distance de référence (facultatif)</summary><div className="hy-fields"><label>Distance de référence<select value={benchmark||''} onChange={e=>setBenchmark((e.target.value||undefined) as Activity['benchmark'])}><option value="">Aucune</option><option value="5k">5 km</option><option value="10k">10 km</option><option value="half">Semi-marathon officiel</option></select></label>{benchmark&&<label>Temps réellement chronométré (minutes décimales)<input required type="number" min=".01" step="any" value={bm} onChange={e=>setBm(e.target.value)}/><button type="button" className="hy-button" onClick={()=>setBm(String(total))}>Utiliser la durée totale</button></label>}<small>Pas de record estimé à partir d'une allure moyenne. Le semi exige la distance officielle.</small></div></details>}
  <details><summary>Autres données facultatives</summary><div className="hy-fields"><label>Effort ressenti (1–10)<input type="number" min="1" max="10" value={effort} onChange={e=>setEffort(e.target.value)}/></label><label>Fréquence cardiaque moyenne (bpm)<input type="number" min="1" max="250" value={hr} onChange={e=>setHr(e.target.value)}/></label><label>Notes<textarea rows={2} value={note} onChange={e=>setNote(e.target.value)}/></label></div></details>
  {(link||existing?.planKey)&&<label className="hy-check"><input type="checkbox" checked={adapted} onChange={e=>setAdapted(e.target.checked)}/> Séance adaptée par rapport au plan</label>}
  {error&&<p role="alert">{error}</p>}
  <button className="hy-button hy-primary" type="submit">Enregistrer mes résultats</button><button type="button" className="hy-button" onClick={onCancel}>Annuler</button>
 </form>;
}
