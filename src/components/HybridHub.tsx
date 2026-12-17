import { useState, useEffect } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { FormEvent, ChangeEvent } from 'react';
import HybridPlanner, { monday, plannedSessions, SessionCard, legacyPlan, sessionKey, AnnualRoadmap } from './HybridPlanner';
import { SPORTS, emptyData, readData, parseData, localDate, goalProgress, monthly, withActivityIndicators, activityRate, sportSummary, withCompetitionCalendar, withCompetitionGoals, withGoalMilestones, runningRecords, runningResults, formatRunTime, strengthMode, strengthVolume, reportComparisonRange, ACTIVITY_ORIGINS, activityOrigin, calorieSummary } from '../store/hybridData';
import type { ActivityOrigin } from '../store/hybridData';
import type { Activity, Event, Goal, HybridData, Sport, Measurement, PlanRecord, ReportPeriod, GoalMilestone, BodyWeight } from '../store/hybridData';
import type { WorkoutSession } from '../types';
import QuickActivity from './QuickActivity';
import SessionCoach from './SessionCoach';
import TodayWeather from './TodayWeather';
import { reportOptions,moveSession,undoReport } from '../store/reschedule';
import type { ReportOption,DatedSession } from '../store/reschedule';
import AthletePassport from './AthletePassport';
import AthleteSetup from './AthleteSetup';
import { suggestLink,attachActivity,detachActivity,recovery,needsResults } from '../store/coach';
import { sessionAdvice,addDays } from './HybridPlanner';
import AnnualAdventure from './AnnualAdventure';
import FitnessCheckIn from './FitnessCheckIn';
import PeriodReport from './PeriodReport';
import GoalMilestones from './GoalMilestones';
import StrengthReport from './StrengthReport';
import BodyWeightCard from './BodyWeightCard';
import type { ActivityLink } from './QuickActivity';
import './HybridHub.css';

type Tab = 'Aujourd’hui'|'Planning'|'Objectifs'|'Journal'|'Bilan';
const tabs:Tab[]=['Aujourd’hui','Planning','Objectifs','Journal','Bilan'];
const months=['Jan.','Fév.','Mars','Avril','Mai','Juin','Juil.','Août','Sept.','Oct.','Nov.','Déc.'];
const colors:Record<Sport,string>={Course:'#15803d',Force:'#9333ea',Vélo:'#2563eb',Natation:'#0891b2'};
const round=(v:number)=>Math.round(v*10)/10;
const fmt=(v:number|null)=>v===null?'—':String(round(v));
const id=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const blank=(v:string)=>v.trim()===''?null:Number(v);
const valid=(v:number|null)=>v===null||(Number.isFinite(v)&&v>=0);
const duration=(m:number)=>Math.floor(m/60)+' h '+Math.round(m%60)+' min';
const directions={up:'Augmenter',down:'Diminuer'} as const;

