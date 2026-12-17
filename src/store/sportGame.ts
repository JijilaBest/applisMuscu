import { sportSummary } from './hybridData.ts';
import type { Activity, Sport } from './hybridData.ts';
export type PaceTotals={runDistance:number;runMinutes:number;bikeDistance:number;bikeMinutes:number;swimDistance:number;swimMinutes:number};
export const emptyPace=():PaceTotals=>({runDistance:0,runMinutes:0,bikeDistance:0,bikeMinutes:0,swimDistance:0,swimMinutes:0});
export type DuelTotals=ReturnType<typeof sportSummary>&PaceTotals;
export function duelTotals(rows:Activity[],from:string,to:string):DuelTotals{
 const pace=emptyPace();
 for(const a of rows){
  if(a.date<from||a.date>to||!Number.isFinite(a.distance)||!a.distance||a.distance<=0||!Number.isFinite(a.minutes)||a.minutes<=0)continue;
  if(a.sport==='Course'){pace.runDistance+=a.distance;pace.runMinutes+=a.minutes;}
  if(a.sport==='Vélo'){pace.bikeDistance+=a.distance;pace.bikeMinutes+=a.minutes;}
  if(a.sport==='Natation'){pace.swimDistance+=a.distance;pace.swimMinutes+=a.minutes;}
 }
 return {...sportSummary(rows,from,to),...pace};
}
export type Arena='Tous les sports'|Sport;
export type Metric={id:string;arena:Arena;title:string;emoji:string;unit:string;precision:number;lower?:boolean;read:(t:DuelTotals)=>number|null};
const ratio=(a:number,b:number,m=1)=>a>0&&b>0?a/b*m:null;
export const challenges:Metric[]=[
 {id:'sessions',arena:'Tous les sports',title:'Esprit sportif',emoji:'🏅',unit:'séances',precision:0,read:t=>t.sessions},
 {id:'run-distance',arena:'Course',title:'Dévoreur de kilomètres',emoji:'🏃',unit:'km',precision:2,read:t=>t.runKm},
 {id:'run-pace',arena:'Course',title:'Foulée éclair',emoji:'⚡',unit:'/km',precision:0,lower:true,read:t=>ratio(t.runMinutes,t.runDistance,60)},
 {id:'swim-distance',arena:'Natation',title:'Dauphin des bassins',emoji:'🐬',unit:'m',precision:0,read:t=>t.swimM},
 {id:'swim-pace',arena:'Natation',title:'Torpille aquatique',emoji:'🚀',unit:'/100 m',precision:0,lower:true,read:t=>ratio(t.swimMinutes,t.swimDistance,6000)},
 {id:'bike-distance',arena:'Vélo',title:'Aventurier à deux roues',emoji:'🚴',unit:'km',precision:2,read:t=>t.bikeKm},
 {id:'bike-speed',arena:'Vélo',title:'Maillot express',emoji:'💨',unit:'km/h',precision:1,read:t=>ratio(t.bikeDistance,t.bikeMinutes,60)},
 {id:'strength',arena:'Force',title:'Rendez-vous à la salle',emoji:'💪',unit:'séances',precision:0,read:t=>t.strengthSessions},
 {id:'volume',arena:'Force',title:'Montagne de fonte',emoji:'🏋️',unit:'kg cumulés',precision:0,read:t=>t.volume},
];
export function compareMetric(metric:Metric,a:DuelTotals,b:DuelTotals){
 const rounded=(n:number|null)=>n===null||!Number.isFinite(n)||n<0?null:Math.round(n*10**metric.precision)/10**metric.precision;
 const left=rounded(metric.read(a)),right=rounded(metric.read(b));
 const winner=left===null||right===null||(left===0&&right===0)?'pending':left===right?'tie':(metric.lower?left<right:left>right)?'left':'right';
 return {metric,left,right,winner} as const;
}
export function duelScore(rows:ReturnType<typeof compareMetric>[]){
 return {left:rows.filter(r=>r.winner==='left').length,right:rows.filter(r=>r.winner==='right').length,ties:rows.filter(r=>r.winner==='tie').length,pending:rows.filter(r=>r.winner==='pending').length};
}
export function formatMetric(m:Metric,v:number|null){
 if(v===null)return '—';
 if(m.lower){const seconds=Math.round(v);return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+' '+m.unit;}
 return v.toLocaleString('fr-FR',{maximumFractionDigits:m.precision})+' '+m.unit;
}
export const WORLD_KM=40075;
export const CHANNEL_M=34000;
export const ATLANTIC_VIRTUAL_M=5000000;
export function annualEquivalents(t:ReturnType<typeof sportSummary>){
 return [
  {id:'marathons',emoji:'🏃',title:'Marathons équivalents',value:t.runKm/42.195,reference:42.195,unit:'km',original:t.runKm,description:'Distance cumulée · un marathon = 42,195 km'},
  {id:'pools',emoji:'🏊',title:'Longueurs olympiques',value:t.swimM/50,reference:50,unit:'m',original:t.swimM,description:'Une longueur = 50 m'},
  {id:'channel',emoji:'🌊',title:'Traversées virtuelles de la Manche',value:t.swimM/CHANNEL_M,reference:CHANNEL_M,unit:'m',original:t.swimM,description:'Repère approximatif : 34 km en ligne droite'},
  {id:'atlantic',emoji:'🐋',title:'Expédition Atlantique virtuelle',value:t.swimM/ATLANTIC_VIRTUAL_M,reference:ATLANTIC_VIRTUAL_M,unit:'m',original:t.swimM,description:'Défi imaginaire de 5 000 km, pas une traversée réelle'},
  {id:'earth',emoji:'🌍',title:'Tours de la Terre à pied ou à vélo',value:(t.runKm+t.bikeKm)/WORLD_KM,reference:WORLD_KM,unit:'km',original:t.runKm+t.bikeKm,description:'Course + vélo · circonférence équatoriale ≈ 40 075 km'},
  {id:'strength',emoji:'🏋️',title:'Tonnes de charge cumulée',value:t.volume/1000,reference:1000,unit:'kg',original:t.volume,description:'Somme des répétitions × charges externes, pas un poids soulevé en une fois'},
  {id:'time',emoji:'⏱️',title:'Journées de sport équivalentes',value:t.minutes/1440,reference:1440,unit:'min',original:t.minutes,description:'Une journée entière = 24 heures'},
 ];
}
