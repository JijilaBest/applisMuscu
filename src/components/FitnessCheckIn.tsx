import { useState } from 'react';
import { FITNESS_STATES } from '../store/hybridData';
import type { FitnessCheck, FitnessState } from '../store/hybridData';

const labels:Record<FitnessState,string>={excellent:'Excellente forme',good:'Bonne forme',normal:'Forme habituelle',tired:'Fatigue légère',very_tired:'Fatigue importante',sore:'Courbatures',unwell:'Maladie ou symptômes inhabituels',injury:'Douleur ou blessure'};
const fields=[['sleepQuality','Qualité du sommeil','Très mauvaise','Très bonne'],['energy','Énergie','Très faible','Très élevée'],['soreness','Courbatures','Aucune','Importantes'],['stress','Stress','Faible','Élevé'],['motivation','Motivation','Faible','Élevée']] as const;
const display=(s:FitnessState)=>labels[s];
export default function FitnessCheckIn({date,entries,onSave}:{date:string;entries:FitnessCheck[];onSave:(entry:FitnessCheck)=>boolean}){
 const saved=entries.find(x=>x.date===date);
 const [draft,setDraft]=useState<Partial<FitnessCheck>>(()=>saved??{date});
 const [message,setMessage]=useState('');
 const [expanded,setExpanded]=useState(false);
 const set=(key:keyof FitnessCheck,value:string|number|undefined)=>{setDraft(old=>({...old,[key]:value}));setMessage('');};
 const numeric=(key:keyof FitnessCheck,value:string)=>set(key,value===''?undefined:Number(value));
 const recent=entries.filter(x=>x.date<=date).slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,7);
 const advice=draft.state==='unwell'||draft.state==='injury'?'Reporter l’entraînement si des symptômes ou une douleur inhabituelle sont présents ; demander un avis médical si nécessaire. En cas de douleur thoracique, malaise ou essoufflement sévère, contacter les urgences.':draft.state==='very_tired'||draft.state==='tired'||draft.state==='sore'?'Adapter la séance selon les sensations : effort facile, durée réduite ou repos.':draft.state?'Respecter le programme en restant à l’écoute des sensations.':null;
 return <section className="hy-fitness" aria-label="État de forme">
  <button type="button" className="hy-fitness-toggle" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}><span><strong>État de forme</strong><small>{saved?display(saved.state):'Bilan du jour à renseigner'}</small></span><span aria-hidden="true">{expanded?'−':'+'}</span></button>
  {expanded&&<div className="hy-fields">
   <label>État général<select value={draft.state??''} onChange={e=>set('state',e.target.value||undefined)}><option value="">Sélectionner</option>{FITNESS_STATES.map(s=><option key={s} value={s}>{display(s)}</option>)}</select></label>
   <div className="hy-fitness-grid"><label>Sommeil (heures)<input type="number" min="0" max="24" step="0.5" placeholder="Facultatif" value={draft.sleepHours??''} onChange={e=>numeric('sleepHours',e.target.value)}/></label><label>FC au repos (bpm)<input type="number" min="1" max="300" step="1" placeholder="Facultatif" value={draft.restingHeartRate??''} onChange={e=>numeric('restingHeartRate',e.target.value)}/></label></div>
   {fields.map(([key,label,low,high])=><label key={key}>{label}<select value={draft[key]??''} onChange={e=>numeric(key,e.target.value)}><option value="">Non renseigné</option>{[1,2,3,4,5].map(v=><option key={v} value={v}>{v}/5{v===1?' · '+low:v===5?' · '+high:''}</option>)}</select></label>)}
   <label>Note personnelle (facultatif)<textarea rows={2} maxLength={500} value={draft.note??''} onChange={e=>set('note',e.target.value)}/></label>
   {advice&&<p className="hy-guide">{advice}</p>}
   <small>Indicateurs déclaratifs et facultatifs. Ils ne constituent pas une mesure médicale ni une validation de l’aptitude à l’effort.</small>
   <button type="button" className="hy-button hy-primary" disabled={!draft.state} onClick={()=>{if(!draft.state)return;if(draft.sleepHours!==undefined&&(!Number.isFinite(draft.sleepHours)||draft.sleepHours<0||draft.sleepHours>24)||draft.restingHeartRate!==undefined&&(!Number.isFinite(draft.restingHeartRate)||draft.restingHeartRate<=0||draft.restingHeartRate>300)){setMessage('Vérifier les mesures saisies.');return;}const ok=onSave({...draft,date,state:draft.state});setMessage(ok?'Bilan enregistré.':'Bilan non enregistré.');if(ok)setExpanded(false);}}>Enregistrer mon état de forme</button>
  </div>}
  {message&&<small role="status">{message}</small>}
  {recent.length>0&&<details><summary>Derniers bilans ({recent.length})</summary>{recent.map(e=><div className="hy-fitness-history" key={e.date}><b>{e.date} · {display(e.state)}</b><small>{[e.sleepHours!==undefined?e.sleepHours+' h de sommeil':null,e.sleepQuality!==undefined?'Sommeil '+e.sleepQuality+'/5':null,e.energy!==undefined?'Énergie '+e.energy+'/5':null,e.soreness!==undefined?'Courbatures '+e.soreness+'/5':null,e.stress!==undefined?'Stress '+e.stress+'/5':null,e.motivation!==undefined?'Motivation '+e.motivation+'/5':null,e.restingHeartRate!==undefined?e.restingHeartRate+' bpm au repos':null].filter(Boolean).join(' · ')||'Aucune mesure complémentaire'}</small>{e.note&&<small>{e.note}</small>}</div>)}</details>}
 </section>;
}
