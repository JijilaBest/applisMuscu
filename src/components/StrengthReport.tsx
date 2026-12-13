import { useState } from 'react';
import { MUSCLES, strengthSummary, strengthMode } from '../store/hybridData';
import type { Activity, Muscle, StrengthSet } from '../store/hybridData';
const num=(n:number)=>n.toLocaleString('fr-FR',{maximumFractionDigits:1});
function performance(s:StrengthSet){const mode=strengthMode(s);return mode==='timed'?num(s.seconds||0)+' s':mode==='assisted'?num(s.assistance||0)+' kg d’aide × '+s.reps+' rép.':mode==='bodyweight'?s.reps+' rép.':num(s.weight)+' kg × '+s.reps+' rép.';}
type Zone={muscle:Muscle;d:string};
const front:Zone[]=[
 {muscle:'Épaules',d:'M77 67 Q50 60 43 90 L64 97 L81 87Z M103 67 Q130 60 137 90 L116 97 L99 87Z'},
 {muscle:'Pectoraux',d:'M78 69 L88 66 L88 103 Q72 108 64 95Z M102 69 L92 66 L92 103 Q108 108 116 95Z'},
 {muscle:'Biceps',d:'M44 94 L62 99 L55 130 L39 124Z M136 94 L118 99 L125 130 L141 124Z'},
 {muscle:'Abdominaux',d:'M70 106 L110 106 L107 143 L90 154 L73 143Z'},
 {muscle:'Quadriceps',d:'M70 149 L89 157 L84 210 L59 207Z M110 149 L91 157 L96 210 L121 207Z'},
 {muscle:'Mollets',d:'M60 217 L83 218 L77 262 L61 262Z M120 217 L97 218 L103 262 L119 262Z'}
];
const back:Zone[]=[
 {muscle:'Épaules',d:'M77 67 Q50 60 43 90 L64 97 L81 87Z M103 67 Q130 60 137 90 L116 97 L99 87Z'},
 {muscle:'Dos',d:'M81 67 L99 67 L116 96 L108 137 L90 148 L72 137 L64 96Z'},
 {muscle:'Triceps',d:'M44 94 L62 99 L55 130 L39 124Z M136 94 L118 99 L125 130 L141 124Z'},
 {muscle:'Fessiers',d:'M71 141 L89 152 L89 174 L64 169Z M109 141 L91 152 L91 174 L116 169Z'},
 {muscle:'Ischio-jambiers',d:'M64 174 L88 179 L84 210 L59 207Z M116 174 L92 179 L96 210 L121 207Z'},
 {muscle:'Mollets',d:'M60 217 L83 218 L77 262 L61 262Z M120 217 L97 218 L103 262 L119 262Z'}
];
function Figure({zones,selected,onSelect,label,active}:{zones:Zone[];selected:Muscle|'Tous';onSelect:(m:Muscle)=>void;label:string;active:Set<Muscle>}){
 return <figure className="hy-muscle-figure"><figcaption>{label}</figcaption><svg viewBox="0 0 180 287" aria-label={'Carte musculaire '+label} role="group">
 <g fill="#e9dfe7" stroke="#bca7b6" strokeWidth="1.5"><ellipse cx="90" cy="33" rx="22" ry="28"/><path d="M78 55 L78 66 L58 69 Q43 72 40 95 L29 149 L18 170 Q20 181 29 177 L48 151 L64 112 L66 139 L57 200 L55 244 L58 265 L48 279 L79 279 L84 263 L90 179 L96 263 L101 279 L132 279 L122 265 L125 244 L123 200 L114 139 L116 112 L132 151 L151 177 Q160 181 162 170 L151 149 L140 95 Q137 72 122 69 L102 66 L102 55Z"/></g>
 {zones.map(z=><path key={z.muscle} d={z.d} fill={selected===z.muscle?'#a04c83':active.has(z.muscle)?'#d5a5c6':'#f3edf1'} stroke={selected===z.muscle?'#442541':'#bca7b6'} strokeWidth={selected===z.muscle?2:1.2} tabIndex={0} role="button" aria-label={z.muscle} aria-pressed={selected===z.muscle} onClick={()=>onSelect(z.muscle)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(z.muscle);}}}><title>{z.muscle}</title></path>)}
 </svg></figure>;
}
export default function StrengthReport({activities,from,to,previous}:{activities:Activity[];from:string;to:string;previous?:{from:string;to:string}}){
 const [muscle,setMuscle]=useState<Muscle|'Tous'>('Tous');
 const stats=strengthSummary(activities,from,to,muscle==='Tous'?undefined:muscle);
 const prev=previous?strengthSummary(activities,previous.from,previous.to,muscle==='Tous'?undefined:muscle):undefined;
 const active=new Set(MUSCLES.filter(m=>strengthSummary(activities,from,to,m).sets>0));
 const delta=prev&&prev.volume>0?Math.round((stats.volume-prev.volume)/prev.volume*100):null;
 return <section className="hy-card"><h3>Bilan de force</h3><small>{from} → {to} · sélection d’un groupe musculaire ou de tous les exercices</small>
 <div className="hy-muscle-map"><Figure zones={front} selected={muscle} onSelect={setMuscle} label="Face" active={active}/><Figure zones={back} selected={muscle} onSelect={setMuscle} label="Dos" active={active}/></div>
 <div className="hy-muscle-buttons">{(['Tous',...MUSCLES] as const).map(m=><button type="button" className="hy-button" key={m} aria-pressed={muscle===m} onClick={()=>setMuscle(m)}>{m}</button>)}</div>
 <h4>{muscle==='Tous'?'Tous les exercices':muscle}</h4>
 <div className="hy-stats"><div><small>Séances avec séries renseignées</small><b>{stats.sessions}</b></div><div><small>Séries</small><b>{stats.sets}</b></div><div><small>Charge externe cumulée</small><b>{num(stats.volume)} kg</b></div><div><small>Répétitions</small><b>{stats.reps}</b></div></div>
 {prev&&<small>Volume période précédente : {num(prev.volume)} kg{delta!==null?' · '+(delta>0?'+':'')+delta+' %':''}</small>}
 {stats.exercises.length?stats.exercises.map(ex=>{const max=Math.max(1,...ex.days.map(d=>d.volume));const first=ex.days[0],last=ex.days[ex.days.length-1];return <details className="hy-trend" key={ex.key}><summary>{ex.exercise} · {performance(ex.best.set)}</summary><small>{ex.variant||'Variante non précisée'} · {ex.muscle}</small><p>Meilleure série de la période : {performance(ex.best.set)} ({ex.best.date})</p><p>{ex.sets} séries · {num(ex.volume)} kg de charge externe cumulée</p><small>Première → dernière meilleure série du jour : {performance(first.best)} → {performance(last.best)}</small><div className="hy-history">{ex.days.map(d=><div key={d.date} className="hy-strength-history"><div className="hy-between"><small>{d.date}</small><b>{performance(d.best)}</b></div><div className="hy-bar"><i style={{width:d.volume/max*100+'%',background:'#a04c83'}}/></div><small>{num(d.volume)} kg de volume</small></div>)}</div></details>; }):<p>Aucune série renseignée pour cette sélection.</p>}
 <small>Carte schématique : chaque exercice est attribué à un muscle principal, sans double comptage. Le volume externe (répétitions × charge) ne mesure pas directement la stimulation musculaire. Les exercices assistés, au poids du corps et chronométrés ont leurs propres indicateurs.</small></section>;
}
