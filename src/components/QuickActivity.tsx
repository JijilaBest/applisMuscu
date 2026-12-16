import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { Activity, Sport, Event } from '../store/hybridData';
import { SPORTS, activityRate, localDate, runningResults, formatRunTime } from '../store/hybridData';
import StrengthEntry, {useStrengthDraft,collectStrength} from './StrengthEntry';
export type ActivityLink={key:string;title:string;sport:Sport;date:string;minutes?:number;distanceKm?:number;adapted?:boolean};
const n=(s:string)=>s.trim()===''?undefined:Number(s);
const valid=(v:number|undefined)=>v===undefined||Number.isFinite(v)&&v>=0;
const clock=(s:number)=>[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(v=>String(v).padStart(2,'0')).join(':');
export default function QuickActivity({link,existing,onSave,onCancel,inline=false,events=[],history=[]}:{link?:ActivityLink;existing?:Activity;onSave:(a:Activity)=>boolean;onCancel:()=>void;inline?:boolean;events?:Event[];history?:Activity[]}){
 const [sport,setSport]=useState<Sport>(existing?.sport||link?.sport||'Course'),[date,setDate]=useState(existing?.date||link?.date||localDate());
 const [mins,setMins]=useState(existing?String(Math.floor(Math.round(existing.minutes*60)/60)):''),[secs,setSecs]=useState(existing?String(Math.round(existing.minutes*60)%60):'0');
 const [distance,setDistance]=useState(existing?.distance===undefined?'':String(existing.distance)),[effort,setEffort]=useState(existing?.effort===undefined?'':String(existing.effort)),[hr,setHr]=useState(existing?.heartRate===undefined?'':String(existing.heartRate));
 const [calories,setCalories]=useState(existing?.activeCalories===undefined?'':String(existing.activeCalories));
 const [pull,setPull]=useState(existing?.pullups===undefined?'':String(existing.pullups)),[swim,setSwim]=useState(existing?.continuousSwim===undefined?'':String(existing.continuousSwim)),[note,setNote]=useState(existing?.note||'');
 const [eventId,setEventId]=useState(existing?.eventId||'');
 const [adapted,setAdapted]=useState(existing?.adapted??link?.adapted??false);
 const [groups,setGroups]=useStrengthDraft(link?.title||'',existing?.strengthSets);
 const [elapsed,setElapsed]=useState(0),[started,setStarted]=useState<number|null>(null),[now,setNow]=useState(Date.now()),[error,setError]=useState('');
 useEffect(()=>{if(started===null)return;const t=window.setInterval(()=>setNow(Date.now()),250);return()=>window.clearInterval(t);},[started]);
 const live=elapsed+(started===null?0:Math.max(0,Math.floor((now-started)/1000)));
 const total=(n(mins)||0)+(n(secs)||0)/60;
 const d=n(distance),r=n(effort),h=n(hr),p=n(pull),sw=n(swim),cal=n(calories);
 const raceOptions=events.filter(e=>e.date===date&&!e.tentative&&/semi|adidas|urban trail/i.test(e.title));
 const race=sport==='Course'?raceOptions.find(e=>e.id===eventId):undefined;
 const keepOldSplit=sport==='Course'&&!race&&existing?.benchmark!==undefined&&existing.distance===d&&Math.abs(existing.minutes-total)<0.000001;
 function submit(e:FormEvent){e.preventDefault();setError('');
  if(sport!=='Course'&&started!==null){setError('Arrêter le chronomètre avant l’enregistrement.');return;}
  if(!date||date>localDate()||!Number.isFinite(total)||total<=0||![d,r,h,p,sw,cal].every(valid)||cal!==undefined&&cal>20000||r!==undefined&&(r<1||r>10)||h!==undefined&&h<=0||p!==undefined&&!Number.isInteger(p)||sw!==undefined&&(d===undefined||sw>d)){setError('Durée ou mesures non valides. Vérifier les valeurs saisies.');return;}
  const strength=collectStrength(groups);if(sport==='Force'&&strength.error){setError(strength.error);return;}
  const freePulls=strength.sets.filter(s=>s.mode==='bodyweight'&&/^tractions? (libres?|strictes?)$/i.test(s.exercise));const bestPull=freePulls.length?Math.max(p??0,...freePulls.map(s=>s.reps)):p;
  if(onSave({id:existing?.id||crypto.randomUUID(),date,sport,minutes:total,distance:sport==='Force'?undefined:d,effort:r,heartRate:h,activeCalories:cal,receivedAt:existing?.receivedAt,ignorePlanLink:existing?.ignorePlanLink,pullups:sport==='Force'?bestPull:undefined,continuousSwim:sport==='Natation'?sw:undefined,benchmark:keepOldSplit?existing?.benchmark:undefined,benchmarkMinutes:keepOldSplit?existing?.benchmarkMinutes:undefined,eventId:race?.id,note:note.trim(),planKey:existing?.planKey||link?.key,adapted,completedMilestones:existing?.completedMilestones,strengthSets:sport==='Force'?strength.sets:undefined})){if(!inline)onCancel();else setError('');}
 }
 return <form className="hy-card hy-fields" onSubmit={submit}>
  <h3>{existing?'Mes résultats enregistrés':link?'Mes résultats':'Nouvelle activité'}</h3>
  {link&&<small>{link.title} · prévu : {link.minutes??'—'} min{link.distanceKm!==undefined?' · '+link.distanceKm+' km':''}</small>}
  {!link&&<><label>Discipline<select disabled={!!link||!!existing?.planKey} value={sport} onChange={e=>{setSport(e.target.value as Sport);setStarted(null);setElapsed(0);setDistance('');setEventId('');setSwim('');}}>{SPORTS.map(s=><option key={s}>{s}</option>)}</select></label>
  <label>Date<input type="date" disabled={!!link||!!existing?.planKey} required max={localDate()} value={date} onChange={e=>{setDate(e.target.value);setEventId('');}}/></label></>}
  {sport!=='Course'&&<div className="hy-guide"><strong style={{fontSize:'1.7rem',fontVariantNumeric:'tabular-nums'}}>{clock(live)}</strong><div className="hy-actions"><button type="button" className="hy-button" onClick={()=>{if(started===null){const t=Date.now();setNow(t);setStarted(t);}else{setElapsed(elapsed+Math.max(0,Math.floor((Date.now()-started)/1000)));setStarted(null);}}}>{started===null?'Démarrer / reprendre':'Pause'}</button><button type="button" className="hy-button" disabled={started!==null||live===0} onClick={()=>{setMins(String(Math.floor(live/60)));setSecs(String(live%60));}}>Utiliser ce temps</button></div><small>Chronomètre facultatif. La durée peut être saisie directement.</small></div>}
  <div className="hy-stats"><label>Minutes<input required type="number" min="0" step="1" value={mins} onChange={e=>setMins(e.target.value)}/></label><label>Secondes<input required type="number" min="0" max="59" step="1" value={secs} onChange={e=>setSecs(e.target.value)}/></label></div>
  {sport!=='Force'&&<label>Distance ({sport==='Natation'?'m':'km'})<input required type="number" min="0.001" step="any" value={distance} onChange={e=>setDistance(e.target.value)}/></label>}
  {total>0&&d!==undefined&&d>0&&sport!=='Force'&&<p><b>{activityRate({id:'',date,sport,minutes:total,distance:d,note:''})}</b> · calcul automatique</p>}
  {sport==='Course'&&total>0&&d!==undefined&&d>0&&<div className="hy-running-preview">{runningResults({id:'preview',date,sport,minutes:total,distance:d,note:'',eventId:race?.id},events).length>0&&<><strong>Chronos par distance</strong>{runningResults({id:'preview',date,sport,minutes:total,distance:d,note:'',eventId:race?.id},events).map(row=><div className="hy-between" key={row.distanceId}><span>{row.distanceId==='run5'?'5 km':row.distanceId==='run10'?'10 km':row.distanceId==='run20'?'20 km':'Semi-marathon'}</span><b>{formatRunTime(row.minutes)}{row.estimated?' · estimé':' · mesuré'}</b></div>)}<small>Calcul à l’allure moyenne pour les distances plus courtes. Ces estimations ne sont pas des temps intermédiaires mesurés.</small></>}</div>}
  {sport==='Force'&&<><StrengthEntry groups={groups} setGroups={setGroups} history={history} date={date}/><label>Meilleure série de tractions libres (si non renseignée dans les exercices)<input type="number" min="0" step="1" value={pull} onChange={e=>setPull(e.target.value)}/></label></>}
  {sport==='Natation'&&<label>Plus longue distance sans pause (m, facultatif)<input type="number" min="0" step="any" value={swim} onChange={e=>setSwim(e.target.value)}/></label>}
  {sport==='Course'&&raceOptions.length>0&&<label>Résultat d’une compétition (temps officiel total)<select value={eventId} onChange={e=>setEventId(e.target.value)}><option value="">Entraînement / autre activité</option>{raceOptions.map(e=><option key={e.id} value={e.id}>{e.title}</option>)}</select></label>}
  <details><summary>Autres données facultatives</summary><div className="hy-fields"><label>Effort ressenti (1–10)<input type="number" min="1" max="10" value={effort} onChange={e=>setEffort(e.target.value)}/></label><label>Fréquence cardiaque moyenne (bpm)<input type="number" min="1" max="300" step="any" value={hr} onChange={e=>setHr(e.target.value)}/></label><label>Calories actives (kcal, facultatif)<input type="number" min="0" max="20000" step="any" value={calories} onChange={e=>setCalories(e.target.value)}/></label><label>Notes<textarea rows={2} value={note} onChange={e=>setNote(e.target.value)}/></label></div></details>
  {(link||existing?.planKey)&&<label className="hy-check"><input type="checkbox" checked={adapted} onChange={e=>setAdapted(e.target.checked)}/> Séance adaptée par rapport au plan</label>}
  {error&&<p role="alert">{error}</p>}
  <button className="hy-button hy-primary" type="submit">{existing?'Mettre à jour mes résultats':'Valider ma séance'}</button>{!inline&&<button type="button" className="hy-button" onClick={onCancel}>Annuler</button>}
 </form>;
}