function RunningRecords({activities,events,goals,year}:{activities:Activity[];events:Event[];goals:Goal[];year?:string}){
 const records=runningRecords(activities,events,year);
 return <section className="hy-card"><h3>Chronos par distance{year?' · '+year:''}</h3><p>Meilleurs temps mesurés et équivalents à l’allure moyenne, calculés automatiquement à partir des activités.</p>
 <div className="hy-record-grid">{records.map(r=>{const goal=goals.find(g=>g.id===r.id);const target=goal?.target;const estimateProgress=goal&&r.estimated?goalProgress({...goal,current:r.estimated.minutes,baseline:goal.baseline??r.history.find(h=>h.estimated)?.minutes??null}):null;
 return <article className="hy-record-item" key={r.id}><h4>{r.label}</h4><small>Meilleur temps mesuré</small><strong>{r.measured?formatRunTime(r.measured.minutes):'À établir'}</strong>{r.measured&&<small>{r.measured.date}</small>}{!year&&goal?.current!=null&&(!r.measured||goal.current<r.measured.minutes)&&<small>Référence enregistrée dans les objectifs : {formatRunTime(goal.current)}</small>}
 <small>Meilleur équivalent estimé</small><strong>{r.estimated?formatRunTime(r.estimated.minutes):'—'}</strong>{r.estimated&&<small>{r.estimated.date} · estimation</small>}
 {target!==undefined&&<small>Cible : {formatRunTime(target)}</small>}{estimateProgress!==null&&<><small>Progression indicative : {estimateProgress} %</small><progress className="hy-estimated-progress" max={100} value={estimateProgress}/></>}
 {r.history.length>0&&<details><summary>Historique · {r.history.length}</summary>{r.history.slice().reverse().map((h,i)=><div className="hy-between" key={h.activityId+'-'+i}><small>{h.date} · {h.estimated?'Estimé':'Mesuré'}</small><b>{formatRunTime(h.minutes)}</b></div>)}</details>}</article>;
 })}</div><small>Estimations à l’allure moyenne · non comptabilisées comme records mesurés.</small></section>;
}
function GoalTrend({goal,measurements}:{goal:Goal;measurements:Measurement[]}){
 const rows=measurements.filter(m=>m.goalId===goal.id).slice().sort((a,b)=>a.date.localeCompare(b.date));
 if(!rows.length)return <small>Aucune mesure datée. Premier résultat à renseigner.</small>;
 const values=rows.map(m=>m.value),lo=Math.min(...values,goal.target),hi=Math.max(...values,goal.target),span=hi-lo||1;
 const time=rows.map(m=>Date.parse(m.date)),start=time[0],range=time[time.length-1]-start;
 const x=(i:number)=>range?14+(time[i]-start)/range*272:rows.length===1?150:14+i/(rows.length-1)*272;
 const y=(v:number)=>106-(v-lo)/span*84;
 return <details className="hy-trend"><summary>Historique · {rows.length} mesure(s)</summary><svg viewBox="0 0 300 130" role="img" aria-label={'Évolution '+goal.title} style={{width:'100%',maxHeight:160}}><line x1="14" x2="286" y1={y(goal.target)} y2={y(goal.target)} stroke="#b45309" strokeDasharray="4 4"/><polyline fill="none" stroke="#a04c83" strokeWidth="2.5" points={rows.map((r,i)=>x(i)+','+y(r.value)).join(' ')}/>{rows.map((r,i)=><circle key={i} cx={x(i)} cy={y(r.value)} r="3" fill="#a04c83"><title>{r.date} : {r.value} {goal.unit}</title></circle>)}<text x="14" y="12" fontSize="10" fill="#705c6b">{hi} {goal.unit}</text><text x="14" y="121" fontSize="10" fill="#705c6b">{lo} {goal.unit}</text></svg><small>Pointillés : cible actuelle. Meilleure mesure : {goal.direction==='up'?Math.max(...values):Math.min(...values)} {goal.unit}</small><div className="hy-history">{rows.slice().reverse().map((m,i)=><div className="hy-between" key={m.date+i}><span>{m.date}</span><b>{m.value} {goal.unit}</b></div>)}</div></details>;
}
function GoalEditor({goal,onSave,onDelete,measurements,onMilestones}:{goal:Goal;onSave:(g:Goal,date?:string)=>void;onDelete:()=>void;measurements:Measurement[];onMilestones:(steps:GoalMilestone[],dueDate?:string)=>void}){
  const [base,setBase]=useState(goal.baseline===null?'':String(goal.baseline));
  const [current,setCurrent]=useState(goal.current===null?'':String(goal.current));
  const [target,setTarget]=useState(String(goal.target));
  const [editing,setEditing]=useState(false);
  const [measureDate,setMeasureDate]=useState(localDate());
  const p=goalProgress(goal);
  const milestone=goal.category==='Projet'&&goal.unit===''&&goal.target===1&&goal.direction==='up';
  const b=blank(base),c=blank(current),t=blank(target);
  return <article className="hy-card">
    <div className="hy-between"><small>{goal.category}</small><strong>{p===null?'À renseigner':p+' %'}</strong></div>
    <h3>{goal.title}</h3>
    <progress aria-label={'Avancement '+goal.title} max={100} value={p??0}/>
    {milestone?<label className="hy-check"><input type="checkbox" checked={goal.current===1} onChange={e=>onSave({...goal,current:e.target.checked?1:0})}/> Objectif réalisé</label>:<>
      <div className="hy-between hy-metrics"><span>Départ<br/><b>{fmt(goal.baseline)}</b></span><span>Actuel<br/><b>{fmt(goal.current)}</b></span><span>Cible<br/><b>{goal.target} {goal.unit}</b></span></div>
      <button className="hy-button" onClick={()=>{if(!editing){setBase(goal.baseline===null?'':String(goal.baseline));setCurrent(goal.current===null?'':String(goal.current));setTarget(String(goal.target));}setEditing(v=>!v);}}>{editing?'Fermer':'Mettre à jour'}</button>
      {editing&&<form className="hy-fields" onSubmit={e=>{e.preventDefault();if(valid(b)&&valid(c)&&t!==null&&valid(t)&&t>0){onSave({...goal,baseline:b,current:c,target:t},measureDate);setEditing(false);}}}>
        <label>Valeur de départ ({goal.unit})<input type="number" min="0" step="any" value={base} onChange={e=>setBase(e.target.value)}/></label>
        <label>Valeur actuelle ({goal.unit})<input type="number" min="0" step="any" value={current} onChange={e=>setCurrent(e.target.value)}/></label>
        <label>Cible ({goal.unit})<input type="number" min="0.001" step="any" required value={target} onChange={e=>setTarget(e.target.value)}/></label>
        <label>Date de mesure<input type="date" required max={localDate()} value={measureDate} onChange={e=>setMeasureDate(e.target.value)}/></label>
        <button className="hy-button hy-primary" type="submit">Enregistrer la mesure</button>
      </form>}
    </>}
    <GoalMilestones goal={goal} measurements={measurements} onSave={onMilestones}/><GoalTrend goal={goal} measurements={measurements}/>
    <button className="hy-link" onClick={onDelete}>Retirer cet objectif</button>
  </article>;
}
function AddGoal({onAdd}:{onAdd:(g:Goal)=>void}){
  const [title,setTitle]=useState(''),[category,setCategory]=useState<Goal['category']>('Force'),[unit,setUnit]=useState(''),[target,setTarget]=useState(''),[baseline,setBaseline]=useState(''),[direction,setDirection]=useState<Goal['direction']>('up');
  function submit(e:FormEvent){e.preventDefault();const t=blank(target),b=blank(baseline);if(!title.trim()||t===null||t<=0||!valid(t)||!valid(b))return;onAdd({id:id(),title:title.trim(),category,unit:unit.trim(),target:t,baseline:b,current:b,direction});setTitle('');setTarget('');setBaseline('');}
  return <details className="hy-card"><summary>+ Ajouter un objectif personnel</summary><form className="hy-fields" onSubmit={submit}>
    <label>Objectif<input required maxLength={100} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Ex. améliorer ma technique"/></label>
    <label>Discipline<select value={category} onChange={e=>setCategory(e.target.value as Goal['category'])}>{[...SPORTS,'Projet'].map(s=><option key={s}>{s}</option>)}</select></label>
    <label>Unité<input value={unit} maxLength={20} onChange={e=>setUnit(e.target.value)} placeholder="km, min, rép., kg…"/></label>
    <label>Départ (facultatif)<input type="number" min="0" step="any" value={baseline} onChange={e=>setBaseline(e.target.value)}/></label>
    <label>Cible<input required type="number" min="0.001" step="any" value={target} onChange={e=>setTarget(e.target.value)}/></label>
    <label>Évolution<select value={direction} onChange={e=>setDirection(e.target.value as Goal['direction'])}>{Object.entries(directions).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
    <button className="hy-button hy-primary">Créer l’objectif</button>
  </form></details>;
}
function EventEditor({event,onSave,onRemove,linked=false}:{event:Event;onSave:(e:Event)=>void;onRemove:()=>void;linked?:boolean}){
  return <article className="hy-card hy-fields"><h3>{event.title}</h3><label>Date (facultative)<input type="date" value={event.date} onChange={e=>onSave({...event,date:e.target.value,month:e.target.value?e.target.value.slice(0,7):event.month,tentative:!e.target.value})}/></label>
    <small>{event.date||event.month}{event.tentative||!event.date?' · date à confirmer':''}</small>{event.tentative&&event.date&&<button type="button" className="hy-button" onClick={()=>onSave({...event,tentative:false})}>Confirmer la date</button>}<label className="hy-check"><input type="checkbox" checked={event.done} disabled={linked} onChange={e=>onSave({...event,done:e.target.checked})}/> Terminée</label>{event.resultMinutes!==undefined&&<p>Résultat : {duration(event.resultMinutes)}{event.distanceKm?' · '+event.distanceKm+' km':''}</p>}{linked&&<small>Résultat lié à une activité du journal.</small>}<button className="hy-link" onClick={onRemove}>Retirer</button></article>;
}
function AddEvent({onAdd}:{onAdd:(e:Event)=>void}){
  const [title,setTitle]=useState(''),[month,setMonth]=useState('2027-05');
  return <form className="hy-card hy-fields" onSubmit={e=>{e.preventDefault();if(title.trim()&&month){onAdd({id:id(),title:title.trim(),month,date:'',done:false});setTitle('');}}}>
    <h3>Ajouter une compétition</h3><label>Nom<input required maxLength={100} value={title} onChange={e=>setTitle(e.target.value)}/></label><label>Mois<input type="month" required value={month} onChange={e=>setMonth(e.target.value)}/></label><button className="hy-button">Ajouter</button>
  </form>;
}
export default function HybridHub({userId,displayName,history=[],initialTab='Aujourd’hui',cloud}:{userId:string;displayName?:string;history?:WorkoutSession[];initialTab?:Tab;cloud?:{data:HybridData;save:(data:HybridData)=>boolean}}){
  const key='hybrid-data-v1:'+userId;
  const [initial]=useState(()=>{if(cloud)return {data:cloud.data,error:''};try{const saved=readData(key);return {data:{...saved,plan:{...legacyPlan(userId),...saved.plan}},error:''};}catch{return {data:emptyData(),error:'Lecture impossible. Une sauvegarde peut être restaurée ; vérifier le stockage avant toute modification.'};}});
  const [localData,setData]=useState(initial.data),[notice,setNotice]=useState(initial.error);
  const data=cloud?.data??localData;
  const [tab,setTab]=useState<Tab>(initialTab),[year,setYear]=useState(String(new Date().getFullYear()));
  useEffect(()=>{window.scrollTo({top:0,behavior:'instant'});},[tab]);
  function goToTab(t:Tab){if(t!==tab){if(capture&&!window.confirm('Fermer la saisie en cours sans enregistrer ?'))return;setCapture(null);setEditingToday(null);setTab(t);}window.scrollTo({top:0,behavior:'instant'});}
  function save(next:HybridData){if(cloud){const ok=cloud.save(next);setNotice(ok?'':'Modification non enregistrée. Vérifier la synchronisation.');return ok;}try{localStorage.setItem(key,JSON.stringify(next));setData(next);setNotice('Enregistré sur cet appareil.');return true;}catch{setNotice('Échec de sauvegarde : les modifications ne sont pas enregistrées.');return false;}}
  function changeGoal(g:Goal,date=localDate()){const old=data.goals.find(x=>x.id===g.id);const visible=view.goals.find(x=>x.id===g.id);const changed=g.current!==null&&visible?.current!==g.current;const updated={...g,current:changed||g.current===null?g.current:old?.current??null,baseline:g.baseline===visible?.baseline?old?.baseline??null:g.baseline};save({...data,goals:data.goals.map(x=>x.id===g.id?updated:x),measurements:changed?[...data.measurements,{date,goalId:g.id,value:g.current!}]:data.measurements});}
  const view=withActivityIndicators(data);
  const records=view.plan||{};
  const [reportPeriod,setReportPeriod]=useState<ReportPeriod>('week');
  const [journalSport,setJournalSport]=useState<Sport|'Tous'>('Tous');
  const [journalOrigin,setJournalOrigin]=useState<ActivityOrigin|'Tous'>('Tous');
  const [selectedWeek,setSelectedWeek]=useState<Date|undefined>(undefined);
  const [editingToday,setEditingToday]=useState<string|null>(null);
  const [expandedToday,setExpandedToday]=useState<Record<string,boolean>>({});
  const [capture,setCapture]=useState<{link?:ActivityLink;existing?:Activity}|null>(initialTab==='Journal'?{}:null);
  function recordSession(key:string,record:PlanRecord){if(data.activities.some(a=>a.planKey===key)){setNotice('Une activité est déjà associée. Modifier ses résultats ou la dissocier dans le journal.');return false;}return save({...data,plan:{...data.plan,[key]:record}});}
  function addActivity(a:Activity){if(a.planKey&&data.activities.some(x=>x.planKey===a.planKey&&x.id!==a.id)){setNotice('Une activité est déjà associée. Modifier ses résultats.');return false;}return save({...data,activities:[...data.activities.filter(x=>x.id!==a.id),a],plan:a.planKey?{...data.plan,[a.planKey]:{...data.plan?.[a.planKey],status:undefined}}:data.plan});}
  function openCapture(link?:ActivityLink){setCapture({link,existing:link?data.activities.find(a=>a.planKey===link.key):undefined});window.scrollTo({top:0,behavior:'smooth'});}
  function openSession(s:import('./HybridPlanner').Session,start:Date){if(s.sport==='Repos')return;openCapture({key:sessionKey(start,s.id),title:s.title,sport:s.sport,minutes:s.minutes,distanceKm:s.distanceKm,adapted:records[sessionKey(start,s.id)]?.status==='adapted',date:localDate(new Date(start.getFullYear(),start.getMonth(),start.getDate()+s.day))});}
  function download(){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='hybrid-backup-'+localDate()+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  async function restore(e:ChangeEvent<HTMLInputElement>){const file=e.target.files?.[0];e.target.value='';if(!file)return;try{if(file.size>20_000_000)throw new Error('Fichier trop volumineux.');const parsed=parseData(JSON.parse(await file.text()));const next=parsed.competitionPreset===1?withGoalMilestones(parsed):parsed;if(window.confirm('Remplacer le journal hybride, les objectifs et les compétitions de ce profil par cette sauvegarde ? L’import remplace les données de ce compte.'))save(next);}catch(err){setNotice(err instanceof Error?err.message:'Import impossible.');}}
  const today=new Date(),date=localDate(today),day=(today.getDay()+6)%7,weekSessions=plannedSessions(monday(today),records,data.competitionPreset===1,data.athleteProfiles),planned=weekSessions.filter(s=>s.day===day);
  const check=data.fitnessChecks?.find(c=>c.date===date);
  function choicesFor(s:import('./HybridPlanner').Session,start:Date){
    const rows:DatedSession[]=[];
    for(const w of [monday(today),addDays(monday(today),7)])for(const row of plannedSessions(w,records,data.competitionPreset===1,data.athleteProfiles))rows.push({key:sessionKey(w,row.id),date:localDate(addDays(w,row.day)),sport:row.sport});
    return reportOptions(sessionKey(start,s.id),localDate(addDays(start,s.day)),date,rows,data.activities,data.events);
  }
  function report(s:import('./HybridPlanner').Session,start:Date,option:ReportOption){
    if(!choicesFor(s,start).some(x=>x.date===option.date)){setNotice('Ce jour n’est plus disponible.');return false;}
    const next=moveSession(data,sessionKey(start,s.id),s,option,localDate(addDays(start,s.day)),sessionAdvice(s));
    if(!next){setNotice('Report impossible : vérifier les résultats ou le statut.');return false;}
    if(!save(next))return false;
    setNotice('Séance reportée au '+option.date+'. Elle reste à réaliser.');return true;
  }
  function cancelReport(k:string){
    const next=undoReport(data,k);if(!next){setNotice('Impossible d’annuler un report déjà réalisé.');return false;}
    if(!window.confirm('Revenir à la date initiale ?'))return false;
    return save(next);
  }
  const pastMissing=weekSessions.filter(s=>s.day<day&&needsResults(s,sessionKey(monday(today),s.id),records,data.activities));
  const pendingPast=weekSessions.filter(s=>s.sport!=='Repos'&&s.day<day&&!records[sessionKey(monday(today),s.id)]?.status&&!data.activities.some(a=>a.planKey===sessionKey(monday(today),s.id)));
  const complete=view.goals.filter(g=>goalProgress(g)===100).length;
  const events=[...view.events].sort((a,b)=>(a.date||a.month+'-31').localeCompare(b.date||b.month+'-31'));
  const next=events.find(e=>!e.done&&(e.date?e.date>=date:e.month>=date.slice(0,7)));
  const existing:Activity[]=history.filter(h=>Number.isFinite(h.durationMinutes)&&h.durationMinutes>0).map(h=>({id:'gym-'+h.id,date:h.date.slice(0,10),sport:'Force',minutes:h.durationMinutes,note:h.name,strengthSets:h.exercises.filter(e=>e.exercise.category!=='Cardio').flatMap(e=>e.sets.filter(s=>s.completed).map(s=>({exercise:e.exercise.name,reps:s.reps,weight:s.weight})))}));
  const combined={...data,activities:[...data.activities,...existing]};
  const weightGoal=data.goals.find(g=>g.unit==='kg'&&g.category==='Projet'&&/poids|weight/i.test(g.title+' '+g.id));
  const bodyWeights=data.bodyWeights??(weightGoal?Array.from(new Map(data.measurements.filter(m=>m.goalId===weightGoal.id&&m.value>0).map(m=>[m.date,{date:m.date,kg:m.value}])).values()):[]);
  const bodyTarget=data.bodyWeightTarget??(data.bodyWeights===undefined?weightGoal?.target:undefined);
  function saveWeight(weights:BodyWeight[],target?:number){
    const sorted=weights.slice().sort((a,b)=>a.date.localeCompare(b.date));
    const latest=sorted.at(-1),first=sorted[0];
    const goals=weightGoal?data.goals.map(g=>g.id===weightGoal.id?{...g,baseline:g.baseline??first?.kg??null,current:latest?.kg??null,target:target??g.target}:g):data.goals;
    const measurements=weightGoal?[...data.measurements.filter(m=>m.goalId!==weightGoal.id),...sorted.map(w=>({date:w.date,value:w.kg,goalId:weightGoal.id}))]:data.measurements;
    return save({...data,bodyWeights:sorted,bodyWeightTarget:target,goals,measurements});
  }
  const bodyWeight={weights:bodyWeights,target:bodyTarget,onSave:saveWeight};
  const weekStats=sportSummary(combined.activities,localDate(monday(today)),date);
  const totals=monthly(combined,year),max=Math.max(1,...totals.map(m=>m.minutes));
  const yearRows=combined.activities.filter(a=>a.date.startsWith(year+'-'));
  const annualStats=sportSummary(combined.activities,year+'-01-01',year+'-12-31');
  const annualCalories=calorieSummary(yearRows);
  const journalRows=combined.activities.filter(a=>(journalSport==='Tous'||a.sport===journalSport)&&(journalOrigin==='Tous'||activityOrigin(a)===journalOrigin));
  const sum=totals.reduce((n,m)=>n+m.minutes,0);
  const runKm=round(yearRows.filter(a=>a.sport==='Course').reduce((n,a)=>n+(a.distance||0),0));
  const bikeKm=round(yearRows.filter(a=>a.sport==='Vélo').reduce((n,a)=>n+(a.distance||0),0));
  const swimM=round(yearRows.filter(a=>a.sport==='Natation').reduce((n,a)=>n+(a.distance||0),0));
  return <div className="hy-hub">
    <header className="hy-hero"><small>MON PROJET SPORTIF</small><h2>{tab==='Aujourd’hui'?(displayName?.trim()?`Bonjour ${displayName.trim().replace(/^./u,c=>c.toLocaleUpperCase('fr-FR'))} ☀️`:'Bonjour ☀️'):'Hybrid Athlete'}</h2><p>Force • Endurance • Technique • Récupération</p><div className="hy-between"><span>{complete}/{data.goals.length} objectifs réalisés</span><strong>{data.goals.length?Math.round(complete/data.goals.length*100):0}%</strong></div><progress max={Math.max(1,data.goals.length)} value={complete} aria-label="Objectifs réalisés"/></header>
    <div className="hy-tabs" aria-label="Navigation hybride">{tabs.map(t=><button key={t} aria-pressed={tab===t} onClick={()=>goToTab(t)}>{t}</button>)}</div>
    {notice&&<p role="status" className="hy-notice">{notice}</p>}
    {capture&&<QuickActivity key={capture.existing?.id||capture.link?.key||'new'} link={capture.link} existing={capture.existing} events={events} history={combined.activities} onSave={addActivity} onCancel={()=>setCapture(null)}/>}
    {tab==='Aujourd’hui'&&<>
      <TodayWeather key={userId} userId={userId}/>
      <section className="hy-card"><small>{today.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})}</small><h3>Séances du jour</h3><FitnessCheckIn key={date} date={date} entries={data.fitnessChecks??[]} onSave={entry=>save({...data,fitnessChecks:[...(data.fitnessChecks??[]).filter(x=>x.date!==entry.date),entry]})}/>{planned.length?planned.map(s=>{
        const k=sessionKey(monday(today),s.id),a=data.activities.find(x=>x.planKey===k),status=records[k]?.status;
        const candidate=suggestLink(data.activities,records,s,k,date,weekSessions);
        const finished=!!a||status==='done'||status==='adapted'||status==='missed';
        const expanded=!finished||expandedToday[k]===true;
        const statusLabel=status==='missed'?'Non réalisée':status==='adapted'?'Réalisée avec adaptation':'Réalisée';
        const statusColor=status==='missed'?'#b91c1c':status==='adapted'?'#a16207':'#15803d';
        return <div key={k} className="hy-daily-session" style={{borderColor:finished?statusColor:undefined}}>
          {finished&&<button type="button" className="hy-session-summary" aria-expanded={expanded} onClick={()=>{setExpandedToday(old=>({...old,[k]:!expanded}));if(expanded)setEditingToday(old=>old===k?null:old);}}>
            <span className="hy-session-summary-text"><strong>{s.title}</strong><small>{a?duration(a.minutes)+(a.distance!==undefined?' · '+a.distance+' '+(a.sport==='Natation'?'m':'km'):''):s.sport+' · '+s.minutes+' min prévues'+(status!=='missed'?' · résultats à saisir':'')}</small><span style={{color:statusColor,fontWeight:700,fontSize:'.85rem'}}>{status==='missed'?'× ':status==='adapted'?'~ ':'✓ '}{statusLabel}</span></span>
            {expanded?<ChevronUp size={20} aria-hidden="true"/>:<ChevronDown size={20} aria-hidden="true"/>}
          </button>}
          {expanded&&<div className="hy-daily-detail">
            <div className="hy-section-label">Séance prévue</div><SessionCard s={s} start={monday(today)} records={records} activities={data.activities} reportChoices={choicesFor} onReport={report} onUndoReport={cancelReport} onRecord={(key,record)=>{const ok=recordSession(key,record);if(ok&&record.status){setExpandedToday(old=>({...old,[k]:false}));setEditingToday(null);}return ok;}}/>
            {<SessionCoach key={k+':'+s.minutes} session={s} activities={data.activities} date={date} check={check} advice={sessionAdvice(s)} displayName={displayName} onShorten={finished?undefined:()=>{const minutes=Math.max(15,Math.round(s.minutes*.65));if(minutes>=s.minutes||recovery(check)==='stop')return;if(window.confirm('Remplacer la séance par '+minutes+' minutes faciles ?'))recordSession(k,{...records[k],edit:{sport:s.sport,title:'Séance adaptée · '+s.sport,day:s.day,minutes,advice:'Effort facile et progressif, retour au calme. Ne pas forcer.'},note:'Durée réduite sur proposition du coach'});}} onRest={finished?undefined:()=>{if(window.confirm('Choisir le repos pour cette séance ? Le reste du planning ne change pas.'))recordSession(k,{...records[k],status:'missed',note:'Repos choisi'});}}/>}
            {candidate&&<div className="hy-game-round"><b>Activité Apple Santé détectée</b><small>{data.activities.find(x=>x.id===candidate.id)?.minutes.toFixed(1)} min · {candidate.adapted?'Séance adaptée':'Séance réalisée'}</small><button className="hy-button hy-primary" onClick={()=>{if(save(attachActivity(data,candidate)))setExpandedToday(old=>({...old,[k]:false}));}}>Associer à ma séance</button></div>}
            {s.sport!=='Repos'&&<div className="hy-section-label">Réalisation de cette séance</div>}
            {s.sport!=='Repos'&&(a&&editingToday!==k?<div className="hy-card"><strong>Résultats enregistrés ✓</strong><p>{duration(a.minutes)}{a.distance!==undefined?' · '+a.distance+' '+(a.sport==='Natation'?'m':'km'):''}{a.distance?' · '+activityRate(a):''}</p>{a.heartRate!==undefined&&<small>FC moyenne : {Math.round(a.heartRate)} bpm</small>}{a.activeCalories!==undefined&&<small>Calories actives : {Math.round(a.activeCalories)} kcal</small>}{a.effort!==undefined&&<small>Effort : {a.effort}/10</small>}{a.note&&<p>{a.note}</p>}{a.sport==='Course'&&<div className="hy-running-preview">{runningResults(a,events).map(row=><div className="hy-between" key={row.distanceId}><span>{row.distanceId==='run5'?'5 km':row.distanceId==='run10'?'10 km':row.distanceId==='run20'?'20 km':'Semi-marathon'}</span><b>{formatRunTime(row.minutes)}{row.estimated?' · estimé':' · mesuré'}</b></div>)}</div>}<button className="hy-button" onClick={()=>setEditingToday(k)}>Modifier mes résultats</button></div>:(!a&&editingToday!==k?<button className="hy-button hy-primary" onClick={()=>setEditingToday(k)}>{status==='missed'?'Renseigner finalement cette séance':'Renseigner mes résultats'}</button>:<QuickActivity key={k+':'+(a?.id||'new')} inline link={{key:k,title:s.title,sport:s.sport,date,minutes:s.minutes,distanceKm:s.distanceKm,adapted:status==='adapted'}} existing={a} events={events} history={combined.activities} onSave={v=>{const ok=addActivity(v);if(ok){setEditingToday(null);setExpandedToday(old=>({...old,[k]:false}));}return ok;}} onCancel={()=>setEditingToday(null)}/>))}
          </div>}
        </div>;
      }):<p>Aucune séance prévue.</p>}
        {Object.entries(records).some(([k,r])=>k.startsWith(localDate(monday(today))+':')&&r.rescheduledTo)&&<details className="hy-fields"><summary>Mes reports de la semaine</summary>{Object.entries(records).filter(([k,r])=>k.startsWith(localDate(monday(today))+':')&&r.rescheduledTo).map(([k,r])=>{const target=records[r.rescheduledTo!];return <div className="hy-game-round" key={k}><b>{target?.edit?.title??'Séance'}</b><small>Nouvelle date : {localDate(addDays(new Date(r.rescheduledTo!.slice(0,10)+'T12:00:00'),target?.edit?.day??0))}</small>{!target?.status&&!data.activities.some(a=>a.planKey===r.rescheduledTo)&&<button className="hy-link" onClick={()=>cancelReport(k)}>Annuler le report</button>}</div>;})}</details>}
        {pastMissing.length>0&&<section className="hy-missing-section"><h3>Résultats à compléter ({pastMissing.length})</h3><small>Ces séances sont déjà marquées comme réalisées. Ajouter leurs résultats réels, ou associer une activité existante.</small>{pastMissing.map(s=>{const key=sessionKey(monday(today),s.id),d=localDate(addDays(monday(today),s.day)),candidate=suggestLink(data.activities,records,s,key,d,weekSessions);return <div key={key} className="hy-game-round"><b>{s.title} · {new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})}</b>{candidate?<><small>Activité Apple Santé trouvée pour cette date.</small><button className="hy-button hy-primary" onClick={()=>save(attachActivity(data,candidate))}>Associer l’activité existante</button></>:<button className="hy-button hy-primary" onClick={()=>openSession(s,monday(today))}>Renseigner mes résultats</button>}<SessionCoach session={s} activities={data.activities} date={d} advice={sessionAdvice(s)} displayName={displayName}/></div>;})}</section>}
        {pendingPast.length>0&&<details className="hy-fields"><summary>Séances passées à vérifier ({pendingPast.length})</summary>{pendingPast.map(s=>{const key=sessionKey(monday(today),s.id),d=localDate(addDays(monday(today),s.day)),candidate=suggestLink(data.activities,records,s,key,d,weekSessions);return <div key={key} className="hy-game-round"><b>{s.title} · {d}</b>{candidate?<button className="hy-button hy-primary" onClick={()=>save(attachActivity(data,candidate))}>Associer l’activité importée</button>:<button className="hy-button" onClick={()=>recordSession(key,{...records[key],status:'missed'})}>Ne pas rattraper cette séance</button>}<button className="hy-link" onClick={()=>{setSelectedWeek(monday(today));goToTab('Planning');}}>Voir ou reporter dans le planning</button><small>Ne pas empiler les efforts. Les activités non associées restent dans le journal.</small></div>;})}</details>}
        {!data.athleteProfiles?.length&&data.competitionPreset!==1&&<AthleteSetup data={data} save={save}/>}
        <div className="hy-actions"><button className="hy-button hy-primary" onClick={()=>{setSelectedWeek(monday(today));goToTab('Planning');}}>Voir ma semaine</button><button className="hy-button" onClick={()=>{setTab('Journal');openCapture();}}>Saisir une séance</button></div></section>
      <section className="hy-card"><h3>Ma semaine en chiffres</h3><div className="hy-stats"><div><small>Séances</small><b>{weekStats.sessions}</b></div><div><small>Temps réel</small><b>{duration(weekStats.minutes)}</b></div><div><small>Course</small><b>{round(weekStats.runKm)} km</b></div><div><small>Vélo</small><b>{round(weekStats.bikeKm)} km</b></div><div><small>Natation</small><b>{round(weekStats.swimM)} m</b></div><div><small>Force</small><b>{weekStats.strengthSessions} séances</b></div></div><button className="hy-button" onClick={()=>{setReportPeriod('week');setTab('Bilan');}}>Voir le bilan hebdomadaire</button></section>
      <section className="hy-card"><small>PROCHAINE COMPÉTITION</small><h3>{next?.title||'À programmer'}</h3><p>{next?.date||next?.month||'Ajouter les échéances dans le planning.'}{next?.tentative?' · à confirmer':''}</p><button className="hy-button" onClick={()=>setTab('Planning')}>Gérer mes compétitions</button></section>
      <section className="hy-card"><h3>Mes priorités</h3>{data.competitionPreset!==1&&<button className="hy-button" onClick={()=>save(withCompetitionGoals(withCompetitionCalendar(data)))}>Activer le programme Hybrid 2027</button>}{view.goals.filter(g=>goalProgress(g)!==100).slice(0,3).map(g=><div key={g.id} className="hy-today"><b>{g.title}</b><span>{goalProgress(g)===null?'À renseigner':goalProgress(g)+' %'}</span></div>)}<button className="hy-button" onClick={()=>setTab('Objectifs')}>Tous mes objectifs</button></section>
    </>}
    {tab==='Planning'&&<><HybridPlanner profiles={data.athleteProfiles} program2027={data.competitionPreset===1} initialWeek={selectedWeek} events={events} records={records} onRecord={recordSession} onCapture={openSession} activities={data.activities} reportChoices={choicesFor} onReport={report} onUndoReport={cancelReport} displayName={displayName} onAttach={c=>save(attachActivity(data,c))}/><h3>Mes compétitions</h3>{data.competitionPreset!==1&&<section className="hy-card"><p>Modèle facultatif : calendrier de compétitions et objectifs Hybrid 2027.</p><button className="hy-button" onClick={()=>save(withCompetitionGoals(withCompetitionCalendar(data)))}>Activer le programme Hybrid 2027</button></section>}{events.map(e=><EventEditor key={e.id} event={e} linked={data.activities.some(a=>a.eventId===e.id&&a.date===e.date)} onSave={v=>save({...data,events:data.events.map(x=>x.id===v.id?(data.activities.some(a=>a.eventId===x.id&&a.date===x.date)?{...v,done:x.done,resultMinutes:x.resultMinutes,distanceKm:x.distanceKm}:v):x)})} onRemove={()=>{if(window.confirm('Retirer cette compétition ?'))save({...data,events:data.events.filter(x=>x.id!==e.id)});}}/>)}<AddEvent onAdd={e=>save({...data,events:[...data.events,e]})}/><small>Les dates ajoutées sont des repères personnels ; elles ne recalculent pas automatiquement le plan.</small></>}
    {tab==='Objectifs'&&<><RunningRecords activities={data.activities} events={events} goals={view.goals}/><section className="hy-card"><h3>Objectifs</h3></section>{view.goals.map(g=><GoalEditor key={g.id} goal={g} measurements={view.measurements} onSave={changeGoal} onMilestones={(milestones,dueDate)=>save({...data,goals:data.goals.map(x=>x.id===g.id?{...x,milestones,dueDate}:x)})} onDelete={()=>{if(window.confirm('Retirer cet objectif ?'))save({...data,goals:data.goals.filter(x=>x.id!==g.id)});}}/>)}<AddGoal onAdd={g=>save({...data,goals:[...data.goals,g]})}/></>}
    {tab==='Journal'&&<>
      <section className="hy-card"><h3>Historique de mes activités</h3><p>Historique des séances passées. La saisie quotidienne se fait dans Aujourd’hui ; le bouton + permet d’ajouter une activité supplémentaire.</p><label className="hy-field">Discipline<select value={journalSport} onChange={e=>setJournalSport(e.target.value as Sport|'Tous')}><option>Tous</option>{SPORTS.map(s=><option key={s}>{s}</option>)}</select></label><label className="hy-field">Origine<select value={journalOrigin} onChange={e=>setJournalOrigin(e.target.value as ActivityOrigin|'Tous')}><option>Tous</option>{ACTIVITY_ORIGINS.map(s=><option key={s}>{s}</option>)}</select></label><small>{journalRows.length} activité(s)</small></section>
      {journalRows.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(a=>{const legacy=a.id.startsWith('gym-');return <article key={a.id} className="hy-card" style={{borderLeft:'4px solid '+colors[a.sport]}}><div className="hy-between"><b>{a.sport}</b><small>{a.date}</small></div><span className="hy-origin" data-origin={activityOrigin(a)}>{activityOrigin(a)}</span><p>{formatRunTime(a.minutes)}{a.distance!==undefined?' · '+a.distance+' '+(a.sport==='Natation'?'m':'km'):''}{a.effort?' · Effort '+a.effort+'/10':''}</p>{a.distance!==undefined&&<p>{activityRate(a)}</p>}<div className="hy-activity-metrics">{a.heartRate!==undefined&&<span>FC moyenne : <b>{Math.round(a.heartRate)} bpm</b></span>}{a.activeCalories!==undefined&&<span>Calories actives : <b>{Math.round(a.activeCalories).toLocaleString('fr-FR')} kcal</b></span>}</div>{a.pullups!==undefined&&<small>Tractions libres : {a.pullups}</small>}{a.note&&<p>{a.note}</p>}{a.strengthSets&&a.strengthSets.length>0&&<details><summary>{a.strengthSets.length} séries réalisées · {round(a.strengthSets.reduce((n,s)=>n+strengthVolume(s),0))} kg de volume</summary>{a.strengthSets.map((s,i)=><div className="hy-between" key={i}><span>{s.exercise}</span><b>{strengthMode(s)==='timed'?(s.seconds||0)+' s':strengthMode(s)==='assisted'?s.reps+' rép. · '+(s.assistance||0)+' kg d’aide':strengthMode(s)==='bodyweight'?s.reps+' rép.':s.reps+' × '+s.weight+' kg'}</b></div>)}</details>}{a.planKey&&!legacy&&<><small>Associée au planning</small><button className="hy-link" onClick={()=>{if(window.confirm('Dissocier cette activité sans la supprimer ?'))save(detachActivity(data,a.id));}}>Dissocier du planning</button></>}{legacy?<small>Ancienne séance Supabase · conservée en lecture seule.</small>:<><button className="hy-button" onClick={()=>{setCapture({existing:a});window.scrollTo({top:0,behavior:'smooth'});}}>Modifier</button><button className="hy-link" onClick={()=>{if(window.confirm('Supprimer cette activité ?')){const next=a.planKey?detachActivity(data,a.id):data;save({...next,activities:next.activities.filter(x=>x.id!==a.id)});}}}>Supprimer</button></>}</article>;})}
      {!journalRows.length&&<p>Aucune activité enregistrée pour cette sélection.</p>}
    </>}
    {tab==='Bilan'&&<>
      <section className="hy-card"><h3>Bilans sportifs</h3><div className="hy-report-tabs" aria-label="Période du bilan">{([{id:'week',label:'Hebdomadaire'},{id:'month',label:'Mensuel'},{id:'year',label:'Annuel'}] as const).map(p=><button type="button" className="hy-button" key={p.id} aria-pressed={reportPeriod===p.id} onClick={()=>setReportPeriod(p.id)}>{p.label}</button>)}</div></section>
      {reportPeriod!=='year'?<PeriodReport key={reportPeriod} period={reportPeriod} bodyWeight={bodyWeight} activities={combined.activities} events={events} goals={view.goals} measurements={view.measurements} records={records} profiles={data.athleteProfiles} program2027={data.competitionPreset===1} onWeek={d=>{setSelectedWeek(d);setTab('Planning');}}/>:<>
      <section className="hy-card"><label className="hy-field">Année du bilan<select value={year} onChange={e=>setYear(e.target.value)}>{Array.from(new Set(['2026','2027',String(today.getFullYear()),...combined.activities.map(a=>a.date.slice(0,4))])).sort().map(y=><option key={y}>{y}</option>)}</select></label><div className="hy-stats"><div><small>Séances</small><b>{yearRows.length}</b></div><div><small>Temps total</small><b>{duration(sum)}</b></div><div><small>Course</small><b>{runKm} km</b></div><div><small>Vélo</small><b>{bikeKm} km</b></div><div><small>Natation</small><b>{swimM} m</b></div><div><small>Force</small><b>{yearRows.filter(a=>a.sport==='Force').length} séances</b></div><div><small>Volume de force renseigné</small><b>{round(annualStats.volume)} kg</b></div><div><small>Répétitions renseignées</small><b>{annualStats.reps}</b></div><div><small>Calories actives renseignées</small><b>{annualCalories.recorded?Math.round(annualCalories.total).toLocaleString('fr-FR')+' kcal':'—'}</b><small>{annualCalories.recorded}/{annualCalories.sessions} séances</small></div></div></section>
      <AnnualAdventure activities={combined.activities} year={year}/><AthletePassport activities={combined.activities} year={year}/>
      <StrengthReport activities={combined.activities} from={year+'-01-01'} to={year+'-12-31'} previous={reportComparisonRange('year',new Date(Number(year),0,1),today).comparable?reportComparisonRange('year',new Date(Number(year),0,1),today).previous:undefined}/><BodyWeightCard {...bodyWeight} from={year+'-01-01'} to={year+'-12-31'}/><RunningRecords activities={data.activities} events={events} goals={view.goals} year={year}/><AnnualRoadmap profiles={data.athleteProfiles} program2027={data.competitionPreset===1} events={events} records={records} year={Number(year)} onWeek={d=>{setSelectedWeek(d);setTab('Planning');}}/>
      <section className="hy-card"><h3>Volume mensuel (durées réelles)</h3><div className="hy-legend">{SPORTS.map(s=><span key={s}><i style={{background:colors[s]}}/>{s}</span>)}</div>{totals.map(m=><div key={m.month} className="hy-chartrow"><span>{months[m.month-1]}</span><div className="hy-bar">{m.sports.map(s=><i key={s.sport} title={s.sport+': '+s.minutes+' min'} style={{width:s.minutes/max*100+'%',background:colors[s.sport]}}/>)}</div><small>{round(m.minutes/60)} h</small></div>)}</section>
      <section className="hy-card"><h3>Progression des objectifs</h3>{view.goals.map(g=>{const ms=view.measurements.filter(m=>m.goalId===g.id&&m.date.startsWith(year+'-')).slice().sort((a,b)=>a.date.localeCompare(b.date));return <div key={g.id} className="hy-trend"><b>{g.title}</b><div>{fmt(g.baseline)} → {fmt(g.current)} {g.unit}</div><progress value={goalProgress(g)??0} max={100}/>{ms.length>0&&<details><summary>{ms.length} mesure(s) en {year}</summary>{ms.map((m,i)=><div key={m.date+i}>{m.date} : {m.value} {g.unit}</div>)}</details>}</div>;})}</section>
      </>}
    </>}
    {!cloud&&<details className="hy-card hy-fields"><summary>Sauvegarde locale</summary><p>{cloud?'Le compte synchronise le journal, le planning, les objectifs et les mesures avec Supabase. Une copie JSON facultative permet de conserver une sauvegarde personnelle.':'Le journal est conservé dans ce navigateur. Exporter une sauvegarde avant toute suppression du stockage.'}</p><button className="hy-button" onClick={download}>Exporter mes données JSON</button><label>Importer une sauvegarde ou un profil initial<input type="file" accept=".json,application/json" onChange={restore}/></label><small>Les statuts et modifications du planning sont inclus dans la sauvegarde hybride.</small></details>}
  </div>;
}
