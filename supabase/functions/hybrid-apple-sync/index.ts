import { parseData, withActivityIndicators } from "./hybridData.ts";
import type { Activity, Sport } from "./hybridData.ts";

const respond=(status:number,body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
const hash=async (value:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value))),x=>x.toString(16).padStart(2,"0")).join("");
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
function normalize(raw:unknown):Activity|null{
 if(!raw||typeof raw!=="object"||Array.isArray(raw))throw Error("invalid_body");
 const p=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k.trim(),v]));
 if(typeof p.id!=="string"||! /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(p.id))throw Error("invalid_id");
 if(typeof p.sport!=="string")throw Error("invalid_sport");
 const sport=names[p.sport.toLowerCase().replace(/[\s_-]/g,"")];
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
 const a:Activity & {activeCalories?:number}={id:"apple-health:"+sport+":"+start+":"+end+":"+p.id.toLowerCase(),date,sport,minutes,note:"Synchronisation Apple Santé"};
 if(distance!==undefined)a.distance=distance;
 if(heartRate!==undefined&&heartRate>0&&heartRate<=300)a.heartRate=heartRate;
 if(calories!==undefined&&calories<=20000)a.activeCalories=calories;
 return a;
}
function duplicate(a:Activity,b:Activity){
 if(a.id===b.id)return true;
 const ap=a.id.split(":"),bp=b.id.split(":");
 if(a.id.startsWith("apple-health:")&&b.id.startsWith("apple-health:")){
  if(ap[4]&&ap[4]===bp[4])return true;
  return a.sport===b.sport&&Math.abs(Number(ap[2])-Number(bp[2]))<=2000&&Math.abs(Number(ap[3])-Number(bp[3]))<=2000;
 }
 return a.date===b.date&&a.sport===b.sport&&Math.abs(a.minutes-b.minutes)<=2&&(a.distance===undefined||b.distance===undefined||Math.abs(a.distance-b.distance)<=Math.max(a.sport==="Natation"?25:.15,a.distance*.03));
}
Deno.serve(async(req)=>{
 if(req.method!=="POST")return respond(405,{error:"method_not_allowed"});
 const token=req.headers.get("x-hybrid-key")||"";
 if(!/^[a-f0-9]{64}$/.test(token))return respond(401,{error:"invalid_key"});
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!key)return respond(503,{error:"server_configuration"});
 const headers={apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"};
 const api=(path:string,init:RequestInit={})=>fetch(url+"/rest/v1/"+path,{...init,headers:{...headers,...init.headers}});
 try{
  const digest=await hash(token);
  const lookup=async()=>{const r=await api("hybrid_apple_sync_tokens?select=user_id&token_hash=eq."+digest);if(!r.ok)throw Error("backend");const rows=await r.json();return rows[0]?.user_id as string|undefined;};
  const uid=await lookup();if(!uid)return respond(401,{error:"invalid_key"});
  // Bound the body even when Content-Length is missing.
  const reader=req.body?.getReader();if(!reader)return respond(400,{error:"invalid_body"});
  let size=0;const chunks:Uint8Array[]=[];
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>16384){await reader.cancel();return respond(413,{error:"body_too_large"});}chunks.push(value);}
  let raw:unknown;try{const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}raw=JSON.parse(new TextDecoder().decode(bytes));}catch{return respond(400,{error:"invalid_json"});}
  let activity:Activity|null;try{activity=normalize(raw);}catch(e){return respond(400,{error:e instanceof Error?e.message:"invalid_workout"});}
  if(!activity)return respond(200,{status:"unsupported_sport"});
  for(let i=0;i<5;i++){
   const r=await api("hybrid_accounts?select=snapshot,revision&user_id=eq."+uid);
   if(!r.ok)throw Error("backend");const rows=await r.json();if(!rows.length)return respond(409,{error:"initialize_journal_in_app"});
   const old=parseData(rows[0].snapshot),revision=Number(rows[0].revision);
   if(!Number.isSafeInteger(revision)||revision<1)throw Error("backend");
   if(old.activities.some(a=>duplicate(activity!,a)))return respond(200,{status:"duplicate_or_similar"});
   const snapshot=parseData(withActivityIndicators({...old,activities:[...old.activities,activity]}));
   if(await lookup()!==uid)return respond(401,{error:"invalid_key"});
   const w=await api("hybrid_accounts?user_id=eq."+uid+"&revision=eq."+revision,{method:"PATCH",headers:{Prefer:"return=representation"},body:JSON.stringify({snapshot,revision:revision+1,updated_at:new Date().toISOString()})});
   if(!w.ok)throw Error("backend");
   if((await w.json()).length===1)return respond(200,{status:"imported"});
  }
  return respond(409,{error:"concurrent_update_retry"});
 }catch{return respond(503,{error:"temporarily_unavailable"});}
});
