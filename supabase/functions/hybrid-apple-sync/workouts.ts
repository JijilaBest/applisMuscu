import type { Activity, Sport } from "./hybridData.ts";
function quantity(value:unknown,units:Record<string,number>,fallback?:string):number|undefined{
 if(value===undefined||value===null||value==="")return undefined;
 if(typeof value==="number")return fallback&&Number.isFinite(value)&&value>=0?value*units[fallback]:undefined;
 if(typeof value!=="string"||value.length>100)return undefined;
 const m=value.trim().match(/^([0-9][0-9.,\s\u00a0\u202f]*?)\s*([^0-9\s.,]*)$/u);
 if(!m)return undefined;
 let n=m[1].replace(/\s/gu,"");
 if(n.includes(",")&&n.includes("."))return undefined;
 n=n.replace(",",".");
 if(!/^\d+(\.\d+)?$/.test(n))return undefined;
 const scale=units[m[2].toLowerCase()||fallback||""];
 const v=Number(n)*scale;
 return Number.isFinite(v)&&v>=0?v:undefined;
}
const names:Record<string,Sport>={running:"Course",course:"Course",cycling:"Vélo",vélo:"Vélo",swimming:"Natation",natation:"Natation",traditionalstrengthtraining:"Force",functionalstrengthtraining:"Force",strengthtraining:"Force",force:"Force"};
export function normalize(raw:unknown):Activity|null{
 if(!raw||typeof raw!=="object"||Array.isArray(raw))throw Error("invalid_body");
 const p=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k.trim(),v]));
 if(typeof p.id!=="string"||! /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(p.id))throw Error("invalid_id");
 if(typeof p.sport!=="string")throw Error("invalid_sport");
 const name=p.sport.toLowerCase().replace(/[\s_-]/g,"");
 const sport=Object.hasOwn(names,name)?names[name]:undefined;
 if(!sport)return null;
 const iso=(v:unknown)=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/.test(v)&&Number.isFinite(Date.parse(v));
 if(!iso(p.start_date)||!iso(p.end_date))throw Error("invalid_dates");
 const start=Date.parse(p.start_date as string),end=Date.parse(p.end_date as string),date=(p.start_date as string).slice(0,10);
 if(end<start||end>Date.now()+300000||new Date(date).toISOString().slice(0,10)!==date)throw Error("invalid_dates");
 const minutes=quantity(p.duration,{s:1/60,min:1,h:60});
 if(minutes===undefined||minutes<=0||minutes>1440||minutes*60000>end-start+2000)throw Error("invalid_duration");
 const meters=quantity(p.distance,{m:1,km:1000,mi:1609.344,yd:.9144});
 const distance=meters===undefined||meters===0||sport==="Force"?undefined:sport==="Natation"?meters:meters/1000;
 if(distance!==undefined&&(meters??0)>1000000)throw Error("invalid_distance");
 const heartRate=quantity(p.heart_rate,{bpm:1},"bpm");
 const calories=quantity(p.calories,{kcal:1},"kcal");
 const a:Activity={id:"apple-health:"+sport+":"+start+":"+end+":"+p.id.toLowerCase(),date,sport,minutes,note:"Synchronisation Apple Santé",receivedAt:new Date().toISOString()};
 if(distance!==undefined)a.distance=distance;
 if(heartRate!==undefined&&heartRate>0&&heartRate<=300)a.heartRate=heartRate;
 if(calories!==undefined&&calories<=20000)a.activeCalories=calories;
 return a;
}
export function duplicate(a:Activity,b:Activity){
 if(a.id===b.id)return true;
 const ap=a.id.split(":"),bp=b.id.split(":");
 if(a.id.startsWith("apple-health:")&&b.id.startsWith("apple-health:")){
  if(ap[4]&&ap[4]===bp[4])return true;
  return a.sport===b.sport&&Math.abs(Number(ap[2])-Number(bp[2]))<=2000&&Math.abs(Number(ap[3])-Number(bp[3]))<=2000;
 }
 return a.date===b.date&&a.sport===b.sport&&Math.abs(a.minutes-b.minutes)<=2&&(a.distance===undefined||b.distance===undefined||Math.abs(a.distance-b.distance)<=Math.max(a.sport==="Natation"?25:.15,a.distance*.03));
}

export function prepareWorkouts(raw:unknown){
 const list=Array.isArray(raw)?raw:raw&&typeof raw==="object"&&Object.hasOwn(raw,"workouts")?(raw as {workouts:unknown}).workouts:[raw];
 if(!Array.isArray(list)||list.length<1||list.length>30)throw Error("invalid_batch_size");
 const valid:Activity[]=[],invalid:number[]=[];
 let unsupported=0,firstError="";
 for(let i=0;i<list.length;i++){try{const a=normalize(list[i]);if(a)valid.push(a);else unsupported++;}catch(e){invalid.push(i);if(!firstError)firstError=e instanceof Error?e.message:"invalid_workout";}}
 return {valid,invalid,unsupported,firstError,batch:Array.isArray(raw)||!!(raw&&typeof raw==="object"&&Object.hasOwn(raw,"workouts"))};
}
export function selectWorkouts(existing:Activity[],incoming:Activity[]){
 const accepted:Activity[]=[];let skipped=0;
 for(const a of incoming){if(existing.some(b=>duplicate(a,b))||accepted.some(b=>duplicate(a,b)))skipped++;else accepted.push(a);}
 return {accepted,skipped};
}
