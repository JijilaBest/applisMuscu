export const SPORTS = ['Course','Force','Vélo','Natation'] as const;
export type Sport = typeof SPORTS[number];
export const MUSCLES=['Pectoraux','Dos','Épaules','Biceps','Triceps','Abdominaux','Fessiers','Quadriceps','Ischio-jambiers','Mollets','Autres'] as const;
export type Muscle=typeof MUSCLES[number];
export type LoadMode='external'|'assisted'|'bodyweight'|'timed';
export type StrengthSet = {exercise:string; reps:number; weight:number; muscle?:Muscle; mode?:LoadMode; assistance?:number; seconds?:number; variant?:string; note?:string};
export type BodyWeight={date:string;kg:number};
export type Activity = { id:string; date:string; sport:Sport; minutes:number; distance?:number; effort?:number; note:string; heartRate?:number; activeCalories?:number; receivedAt?:string; pullups?:number; continuousSwim?:number; benchmark?:'5k'|'10k'|'half'; benchmarkMinutes?:number; planKey?:string; ignorePlanLink?:boolean; adapted?:boolean; completedMilestones?:string[]; strengthSets?:StrengthSet[]; eventId?:string };
export type GoalMilestone = {id:string;date:string;target:number};
export type Goal = { id:string; title:string; category:Sport|'Projet'; unit:string; baseline:number|null; current:number|null; target:number; direction:'up'|'down'; achieved?:boolean; dueDate?:string; milestones?:GoalMilestone[] };
export type Measurement = { date:string; goalId:string; value:number; activityId?:string };
export type Event = { id:string; title:string; date:string; month:string; done:boolean; tentative?:boolean; resultMinutes?:number; distanceKm?:number };
export type PlanStatus = 'done'|'adapted'|'missed';
export type PlanEdit = { title:string; minutes:number; day:number; sport:Sport|'Repos'; distanceKm?:number; advice?:string };
export type PlanRecord = { status?:PlanStatus; edit?:PlanEdit; note?:string; rescheduledTo?:string; rescheduledFrom?:string };
export type PlanRecords = Record<string,PlanRecord>;
export const FITNESS_STATES=['excellent','good','normal','tired','very_tired','sore','unwell','injury'] as const;
export type FitnessState=typeof FITNESS_STATES[number];
export type FitnessCheck={date:string;state:FitnessState;sleepHours?:number;sleepQuality?:number;energy?:number;soreness?:number;stress?:number;motivation?:number;restingHeartRate?:number;note?:string};
export type AthleteProfile={from:string;days:number[];sports:Sport[];levels:Record<Sport,'beginner'|'regular'>;minutes:number;priority:Sport};
export type HybridData = { version:1; activities:Activity[]; goals:Goal[]; measurements:Measurement[]; events:Event[]; plan?:PlanRecords; competitionPreset?:1; goalsPreset?:1; milestonesPreset?:1; performancePreset?:1; bodyWeights?:BodyWeight[]; bodyWeightTarget?:number; fitnessChecks?:FitnessCheck[]; athleteProfiles?:AthleteProfile[]; autoLinkApple?:boolean };
export const defaultGoals: Goal[] = [
  {id:'run5',title:'Record 5 km',category:'Course',unit:'min',baseline:null,current:null,target:25,direction:'down'},
  {id:'half110',title:'Challenge semi-marathon · 1 h 50',category:'Course',unit:'min',baseline:null,current:null,target:110,direction:'down'},
  {id:'urban-finish',title:'Terminer l’Urban Trail de Tours',category:'Projet',unit:'',baseline:0,current:0,target:1,direction:'up'},
  {id:'adidas-finish',title:'Terminer le 10 km Adidas',category:'Projet',unit:'',baseline:0,current:0,target:1,direction:'up'},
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
// Public race-calendar template, not registration or personal results.
const competitionCalendar2027: Event[]=[
 {id:'march-half',title:'Semi-marathon découverte · sans chrono',date:'2027-03-07',month:'2027-03',done:false},
 {id:'urban-tours',title:'Urban Trail de Tours · distance à choisir',date:'2027-03-14',month:'2027-03',done:false},
 {id:'may-half',title:'Semi-marathon de Saumur',date:'2027-05-16',month:'2027-05',done:false},
 {id:'adidas-10k',title:'Adidas 10K Paris',date:'2027-05-23',month:'2027-05',done:false},
 {id:'aug-tri',title:'Triathlon de Veigné · week-end 28–29 août, format à choisir',date:'2027-08-28',month:'2027-08',done:false,tentative:true}
];
export function withCompetitionCalendar(data:HybridData):HybridData {
 if(data.competitionPreset===1)return data;
 const events=data.events.map(e=>({...e}));
 const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 for(const race of competitionCalendar2027){
   const match=events.findIndex(e=>e.id===race.id||(
    e.month===race.month&&(
     race.id==='march-half'&&norm(e.title).includes('semi')||
     race.id==='may-half'&&norm(e.title).includes('semi')||
     race.id==='aug-tri'&&norm(e.title).includes('triathlon')||
     race.id==='adidas-10k'&&norm(e.title).includes('adidas')||
     race.id==='urban-tours'&&norm(e.title).includes('urban trail')&&norm(e.title).includes('tours')
   )));
   if(match<0)events.push({...race});
   else if(!events[match].done){const old=events[match];events[match]={...old,...race,id:old.id,done:old.done};}
 }
 return {...data,events,competitionPreset:1};
}
export function withCompetitionGoals(data:HybridData):HybridData {
 if(data.goalsPreset===1)return withPerformanceGoals(withGoalMilestones(data));
 const goals=[...data.goals];
 for(const g of defaultGoals.filter(g=>['run5','half110','urban-finish','adidas-finish','run10','half','firsthalf','secondhalf','tri'].includes(g.id))){
   if(!goals.some(x=>x.id===g.id))goals.push({...g});
 }
 return withPerformanceGoals(withGoalMilestones({...data,goals,goalsPreset:1}));
}
// Optional planning targets for the 2027 programme; no personal performances.
const goalSchedule:Record<string,{due:string;steps:[string,number][]}>={
 run5:{due:'2027-12-31',steps:[['2027-06-30',26]]},
 run10:{due:'2027-12-31',steps:[['2027-05-23',53],['2027-09-30',52]]},
 half:{due:'2027-05-16',steps:[]},
 half110:{due:'2027-12-31',steps:[['2027-05-16',115]]},
 pull:{due:'2027-06-30',steps:[['2027-03-31',3]]},
 pull2:{due:'2027-03-31',steps:[]},
 pull10:{due:'2027-12-31',steps:[['2027-03-31',3],['2027-06-30',5],['2027-09-30',7]]},
 bike:{due:'2027-08-31',steps:[['2027-03-31',20],['2027-06-30',30]]},
 longrun:{due:'2027-12-31',steps:[['2027-03-01',15],['2027-06-30',16]]},
 bike60:{due:'2027-12-31',steps:[['2027-06-30',30],['2027-08-31',40]]},
 swim100:{due:'2027-04-30',steps:[]},
 swim:{due:'2027-08-31',steps:[['2027-04-30',100],['2027-05-31',300],['2027-07-31',500]]},
 swim1500:{due:'2027-12-31',steps:[['2027-06-30',300],['2027-08-31',750],['2027-10-31',1000]]},
 firsthalf:{due:'2027-03-07',steps:[]},
 secondhalf:{due:'2027-05-16',steps:[]},
 'urban-finish':{due:'2027-03-14',steps:[]},
 'adidas-finish':{due:'2027-05-23',steps:[]},
 tri:{due:'2027-08-29',steps:[]},
 lessons:{due:'2027-03-31',steps:[]},
 brick:{due:'2027-07-31',steps:[]}
};
export function withGoalMilestones(data:HybridData):HybridData {
 if(data.milestonesPreset===1)return data;
 const goals=data.goals.map(g=>{
   const schedule=goalSchedule[g.id];
   if(!schedule)return g;
   const dueDate=g.dueDate??schedule.due;
   const steps=schedule.steps.filter(([date,target])=>date<dueDate&&(g.direction==='up'?target<g.target:target>g.target));
   return {...g,dueDate,milestones:g.milestones??steps.map(([date,target],i)=>({id:'step-'+g.id+'-'+i,date,target}))};
 });
 return {...data,goals,milestonesPreset:1};
}
export function withPerformanceGoals(data:HybridData):HybridData {
 if(data.performancePreset===1)return data;
 const candidates:Goal[]=[
  {id:'bike60',title:'Challenge vélo · 60 km',category:'Vélo',unit:'km',baseline:null,current:null,target:60,direction:'up'},
  {id:'longrun',title:'Distance maximale en course',category:'Course',unit:'km',baseline:null,current:null,target:18,direction:'up'},
  {id:'swim100',title:'Premiers 100 m sans pause',category:'Natation',unit:'m',baseline:null,current:null,target:100,direction:'up'}
 ];
 const added=candidates.filter(g=>!data.goals.some(x=>x.id===g.id));
 const dated=withGoalMilestones({...data,goals:added,milestonesPreset:undefined}).goals;
 return {...data,goals:[...data.goals,...dated],performancePreset:1};
}
export function milestoneProgress(goal:Goal,step:GoalMilestone,measurements:Measurement[],today=localDate()){
 const achieved=(value:number)=>goal.direction==='up'?value>=step.target:value<=step.target;
 const rows=measurements.filter(m=>m.goalId===goal.id&&m.date<=today&&achieved(m.value)).sort((a,b)=>a.date.localeCompare(b.date));
 const reached=goal.current!==null&&achieved(goal.current);
 const reachedDate=rows[0]?.date;
 const status:'on-time'|'late'|'undated'|'overdue'|'pending'=reachedDate?(reachedDate<=step.date?'on-time':'late'):reached?'undated':today>step.date?'overdue':'pending';
 return {status,reachedDate,progress:goalProgress({...goal,target:step.target})};
}
export function emptyData(): HybridData {
  return {version:1,activities:[],goals:defaultGoals.filter(g=>!['urban-finish','adidas-finish','firsthalf','secondhalf','tri'].includes(g.id)).map(g=>({...g})),measurements:[],events:[]};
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
  if(!x.activities.every(a=>obj(a)&&str(a.id)&&date(a.date)&&sport(a.sport)&&num(a.minutes)&&a.minutes>0&&(a.distance===undefined||num(a.distance))&&(a.effort===undefined||(num(a.effort)&&a.effort>=1&&a.effort<=10))&&str(a.note)&&(a.heartRate===undefined||(num(a.heartRate)&&a.heartRate>0))&&(a.activeCalories===undefined||(num(a.activeCalories)&&a.activeCalories<=20000))&&(a.receivedAt===undefined||(str(a.receivedAt)&&Number.isFinite(Date.parse(a.receivedAt))))&&(a.pullups===undefined||(num(a.pullups)&&Number.isInteger(a.pullups)))&&(a.continuousSwim===undefined||num(a.continuousSwim))&&(a.benchmark===undefined||['5k','10k','half'].includes(String(a.benchmark)))&&(a.benchmarkMinutes===undefined||(num(a.benchmarkMinutes)&&a.benchmarkMinutes>0&&a.benchmarkMinutes<=a.minutes))&&(a.planKey===undefined||(str(a.planKey)&&/^\d{4}-\d{2}-\d{2}:[a-zA-Z0-9-]+$/.test(a.planKey)))&&(a.ignorePlanLink===undefined||typeof a.ignorePlanLink==='boolean')&&(a.adapted===undefined||typeof a.adapted==='boolean')&&(a.eventId===undefined||str(a.eventId))&&(a.strengthSets===undefined||(Array.isArray(a.strengthSets)&&a.strengthSets.every(s=>obj(s)&&str(s.exercise)&&num(s.reps)&&Number.isInteger(s.reps)&&num(s.weight)&&(s.mode==='timed'?s.reps===0&&num(s.seconds)&&s.seconds>0&&s.weight===0:s.reps>0)&&(s.muscle===undefined||MUSCLES.some(m=>m===s.muscle))&&(s.mode===undefined||['external','assisted','bodyweight','timed'].includes(String(s.mode)))&&(s.mode===undefined||s.mode==='external'||s.weight===0)&&(s.mode!=='assisted'||num(s.assistance))&&(s.assistance===undefined||num(s.assistance))&&(s.variant===undefined||str(s.variant))&&(s.note===undefined||str(s.note)))))&&(a.completedMilestones===undefined||(Array.isArray(a.completedMilestones)&&a.completedMilestones.every(str))))) throw new Error('Activité invalide.');
  if(!x.goals.every(g=>obj(g)&&str(g.id)&&str(g.title)&&str(g.unit)&&(sport(g.category)||g.category==='Projet')&&nullable(g.baseline)&&nullable(g.current)&&num(g.target)&&g.target>0&&(g.direction==='up'||g.direction==='down')&&(g.dueDate===undefined||date(g.dueDate))&&(g.milestones===undefined||(Array.isArray(g.milestones)&&g.milestones.every(m=>obj(m)&&str(m.id)&&date(m.date)&&num(m.target)&&m.target>0)&&new Set(g.milestones.map(m=>m.id)).size===g.milestones.length)))) throw new Error('Objectif invalide.');
  if(!x.measurements.every(m=>obj(m)&&date(m.date)&&str(m.goalId)&&num(m.value))) throw new Error('Mesure invalide.');
  if(!x.events.every(e=>obj(e)&&str(e.id)&&str(e.title)&&str(e.date)&&(e.date===''||date(e.date))&&str(e.month)&&/^\d{4}-(0[1-9]|1[0-2])$/.test(e.month)&&typeof e.done==='boolean'&&(e.tentative===undefined||typeof e.tentative==='boolean')&&(e.resultMinutes===undefined||(num(e.resultMinutes)&&e.resultMinutes>0))&&(e.distanceKm===undefined||(num(e.distanceKm)&&e.distanceKm>0)))) throw new Error('Compétition invalide.');
  if(x.plan!==undefined && (!obj(x.plan)||!Object.entries(x.plan).every(([k,r])=>/^\d{4}-\d{2}-\d{2}:[a-zA-Z0-9-]+$/.test(k)&&obj(r)&&(r.status===undefined||['done','adapted','missed'].includes(String(r.status)))&&(r.note===undefined||str(r.note))&&['rescheduledTo','rescheduledFrom'].every(k=>r[k]===undefined||(str(r[k])&&/^\d{4}-\d{2}-\d{2}:[a-zA-Z0-9-]+$/.test(String(r[k]))))&&(r.edit===undefined||(obj(r.edit)&&str(r.edit.title)&&num(r.edit.minutes)&&num(r.edit.day)&&Number.isInteger(r.edit.day)&&r.edit.day<=6&&(sport(r.edit.sport)||r.edit.sport==='Repos')&&(r.edit.distanceKm===undefined||num(r.edit.distanceKm))&&(r.edit.advice===undefined||str(r.edit.advice))))))) throw new Error('Planning invalide.');
  if(x.bodyWeights!==undefined&&(!Array.isArray(x.bodyWeights)||!x.bodyWeights.every(w=>obj(w)&&date(w.date)&&num(w.kg)&&w.kg>0)||new Set(x.bodyWeights.map(w=>w.date)).size!==x.bodyWeights.length))throw new Error('Mesures de poids invalides.');
  if(x.bodyWeightTarget!==undefined&&(!num(x.bodyWeightTarget)||x.bodyWeightTarget<=0))throw new Error('Cible de poids invalide.');
  if(x.fitnessChecks!==undefined&&(!Array.isArray(x.fitnessChecks)||!x.fitnessChecks.every(c=>obj(c)&&date(c.date)&&FITNESS_STATES.some(s=>s===c.state)&&(c.sleepHours===undefined||(num(c.sleepHours)&&c.sleepHours<=24))&&['sleepQuality','energy','soreness','stress','motivation'].every(k=>c[k]===undefined||(num(c[k])&&Number.isInteger(c[k])&&Number(c[k])>=1&&Number(c[k])<=5))&&(c.restingHeartRate===undefined||(num(c.restingHeartRate)&&c.restingHeartRate>0&&c.restingHeartRate<=300))&&(c.note===undefined||(str(c.note)&&c.note.length<=500)))||new Set(x.fitnessChecks.map(c=>c.date)).size!==x.fitnessChecks.length))throw new Error('État de forme invalide.');
  if(x.autoLinkApple!==undefined&&typeof x.autoLinkApple!=='boolean')throw new Error('Préférence de liaison invalide.');
  if(x.athleteProfiles!==undefined&&(!Array.isArray(x.athleteProfiles)||x.athleteProfiles.length>100||!x.athleteProfiles.every(p=>obj(p)&&date(p.from)&&new Date(p.from+'T12:00:00Z').getUTCDay()===1&&Array.isArray(p.days)&&p.days.length>=1&&p.days.length<=6&&p.days.every(d=>num(d)&&Number.isInteger(d)&&d<=6)&&new Set(p.days).size===p.days.length&&Array.isArray(p.sports)&&p.sports.length>=1&&p.sports.length<=4&&p.sports.every(sport)&&new Set(p.sports).size===p.sports.length&&sport(p.priority)&&p.sports.includes(p.priority)&&obj(p.levels)&&SPORTS.every(s=>['beginner','regular'].includes(String((p.levels as Record<string,unknown>)[s])))&&num(p.minutes)&&Number.isInteger(p.minutes)&&p.minutes>=15&&p.minutes<=120)||new Set(x.athleteProfiles.map(p=>p.from)).size!==x.athleteProfiles.length))throw new Error('Profil sportif invalide.');
  const ids=(list: {id:string}[])=>new Set(list.map(a=>a.id)).size===list.length;
  const data=x as unknown as HybridData;
  if(!ids(data.activities)||!ids(data.goals)||!ids(data.events)) throw new Error('Identifiants en double.');
  return data;
}
export function readData(key:string):HybridData {
  const raw=localStorage.getItem(key);
  if(!raw)return emptyData();
  const saved=parseData(JSON.parse(raw));
  return saved.competitionPreset===1||saved.events.some(e=>/saumur|veign[ée]|adidas|urban trail de tours/i.test(e.title))?withCompetitionGoals(withCompetitionCalendar(saved)):saved;
}
export function monthly(data:HybridData,year:string) {
  return Array.from({length:12},(_,i)=>{
    const prefix=year+'-'+String(i+1).padStart(2,'0');
    const rows=data.activities.filter(a=>a.date.startsWith(prefix));
    return {month:i+1,sessions:rows.length,minutes:rows.reduce((n,a)=>n+a.minutes,0),
      sports:SPORTS.map(s=>({sport:s,minutes:rows.filter(a=>a.sport===s).reduce((n,a)=>n+a.minutes,0),distance:rows.filter(a=>a.sport===s).reduce((n,a)=>n+(a.distance||0),0)}))};
  });
}

/** Only the full activity distance counts; longer runs do not provide split times. */
export function fullDistanceBenchmark(distance:number|undefined):Activity['benchmark'] {
 if(distance===undefined)return undefined;
 if(Math.abs(distance-5)<0.000001)return '5k';
 if(Math.abs(distance-10)<0.000001)return '10k';
 if(Math.abs(distance-21.0975)<0.000001||Math.abs(distance-21.1)<0.000001)return 'half';
 return undefined;
}
/** Use recorded results, never extrapolate a race time from average pace. */
export function activityMeasurements(a:Activity):Measurement[]{
  const results:Measurement[]=[];
  const push=(ids:string[],value:number)=>{for(const goalId of ids)results.push({goalId,date:a.date,value,activityId:a.id});};
  if(a.sport==='Course'){
    if(a.distance!==undefined){push(['longrun'],a.distance);if(a.distance>15)push(['first15'],1);}
    const benchmark=a.benchmark||fullDistanceBenchmark(a.distance);
    const min=a.benchmark?a.benchmarkMinutes:a.minutes;
    const required=benchmark==='5k'?5:benchmark==='10k'?10:benchmark==='half'?21.0975:Infinity;
    if(min!==undefined&&min>0&&min<=a.minutes&&a.distance!==undefined&&a.distance+0.000001>=required){
      if(benchmark==='5k')push(['run5'],min);
      if(benchmark==='10k'){push(['run10'],min);if(min<60)push(['subhour'],1);}
      if(benchmark==='half')push(['half','half110'],min);
    }
  }
  if(a.sport==='Vélo'&&a.distance!==undefined)push(['bike','bike60'],a.distance);
  if(a.sport==='Natation'&&a.continuousSwim!==undefined&&a.distance!==undefined&&a.continuousSwim<=a.distance)push(['swim100','swim','swim1500'],a.continuousSwim);
  if(a.sport==='Force'&&a.pullups!==undefined){push(['pull','pull2','pull10'],a.pullups);if(a.pullups>=1)push(['firstpull'],1);}
  for(const milestone of a.completedMilestones||[])if(['firsthalf','secondhalf','tri','brick','lessons'].includes(milestone))push([milestone],1);
  return results;
}
/** Recalculate from source activities, so removing one also removes its derived records. */
export function withActivityIndicators(data:HybridData):HybridData {
  const derived=data.activities.flatMap(activityMeasurements);
  const events=data.events.map(e=>{const a=data.activities.find(a=>a.eventId===e.id&&a.date===e.date&&a.sport==='Course');return a?{...e,done:true,resultMinutes:a.minutes,distanceKm:a.distance}:e;});
  for(const e of events){
    if(!e.done)continue;
    const name=e.title.toLowerCase();
    const milestone=name.includes('adidas')?'adidas-finish':name.includes('urban trail')?'urban-finish':name.includes('triathlon')?'tri':name.includes('semi')&&e.month==='2027-03'?'firsthalf':name.includes('semi')&&e.month==='2027-05'?'secondhalf':undefined;
    if(milestone&&e.date)derived.push({goalId:milestone,date:e.date,value:1,activityId:'event-'+e.id});
    if(e.resultMinutes&&e.date&&(name.includes('adidas')||name.includes('semi'))){
      for(const goalId of name.includes('adidas')?['run10']:['half','half110'])derived.push({goalId,date:e.date,value:e.resultMinutes,activityId:'event-'+e.id});
    }
  }
  const known=new Set(data.goals.map(g=>g.id));
  const measurements=[...data.measurements.filter(m=>!m.activityId),...derived.filter(m=>known.has(m.goalId))].filter((m,i,arr)=>arr.findIndex(x=>x.goalId===m.goalId&&x.date===m.date&&x.value===m.value)===i);
  const goals=data.goals.map(g=>{
    const rows=derived.filter(m=>m.goalId===g.id).sort((a,b)=>a.date.localeCompare(b.date));
    const candidates=rows.map(m=>m.value);
    if(!candidates.length)return g;
    if(g.current!==null)candidates.push(g.current);
    const current=g.direction==='up'?Math.max(...candidates):Math.min(...candidates);
    return {...g,baseline:g.baseline??rows[0].value,current};
  });
  const plan:PlanRecords={...data.plan};
  for(const a of data.activities){
    if(!a.planKey)continue;
    const existing=plan[a.planKey]||{};
    plan[a.planKey]={...existing,status:a.adapted?'adapted':'done'};
  }
  return {...data,goals,measurements,plan,events};
}
export function activityRate(a:Activity):string {
  if(!a.distance||a.minutes<=0)return '—';
  if(a.sport==='Vélo')return (a.distance/(a.minutes/60)).toFixed(1)+' km/h';
  const pace=a.sport==='Natation'?a.minutes*60/(a.distance/100):a.minutes*60/a.distance;
  if(a.sport==='Force')return '—';
  const sec=Math.round(pace);
  return Math.floor(sec/60)+"′"+String(sec%60).padStart(2,'0')+"″/"+(a.sport==='Natation'?'100 m':'km');
}

export const ACTIVITY_ORIGINS=['Saisie manuelle','Apple Santé · Raccourcis','Apple Santé · XML','Ancienne séance'] as const;
export type ActivityOrigin=typeof ACTIVITY_ORIGINS[number];
export function activityOrigin(a:Activity):ActivityOrigin{
 if(a.id.startsWith('apple-health:'))return a.id.split(':').length>=5?'Apple Santé · Raccourcis':'Apple Santé · XML';
 return a.id.startsWith('gym-')?'Ancienne séance':'Saisie manuelle';
}
export function calorieSummary(activities:Activity[]){
 const known=activities.filter(a=>typeof a.activeCalories==='number'&&Number.isFinite(a.activeCalories)&&a.activeCalories>=0);
 return {total:known.reduce((sum,a)=>sum+a.activeCalories!,0),recorded:known.length,sessions:activities.length};
}
export function sportSummary(activities:Activity[],from:string,to:string){
  const rows=activities.filter(a=>a.date>=from&&a.date<=to);
  const sum=(sport:Sport)=>rows.filter(a=>a.sport===sport).reduce((n,a)=>n+(a.distance||0),0);
  const sets=rows.filter(a=>a.sport==='Force').flatMap(a=>a.strengthSets||[]);
  return {sessions:rows.length,minutes:rows.reduce((n,a)=>n+a.minutes,0),runKm:sum('Course'),bikeKm:sum('Vélo'),swimM:sum('Natation'),strengthSessions:rows.filter(a=>a.sport==='Force').length,volume:sets.reduce((n,s)=>n+strengthVolume(s),0),reps:sets.reduce((n,s)=>n+s.reps,0)};
}

/** Whole-distance times, and shorter-distance equivalents at recorded average pace.
 * Estimated results are deliberately kept separate from measured personal bests.
 */
export const RUN_DISTANCES=[{id:'run5',label:'5 km',km:5},{id:'run10',label:'10 km',km:10},{id:'run20',label:'20 km',km:20},{id:'half',label:'Semi-marathon',km:21.0975}] as const;
export type RunningResult={distanceId:typeof RUN_DISTANCES[number]['id'];minutes:number;date:string;activityId:string;estimated:boolean};
export function runningResults(a:Activity,events:Event[]=[]):RunningResult[]{
 if(a.sport!=='Course'||!a.distance||!Number.isFinite(a.distance)||!Number.isFinite(a.minutes)||a.minutes<=0)return [];
 const race=events.find(e=>e.id===a.eventId&&e.date===a.date&&!e.tentative);
 const raceKm=race&&/adidas/i.test(race.title)?10:race&&/semi/i.test(race.title)?21.0975:undefined;
 const measuredKm=raceKm??a.distance;
 const km=Math.abs(measuredKm-21.1)<0.000001?21.0975:measuredKm;
 return RUN_DISTANCES.flatMap(d=>{
   if(d.km>km+0.000001)return [];
   const explicit=a.benchmarkMinutes!==undefined&&a.benchmarkMinutes>0&&a.benchmarkMinutes<=a.minutes&&((a.benchmark==='5k'&&d.id==='run5')||(a.benchmark==='10k'&&d.id==='run10')||(a.benchmark==='half'&&d.id==='half'));
   const exact=Math.abs(d.km-km)<0.000001;
   return [{distanceId:d.id,minutes:exact?a.minutes:explicit?a.benchmarkMinutes!:a.minutes*d.km/km,date:a.date,activityId:a.id,estimated:!exact&&!explicit}];
 });
}
export function runningRecords(activities:Activity[],events:Event[]=[],year?:string){
 const rows=activities.filter(a=>!year||a.date.startsWith(year+'-')).flatMap(a=>runningResults(a,events));
 return RUN_DISTANCES.map(d=>{
   const history=rows.filter(r=>r.distanceId===d.id).sort((a,b)=>a.date.localeCompare(b.date));
   const best=(estimated:boolean)=>history.filter(r=>r.estimated===estimated).sort((a,b)=>a.minutes-b.minutes)[0];
   return {...d,measured:best(false),estimated:best(true),history};
 });
}
export function formatRunTime(minutes:number){
 const total=Math.round(minutes*60),h=Math.floor(total/3600),m=Math.floor(total/60)%60,s=total%60;
 return (h?h+' h ':'')+m+' min '+String(s).padStart(2,'0')+' s';
}

export type ReportPeriod = 'week'|'month'|'year';
function calendarDay(d:Date,offset=0){return new Date(d.getFullYear(),d.getMonth(),d.getDate()+offset);}
export function reportRange(period:ReportPeriod,anchor:Date){
 const y=anchor.getFullYear(),m=anchor.getMonth();
 const start=period==='week'?calendarDay(anchor,-(anchor.getDay()+6)%7):period==='month'?new Date(y,m,1):new Date(y,0,1);
 const end=period==='week'?calendarDay(start,6):period==='month'?new Date(y,m+1,0):new Date(y,11,31);
 return {start,end,from:localDate(start),to:localDate(end)};
}
export function shiftReportPeriod(period:ReportPeriod,anchor:Date,offset:number){
 const {start}=reportRange(period,anchor);
 return period==='week'?calendarDay(start,offset*7):period==='month'?new Date(start.getFullYear(),start.getMonth()+offset,1):new Date(start.getFullYear()+offset,0,1);
}
export function reportComparisonRange(period:ReportPeriod,anchor:Date,today:Date){
 const current=reportRange(period,anchor),previous=reportRange(period,shiftReportPeriod(period,anchor,-1));
 const todayKey=localDate(today),to=current.to<todayKey?current.to:todayKey;
 if(todayKey<current.from)return {current:{from:current.from,to},previous:{from:previous.from,to:previous.from},comparable:false};
 const elapsed=Math.round((Date.UTC(today.getFullYear(),today.getMonth(),today.getDate())-Date.UTC(current.start.getFullYear(),current.start.getMonth(),current.start.getDate()))/86400000);
 const priorCutoff=localDate(calendarDay(previous.start,elapsed));
 return {current:{from:current.from,to},previous:{from:previous.from,to:current.to<=todayKey?previous.to:priorCutoff<previous.to?priorCutoff:previous.to},comparable:true};
}
export function reportActivities(activities:Activity[],from:string,to:string){
 return activities.filter(a=>a.date>=from&&a.date<=to);
}

export type ExercisePreset={exercise:string;muscle:Muscle;sets:number;target:string;mode:LoadMode;variant?:string};
export const FULL_BODY_A:ExercisePreset[]=[
 {exercise:'Tractions assistées',muscle:'Dos',sets:3,target:'5–6 rép.',mode:'assisted'},
 {exercise:'Presse à cuisses',muscle:'Quadriceps',sets:2,target:'8 rép.',mode:'external'},
 {exercise:'Développé haltères',muscle:'Pectoraux',sets:2,target:'8–10 rép.',mode:'external',variant:'Charge totale des deux haltères'},
 {exercise:'Soulevé de terre roumain',muscle:'Ischio-jambiers',sets:2,target:'8 rép.',mode:'external'},
 {exercise:'Rowing',muscle:'Dos',sets:2,target:'10 rép.',mode:'external'},
 {exercise:'Mollets debout',muscle:'Mollets',sets:2,target:'12–15 rép.',mode:'external'},
 {exercise:'Gainage',muscle:'Abdominaux',sets:2,target:'30–45 s',mode:'timed'}
];
export const FULL_BODY_B:ExercisePreset[]=[
 {exercise:'Tractions assistées',muscle:'Dos',sets:3,target:'6–8 rép.',mode:'assisted'},
 {exercise:'Hip thrust',muscle:'Fessiers',sets:2,target:'10 rép.',mode:'external'},
 {exercise:'Développé militaire',muscle:'Épaules',sets:2,target:'8–10 rép.',mode:'external'},
 {exercise:'Fentes bulgares',muscle:'Quadriceps',sets:2,target:'8 rép. par jambe',mode:'external'},
 {exercise:'Tirage vertical',muscle:'Dos',sets:2,target:'10 rép.',mode:'external'},
 {exercise:'Suspension',muscle:'Dos',sets:2,target:'20–40 s',mode:'timed'},
 {exercise:'Gainage latéral',muscle:'Abdominaux',sets:2,target:'30 s par côté',mode:'timed'}
];
export function exercisePresets(title=''){return /full body a/i.test(title)?FULL_BODY_A:/full body b/i.test(title)?FULL_BODY_B:[];}
export function inferMuscle(exercise:string):Muscle{
 const n=exercise.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 if(/roumain|leg curl|ischio/.test(n))return 'Ischio-jambiers';
 if(/hip thrust|fessier|glute/.test(n))return 'Fessiers';
 if(/squat|presse a cuisse|fente|leg extension|quadriceps/.test(n))return 'Quadriceps';
 if(/mollet|calf/.test(n))return 'Mollets';
 if(/gainage|abdo|crunch|plank/.test(n))return 'Abdominaux';
 if(/triceps|pushdown/.test(n))return 'Triceps';
 if(/biceps|curl/.test(n))return 'Biceps';
 if(/militaire|epaule|elevation laterale|shoulder/.test(n))return 'Épaules';
 if(/traction|rowing|tirage|suspension|lat pulldown|deadlift/.test(n))return 'Dos';
 if(/developpe|pector|bench|pompe|chest/.test(n))return 'Pectoraux';
 return 'Autres';
}
export function strengthMode(s:StrengthSet):LoadMode{return s.mode??(s.weight>0?'external':'bodyweight');}
export function strengthVolume(s:StrengthSet){return strengthMode(s)==='external'?s.reps*s.weight:0;}
export function strengthExerciseKey(s:StrengthSet){return [s.exercise.trim().toLocaleLowerCase('fr-FR'),(s.variant||'').trim().toLocaleLowerCase('fr-FR'),strengthMode(s)].join('|');}
export function strengthSummary(activities:Activity[],from:string,to:string,muscle?:Muscle){
 const entries=activities.filter(a=>a.sport==='Force'&&a.date>=from&&a.date<=to).flatMap(a=>(a.strengthSets||[]).filter(s=>!muscle||(s.muscle??inferMuscle(s.exercise))===muscle).map(s=>({date:a.date,activityId:a.id,set:s})));
 const keys=[...new Set(entries.map(e=>strengthExerciseKey(e.set)))];
 return {sessions:new Set(entries.map(e=>e.activityId)).size,sets:entries.length,volume:entries.reduce((n,e)=>n+strengthVolume(e.set),0),reps:entries.reduce((n,e)=>n+e.set.reps,0),exercises:keys.map(key=>{
 const rows=entries.filter(e=>strengthExerciseKey(e.set)===key).sort((a,b)=>a.date.localeCompare(b.date));
 const mode=strengthMode(rows[0].set),score=(s:StrengthSet)=>mode==='assisted'?-(s.assistance??Infinity):mode==='timed'?s.seconds??0:mode==='bodyweight'?s.reps:s.weight;
 const best=rows.slice().sort((a,b)=>score(b.set)-score(a.set)||b.set.reps-a.set.reps)[0];
 const days=[...new Set(rows.map(r=>r.date))].map(date=>{const sets=rows.filter(r=>r.date===date).map(r=>r.set);const best=sets.slice().sort((a,b)=>score(b)-score(a)||b.reps-a.reps)[0];return {date,volume:sets.reduce((n,s)=>n+strengthVolume(s),0),best};});
 return {key,exercise:rows[0].set.exercise,variant:rows[0].set.variant,mode,muscle:rows[0].set.muscle??inferMuscle(rows[0].set.exercise),sets:rows.length,volume:rows.reduce((n,r)=>n+strengthVolume(r.set),0),best,days};
 })};
}
