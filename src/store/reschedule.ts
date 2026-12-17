import type { HybridData,PlanRecords,Event,Activity } from './hybridData.ts';
import type { CoachSession } from './coach.ts';
export type ReportOption={date:string;week:string;day:number};
export type DatedSession={key:string;date:string;sport:CoachSession['sport']};
const iso=(d:Date)=>d.toISOString().slice(0,10);
export function reportOptions(sourceKey:string,sourceDate:string,today:string,rows:DatedSession[],activities:Activity[],events:Event[]):ReportOption[]{
 const result:ReportOption[]=[];
 const start=new Date(today+'T12:00:00Z');
 for(let i=0;i<7;i++){
  const d=new Date(start);d.setUTCDate(d.getUTCDate()+i);const date=iso(d);
  if(date<=sourceDate||rows.some(r=>r.key!==sourceKey&&r.date===date&&r.sport!=='Repos')||activities.some(a=>a.date===date)||events.some(e=>e.date===date))continue;
  const day=(d.getUTCDay()+6)%7;const monday=new Date(d);monday.setUTCDate(d.getUTCDate()-day);const week=iso(monday);
  const end=new Date(monday);end.setUTCDate(end.getUTCDate()+6);
  const occupied=new Set(rows.filter(r=>r.key!==sourceKey&&r.sport!=='Repos'&&r.date>=week&&r.date<=iso(end)).map(r=>r.date));
  for(const a of activities)if(a.date>=week&&a.date<=iso(end))occupied.add(a.date);
  for(const e of events)if(e.date>=week&&e.date<=iso(end))occupied.add(e.date);
  if(occupied.size<6)result.push({date,week,day});
 }
 return result;
}
export function moveSession(data:HybridData,key:string,s:CoachSession,option:ReportOption,sourceDate:string,advice:string):HybridData|null{
 const records=data.plan??{},old=records[key]??{};
 if(s.sport==='Repos'||old.status==='done'||old.status==='adapted'||old.rescheduledTo||data.activities.some(a=>a.planKey===key)||option.date<=sourceDate)return null;
 const root=old.rescheduledFrom??key;
 const dest=option.week+':report-'+root.replace(':','-')+'-'+option.day;
 if(dest===key||records[dest]||records[root]?.rescheduledTo&&records[root]?.rescheduledTo!==key)return null;
 const plan:PlanRecords={...records},original=old.rescheduledFrom?records[root]:old;
 if(!original)return null;
 if(old.rescheduledFrom)delete plan[key];
 plan[root]={...original,status:undefined,rescheduledTo:dest};
 plan[dest]={rescheduledFrom:root,edit:{title:s.title,sport:s.sport,day:option.day,minutes:s.minutes,distanceKm:s.distanceKm,advice},note:old.note};
 return {...data,plan};
}
export function undoReport(data:HybridData,key:string):HybridData|null{
 const records=data.plan??{},record=records[key];if(!record)return null;
 const root=record.rescheduledFrom??key,dest=records[root]?.rescheduledTo;
 if(!dest||!records[dest]||records[dest].status||data.activities.some(a=>a.planKey===dest))return null;
 const plan={...records};delete plan[dest];plan[root]={...plan[root],rescheduledTo:undefined};return {...data,plan};
}
export function applyRescheduledSessions(base:CoachSession[],week:string,records:PlanRecords):CoachSession[]{
 const rows=base.filter(s=>!records[week+':'+s.id]?.rescheduledTo).map(s=>({...s,...records[week+':'+s.id]?.edit}));
 const extra=Object.entries(records).filter(([k,r])=>k.startsWith(week+':report-')&&r.rescheduledFrom&&r.edit&&!r.rescheduledTo&&records[r.rescheduledFrom]?.rescheduledTo===k).map(([k,r])=>({id:k.slice(11),...r.edit!,source:'Séance reportée'}));
 const all=[...rows,...extra];
 return all.filter(s=>s.sport!=='Repos'||!all.some(x=>x.day===s.day&&x.sport!=='Repos')).sort((a,b)=>a.day-b.day);
}
