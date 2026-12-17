import type { Activity, Sport } from './hybridData';

const sportMap: Record<string,Sport> = {
 HKWorkoutActivityTypeRunning:'Course',
 HKWorkoutActivityTypeCycling:'Vélo',
 HKWorkoutActivityTypeSwimming:'Natation',
 HKWorkoutActivityTypeTraditionalStrengthTraining:'Force',
 HKWorkoutActivityTypeFunctionalStrengthTraining:'Force',
};
const distanceTypes: Partial<Record<Sport,string>>={
 Course:'HKQuantityTypeIdentifierDistanceWalkingRunning',
 Vélo:'HKQuantityTypeIdentifierDistanceCycling',
 Natation:'HKQuantityTypeIdentifierDistanceSwimming',
};
const number=(s:string|null):number|undefined=>{
 if(s===null||s.trim()==='')return undefined;
 const n=Number(s);
 return Number.isFinite(n)&&n>=0?n:undefined;
};
function kilometers(value:number|undefined,unit:string|null){
 if(value===undefined)return undefined;
 if(unit==='km')return value;
 if(unit==='m')return value/1000;
 if(unit==='mi')return value*1.609344;
 if(unit==='yd')return value*0.0009144;
 return undefined;
}
export function normalizeAppleWorkout(w:Element):Activity|null{
 const sport=sportMap[w.getAttribute('workoutActivityType')||''];
 if(!sport)return null;
 const start=w.getAttribute('startDate')||'',end=w.getAttribute('endDate')||'';
 const date=start.slice(0,10),startMs=Date.parse(start.replace(' ','T').replace(' ','')),endMs=Date.parse(end.replace(' ','T').replace(' ',''));
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||!Number.isFinite(startMs)||!Number.isFinite(endMs)||endMs<startMs)return null;
 const raw=number(w.getAttribute('duration')),unit=w.getAttribute('durationUnit');
 const minutes=raw===undefined?undefined:unit==='min'?raw:unit==='s'?raw/60:unit==='hr'||unit==='h'?raw*60:undefined;
 if(minutes===undefined||minutes<=0)return null;
 let km=kilometers(number(w.getAttribute('totalDistance')),w.getAttribute('totalDistanceUnit'));
 if(km===undefined&&distanceTypes[sport]){
  const stat=Array.from(w.children).find(s=>s.tagName==='WorkoutStatistics'&&s.getAttribute('type')===distanceTypes[sport]);
  if(stat)km=kilometers(number(stat.getAttribute('sum')),stat.getAttribute('unit'));
 }
 const distance=sport==='Force'||km===undefined||km<=0?undefined:sport==='Natation'?km*1000:km;
 const stats=Array.from(w.children).filter(s=>s.tagName==='WorkoutStatistics');
 const energy=stats.find(s=>s.getAttribute('type')==='HKQuantityTypeIdentifierActiveEnergyBurned'&&s.getAttribute('unit')==='kcal');
 const activeCalories=energy?number(energy.getAttribute('sum')):undefined;
 return {id:'apple-health:'+sport+':'+startMs+':'+endMs,date,sport,minutes,...(distance===undefined?{}:{distance}),...(activeCalories!==undefined&&activeCalories<=20000?{activeCalories}:{}),note:'Import Apple Santé'};
}
export function readAppleWorkouts(xml:string){
 const doc=new DOMParser().parseFromString(xml,'application/xml');
 if(doc.querySelector('parsererror')||doc.documentElement.tagName!=='HealthData')throw Error('Export Apple Santé XML invalide.');
 const workouts=Array.from(doc.getElementsByTagName('Workout'));
 const activities=workouts.map(normalizeAppleWorkout).filter((a):a is Activity=>a!==null);
 return {activities,ignored:workouts.length-activities.length};
}
// Same-source identity is exact. Other sources/manual entries only have day, duration,
// and distance: possible matches are skipped rather than overwriting existing entries.
export function classifyImported(existing:Activity[],incoming:Activity[]){
 const accepted:Activity[]=[], skipped:Activity[]=[];
 const ids=new Set(existing.map(a=>a.id));
 const known=[...existing];
 for(const a of incoming){
  const similar=known.some(b=>{
   if(b.date!==a.date||b.sport!==a.sport||Math.abs(b.minutes-a.minutes)>2)return false;
   if(a.id.startsWith('apple-health:')&&b.id.startsWith('apple-health:')&&Math.abs(Number(a.id.split(':')[2])-Number(b.id.split(':')[2]))>120000)return false;
   if(a.distance===undefined||b.distance===undefined)return true;
   return Math.abs(a.distance-b.distance)<=Math.max(a.sport==='Natation'?25:0.15,a.distance*0.03);
  });
  if(ids.has(a.id)||similar){skipped.push(a);continue;}
  ids.add(a.id);known.push(a);accepted.push(a);
 }
 return {accepted,skipped};
}
