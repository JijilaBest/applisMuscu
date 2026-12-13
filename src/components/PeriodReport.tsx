import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { SPORTS, localDate, sportSummary, reportRange, shiftReportPeriod, reportComparisonRange, reportActivities, formatRunTime, runningRecords } from '../store/hybridData';
import type { Activity, Event, Goal, Measurement, PlanRecords, ReportPeriod } from '../store/hybridData';
import StrengthReport from './StrengthReport';
import BodyWeightCard from './BodyWeightCard';
import type { BodyWeightProps } from './BodyWeightCard';
import { monday, addDays, plannedSessions, sessionKey } from './HybridPlanner';

const colors={Course:'#15803d',Force:'#9333ea',Vélo:'#2563eb',Natation:'#0891b2'};
const number=(n:number)=>n.toLocaleString('fr-FR',{maximumFractionDigits:1});
const duration=(m:number)=>{const t=Math.round(m);return Math.floor(t/60)+' h '+String(t%60).padStart(2,'0')+' min';};
const shortDate=(d:Date)=>d.toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
type Props={period:Extract<ReportPeriod,'week'|'month'>;activities:Activity[];events:Event[];goals:Goal[];measurements:Measurement[];records:PlanRecords;program2027:boolean;onWeek:(d:Date)=>void;bodyWeight:BodyWeightProps};

