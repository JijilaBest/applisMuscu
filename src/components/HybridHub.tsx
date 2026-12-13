import { useState } from 'react';
import type { FormEvent, ChangeEvent } from 'react';
import HybridPlanner, { monday, template } from './HybridPlanner';
import { SPORTS, emptyData, readData, parseData, localDate, goalProgress, monthly } from '../store/hybridData';
import type { Activity, Event, Goal, HybridData, Sport } from '../store/hybridData';
import type { WorkoutSession } from '../types';
import './HybridHub.css';

type Tab = 'Aujourd’hui'|'Planning'|'Objectifs'|'Journal'|'Bilan';
const tabs:Tab[]=['Aujourd’hui','Planning','Objectifs','Journal','Bilan'];
const months=['Jan.','Fév.','Mars','Avril','Mai','Juin','Juil.','Août','Sept.','Oct.','Nov.','Déc.'];
const colors:Record<Sport,string>={Course:'#15803d',Force:'#9333ea',Vélo:'#2563eb',Natation:'#0891b2'};
const round=(v:number)=>Math.round(v*10)/10;
const fmt=(v:number|null)=>v===null?'—':String(round(v));
const id=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const blank=(v:string)=>v.trim()===''?null:Number(v);
const valid=(v:number|null)=>v===null||(Number.isFinite(v)&&v>=0);
const duration=(m:number)=>Math.floor(m/60)+' h '+Math.round(m%60)+' min';
const directions={up:'Augmenter',down:'Diminuer'} as const;

