import { useState } from 'react';
import { coachAnswer,recovery,sessionSteps,recentSportReference } from '../store/coach';
import type { CoachSession } from '../store/coach';
import type { FitnessCheck, Activity } from '../store/hybridData';
import { supabase } from '../lib/supabase';
const topics=[['how','Comment faire ?'],['why','Pourquoi cette séance ?'],['intensity','Quelle intensité ?'],['alternative','Je manque de temps / je suis fatigué(e)'],['equipment','Quel matériel ?']] as const;
export default function SessionCoach({session,check,advice,cloud,onRest,onShorten,activities=[],date}:{session:CoachSession;activities?:Activity[];date:string;check?:FitnessCheck;advice:string;cloud:boolean;onRest:()=>void;onShorten:()=>void}){
 const [messages,setMessages]=useState<{q:string;a:string}[]>([]),[question,setQuestion]=useState(''),[consent,setConsent]=useState(false),[busy,setBusy]=useState(false);
 const r=recovery(check),reference=recentSportReference(activities,session.sport,date);
 function quick(topic:typeof topics[number][0],q:string){setMessages(old=>[...old.slice(-9),{q,a:coachAnswer(session,topic,check,advice)}]);}
 async function ask(){const q=question.trim();if(!q||!consent||busy||r==='stop'||r==='easy')return;setBusy(true);setQuestion('');
  try{const res=await supabase.functions.invoke('hybrid-coach',{body:{sport:session.sport,minutes:session.minutes,question:q,consent:true}});if(res.error||typeof res.data?.answer!=='string')throw Error('unavailable');setMessages(old=>[...old.slice(-9),{q,a:res.data.answer}]);}
  catch{setMessages(old=>[...old.slice(-9),{q,a:'Le modèle conversationnel est indisponible. '+coachAnswer(session,'how',check,advice)}]);}finally{setBusy(false);}
 }
 return <details className="hy-coach"><summary>🤖 Hybrid Coach · Ma séance</summary><p>{coachAnswer(session,'how',check,advice)}</p>{reference&&<div className="hy-game-round"><strong>Dernier repère personnel · {reference.date}</strong><small>{Math.round(reference.minutes)} min{reference.distance!==undefined?' · '+reference.distance.toLocaleString('fr-FR',{maximumFractionDigits:2})+' '+reference.unit:''}{reference.bikeSpeed!==undefined?' · '+reference.bikeSpeed.toLocaleString('fr-FR',{maximumFractionDigits:1})+' km/h':''}</small><small>Performance constatée, pas une vitesse ou une durée à dépasser aujourd’hui.</small></div>}{r!=='stop'&&r!=='easy'&&sessionSteps(session).map(step=><div key={step.title} className="hy-game-round"><div className="hy-between"><b>{step.title}</b><small>{step.minutes} min indicatives</small></div><small>{step.text}</small></div>)}{r==='unknown'&&<small>État de forme non renseigné : vérifier les sensations avant l’effort.</small>}
 <div className="hy-actions">{topics.map(([id,q])=><button type="button" key={id} className="hy-button" onClick={()=>quick(id,q)}>{q}</button>)}</div>
 {messages.map((m,i)=><div className="hy-chat" key={i}><b>{m.q}</b><p>{m.a}</p></div>)}
 {session.sport!=='Repos'&&session.minutes>15&&r!=='stop'&&!/semi-marathon|compétition|test vma/i.test(session.title)&&<button type="button" className="hy-button" onClick={onShorten}>Proposer une version plus courte</button>}
 {session.sport!=='Repos'&&(r==='stop'||r==='easy')&&<button type="button" className="hy-button" onClick={onRest}>Choisir le repos aujourd’hui</button>}
 {cloud&&r!=='stop'&&r!=='easy'&&session.sport!=='Repos'&&<details><summary>Poser une question libre à l’IA (facultatif)</summary><small>La question, le sport et la durée sont envoyés à OVH si le service est activé. Ne pas inclure de données personnelles ou médicales. Aucun accès au journal ni modification du planning.</small><label className="hy-check"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> Autoriser cet envoi</label><textarea rows={2} maxLength={400} value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Question sur la technique ou le matériel"/><button className="hy-button" disabled={!consent||!question.trim()||busy} onClick={()=>void ask()}>{busy?'Réponse…':'Demander au coach'}</button></details>}
 <small>Les réponses ne remplacent pas un avis médical. Le programme n’est jamais intensifié automatiquement.</small></details>;
}
