export const SPORTS = ['Course','Force','Vélo','Natation'] as const;
export type Sport = typeof SPORTS[number];
export type Activity = { id:string; date:string; sport:Sport; minutes:number; distance?:number; effort?:number; note:string };
export type Goal = { id:string; title:string; category:Sport|'Projet'; unit:string; baseline:number|null; current:number|null; target:number; direction:'up'|'down'; achieved?:boolean };
export type Measurement = { date:string; goalId:string; value:number };
export type Event = { id:string; title:string; date:string; month:string; done:boolean };
export type PlanStatus = 'done'|'adapted'|'missed';
export type PlanEdit = { title:string; minutes:number; day:number; sport:Sport|'Repos'; distanceKm?:number; advice?:string };
export type PlanRecord = { status?:PlanStatus; edit?:PlanEdit; note?:string };
export type PlanRecords = Record<string,PlanRecord>;
export type HybridData = { version:1; activities:Activity[]; goals:Goal[]; measurements:Measurement[]; events:Event[]; plan?:PlanRecords };
export const defaultGoals: Goal[] = [
  {id:'run10',title:'10 km',category:'Course',unit:'min',baseline:null,current:null,target:50,direction:'down'},
  {id:'half',title:'Semi-marathon',category:'Course',unit:'min',baseline:null,current:null,target:115,direction:'down'},
  {id:'pull',title:'Tractions strictes',category:'Force',unit:'rép.',baseline:null,current:null,target:5,direction:'up'},
  {id:'pull10',title:'Challenge 10 tractions',category:'Force',unit:'rép.',baseline:null,current:null,target:10,direction:'up'},
  {id:'bike',title:'Plus longue sortie vélo',category:'Vélo',unit:'km',baseline:null,current:null,target:40,direction:'up'},
  {id:'swim',title:'Natation sans interruption',category:'Natation',unit:'m',baseline:null,current:null,target:750,direction:'up'},
  {id:'swim1500',title:'Challenge natation',category:'Natation',unit:'m',baseline:null,current:null,target:1500,direction:'up'},
  {id:'firsthalf',title:'Terminer un premier semi',category:'Projet',unit:'',baseline:0,current:0,target:1,direction:'up'},
  {id:'secondhalf',title:'Terminer un deuxième semi',category:'Projet',unit:'',baseline:0,current:0,target:1,direction:'up'},
  {id:'tri',title:'Terminer un triathlon',category:'Projet',unit:'',baseline:0,current:0,target:1,direction:'up'},
  {id:'brick',title:'Réaliser un enchaînement vélo-course',category:'Projet',unit:'',baseline:0,current:0,target:1,direction:'up'},
  {id:'lessons',title:'Commencer les cours de natation',category:'Projet',unit:'',baseline:0,current:0,target:1,direction:'up'},
];
export function emptyData(): HybridData {
  return {version:1,activities:[],goals:defaultGoals.map(g=>({...g})),measurements:[],events:[]};
}
export function localDate(d=new Date()) {
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
export function goalProgress(g:Goal):number|null {
  if(g.current===null) return null;
  if(g.direction==='up' ? g.current>=g.target : g.current<=g.target) return 100;
  if(g.baseline===null) return null;
  const span=g.target-g.baseline;
  if(span===0) return 0;
  return Math.max(0,Math.min(100,Math.round((g.current-g.baseline)/span*100)));
}
const obj=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const num=(x:unknown):x is number=>typeof x==='number'&&Number.isFinite(x)&&x>=0;
const nullable=(x:unknown)=>x===null||num(x);
const str=(x:unknown):x is string=>typeof x==='string';
const date=(x:unknown):x is string=>str(x)&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const sport=(x:unknown)=>SPORTS.some(s=>s===x);
export function parseData(x:unknown):HybridData {
  if(!obj(x)||x.version!==1||!Array.isArray(x.activities)||!Array.isArray(x.goals)||!Array.isArray(x.measurements)||!Array.isArray(x.events)) throw new Error('Format de sauvegarde invalide.');
  if(!x.activities.every(a=>obj(a)&&str(a.id)&&date(a.date)&&sport(a.sport)&&num(a.minutes)&&a.minutes>0&&(a.distance===undefined||num(a.distance))&&(a.effort===undefined||(num(a.effort)&&a.effort>=1&&a.effort<=10))&&str(a.note))) throw new Error('Activité invalide.');
  if(!x.goals.every(g=>obj(g)&&str(g.id)&&str(g.title)&&str(g.unit)&&(sport(g.category)||g.category==='Projet')&&nullable(g.baseline)&&nullable(g.current)&&num(g.target)&&g.target>0&&(g.direction==='up'||g.direction==='down'))) throw new Error('Objectif invalide.');
  if(!x.measurements.every(m=>obj(m)&&date(m.date)&&str(m.goalId)&&num(m.value))) throw new Error('Mesure invalide.');
  if(!x.events.every(e=>obj(e)&&str(e.id)&&str(e.title)&&str(e.date)&&(e.date===''||date(e.date))&&str(e.month)&&/^\d{4}-(0[1-9]|1[0-2])$/.test(e.month)&&typeof e.done==='boolean')) throw new Error('Compétition invalide.');
  if(x.plan!==undefined && (!obj(x.plan)||!Object.entries(x.plan).every(([k,r])=>/^\d{4}-\d{2}-\d{2}:[a-zA-Z0-9-]+$/.test(k)&&obj(r)&&(r.status===undefined||['done','adapted','missed'].includes(String(r.status)))&&(r.note===undefined||str(r.note))&&(r.edit===undefined||(obj(r.edit)&&str(r.edit.title)&&num(r.edit.minutes)&&num(r.edit.day)&&Number.isInteger(r.edit.day)&&r.edit.day<=6&&(sport(r.edit.sport)||r.edit.sport==='Repos')&&(r.edit.distanceKm===undefined||num(r.edit.distanceKm))&&(r.edit.advice===undefined||str(r.edit.advice))))))) throw new Error('Planning invalide.');
  const ids=(list: {id:string}[])=>new Set(list.map(a=>a.id)).size===list.length;
  const data=x as unknown as HybridData;
  if(!ids(data.activities)||!ids(data.goals)||!ids(data.events)) throw new Error('Identifiants en double.');
  return data;
}
export function readData(key:string):HybridData {
  const raw=localStorage.getItem(key);
  return raw?parseData(JSON.parse(raw)):emptyData();
}
export function monthly(data:HybridData,year:string) {
  return Array.from({length:12},(_,i)=>{
    const prefix=year+'-'+String(i+1).padStart(2,'0');
    const rows=data.activities.filter(a=>a.date.startsWith(prefix));
    return {month:i+1,sessions:rows.length,minutes:rows.reduce((n,a)=>n+a.minutes,0),
      sports:SPORTS.map(s=>({sport:s,minutes:rows.filter(a=>a.sport===s).reduce((n,a)=>n+a.minutes,0),distance:rows.filter(a=>a.sport===s).reduce((n,a)=>n+(a.distance||0),0)}))};
  });
}
