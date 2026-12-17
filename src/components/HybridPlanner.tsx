import { useState } from 'react';
import { applyRescheduledSessions } from '../store/reschedule';
import type { ReportOption } from '../store/reschedule';
import { bikeProgression } from '../store/bikeProgression';
import { personalSessions, profileFor, needsResults, suggestLink } from '../store/coach';
import type { LinkCandidate } from '../store/coach';
import SessionCoach from './SessionCoach';
import type { AthleteProfile, PlanRecord, PlanRecords, PlanStatus, Event } from '../store/hybridData';
import { Bike, CalendarDays, ChevronLeft, ChevronRight, Dumbbell, Footprints, Waves, Coffee } from 'lucide-react';

type Sport = 'Force' | 'Course' | 'Vélo' | 'Natation' | 'Repos';
export type Session = { id: string; day: number; sport: Sport; title: string; minutes: number; distanceKm?: number; source?: string; advice?:string };
const days = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const sports = {
  Force: { icon: Dumbbell, color: '#A855F7' },
  Course: { icon: Footprints, color: '#15803D' },
  Vélo: { icon: Bike, color: '#2563EB' },
  Natation: { icon: Waves, color: '#0891B2' },
  Repos: { icon: Coffee, color: '#64748B' },
};
const base: Session[] = [
  { id: 'a', day: 0, sport: 'Force', title: 'Full body A', minutes: 45 },
  { id: 'r1', day: 1, sport: 'Course', title: 'Endurance fondamentale', minutes: 45 },
  { id: 'b1', day: 2, sport: 'Vélo', title: 'Endurance douce', minutes: 30 },
  { id: 'r2', day: 3, sport: 'Course', title: 'Séance qualitative · plan à compléter', minutes: 50 },
  { id: 'b', day: 4, sport: 'Force', title: 'Full body B', minutes: 45 },
  { id: 'rest', day: 5, sport: 'Repos', title: 'Récupération', minutes: 0 },
  { id: 'r3', day: 6, sport: 'Course', title: 'Sortie longue · plan à compléter', minutes: 60 },
];
const swim: Session = { id: 's1', day: 2, sport: 'Natation', title: 'Cours de natation', minutes: 45 };
const tri: Session[] = [
  { ...base[0], minutes: 40 },
  { id: 's1', day: 1, sport: 'Natation', title: 'Technique et endurance', minutes: 45 },
  { ...base[2], minutes: 60 },
  { ...base[3], title: 'Course selon la préparation', minutes: 45 },
  { ...base[4], minutes: 30 },
  { id: 's2', day: 4, sport: 'Natation', title: 'Technique ou endurance', minutes: 40 },
  base[5],
  { id: 'b2', day: 6, sport: 'Vélo', title: 'Sortie longue', minutes: 75 },
  { id: 'brick', day: 6, sport: 'Course', title: 'Transition vélo-course', minutes: 15 },
];
export function monday(date: Date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  return d;
}
export function addDays(date: Date, count: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + count);
  return d;
}
export function dateKey(d: Date) {
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}
const winterDistances: Record<string, number[]> = {
 '2026-12-14':[6.15,7.11,8], '2026-12-21':[6.83,7.51,9], '2026-12-28':[6.15,7.41,10],
 '2027-01-04':[6.38,7.16,11], '2027-01-11':[6.83,7.81,9], '2027-01-18':[6.47,8.16,13],
 '2027-01-25':[8.2,10.38,14], '2027-02-01':[7.51,8.38,11], '2027-02-08':[12.74,7.83,15],
 '2027-02-15':[4.86,12.74,16], '2027-02-22':[11,8.21,7.51]
};
const winterPlan: Record<string, [string,number,string,number,string,number]> = {
  '2026-12-14':['45 min endurance',45,'5 × 300 m (récup. 1 min)',52,'8 km endurance',59],
  '2026-12-21':['50 min endurance',50,'2 500 m allure spécifique',54,'9 km endurance',66],
  '2026-12-28':['45 min endurance',45,'4 × 400 m (récup. 200 m)',55,'10 km endurance',73],
  '2027-01-04':['8 × 30/30',48,'2 000 m allure spécifique',51,'11 km endurance',81],
  '2027-01-11':['50 min endurance',50,'4 × 500 m (récup. 200 m)',57,'9 km endurance',66],
  '2027-01-18':['Test VMA si approprié',46,'3 000 m allure course',56,'13 km endurance',95],
  '2027-01-25':['1 h endurance',60,'2 × 2 500 m allure spécifique',69,'14 km endurance',103],
  '2027-02-01':['55 min endurance',55,'4 000 m tempo',56,'11 km endurance',81],
  '2027-02-08':['3 × 2 500 m allure spécifique',81,'2 × (6 × 200 m)',55,'15 km endurance',111],
  '2027-02-15':['40 min footing + renforcement',40,'3 × 2 500 m allure spécifique',81,'16 km endurance',118],
  '2027-02-22':['11 km endurance',81,'4 × 600 m (récup. 200 m)',59,'2 500 m allure spécifique',53],
};
function seasonalTemplate(week: Date,program2027=true): Session[] {
  if(!program2027)return base;
  const key=dateKey(week);
  const plan=winterPlan[key];
  if(plan) return base.map(s=>s.id==='r1'?{...s,title:plan[0],minutes:plan[1],distanceKm:winterDistances[key][0],source:'Kiprun · jour adapté'}:s.id==='r2'?{...s,title:plan[2],minutes:plan[3],distanceKm:winterDistances[key][1],source:'Kiprun · jour adapté'}:s.id==='r3'?{...s,title:plan[4],minutes:plan[5],distanceKm:winterDistances[key][2],source:'Kiprun · jour adapté'}:s.sport==='Force'?{...s,minutes:40}:s);
  if(key<'2027-03-01')return base;
  if(key==='2027-03-01') return [
    {...base[0],title:'Full body léger, sans fatigue des jambes',minutes:30},
    {...base[1],title:'7 km endurance facile',minutes:51,distanceKm:7,source:'Kiprun'},
    {...base[2],title:'Vélo très doux ou repos',minutes:20},
    {...base[3],title:'Footing facile, quelques accélérations si bien tolérées',minutes:30,source:'Affûtage adapté (hors Kiprun)'},
    {...base[5],id:'restfri',day:4},base[5],
    {...base[6],title:'Semi-marathon découverte · sans objectif de chrono',minutes:135,distanceKm:21.0975,source:'Compétition · durée indicative, pas de chrono cible'}
  ];
  if(key==='2027-03-08') return [
    {...base[5],id:'restmon',day:0},
    {...base[5],id:'resttue',day:1},
    {...swim,title:'Premier cours de natation, technique douce',minutes:30},
    {...base[1],day:3,title:'Footing très facile ou repos selon récupération',minutes:25},
    {...base[4],title:'Full body léger si récupération suffisante',minutes:30},
    base[5],{...base[6],title:'Reprise facile, ou repos',minutes:35}
  ];
  const month = addDays(week, 3).getMonth();
  if (month >= 5 && month <= 7) return tri;
  if (month >= 2 && month <= 4) return [...base.filter(s => s.id !== 'b1'), swim, { ...base[2], day: 4, minutes: 25 }].sort((a,b) => a.day - b.day);
  if (month >= 8 && month <= 11) return [...base, {...swim,day:4,minutes:35}].sort((a,b)=>a.day-b.day);
  return base;
}
export function template(week:Date,program2027=true):Session[]{
 const rows=seasonalTemplate(week,program2027);
 if(!program2027)return rows;
 const key=dateKey(week),bike=bikeProgression(key);
 // Keep the existing special recovery/taper weeks; do not modify competition-week exceptions.
 if(!bike||key==='2027-03-01'||key==='2027-03-08')return rows;
 return rows.map(s=>{
  if(s.sport!=='Vélo')return s;
  const minutes=s.id==='b2'?bike.second:bike.first;
  if(minutes===undefined)return s;
  return {...s,minutes,source:'Progression vélo · Hybrid 2027',advice:minutes<=30?'5 min de mise en route, '+(minutes-10)+' min de pédalage facile, 5 min de retour au calme. Rester à une intensité conversationnelle.':'10 min de mise en route, '+(minutes-20)+' min à intensité facile et régulière, 10 min de retour au calme. Durée indicative, raccourcir si fatigue ou récupération insuffisante.'};
 });
}
const fmt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
export function sessionKey(start:Date,id:string){return dateKey(start)+':'+id;}
export function plannedSessions(start:Date,records:PlanRecords,program2027=true,profiles:AthleteProfile[]=[]){
  const profile=profileFor(dateKey(start),profiles);
  return applyRescheduledSessions(profile?personalSessions(profile,dateKey(start)):template(start,program2027),dateKey(start),records);
}
export function legacyPlan(userId:string):PlanRecords{
  const result:PlanRecords={};
  try{
    const prefix='hybrid-week-v1:'+userId+':';
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i);
      if(!key?.startsWith(prefix))continue;
      try{
        const obj=JSON.parse(localStorage.getItem(key)||'{}');
        for(const [id,value] of Object.entries(obj)){
          if(value==='done'||value==='skipped')result[key.slice(prefix.length)+':'+id]={status:value==='done'?'done':'adapted'};
        }
      }catch{ /* ignore damaged legacy week */ }
    }
  }catch{ /* storage unavailable */ }
  return result;
}
export function sessionAdvice(s:Session){
  if(s.advice!==undefined)return s.advice;
  if(s.title.includes('Full body A'))return 'Tractions assistées 3 × 5–6 ; squat ou presse 2 × 8 ; développé haltères 2 × 8–10 ; soulevé roumain 2 × 8 ; rowing 2 × 10 ; mollets et gainage. Conserver 2–3 répétitions en réserve.';
  if(s.title.includes('Full body B'))return 'Tractions assistées 3 × 6–8 ; hip thrust 2 × 10 ; développé militaire 2 × 8–10 ; fentes bulgares 2 × 8/jambe ; tirage vertical 2 × 10 ; suspension et gainage. Jambes légères avant la sortie longue.';
  if(s.sport==='Course')return s.title.includes('Semi-marathon')?'Départ prudent, effort maîtrisé. Alimentation et hydratation déjà testées. Aucun chrono imposé.':/endurance|footing|facile/i.test(s.title)?'Allure conversationnelle, respiration confortable. Ralentir si nécessaire.':'Échauffement progressif, blocs du programme puis retour au calme. Si fatigue inhabituelle, privilégier un footing facile ou le repos.';
  if(s.sport==='Vélo')return '5 min faciles, pédalage confortable puis 5 min de retour au calme. Augmenter progressivement la durée.';
  if(s.sport==='Natation')return 'Respiration, flottaison et technique avec le maître-nageur. Éviter la nage en solitaire en eau libre.';
  return 'Repos, sommeil et alimentation suffisante. Mobilité douce facultative.';
}
const statusText={done:'Réalisée',adapted:'Réalisée avec adaptation',missed:'Non réalisée'} as const;
const statusColor={done:'#15803d',adapted:'#b45309',missed:'#b91c1c',pending:'#d8d1d9',rest:'#ece8ed'};
type Props={records:PlanRecords;onRecord:(key:string,record:PlanRecord)=>boolean;onCapture?:(s:Session,start:Date)=>void;activities?:import('../store/hybridData').Activity[];reportChoices?:(s:Session,start:Date)=>ReportOption[];onReport?:(s:Session,start:Date,option:ReportOption)=>boolean;onUndoReport?:(key:string)=>boolean;displayName?:string;showCoach?:boolean;onAttach?:(candidate:LinkCandidate)=>boolean;weekSessions?:Session[]};
export function SessionCard({s,start,records,onRecord,onCapture,activities=[],reportChoices,onReport,onUndoReport,displayName,showCoach=false,onAttach,weekSessions=[]}:{s:Session;start:Date}&Props){
 const k=sessionKey(start,s.id),record=records[k]||{};
 const [editing,setEditing]=useState(false),[reporting,setReporting]=useState(false),[target,setTarget]=useState('');
 const linked=activities.some(a=>a.planKey===k),choices=reportChoices?.(s,start)??[],canReport=s.sport!=='Repos'&&!linked&&record.status!=='done'&&record.status!=='adapted';
 const [title,setTitle]=useState(s.title),[sport,setSport]=useState<Sport>(s.sport),[day,setDay]=useState(s.day),[mins,setMins]=useState(String(s.minutes)),[km,setKm]=useState(s.distanceKm===undefined?'':String(s.distanceKm)),[advice,setAdvice]=useState(sessionAdvice(s)),[note,setNote]=useState(record.note||'');
 const {icon:Icon,color}=sports[s.sport];
 const date=dateKey(addDays(start,s.day)),future=date>dateKey(new Date());
 const missing=needsResults(s,k,records,activities),candidate=onAttach?suggestLink(activities,records,s,k,date,weekSessions):null;
 function open(){setTitle(s.title);setSport(s.sport);setDay(s.day);setMins(String(s.minutes));setKm(s.distanceKm===undefined?'':String(s.distanceKm));setAdvice(sessionAdvice(s));setNote(record.note||'');setEditing(true);}
 return <article className="hy-card" style={{borderLeft:'4px solid '+(record.status?statusColor[record.status]:color)}}>
   <div className="hy-between"><small>{days[s.day]} {fmt.format(addDays(start,s.day))} · {s.sport}</small><small>{record.status?statusText[record.status]:s.sport==='Repos'?'Repos':record.rescheduledFrom?'Reportée · à faire':future?'Prévue':'À renseigner'}</small></div>
   <div className="flex items-center gap-2"><Icon color={color} size={23}/><h3>{s.title}</h3></div>
   {s.sport!=='Repos'&&<p>{s.minutes} min indicatives{s.distanceKm!==undefined?' · '+s.distanceKm.toLocaleString('fr-FR',{maximumFractionDigits:2})+' km':''}</p>}
   {s.source&&<small>{record.edit?'Séance personnalisée · base '+s.source:s.source}</small>}
   <p className="hy-guide">{sessionAdvice(s)}</p>
   {showCoach&&<SessionCoach session={s} date={date} advice={sessionAdvice(s)} activities={activities} displayName={displayName}/>}
   {missing&&<p className="hy-missing-results" role="status">Séance réalisée · résultats à renseigner</p>}
   {candidate&&onAttach&&<div className="hy-game-round"><b>Activité Apple Santé à associer</b><small>{activities.find(a=>a.id===candidate.id)?.minutes.toFixed(1)} min · {candidate.adapted?'Durée différente du plan':'Même discipline et même jour'}</small><button className="hy-button hy-primary" onClick={()=>onAttach(candidate)}>Associer l’activité existante</button></div>}
   {s.sport!=='Repos'&&!future&&onCapture&&<button className="hy-button hy-primary" onClick={()=>onCapture(s,start)}>{linked?'Modifier mes résultats':missing?'Renseigner mes résultats':'Renseigner les résultats'}</button>}
   {s.sport!=='Repos'&& !future && !linked && <div className="hy-actions">{(['done','adapted','missed'] as PlanStatus[]).map(status=><button key={status} className="hy-button" aria-pressed={record.status===status} style={{borderColor:statusColor[status],color:record.status===status?'white':statusColor[status],background:record.status===status?statusColor[status]:'white'}} onClick={()=>onRecord(k,{...record,status:record.status===status?undefined:status})}>{statusText[status]}</button>)}</div>}
   {record.rescheduledFrom&&<small>Reportée depuis la semaine du {record.rescheduledFrom.slice(0,10)}.</small>}
   {canReport&&onReport&&<><button type="button" className="hy-button" onClick={()=>{setReporting(!reporting);setTarget(choices[0]?.date??'');}}>{reporting?'Fermer':'Reporter la séance'}</button>{reporting&&<div className="hy-fields hy-guide">{choices.length?<><label>Nouveau jour disponible<select value={target} onChange={e=>setTarget(e.target.value)}>{choices.map(o=><option key={o.date} value={o.date}>{new Date(o.date+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})}</option>)}</select></label><small>La séance reste à réaliser à la nouvelle date, sans doublon.</small><button type="button" className="hy-button hy-primary" onClick={()=>{const o=choices.find(x=>x.date===target);if(o&&onReport(s,start,o))setReporting(false);}}>Confirmer le report</button></>:<small>Aucun jour libre compatible dans les 7 prochains jours. Ne pas empiler les efforts.</small>}</div>}</>}
   {record.rescheduledFrom&&!record.status&&!linked&&onUndoReport&&<button type="button" className="hy-link" onClick={()=>onUndoReport(k)}>Annuler le report</button>}
   {record.note&&<small>Note : {record.note}</small>}
   {!linked&&<button className="hy-button" onClick={()=>editing?setEditing(false):open()}>{editing?'Fermer':'Modifier les consignes / la durée'}</button>}
   {editing&&<form className="hy-fields" onSubmit={e=>{e.preventDefault();const m=Number(mins),d=km.trim()===''?undefined:Number(km);if(!title.trim()||!Number.isFinite(m)||m<0||(sport!=='Repos'&&m<=0)||(d!==undefined&&(!Number.isFinite(d)||d<0)))return;if(onRecord(k,{...record,status:sport==='Repos'?undefined:record.status,edit:{title:title.trim(),sport,day,minutes:sport==='Repos'?0:m,distanceKm:sport==='Course'||sport==='Vélo'?d:undefined,advice:advice.trim()},note:note.trim()}))setEditing(false);}}>
     <label>Intitulé<input required value={title} onChange={e=>setTitle(e.target.value)}/></label>
     <label>Discipline<select disabled={!!record.rescheduledFrom||!!record.status} value={sport} onChange={e=>setSport(e.target.value as Sport)}>{Object.keys(sports).map(v=><option key={v}>{v}</option>)}</select></label>
     <small>Pour changer la date, utiliser « Reporter la séance ».</small>
     {sport!=='Repos'&&<label>Durée (min)<input required type="number" min="1" value={mins} onChange={e=>setMins(e.target.value)}/></label>}
     {(sport==='Course'||sport==='Vélo')&&<label>Distance (km)<input type="number" step="any" min="0" value={km} onChange={e=>setKm(e.target.value)}/></label>}
     <label>Contenu / consignes<textarea rows={4} value={advice} onChange={e=>setAdvice(e.target.value)}/></label>
     <label>Notes personnelles<textarea rows={2} value={note} onChange={e=>setNote(e.target.value)}/></label>
     <button className="hy-button hy-primary">Enregistrer la modification</button>
     {record.edit&&!record.rescheduledFrom&&<button type="button" className="hy-button" onClick={()=>{if(onRecord(k,{...record,edit:undefined}))setEditing(false);}}>Rétablir la séance proposée</button>}
   </form>}
 </article>;
}
export function AnnualRoadmap({records,year,onWeek,events=[],program2027=true,profiles=[]}:{records:PlanRecords;year:number;onWeek:(d:Date)=>void;events?:Event[];program2027?:boolean;profiles?:AthleteProfile[]}){
 const today=dateKey(new Date()),first=new Date(year,0,1),last=new Date(year,11,31);
 const counts={done:0,adapted:0,missed:0,pending:0};
 const lookup=new Map<string,{status:keyof typeof statusColor;detail:string}>();
 for(let w=monday(first);w<=last;w=addDays(w,7)){
   for(let day=0;day<7;day++){
     const d=addDays(w,day),key=dateKey(d);
     if(d<first||d>last)continue;
     const list=plannedSessions(w,records,program2027,profiles).filter(s=>s.day===day&&s.sport!=='Repos');
     const statuses=list.map(s=>records[sessionKey(w,s.id)]?.status);
     for(const status of statuses){if(status)counts[status]++;else if(key<=today)counts.pending++;}
     const status= list.length===0?'rest':statuses.includes('missed')?'missed':statuses.includes('adapted')?'adapted':statuses.every(s=>s==='done')?'done':'pending';
     lookup.set(key,{status,detail:list.map((s,i)=>s.title+' : '+(statuses[i]?statusText[statuses[i]!]:key>today?'prévue':'à renseigner')).join(' / ')||'Repos'});
   }
 }
 const monthNames=['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
 return <section className="hy-card"><h3>Roadmap annuelle · {year}</h3><p>Chaque case correspond à une journée. Sélectionner une date pour ouvrir la semaine correspondante.</p>
   <div className="hy-stats">{(['done','adapted','missed','pending'] as const).map(s=><div key={s}><small>{s==='pending'?'Passées à renseigner':statusText[s]}</small><b style={{color:s==='pending'?'#705c6b':statusColor[s]}}>{counts[s]}</b></div>)}</div>
   <div className="hy-legend">{(['done','adapted','missed','pending','rest'] as const).map(s=><span key={s}><i style={{background:statusColor[s]}}/>{s==='pending'?'Prévue / à renseigner':s==='rest'?'Repos':statusText[s]}</span>)}</div>
   <div className="hy-yeargrid">{monthNames.map((name,m)=>{
     const offset=(new Date(year,m,1).getDay()+6)%7,daysCount=new Date(year,m+1,0).getDate();
     return <div key={name}><b>{name}</b><div className="hy-monthgrid">{['L','M','M','J','V','S','D'].map((v,i)=><small key={'h'+i}>{v}</small>)}{Array.from({length:offset},(_,i)=><span key={'e'+i}/>)}{Array.from({length:daysCount},(_,i)=>{const d=new Date(year,m,i+1),key=dateKey(d),v=lookup.get(key)!,races=events.filter(e=>e.date===key),raceText=races.map(e=>e.title+(e.tentative?' (à confirmer)':'')).join(' / ');return <button key={key} type="button" aria-label={key+' '+v.detail+(raceText?' · Compétition : '+raceText:'')} title={key+' · '+v.detail+(raceText?' · '+raceText:'')} style={{background:statusColor[v.status],color:['done','adapted','missed'].includes(v.status)?'white':'#442541',outline:key===today?'2px solid #442541':races.length?'2px solid #a04c83':undefined,outlineOffset:races.length?-2:undefined}} onClick={()=>onWeek(monday(d))} >{i+1}{races.length>0&&<sup style={{fontSize:8}}>★</sup>}</button>;})}</div></div>;
   })}</div>
   <small>★ Compétition programmée (date à confirmer si indiquée dans la liste). En cas de plusieurs séances : rouge si l’une est non réalisée, jaune si l’une est adaptée, vert si toutes sont réalisées. Les jours non renseignés restent neutres : aucune séance manquée n’est inventée.</small>
 </section>;
}
export default function HybridPlanner({records,onRecord,onCapture,activities,reportChoices,onReport,onUndoReport,displayName,onAttach,initialWeek,events=[],program2027=true,profiles=[]}:Props&{initialWeek?:Date;events?:Event[];program2027?:boolean;profiles?:AthleteProfile[]}){
  const [start,setStart]=useState(()=>initialWeek||monday(new Date()));
  const [year,setYear]=useState(initialWeek?.getFullYear()||new Date().getFullYear());
  const sessions=plannedSessions(start,records,program2027,profiles),training=sessions.filter(s=>s.sport!=='Repos');
  const done=training.filter(s=>['done','adapted'].includes(records[sessionKey(start,s.id)]?.status??'')).length;
  return <div className="flex flex-col gap-4">
    <div className="hy-card"><h3>Ma feuille de route</h3><label className="hy-field">Année<select value={year} onChange={e=>setYear(Number(e.target.value))}>{Array.from(new Set([2026,2027,2028,new Date().getFullYear()])).sort().map(y=><option key={y}>{y}</option>)}</select></label></div>
    <details className="hy-card"><summary>Voir le calendrier annuel</summary><AnnualRoadmap profiles={profiles} program2027={program2027} events={events} records={records} year={year} onWeek={d=>{setStart(d);document.getElementById('hy-week')?.scrollIntoView({behavior:'smooth',block:'start'});}}/></details>
    <div id="hy-week" className="hy-card hy-between" style={{scrollMarginTop:140}}>
      <button className="hy-button" aria-label="Semaine précédente" onClick={()=>setStart(d=>addDays(d,-7))}><ChevronLeft/></button>
      <div style={{textAlign:'center'}}><CalendarDays size={18}/><strong style={{display:'block'}}>{fmt.format(start)} – {fmt.format(addDays(start,6))} {addDays(start,6).getFullYear()}</strong><button className="hy-link" onClick={()=>setStart(monday(new Date()))}>Cette semaine</button></div>
      <button className="hy-button" aria-label="Semaine suivante" onClick={()=>setStart(d=>addDays(d,7))}><ChevronRight/></button>
    </div>
    <section className="hy-card"><h3>{done} / {training.length} séances réalisées</h3><progress value={done} max={Math.max(1,training.length)}/><p>{training.reduce((n,s)=>n+s.minutes,0)} min indicatives · {training.filter(s=>s.sport==='Course').reduce((n,s)=>n+(s.distanceKm||0),0).toLocaleString('fr-FR',{maximumFractionDigits:2})} km de course renseignés</p></section>
    {events.filter(e=>e.date>=dateKey(start)&&e.date<=dateKey(addDays(start,6))).map(e=><section className="hy-card" key={e.id} style={{borderLeft:'4px solid #a04c83'}}><strong>★ {e.title}</strong><small>{e.date}{e.tentative?' · à confirmer':''} · {e.done?'Terminée':'Prévue'}</small><small>Prévoir une adaptation des séances autour de cette compétition.</small></section>)}
    {sessions.map(s=><SessionCard key={sessionKey(start,s.id)} s={s} start={start} records={records} onRecord={onRecord} onCapture={onCapture} activities={activities} reportChoices={reportChoices} onReport={onReport} onUndoReport={onUndoReport} displayName={displayName} showCoach onAttach={onAttach} weekSessions={sessions}/>)}
    {Object.entries(records).filter(([k,r])=>k.startsWith(dateKey(start)+':')&&r.rescheduledTo).map(([k,r])=><div key={k} className="hy-game-round"><small>Séance reportée au {fmt.format(addDays(new Date(r.rescheduledTo!.slice(0,10)+'T12:00:00'),records[r.rescheduledTo!]?.edit?.day??0))}.</small>{onUndoReport&&!records[r.rescheduledTo!]?.status&&!activities?.some(a=>a.planKey===r.rescheduledTo)&&<button className="hy-link" onClick={()=>onUndoReport(k)}>Annuler le report</button>}</div>)}<small>Les adaptations sont enregistrées par semaine. Les modèles saisonniers restent indicatifs hors séances Kiprun fournies.</small>
  </div>;
}
