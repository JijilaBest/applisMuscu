import { useState } from 'react';
import { Bike, CalendarDays, ChevronLeft, ChevronRight, Dumbbell, Footprints, Waves, Coffee } from 'lucide-react';

type Sport = 'Force' | 'Course' | 'Vélo' | 'Natation' | 'Repos';
export type Session = { id: string; day: number; sport: Sport; title: string; minutes: number; distanceKm?: number; source?: string };
type Status = 'done' | 'skipped';
type WeekLog = Record<string, Status>;
const days = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const sports = {
  Force: { icon: Dumbbell, color: '#A855F7' },
  Course: { icon: Footprints, color: '#15803D' },
  Vélo: { icon: Bike, color: '#2563EB' },
  Natation: { icon: Waves, color: '#0891B2' },
  Repos: { icon: Coffee, color: '#64748B' },
};
const base: Session[] = [
  { id: 'a', day: 0, sport: 'Force', title: 'Full body A', minutes: 45 },
  { id: 'r1', day: 1, sport: 'Course', title: 'Endurance fondamentale', minutes: 45 },
  { id: 'b1', day: 2, sport: 'Vélo', title: 'Endurance douce', minutes: 30 },
  { id: 'r2', day: 3, sport: 'Course', title: 'Séance qualitative · plan à compléter', minutes: 50 },
  { id: 'b', day: 4, sport: 'Force', title: 'Full body B', minutes: 45 },
  { id: 'rest', day: 5, sport: 'Repos', title: 'Récupération', minutes: 0 },
  { id: 'r3', day: 6, sport: 'Course', title: 'Sortie longue · plan à compléter', minutes: 60 },
];
const swim: Session = { id: 's1', day: 2, sport: 'Natation', title: 'Cours de natation', minutes: 45 };
const tri: Session[] = [
  { ...base[0], minutes: 40 },
  { id: 's1', day: 1, sport: 'Natation', title: 'Technique et endurance', minutes: 45 },
  { ...base[2], minutes: 60 },
  { ...base[3], title: 'Course selon la préparation', minutes: 45 },
  { ...base[4], minutes: 30 },
  { id: 's2', day: 4, sport: 'Natation', title: 'Technique ou endurance', minutes: 40 },
  base[5],
  { id: 'b2', day: 6, sport: 'Vélo', title: 'Sortie longue', minutes: 75 },
  { id: 'brick', day: 6, sport: 'Course', title: 'Transition vélo-course', minutes: 15 },
];
export function monday(date: Date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  return d;
}
export function addDays(date: Date, count: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + count);
  return d;
}
export function dateKey(d: Date) {
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}
const winterDistances: Record<string, number[]> = {
 '2026-12-14':[6.15,7.11,8], '2026-12-21':[6.83,7.51,9], '2026-12-28':[6.15,7.41,10],
 '2027-01-04':[6.38,7.16,11], '2027-01-11':[6.83,7.81,9], '2027-01-18':[6.47,8.16,13],
 '2027-01-25':[8.2,10.38,14], '2027-02-01':[7.51,8.38,11], '2027-02-08':[12.74,7.83,15],
 '2027-02-15':[4.86,12.74,16], '2027-02-22':[11,8.21,7.51]
};
const winterPlan: Record<string, [string,number,string,number,string,number]> = {
  '2026-12-14':['45 min endurance',45,'5 × 300 m (récup. 1 min)',52,'8 km endurance',59],
  '2026-12-21':['50 min endurance',50,'2 500 m allure spécifique',54,'9 km endurance',66],
  '2026-12-28':['45 min endurance',45,'4 × 400 m (récup. 200 m)',55,'10 km endurance',73],
  '2027-01-04':['8 × 30/30',48,'2 000 m allure spécifique',51,'11 km endurance',81],
  '2027-01-11':['50 min endurance',50,'4 × 500 m (récup. 200 m)',57,'9 km endurance',66],
  '2027-01-18':['Test VMA si approprié',46,'3 000 m allure course',56,'13 km endurance',95],
  '2027-01-25':['1 h endurance',60,'2 × 2 500 m allure spécifique',69,'14 km endurance',103],
  '2027-02-01':['55 min endurance',55,'4 000 m tempo',56,'11 km endurance',81],
  '2027-02-08':['3 × 2 500 m allure spécifique',81,'2 × (6 × 200 m)',55,'15 km endurance',111],
  '2027-02-15':['40 min footing + renforcement',40,'3 × 2 500 m allure spécifique',81,'16 km endurance',118],
  '2027-02-22':['11 km endurance',81,'4 × 600 m (récup. 200 m)',59,'2 500 m allure spécifique',53],
};
export function template(week: Date): Session[] {
  const key=dateKey(week);
  const plan=winterPlan[key];
  if(plan) return base.map(s=>s.id==='r1'?{...s,title:plan[0],minutes:plan[1],distanceKm:winterDistances[key][0],source:'Kiprun · jour adapté'}:s.id==='r2'?{...s,title:plan[2],minutes:plan[3],distanceKm:winterDistances[key][1],source:'Kiprun · jour adapté'}:s.id==='r3'?{...s,title:plan[4],minutes:plan[5],distanceKm:winterDistances[key][2],source:'Kiprun · jour adapté'}:s.sport==='Force'?{...s,minutes:40}:s);
  if(key==='2027-03-01') return [
    {...base[0],title:'Full body léger, sans fatigue des jambes',minutes:30},
    {...base[1],title:'7 km endurance facile',minutes:51,distanceKm:7,source:'Kiprun'},
    {...base[2],title:'Vélo très doux ou repos',minutes:20},
    {...base[3],title:'Footing facile, quelques accélérations si bien tolérées',minutes:30,source:'Affûtage adapté (hors Kiprun)'},
    {...base[5],id:'restfri',day:4},base[5],
    {...base[6],title:'Semi-marathon découverte · sans objectif de chrono',minutes:135,distanceKm:21.0975,source:'Compétition · durée indicative, pas de chrono cible'}
  ];
  if(key==='2027-03-08') return [
    {...base[5],id:'restmon',day:0},
    {...base[5],id:'resttue',day:1},
    {...swim,title:'Premier cours de natation, technique douce',minutes:30},
    {...base[1],day:3,title:'Footing très facile ou repos selon récupération',minutes:25},
    {...base[4],title:'Full body léger si récupération suffisante',minutes:30},
    base[5],{...base[6],title:'Reprise facile, ou repos',minutes:35}
  ];
  const month = addDays(week, 3).getMonth();
  if (month >= 5 && month <= 7) return tri;
  if (month >= 2 && month <= 4) return [...base.filter(s => s.id !== 'b1'), swim, { ...base[2], day: 4, minutes: 25 }].sort((a,b) => a.day - b.day);
  if (month >= 8 && month <= 11) return [...base, {...swim,day:4,minutes:35}].sort((a,b)=>a.day-b.day);
  return base;
}
const fmt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
function readLog(key: string): WeekLog {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || '{}') as unknown;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    return Object.fromEntries(Object.entries(raw).filter(([, value]) => value === 'done' || value === 'skipped')) as WeekLog;
  } catch { return {}; }
}
function Week({ userId, start }: { userId: string; start: Date }) {
  const key = 'hybrid-week-v1:' + userId + ':' + dateKey(start);
  const [log, setLog] = useState<WeekLog>(() => readLog(key));
  const [warning, setWarning] = useState('');
  const sessions = template(start);
  const training = sessions.filter(s => s.sport !== 'Repos');
  const knownKm = sessions.filter(s=>s.sport==='Course').reduce((n,s)=>n+(s.distanceKm??0),0);
  const done = training.filter(s => log[s.id] === 'done').length;
  function change(id: string, value: Status) {
    const next = { ...log };
    if (next[id] === value) delete next[id]; else next[id] = value;
    setLog(next);
    try { localStorage.setItem(key, JSON.stringify(next)); setWarning(''); }
    catch { setWarning('Enregistrement local indisponible : les changements risquent de ne pas être conservés.'); }
  }
  return <div className="flex flex-col gap-4">
    <section className="glass-card" style={{padding: '1rem'}}>
      <h3>{done} / {training.length} séances prévues terminées</h3>
      <progress value={done} max={training.length} style={{width: '100%'}} />
      {knownKm>0 && <p>Distance de course renseignée : {knownKm.toLocaleString('fr-FR',{maximumFractionDigits:2})} km</p>}
      <p style={{fontSize: '.85rem', color: 'var(--text-muted)'}}>Durée indicative : {training.reduce((sum,s) => sum+s.minutes,0)} min. Ajuste selon ton plan de course et ta récupération.</p>
      {warning && <p role="alert">{warning}</p>}
    </section>
    {sessions.map(s => {
      const { icon: Icon, color } = sports[s.sport];
      return <article className="glass-card" key={s.id} style={{padding:'1rem', borderLeft: '4px solid '+color}}>
        <div className="flex items-center gap-3">
          <Icon color={color} size={24}/>
          <div style={{flex:1}}>
            <small style={{color:'var(--text-muted)'}}>{days[s.day]} {fmt.format(addDays(start,s.day))} · {s.sport}</small>
            <h4 style={{margin:'.25rem 0'}}>{s.title}</h4>
            {s.minutes > 0 && <small>{s.minutes} min indicatives{ s.distanceKm !== undefined ? ' · '+s.distanceKm.toLocaleString('fr-FR',{maximumFractionDigits:2})+' km' : ''}</small>}{s.source && <small style={{display:'block',color:'var(--text-muted)'}}>{s.source}</small>}
          </div>
        </div>
        {s.sport !== 'Repos' && <div className="flex gap-2" style={{marginTop:'.75rem',flexWrap:'wrap'}}>
          <button type="button" className="btn-primary" aria-pressed={log[s.id]==='done'} onClick={()=>change(s.id,'done')} style={{padding:'.5rem .75rem',opacity:log[s.id]==='done'?1:.7}}>{log[s.id]==='done'?'Terminée ✓':'Marquer terminée'}</button>
          <button type="button" aria-pressed={log[s.id]==='skipped'} onClick={()=>change(s.id,'skipped')} style={{padding:'.5rem .75rem',border:'1px solid var(--border-glass)',borderRadius:8}}>{log[s.id]==='skipped'?'Allégée / reportée ✓':'Allégée / reportée'}</button>
        </div>}
      </article>;
    })}
    <small style={{color:'var(--text-muted)'}}>Suivi enregistré uniquement sur cet appareil, par profil et par semaine. Il ne modifie pas le journal de musculation existant.</small>
  </div>;
}
export default function HybridPlanner({ userId }: { userId: string }) {
  const [start, setStart] = useState(() => monday(new Date()));
  return <div className="flex flex-col gap-4">
    <h2 className="text-gradient">Hybrid Athlete</h2>
    <p>Ton organisation multisport : force, course, vélo, natation et repos.</p>
    <div className="glass-card flex items-center justify-between" style={{padding:'.75rem',gap:'.5rem'}}>
      <button type="button" aria-label="Semaine précédente" onClick={()=>setStart(d=>addDays(d,-7))}><ChevronLeft/></button>
      <div style={{textAlign:'center'}}><CalendarDays size={18}/><strong style={{display:'block'}}>{fmt.format(start)} – {fmt.format(addDays(start,6))} {addDays(start,6).getFullYear()}</strong><button type="button" onClick={()=>setStart(monday(new Date()))}>Cette semaine</button></div>
      <button type="button" aria-label="Semaine suivante" onClick={()=>setStart(d=>addDays(d,7))}><ChevronRight/></button>
    </div>
    <Week key={userId+':'+dateKey(start)} userId={userId} start={start}/>
    <section className="glass-card" style={{padding:'1rem'}}>
      <h3>Feuille de route annuelle</h3>
      <p><strong>Janvier – février :</strong> endurance et force.</p>
      <p><strong>Mars – mai :</strong> préparation course et apprentissage natation.</p>
      <p><strong>Juin – août :</strong> préparation triathlon et transitions.</p>
      <p><strong>Septembre – décembre :</strong> récupération puis consolidation multisport.</p>
      <small>Modèle de semaine, non individualisé : les courses, l’affûtage et les semaines allégées nécessitent une adaptation.</small>
    </section>
  </div>;
}
