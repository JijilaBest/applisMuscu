import { passport } from '../store/coach';
import type { Activity } from '../store/hybridData';
export default function AthletePassport({activities,year}:{activities:Activity[];year:string}){
 const badges=passport(activities,year);
 return <section className="hy-card"><h3>🏅 Mon passeport hybride · {year}</h3><p>{badges.filter(b=>b.value>=b.target).length}/{badges.length} étapes franchies</p><div className="hy-adventure-grid">{badges.map(b=><article key={b.title} className="hy-adventure-card"><span className="hy-adventure-emoji">{b.emoji}</span><b>{b.title}</b><small>{b.value>=b.target?'Débloqué ✓':b.value.toLocaleString('fr-FR',{maximumFractionDigits:2})+' / '+b.target.toLocaleString('fr-FR',{maximumFractionDigits:2})+' '+b.unit}</small><progress max={b.target} value={Math.min(b.target,b.value)}/></article>)}</div><small>Repères personnels, non des obligations ; les jours de repos ne retirent aucun point.</small></section>;
}
