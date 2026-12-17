import { useState } from 'react';
import { SPORTS,localDate } from '../store/hybridData';
import type { AthleteProfile,HybridData,Sport } from '../store/hybridData';
import { monday,addDays } from './HybridPlanner';
const labels=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
export default function AthleteSetup({data,save}:{data:HybridData;save:(d:HybridData)=>boolean}){
 const last=data.athleteProfiles?.slice().sort((a,b)=>b.from.localeCompare(a.from))[0];
 const [days,setDays]=useState(last?.days??[1,3,6]),[sports,setSports]=useState<Sport[]>(last?.sports??['Course','Vélo','Natation','Force']),[levels,setLevels]=useState<AthleteProfile['levels']>(last?.levels??{Course:'beginner',Vélo:'beginner',Natation:'beginner',Force:'beginner'}),[priority,setPriority]=useState<Sport>(last?.priority??'Course'),[minutes,setMinutes]=useState(last?.minutes??30),[notice,setNotice]=useState('');
 const newAccount=!last&&data.competitionPreset!==1&&data.activities.length===0&&Object.keys(data.plan??{}).length===0;
 const from=localDate(addDays(monday(new Date()),newAccount?0:7));
 return <details className="hy-card hy-fields" open={newAccount||undefined}><summary>Mon programme personnalisé</summary><p>{last?'Programme personnel enregistré.':'Choisir les préférences une fois. Le planning est ensuite proposé automatiquement.'}</p>{data.competitionPreset===1&&!last&&<small>Le modèle Hybrid 2027 reste actif tant que le programme personnel n’est pas enregistré.</small>}
 <strong>Mes sports</strong><div className="hy-actions">{SPORTS.map(s=><button type="button" className="hy-button" aria-pressed={sports.includes(s)} key={s} onClick={()=>setSports(old=>old.includes(s)?old.filter(x=>x!==s):[...old,s])}>{s}</button>)}</div>
 <strong>Mes jours disponibles</strong><div className="hy-actions">{labels.map((d,i)=><button type="button" className="hy-button" aria-pressed={days.includes(i)} key={d} onClick={()=>setDays(old=>old.includes(i)?old.filter(x=>x!==i):old.length<6?[...old,i]:old)}>{d}</button>)}</div>
 <label>Discipline prioritaire<select value={sports.includes(priority)?priority:sports[0]??''} onChange={e=>setPriority(e.target.value as Sport)}>{sports.map(s=><option key={s}>{s}</option>)}</select></label>
 {sports.map(s=><label key={s}>Niveau · {s}<select value={levels[s]} onChange={e=>setLevels(old=>({...old,[s]:e.target.value as 'beginner'|'regular'}))}><option value="beginner">Début / reprise</option><option value="regular">Pratique régulière</option></select></label>)}
 <label>Temps disponible par séance<select value={minutes} onChange={e=>setMinutes(Number(e.target.value))}>{[15,20,30,45,60,90,120].map(v=><option key={v}>{v}</option>)}</select></label>
 <small>Début le {from}, au moins un jour de repos par semaine. Les semaines précédentes restent intactes. Les objectifs de compétition existants ne sont pas recalculés automatiquement.</small>
 <button className="hy-button hy-primary" disabled={!days.length||!sports.length} onClick={()=>{const p:AthleteProfile={from,days,sports,levels,minutes,priority:sports.includes(priority)?priority:sports[0]};setNotice(save({...data,athleteProfiles:[...(data.athleteProfiles??[]).filter(x=>x.from!==from),p]})?'Programme enregistré.':'Enregistrement impossible.');}}>Créer mon planning</button>{notice&&<small role="status">{notice}</small>}</details>;
}