function sessionGuide(sport:string,title:string){
  if(title.includes('Full body A')) return 'Tractions assistées 3 × 5–6 ; squat ou presse 2 × 8 ; développé haltères 2 × 8–10 ; soulevé roumain 2 × 8 ; rowing 2 × 10 ; mollets et gainage. Garde 2–3 répétitions en réserve.';
  if(title.includes('Full body B')) return 'Tractions assistées 3 × 6–8 ; hip thrust 2 × 10 ; développé militaire 2 × 8–10 ; fentes bulgares 2 × 8 par jambe ; tirage vertical 2 × 10 ; suspension et gainage. Réduis les jambes avant une sortie longue.';
  if(sport==='Course') return title.includes('Semi-marathon')?'Départ prudent, effort maîtrisé, alimentation et hydratation déjà testées. Aucun chrono imposé.':title.toLowerCase().includes('endurance')||title.toLowerCase().includes('facile')?'Cours à une allure permettant de parler en phrases complètes. Ralentis si nécessaire.':'Échauffement progressif, puis les blocs prévus par Kiprun et un retour au calme. N’ajoute pas de deuxième séance intense si tu récupères mal.';
  if(sport==='Vélo') return 'Commence et termine par 5 minutes faciles. Pédale à une résistance confortable, sans chercher un record.';
  if(sport==='Natation') return 'Travaille la respiration, la flottaison et la technique avec le maître-nageur. Pas de nage seule en eau libre.';
  return 'Repos, sommeil et alimentation suffisante ; mobilité douce si tu en as envie.';
}
function GoalEditor({goal,onSave,onDelete}:{goal:Goal;onSave:(g:Goal)=>void;onDelete:()=>void}){
  const [base,setBase]=useState(goal.baseline===null?'':String(goal.baseline));
  const [current,setCurrent]=useState(goal.current===null?'':String(goal.current));
  const [target,setTarget]=useState(String(goal.target));
  const [editing,setEditing]=useState(false);
  const p=goalProgress(goal);
  const milestone=goal.category==='Projet'&&goal.unit===''&&goal.target===1&&goal.direction==='up';
  const b=blank(base),c=blank(current),t=blank(target);
  return <article className="hy-card">
    <div className="hy-between"><small>{goal.category}</small><strong>{p===null?'À renseigner':p+' %'}</strong></div>
    <h3>{goal.title}</h3>
    <progress aria-label={'Avancement '+goal.title} max={100} value={p??0}/>
    {milestone?<label className="hy-check"><input type="checkbox" checked={goal.current===1} onChange={e=>onSave({...goal,current:e.target.checked?1:0})}/> Objectif réalisé</label>:<>
      <div className="hy-between hy-metrics"><span>Départ<br/><b>{fmt(goal.baseline)}</b></span><span>Actuel<br/><b>{fmt(goal.current)}</b></span><span>Cible<br/><b>{goal.target} {goal.unit}</b></span></div>
      <button className="hy-button" onClick={()=>setEditing(v=>!v)}>{editing?'Fermer':'Mettre à jour'}</button>
      {editing&&<form className="hy-fields" onSubmit={e=>{e.preventDefault();if(valid(b)&&valid(c)&&t!==null&&valid(t)&&t>0){onSave({...goal,baseline:b,current:c,target:t});setEditing(false);}}}>
        <label>Valeur de départ ({goal.unit})<input type="number" min="0" step="any" value={base} onChange={e=>setBase(e.target.value)}/></label>
        <label>Valeur actuelle ({goal.unit})<input type="number" min="0" step="any" value={current} onChange={e=>setCurrent(e.target.value)}/></label>
        <label>Cible ({goal.unit})<input type="number" min="0.001" step="any" required value={target} onChange={e=>setTarget(e.target.value)}/></label>
        <button className="hy-button hy-primary" type="submit">Enregistrer la mesure</button>
      </form>}
    </>}
    <button className="hy-link" onClick={onDelete}>Retirer cet objectif</button>
  </article>;
}
function AddGoal({onAdd}:{onAdd:(g:Goal)=>void}){
  const [title,setTitle]=useState(''),[category,setCategory]=useState<Goal['category']>('Force'),[unit,setUnit]=useState(''),[target,setTarget]=useState(''),[baseline,setBaseline]=useState(''),[direction,setDirection]=useState<Goal['direction']>('up');
  function submit(e:FormEvent){e.preventDefault();const t=blank(target),b=blank(baseline);if(!title.trim()||t===null||t<=0||!valid(t)||!valid(b))return;onAdd({id:id(),title:title.trim(),category,unit:unit.trim(),target:t,baseline:b,current:b,direction});setTitle('');setTarget('');setBaseline('');}
  return <details className="hy-card"><summary>+ Ajouter un objectif personnel</summary><form className="hy-fields" onSubmit={submit}>
    <label>Objectif<input required maxLength={100} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Ex. améliorer ma technique"/></label>
    <label>Discipline<select value={category} onChange={e=>setCategory(e.target.value as Goal['category'])}>{[...SPORTS,'Projet'].map(s=><option key={s}>{s}</option>)}</select></label>
    <label>Unité<input value={unit} maxLength={20} onChange={e=>setUnit(e.target.value)} placeholder="km, min, rép., kg…"/></label>
    <label>Départ (facultatif)<input type="number" min="0" step="any" value={baseline} onChange={e=>setBaseline(e.target.value)}/></label>
    <label>Cible<input required type="number" min="0.001" step="any" value={target} onChange={e=>setTarget(e.target.value)}/></label>
    <label>Évolution<select value={direction} onChange={e=>setDirection(e.target.value as Goal['direction'])}>{Object.entries(directions).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
    <button className="hy-button hy-primary">Créer l’objectif</button>
  </form></details>;
}
function ActivityForm({onAdd}:{onAdd:(a:Activity)=>void}){
  const [date,setDate]=useState(localDate()),[sport,setSport]=useState<Sport>('Course'),[minutes,setMinutes]=useState(''),[distance,setDistance]=useState(''),[effort,setEffort]=useState(''),[note,setNote]=useState('');
  function submit(e:FormEvent){e.preventDefault();const m=Number(minutes),d=blank(distance),r=blank(effort);if(!date||!Number.isFinite(m)||m<=0||!valid(d)||!valid(r)||(r!==null&&(r<1||r>10)))return;onAdd({id:id(),date,sport,minutes:m,distance:sport==='Force'||d===null?undefined:d,effort:r??undefined,note:note.trim()});setMinutes('');setDistance('');setEffort('');setNote('');}
  return <form className="hy-card hy-fields" onSubmit={submit}>
    <h3>Enregistrer une activité</h3>
    <label>Date<input type="date" required max={localDate()} value={date} onChange={e=>setDate(e.target.value)}/></label>
    <label>Sport<select value={sport} onChange={e=>{setSport(e.target.value as Sport);setDistance('');}}>{SPORTS.map(s=><option key={s}>{s}</option>)}</select></label>
    <label>Durée réelle (min)<input type="number" min="1" step="1" required value={minutes} onChange={e=>setMinutes(e.target.value)}/></label>
    {sport!=='Force'&&<label>Distance ({sport==='Natation'?'m':'km'})<input type="number" min="0" step="any" value={distance} onChange={e=>setDistance(e.target.value)}/></label>}
    <label>Effort ressenti (1 à 10, facultatif)<input type="number" min="1" max="10" value={effort} onChange={e=>setEffort(e.target.value)}/></label>
    <label>Notes<textarea rows={2} maxLength={1000} value={note} onChange={e=>setNote(e.target.value)} placeholder="Sensations, technique, séance adaptée…"/></label>
    <button className="hy-button hy-primary" type="submit">Ajouter au journal</button>
    <small>Les séances de musculation enregistrées dans le journal d’origine sont déjà comptabilisées au bilan : évite de les saisir deux fois.</small>
  </form>;
}
function EventEditor({event,onSave,onRemove}:{event:Event;onSave:(e:Event)=>void;onRemove:()=>void}){
  return <article className="hy-card hy-fields"><h3>{event.title}</h3><label>Date (facultative)<input type="date" value={event.date} onChange={e=>onSave({...event,date:e.target.value,month:e.target.value?e.target.value.slice(0,7):event.month})}/></label>
    <small>{event.date||event.month+' · date à confirmer'}</small><label className="hy-check"><input type="checkbox" checked={event.done} onChange={e=>onSave({...event,done:e.target.checked})}/> Terminée</label><button className="hy-link" onClick={onRemove}>Retirer</button></article>;
}
function AddEvent({onAdd}:{onAdd:(e:Event)=>void}){
  const [title,setTitle]=useState(''),[month,setMonth]=useState('2027-05');
  return <form className="hy-card hy-fields" onSubmit={e=>{e.preventDefault();if(title.trim()&&month){onAdd({id:id(),title:title.trim(),month,date:'',done:false});setTitle('');}}}>
    <h3>Ajouter une compétition</h3><label>Nom<input required maxLength={100} value={title} onChange={e=>setTitle(e.target.value)}/></label><label>Mois<input type="month" required value={month} onChange={e=>setMonth(e.target.value)}/></label><button className="hy-button">Ajouter</button>
  </form>;
}
export default function HybridHub({userId,history=[]}:{userId:string;history?:WorkoutSession[]}){
  const key='hybrid-data-v1:'+userId;
  const [initial]=useState(()=>{try{return {data:readData(key),error:''};}catch{return {data:emptyData(),error:'Lecture impossible. Une sauvegarde peut être restaurée ; vérifie le stockage avant de modifier.'};}});
  const [data,setData]=useState(initial.data),[notice,setNotice]=useState(initial.error);
  const [tab,setTab]=useState<Tab>('Aujourd’hui'),[year,setYear]=useState('2027'),[energy,setEnergy]=useState('normal');
  function save(next:HybridData){try{localStorage.setItem(key,JSON.stringify(next));setData(next);setNotice('Enregistré sur cet appareil.');}catch{setNotice('Échec de sauvegarde : les modifications ne sont pas enregistrées.');}}
  function changeGoal(g:Goal){const old=data.goals.find(x=>x.id===g.id);const changed=g.current!==null&&old?.current!==g.current;save({...data,goals:data.goals.map(x=>x.id===g.id?g:x),measurements:changed?[...data.measurements,{date:localDate(),goalId:g.id,value:g.current!}]:data.measurements});}
  function addActivity(a:Activity){save({...data,activities:[...data.activities,a]});}
  function download(){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='hybrid-backup-'+localDate()+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  async function restore(e:ChangeEvent<HTMLInputElement>){const file=e.target.files?.[0];e.target.value='';if(!file)return;try{if(file.size>20_000_000)throw new Error('Fichier trop volumineux.');const next=parseData(JSON.parse(await file.text()));if(window.confirm('Remplacer le journal hybride, les objectifs et les compétitions de ce profil par cette sauvegarde ? Le journal de musculation reste intact.'))save(next);}catch(err){setNotice(err instanceof Error?err.message:'Import impossible.');}}
  const today=new Date(),date=localDate(today),day=(today.getDay()+6)%7,planned=template(monday(today)).filter(s=>s.day===day);
  const complete=data.goals.filter(g=>goalProgress(g)===100).length;
  const events=[...data.events].sort((a,b)=>(a.date||a.month+'-31').localeCompare(b.date||b.month+'-31'));
  const next=events.find(e=>!e.done&&(e.date?e.date>=date:e.month>=date.slice(0,7)));
  const existing:Activity[]=history.filter(h=>Number.isFinite(h.durationMinutes)&&h.durationMinutes>0).map(h=>({id:'gym-'+h.id,date:h.date.slice(0,10),sport:'Force',minutes:h.durationMinutes,note:h.name}));
  const combined={...data,activities:[...data.activities,...existing]};
  const totals=monthly(combined,year),max=Math.max(1,...totals.map(m=>m.minutes));
  const yearRows=combined.activities.filter(a=>a.date.startsWith(year+'-'));
  const sum=totals.reduce((n,m)=>n+m.minutes,0);
  const runKm=round(yearRows.filter(a=>a.sport==='Course').reduce((n,a)=>n+(a.distance||0),0));
  const bikeKm=round(yearRows.filter(a=>a.sport==='Vélo').reduce((n,a)=>n+(a.distance||0),0));
  const swimM=round(yearRows.filter(a=>a.sport==='Natation').reduce((n,a)=>n+(a.distance||0),0));
  return <div className="hy-hub">
    <header className="hy-hero"><small>MON PROJET SPORTIF</small><h2>Hybrid Athlete</h2><p>Force • Endurance • Technique • Récupération</p><div className="hy-between"><span>{complete}/{data.goals.length} objectifs réalisés</span><strong>{data.goals.length?Math.round(complete/data.goals.length*100):0}%</strong></div><progress max={Math.max(1,data.goals.length)} value={complete} aria-label="Objectifs réalisés"/></header>
    <div className="hy-tabs" aria-label="Navigation hybride">{tabs.map(t=><button key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</div>
    {notice&&<p role="status" className="hy-notice">{notice}</p>}
    {tab==='Aujourd’hui'&&<>
      <section className="hy-card"><small>{today.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})}</small><h3>Ta séance du jour</h3>{planned.length?planned.map(s=><div key={s.id} className="hy-today"><b>{s.title}</b><span>{s.sport==='Repos'?'Repos':s.minutes+' min indicatives'}</span><small style={{width:'100%'}}>{sessionGuide(s.sport,s.title)}</small></div>):<p>Aucune séance prévue.</p>}
        <label className="hy-field">Comment te sens-tu ?<select value={energy} onChange={e=>setEnergy(e.target.value)}><option value="normal">En forme</option><option value="tired">Fatiguée / courbatures</option><option value="unwell">Malade ou symptômes inhabituels</option></select></label>
        <p className="hy-guide">{energy==='unwell'?'Arrête ou reporte la séance. Si symptômes inhabituels, demande un avis médical ; urgence si douleur thoracique, malaise ou essoufflement sévère.':energy==='tired'?'Choisis un effort facile, réduis la durée ou prends du repos. Ne rattrape pas les séances manquées.':'Respecte le contenu prévu, échauffe-toi et garde un effort contrôlé. Le programme reste adaptable.'}</p>
        <div className="hy-actions"><button className="hy-button hy-primary" onClick={()=>setTab('Planning')}>Voir ma semaine</button><button className="hy-button" onClick={()=>setTab('Journal')}>Saisir une séance</button></div></section>
      <section className="hy-card"><small>PROCHAINE COMPÉTITION</small><h3>{next?.title||'À programmer'}</h3><p>{next?.date||next?.month||'Ajoute tes échéances dans le planning.'}</p><button className="hy-button" onClick={()=>setTab('Planning')}>Gérer mes compétitions</button></section>
      <section className="hy-card"><h3>Mes priorités</h3>{data.goals.filter(g=>goalProgress(g)!==100).slice(0,3).map(g=><div key={g.id} className="hy-today"><b>{g.title}</b><span>{goalProgress(g)===null?'À renseigner':goalProgress(g)+' %'}</span></div>)}<button className="hy-button" onClick={()=>setTab('Objectifs')}>Tous mes objectifs</button></section>
    </>}
    {tab==='Planning'&&<><HybridPlanner userId={userId}/><h3>Mes compétitions</h3>{events.map(e=><EventEditor key={e.id} event={e} onSave={v=>save({...data,events:data.events.map(x=>x.id===v.id?v:x)})} onRemove={()=>{if(window.confirm('Retirer cette compétition ?'))save({...data,events:data.events.filter(x=>x.id!==e.id)});}}/>)}<AddEvent onAdd={e=>save({...data,events:[...data.events,e]})}/><small>Les dates ajoutées sont des repères personnels ; elles ne recalculent pas automatiquement le plan.</small></>}
    {tab==='Objectifs'&&<><section className="hy-card"><h3>Objectifs et challenges</h3><p>Les jauges numériques mesurent la progression entre le point de départ et la cible. Un objectif atteint compte pour 100 %. Renseigne tes mesures réelles ; aucun résultat n’est estimé automatiquement.</p></section>{data.goals.map(g=><GoalEditor key={g.id} goal={g} onSave={changeGoal} onDelete={()=>{if(window.confirm('Retirer cet objectif ?'))save({...data,goals:data.goals.filter(x=>x.id!==g.id)});}}/>)}<AddGoal onAdd={g=>save({...data,goals:[...data.goals,g]})}/></>}
    {tab==='Journal'&&<><ActivityForm onAdd={addActivity}/><h3>Historique multisport</h3>{[...data.activities].sort((a,b)=>b.date.localeCompare(a.date)).map(a=><article key={a.id} className="hy-card" style={{borderLeft:'4px solid '+colors[a.sport]}}><div className="hy-between"><b>{a.sport}</b><small>{a.date}</small></div><p>{a.minutes} min{a.distance!==undefined?' · '+a.distance+' '+(a.sport==='Natation'?'m':'km'):''}{a.effort?' · Effort '+a.effort+'/10':''}</p>{a.note&&<p>{a.note}</p>}<button className="hy-link" onClick={()=>{if(window.confirm('Supprimer cette activité ?'))save({...data,activities:data.activities.filter(x=>x.id!==a.id)});}}>Supprimer</button></article>)}{!data.activities.length&&<p>Aucune activité multisport enregistrée.</p>}</>}
    {tab==='Bilan'&&<>
      <section className="hy-card"><label className="hy-field">Année du bilan<select value={year} onChange={e=>setYear(e.target.value)}>{Array.from(new Set(['2026','2027',String(today.getFullYear()),...combined.activities.map(a=>a.date.slice(0,4))])).sort().map(y=><option key={y}>{y}</option>)}</select></label><div className="hy-stats"><div><small>Séances</small><b>{yearRows.length}</b></div><div><small>Temps total</small><b>{duration(sum)}</b></div><div><small>Course</small><b>{runKm} km</b></div><div><small>Vélo</small><b>{bikeKm} km</b></div><div><small>Natation</small><b>{swimM} m</b></div><div><small>Force</small><b>{yearRows.filter(a=>a.sport==='Force').length} séances</b></div></div></section>
      <section className="hy-card"><h3>Volume mensuel (durées réelles)</h3><div className="hy-legend">{SPORTS.map(s=><span key={s}><i style={{background:colors[s]}}/>{s}</span>)}</div>{totals.map(m=><div key={m.month} className="hy-chartrow"><span>{months[m.month-1]}</span><div className="hy-bar">{m.sports.map(s=><i key={s.sport} title={s.sport+': '+s.minutes+' min'} style={{width:s.minutes/max*100+'%',background:colors[s.sport]}}/>)}</div><small>{round(m.minutes/60)} h</small></div>)}<small>Comprend le journal multisport et le journal de musculation d’origine. Les séances cochées dans le planning ne sont pas des durées réelles.</small></section>
      <section className="hy-card"><h3>Progression des objectifs</h3>{data.goals.map(g=>{const ms=data.measurements.filter(m=>m.goalId===g.id&&m.date.startsWith(year+'-')).slice().sort((a,b)=>a.date.localeCompare(b.date));return <div key={g.id} className="hy-trend"><b>{g.title}</b><div>{fmt(g.baseline)} → {fmt(g.current)} {g.unit}</div><progress value={goalProgress(g)??0} max={100}/>{ms.length>0&&<details><summary>{ms.length} mesure(s) en {year}</summary>{ms.map((m,i)=><div key={m.date+i}>{m.date} : {m.value} {g.unit}</div>)}</details>}</div>;})}</section>
    </>}
    <section className="hy-card hy-fields"><h3>Sauvegarde privée</h3><p>Le journal hybride et les objectifs sont conservés dans le navigateur, par profil. Télécharge régulièrement une sauvegarde ; une suppression des données du navigateur peut les effacer. Le PIN d’origine n’est pas un chiffrement.</p><button className="hy-button" onClick={download}>Exporter mes données JSON</button><label>Importer une sauvegarde ou un profil initial<input type="file" accept=".json,application/json" onChange={restore}/></label><small>Les données du journal de musculation d’origine restent dans Supabase et ne sont pas incluses dans cet export. Les coches du planning sont conservées séparément dans le navigateur.</small></section>
  </div>;
}
