import { useState } from 'react';
import { localCoachReply,quickQuestions } from '../store/localCoach';
import { recovery } from '../store/coach';
import type { CoachSession } from '../store/coach';
import type { FitnessCheck, Activity } from '../store/hybridData';
import type { CoachTopic } from '../store/localCoach';
import { Bot, Send } from 'lucide-react';

export default function SessionCoach({session,check,advice,onRest,onShorten,activities=[],date,displayName}:{session:CoachSession;activities?:Activity[];date:string;displayName?:string;check?:FitnessCheck;advice:string;onRest?:()=>void;onShorten?:()=>void}){
 const [messages,setMessages]=useState<{q:string;a:string}[]>([]),[question,setQuestion]=useState('');
 const r=recovery(check);
 const context={session,check,advice,activities,date,displayName};
 function ask(q:string,topic?:CoachTopic){const text=q.trim();if(!text)return;setMessages(old=>[...old.slice(-9),{q:text,a:localCoachReply(text,context,topic)}]);setQuestion('');}
 return <details className="hy-coach"><summary><Bot size={19} aria-hidden="true"/> Demander au coach</summary>
 <div className="hy-chat-intro"><strong>Hybrid Coach</strong><p>{displayName?.trim()?'Bonjour '+displayName.trim().replace(/^./u,c=>c.toLocaleUpperCase('fr-FR'))+' !':'Bonjour !'} {session.sport==='Repos'?'Place à la récupération.':session.title+' · '+session.minutes+' min prévues.'} Comment puis-je aider ?</p></div>
 {r==='stop'&&<p className="hy-guide">{localCoachReply('Comment faire ?',context)}</p>}
 {r==='easy'&&<p className="hy-guide">Une version facile ou du repos peut être préférable aujourd’hui.</p>}
 <div className="hy-coach-questions">{quickQuestions.map(([q,t])=><button type="button" className="hy-button" key={t} onClick={()=>ask(q,t)}>{q}</button>)}</div>
 <div className="hy-chat-log" role="log" aria-live="polite" aria-label="Conversation avec le coach">{messages.map((m,i)=><div className="hy-chat-turn" key={i}><p className="hy-chat-user">{m.q}</p><p className="hy-chat-answer">{m.a}</p></div>)}</div>
 <form className="hy-chat-form" onSubmit={e=>{e.preventDefault();ask(question);}}><input aria-label="Question au coach" maxLength={400} value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Ex. Je n’ai que 20 min"/><button className="hy-button hy-primary" type="submit" disabled={!question.trim()} aria-label="Envoyer la question"><Send size={18}/></button></form>
 {messages.length>0&&<button type="button" className="hy-link" onClick={()=>setMessages([])}>Effacer la conversation</button>}
 {onShorten&&session.sport!=='Repos'&&session.minutes>15&&r!=='stop'&&!/semi-marathon|compétition|test vma/i.test(session.title)&&<button type="button" className="hy-button" onClick={onShorten}>Adapter la séance · version courte</button>}
 {onRest&&session.sport!=='Repos'&&(r==='stop'||r==='easy')&&<button type="button" className="hy-button" onClick={onRest}>Choisir le repos aujourd’hui</button>}
 <small>Assistant local · gratuit · questions courantes. Les réponses ne remplacent pas un avis médical.</small></details>;
}
