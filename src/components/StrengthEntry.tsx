import { useState } from 'react';
import { MUSCLES, exercisePresets, inferMuscle, strengthMode, strengthExerciseKey, strengthVolume } from '../store/hybridData';
import type { Activity, StrengthSet, Muscle, LoadMode, ExercisePreset } from '../store/hybridData';

type DraftSet={reps:string;load:string};
type Draft={id:string;exercise:string;muscle:Muscle;mode:LoadMode;variant:string;note:string;target:string;sets:DraftSet[]};
const blankSet=()=>({reps:'',load:''});
const make=(p:ExercisePreset):Draft=>({id:crypto.randomUUID(),exercise:p.exercise,muscle:p.muscle,mode:p.mode,variant:p.variant||'',note:'',target:p.target,sets:Array.from({length:p.sets},blankSet)});
function initial(title:string,existing?:StrengthSet[]):Draft[]{
 if(existing?.length){
  const groups:Draft[]=[];
  for(const s of existing){
   const mode=strengthMode(s),key=strengthExerciseKey(s);
   let g=groups.find(g=>strengthExerciseKey({exercise:g.exercise,variant:g.variant,mode:g.mode,reps:0,weight:0})===key&&g.muscle===(s.muscle??inferMuscle(s.exercise))&&g.note===(s.note||''));
   if(!g){g={id:crypto.randomUUID(),exercise:s.exercise,muscle:s.muscle??inferMuscle(s.exercise),mode,variant:s.variant||'',note:s.note||'',target:'',sets:[]};groups.push(g);}
   g.sets.push({reps:String(mode==='timed'?s.seconds??0:s.reps),load:mode==='external'?String(s.weight):mode==='assisted'?String(s.assistance??0):''});
  }
  return groups;
 }
 return exercisePresets(title).map(make);
}
export function collectStrength(groups:Draft[]):{sets:StrengthSet[];error:string}{
 const sets:StrengthSet[]=[];
 for(const g of groups)for(const d of g.sets){
  if(!d.reps.trim()&&!d.load.trim())continue;
  const reps=Number(d.reps),load=Number(d.load);
  if(!g.exercise.trim()||!d.reps.trim()||!Number.isInteger(reps)||reps<=0||(['external','assisted'].includes(g.mode)&&(!d.load.trim()||!Number.isFinite(load)||load<0)))return {sets:[],error:'Compléter les séries commencées : exercice, répétitions ou durée, et charge/assistance si nécessaire.'};
  sets.push({exercise:g.exercise.trim(),muscle:g.muscle,mode:g.mode,variant:g.variant.trim()||undefined,note:g.note.trim()||undefined,reps:g.mode==='timed'?0:reps,weight:g.mode==='external'?load:0,assistance:g.mode==='assisted'?load:undefined,seconds:g.mode==='timed'?reps:undefined});
 }
 return {sets,error:''};
}
export function useStrengthDraft(title:string,existing?:StrengthSet[]){return useState<Draft[]>(()=>initial(title,existing));}
const modes:Record<LoadMode,string>={external:'Charge externe',assisted:'Assistance (kg)',bodyweight:'Poids du corps',timed:'Durée'};
export default function StrengthEntry({groups,setGroups,history,date}:{groups:Draft[];setGroups:React.Dispatch<React.SetStateAction<Draft[]>>;history:Activity[];date:string}){
 const update=(id:string,fn:(g:Draft)=>Draft)=>setGroups(old=>old.map(g=>g.id===id?fn(g):g));
 const result=collectStrength(groups);
 const volume=result.sets.reduce((n,s)=>n+strengthVolume(s),0);
 return <section className="hy-strength-entry"><h3>Exercices et séries</h3><p>Les séries sont facultatives. La durée réelle suffit pour enregistrer la séance. Seules les séries effectivement renseignées alimentent le volume et les statistiques par exercice.</p>
 {groups.map(g=>{const key=strengthExerciseKey({exercise:g.exercise,variant:g.variant,mode:g.mode,reps:0,weight:0});const previous=history.filter(a=>a.sport==='Force'&&a.date<date&&(a.strengthSets||[]).some(s=>strengthExerciseKey(s)===key)).sort((a,b)=>b.date.localeCompare(a.date))[0];const last=previous?.strengthSets?.filter(s=>strengthExerciseKey(s)===key);
 return <article className="hy-exercise-entry" key={g.id}><div className="hy-between"><strong>{g.exercise||'Nouvel exercice'}</strong><small>{g.muscle}</small></div>{g.target&&<small>Prévu : {g.target} par série · {g.sets.length} ligne(s)</small>}
 {last?.length&&<small>Dernière séance ({previous.date}) : {last.map(s=>g.mode==='timed'?(s.seconds||0)+' s':s.reps+' rép.'+(g.mode==='external'?' × '+s.weight+' kg':g.mode==='assisted'?' / '+(s.assistance??0)+' kg assistés':'')).join(' · ')}</small>}
 <details><summary>Exercice, muscle et variante</summary><div className="hy-fields"><label>Exercice<input value={g.exercise} onChange={e=>update(g.id,v=>({...v,exercise:e.target.value,muscle:inferMuscle(e.target.value)}))}/></label><label>Muscle principal<select value={g.muscle} onChange={e=>update(g.id,v=>({...v,muscle:e.target.value as Muscle}))}>{MUSCLES.map(m=><option key={m}>{m}</option>)}</select></label><label>Type de charge<select value={g.mode} onChange={e=>update(g.id,v=>({...v,mode:e.target.value as LoadMode,sets:v.sets.map(()=>blankSet())}))}>{Object.entries(modes).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label><label>Variante / convention de charge<input value={g.variant} onChange={e=>update(g.id,v=>({...v,variant:e.target.value}))}/></label><label>Note facultative<input value={g.note} onChange={e=>update(g.id,v=>({...v,note:e.target.value}))}/></label></div></details>
 {g.sets.map((s,i)=><div className="hy-set-row" key={i}><small>Série {i+1}</small><label>{g.mode==='timed'?'Secondes':'Rép.'}<input type="number" min="1" step="1" value={s.reps} placeholder="—" onChange={e=>update(g.id,v=>({...v,sets:v.sets.map((x,j)=>j===i?{...x,reps:e.target.value}:x)}))}/></label>{(g.mode==='external'||g.mode==='assisted')&&<label>{g.mode==='assisted'?'Aide (kg)':'Charge (kg)'}<input type="number" min="0" step="any" value={s.load} placeholder="—" onChange={e=>update(g.id,v=>({...v,sets:v.sets.map((x,j)=>j===i?{...x,load:e.target.value}:x)}))}/></label>}<button type="button" className="hy-link" aria-label={'Retirer série '+(i+1)} onClick={()=>update(g.id,v=>({...v,sets:v.sets.filter((_,j)=>j!==i)}))}>×</button></div>)}
 <div className="hy-actions"><button type="button" className="hy-button" onClick={()=>update(g.id,v=>({...v,sets:[...v.sets,blankSet()]}))}>+ Série</button><button type="button" className="hy-link" onClick={()=>setGroups(old=>old.filter(x=>x.id!==g.id))}>Retirer l’exercice</button></div></article>;})}
 <button type="button" className="hy-button" onClick={()=>setGroups(old=>[...old,make({exercise:'',muscle:'Autres',mode:'external',sets:1,target:''})])}>+ Ajouter un exercice</button><small>Volume de charge externe : {volume.toLocaleString('fr-FR',{maximumFractionDigits:1})} kg · {result.sets.length} séries complétées. L’assistance, le poids du corps et les durées sont suivis séparément.</small><small>Pour les haltères, utiliser la même convention de charge d’une séance à l’autre. En unilatéral, renseigner séparément les séries de chaque côté.</small></section>;
}