export default function PeriodReport({period,activities,events,goals,measurements,records,program2027,onWeek,bodyWeight}:Props){
 const [anchor,setAnchor]=useState(()=>new Date());
 const today=new Date(),date=localDate(today),range=reportRange(period,anchor),comparison=reportComparisonRange(period,anchor,today);
 const rows=reportActivities(activities,range.from,comparison.current.to);
 const stats=sportSummary(rows,range.from,range.to);
 const previous=sportSummary(activities,comparison.previous.from,comparison.previous.to);
 const currentPeriod=range.from<=date&&date<=range.to;
 const future=range.from>date;
 const planned:{key:string;date:string;title:string;status?:'done'|'adapted'|'missed';minutes:number}[]=[];
 for(let week=monday(range.start);week<=range.end;week=addDays(week,7)){
   for(const s of plannedSessions(week,records,program2027)){
     const day=localDate(addDays(week,s.day)),key=sessionKey(week,s.id);
     if(day<range.from||day>range.to||s.sport==='Repos')continue;
     planned.push({key,date:day,title:s.title,status:records[key]?.status,minutes:s.minutes});
   }
 }
 const done=planned.filter(s=>s.status==='done').length,adapted=planned.filter(s=>s.status==='adapted').length,missed=planned.filter(s=>s.status==='missed').length;
 const pending=planned.filter(s=>!s.status&&s.date<=date).length,upcoming=planned.filter(s=>!s.status&&s.date>date).length;
 const elapsed=planned.filter(s=>s.date<=date).length;
 const rate=elapsed?Math.round(planned.filter(s=>s.date<=date&&(s.status==='done'||s.status==='adapted')).length/elapsed*100):null;
 const groups:{label:string;from:string;to:string;start:Date}[]=[];
 if(period==='week'){
   for(let d=range.start;d<=range.end;d=addDays(d,1))groups.push({label:d.toLocaleDateString('fr-FR',{weekday:'short',day:'numeric'}),from:localDate(d),to:localDate(d),start:d});
 }else{
   for(let w=monday(range.start);w<=range.end;w=addDays(w,7)){
     const first=w<range.start?range.start:w,last=addDays(w,6)>range.end?range.end:addDays(w,6);
     groups.push({label:shortDate(first)+' – '+shortDate(last),from:localDate(first),to:localDate(last),start:w});
   }
 }
 const chart=groups.map(g=>({...g,sports:SPORTS.map(s=>({sport:s,minutes:rows.filter(a=>a.sport===s&&a.date>=g.from&&a.date<=g.to).reduce((n,a)=>n+a.minutes,0)}))}));
 const max=Math.max(1,...chart.map(g=>g.sports.reduce((n,s)=>n+s.minutes,0)));
 const periodMeasurements=measurements.filter(m=>m.date>=range.from&&m.date<=comparison.current.to).slice().sort((a,b)=>a.date.localeCompare(b.date));
 const periodRecords=runningRecords(rows,events);
 const relevantEvents=events.filter(e=>e.date>=range.from&&e.date<=range.to);
 const summaryItems=[{label:'Séances',v:stats.sessions,p:previous.sessions,unit:''},{label:'Temps de sport',v:stats.minutes,p:previous.minutes,unit:'min'},{label:'Course',v:stats.runKm,p:previous.runKm,unit:'km'},{label:'Vélo',v:stats.bikeKm,p:previous.bikeKm,unit:'km'},{label:'Natation',v:stats.swimM,p:previous.swimM,unit:'m'},{label:'Force',v:stats.strengthSessions,p:previous.strengthSessions,unit:'séances'},{label:'Volume de force',v:stats.volume,p:previous.volume,unit:'kg'},{label:'Répétitions',v:stats.reps,p:previous.reps,unit:''}];
 return <>
  <section className="hy-card"><div className="hy-between"><button className="hy-button" aria-label="Période précédente" onClick={()=>setAnchor(d=>shiftReportPeriod(period,d,-1))}><ChevronLeft size={20}/></button><div style={{textAlign:'center'}}><h3>{period==='week'?shortDate(range.start)+' – '+shortDate(range.end)+' '+range.end.getFullYear():range.start.toLocaleDateString('fr-FR',{month:'long',year:'numeric'})}</h3><button className="hy-link" onClick={()=>setAnchor(new Date())}>Période actuelle</button></div><button className="hy-button" aria-label="Période suivante" onClick={()=>setAnchor(d=>shiftReportPeriod(period,d,1))}><ChevronRight size={20}/></button></div>
  <label className="hy-field">Choisir une date<input type="date" value={localDate(anchor)} onChange={e=>{if(e.target.value){const [y,m,d]=e.target.value.split('-').map(Number);setAnchor(new Date(y,m-1,d));}}}/></label>
  <small>{future?'Période à venir':currentPeriod?'Période en cours · résultats jusqu’à aujourd’hui':'Période passée · bilan complet'}</small>
  <div className="hy-stats">{summaryItems.map(m=><div key={m.label}><small>{m.label}</small><b>{m.label==='Temps de sport'?duration(m.v):number(m.v)+(m.unit?' '+m.unit:'')}</b></div>)}</div></section>
  <section className="hy-card"><h3>Suivi du planning</h3><div className="hy-stats">{[{label:'Séances prévues',value:planned.length},{label:'Réalisées',value:done},{label:'Adaptées',value:adapted},{label:'Non réalisées',value:missed},{label:'À renseigner',value:pending},{label:'À venir',value:upcoming}].map(m=><div key={m.label}><small>{m.label}</small><b>{m.value}</b></div>)}</div>{rate!==null&&<><b>Suivi des séances échues : {rate} % réalisées ou adaptées</b><progress value={rate} max={100}/></>}<small>Les jours de repos sont exclus. Une séance non renseignée n’est pas déclarée manquée. Le statut du planning peut être saisi sans résultats ; les durées réelles proviennent uniquement du journal.</small>
  {groups.map(g=>{const sessions=planned.filter(s=>s.date>=g.from&&s.date<=g.to);return <div className="hy-between" key={g.from}><button className="hy-link" onClick={()=>onWeek(monday(g.start))}>{g.label}</button><div className="hy-period-dots">{sessions.map(s=><span key={s.key} title={s.title+' · '+(s.status==='done'?'Réalisée':s.status==='adapted'?'Adaptée':s.status==='missed'?'Non réalisée':s.date>date?'À venir':'À renseigner')} style={{background:s.status==='done'?'#15803d':s.status==='adapted'?'#a16207':s.status==='missed'?'#b91c1c':'#d8d1d9'}}/>)}{!sessions.length&&<small>Repos</small>}</div></div>;})}</section>
  <section className="hy-card"><h3>Volume {period==='week'?'quotidien':'par semaine'}</h3><div className="hy-legend">{SPORTS.map(s=><span key={s}><i style={{background:colors[s]}}/>{s}</span>)}</div>{chart.map(g=><div className="hy-period-chart" key={g.from}><small>{g.label}</small><div className="hy-bar">{g.sports.map(s=><i key={s.sport} title={s.sport+' : '+number(s.minutes)+' min'} style={{width:s.minutes/max*100+'%',background:colors[s.sport]}}/>)}</div><small>{duration(g.sports.reduce((n,s)=>n+s.minutes,0))}</small></div>)}</section>
  {comparison.comparable&&<section className="hy-card"><h3>Comparaison avec la période précédente</h3><small>{comparison.previous.from} → {comparison.previous.to}{currentPeriod?' · même nombre de jours écoulés, dans la limite de la période précédente':''}</small>{summaryItems.slice(0,6).map(m=><div className="hy-between" key={m.label}><span>{m.label}</span><b>{number(m.v)}{m.unit?' '+m.unit:''} / {number(m.p)}{m.unit?' '+m.unit:''}</b><small>{m.p>0?(m.v>m.p?'+':'')+Math.round((m.v-m.p)/m.p*100)+' %':m.v>0?'Pas de référence':'—'}</small></div>)}<small>Une diminution du volume peut correspondre à une récupération ou à un affûtage prévu.</small></section>}
  <section className="hy-card"><h3>Performances de la période</h3>{periodRecords.filter(r=>r.measured||r.estimated).map(r=><div className="hy-between" key={r.id}><b>{r.label}</b><div>{r.measured&&<div>{formatRunTime(r.measured.minutes)} · mesuré</div>}{r.estimated&&<small>{formatRunTime(r.estimated.minutes)} · estimé</small>}</div></div>)}{!periodRecords.some(r=>r.measured||r.estimated)&&<small>Aucun chrono de référence enregistré.</small>}<h4>Mesures des objectifs</h4>{periodMeasurements.length?periodMeasurements.map((m,i)=><div className="hy-between" key={m.date+i}><span>{goals.find(g=>g.id===m.goalId)?.title||m.goalId} · {m.date}</span><b>{number(m.value)} {goals.find(g=>g.id===m.goalId)?.unit}</b></div>):<small>Aucune nouvelle mesure sur cette période.</small>}{relevantEvents.length>0&&<><h4>Compétitions</h4>{relevantEvents.map(e=><div className="hy-between" key={e.id}><span>{e.title} · {e.date}</span><b>{e.resultMinutes?formatRunTime(e.resultMinutes):e.done?'Terminée':e.tentative?'À confirmer':'Prévue'}</b></div>)}</>}</section>
 <StrengthReport activities={activities} from={range.from} to={comparison.current.to} previous={comparison.comparable?comparison.previous:undefined}/>
 <BodyWeightCard {...bodyWeight} from={range.from} to={range.to}/>
 </>;
}
