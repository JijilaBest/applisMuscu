import { parseData, withActivityIndicators } from "./hybridData.ts";

const respond=(status:number,body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
const hash=async (value:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value))),x=>x.toString(16).padStart(2,"0")).join("");
import { prepareWorkouts, selectWorkouts } from "./workouts.ts";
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
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>131072){await reader.cancel();return respond(413,{error:"body_too_large"});}chunks.push(value);}
  let raw:unknown;try{const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}raw=JSON.parse(new TextDecoder().decode(bytes));}catch{return respond(400,{error:"invalid_json"});}
  let prepared:ReturnType<typeof prepareWorkouts>;try{prepared=prepareWorkouts(raw);}catch(e){return respond(400,{error:e instanceof Error?e.message:"invalid_workout"});}
  const {valid,invalid,unsupported,batch,firstError}=prepared;
  if(!batch&&invalid.length)return respond(400,{error:firstError});
  if(!batch&&unsupported)return respond(200,{status:"unsupported_sport"});
  const result=(imported:number,skipped:number)=>respond(200,batch?{status:"batch_processed",imported,skipped,unsupported,invalid,partial:invalid.length>0}: {status:imported?"imported":"duplicate_or_similar"});
  if(!valid.length)return result(0,0);
  for(let i=0;i<5;i++){
   const r=await api("hybrid_accounts?select=snapshot,revision&user_id=eq."+uid);
   if(!r.ok)throw Error("backend");const rows=await r.json();if(!rows.length)return respond(409,{error:"initialize_journal_in_app"});
   const old=parseData(rows[0].snapshot),revision=Number(rows[0].revision);
   if(!Number.isSafeInteger(revision)||revision<1)throw Error("backend");
   const {accepted,skipped}=selectWorkouts(old.activities,valid);
   if(!accepted.length)return result(0,skipped);
   const snapshot=parseData(withActivityIndicators({...old,activities:[...old.activities,...accepted]}));
   if(await lookup()!==uid)return respond(401,{error:"invalid_key"});
   const w=await api("hybrid_accounts?user_id=eq."+uid+"&revision=eq."+revision,{method:"PATCH",headers:{Prefer:"return=representation"},body:JSON.stringify({snapshot,revision:revision+1,updated_at:new Date().toISOString()})});
   if(!w.ok)throw Error("backend");
   if((await w.json()).length===1)return result(accepted.length,skipped);
  }
  return respond(409,{error:"concurrent_update_retry"});
 }catch{return respond(503,{error:"temporarily_unavailable"});}
});
