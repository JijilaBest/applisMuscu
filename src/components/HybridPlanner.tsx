import { useState } from 'react';
import { Bike, CalendarDays, ChevronLeft, ChevronRight, Dumbbell, Footprints, Waves, Coffee } from 'lucide-react';

type Sport = 'Force' | 'Course' | 'Vélo' | 'Natation' | 'Repos';
type Session = { id: string; day: number; sport: Sport; title: string; minutes: number };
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
  { id: 'r2', day: 3, sport: 'Course', title: 'Séance qualitative selon le plan', minutes: 50 },
  { id: 'b', day: 4, sport: 'Force', title: 'Full body B', minutes: 45 },
  { id: 'rest', day: 5, sport: 'Repos', title: 'Récupération', minutes: 0 },
  { id: 'r3', day: 6, sport: 'Course', title: 'Sortie longue selon le plan', minutes: 60 },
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
function monday(date: Date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  return d;
}
function addDays(date: Date, count: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + count);
  return d;
}
function dateKey(d: Date) {
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}
function template(week: Date): Session[] {
  const month = addDays(week, 3).getMonth();
  if (month >= 5 && month <= 7) return tri;
  if (month >= 2 && month <= 4) return [...base.filter(s => s.id !== 'b1'), swim, { ...base[2], day: 4, minutes: 25 }].sort((a,b) => a.day - b.day);
  if (month >= 8 && month <= 11) return base;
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
            {s.minutes > 0 && <small>{s.minutes} min indicatives</small>}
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
