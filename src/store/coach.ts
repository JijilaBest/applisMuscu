import type { Activity,AthleteProfile,FitnessCheck,HybridData,PlanRecords,Sport } from './hybridData.ts';
export type CoachSession={id:string;day:number;sport:Sport|'Repos';title:string;minutes:number;distanceKm?:number;source?:string;advice?:string};
export function profileFor(week:string,profiles:AthleteProfile[]=[]){return profiles.filter(p=>p.from<=week).sort((a,b)=>b.from.localeCompare(a.from))[0];}
const titles:Record<Sport,string>={Course:'Endurance facile',Vélo:'Endurance vélo',Natation:'Technique et aisance aquatique',Force:'Renforcement global'};
export function personalSessions(p:AthleteProfile,week:string):CoachSession[]{
 const days=p.days.slice().sort((a,b)=>a-b),available=[p.priority,...p.sports.filter(s=>s!==p.priority)];
 const cycle=Math.max(0,Math.floor((Date.parse(week+'T12:00:00Z')-Date.parse(p.from+'T12:00:00Z'))/604800000));
 // Rotate secondary disciplines when there are fewer days than disciplines.
 const secondary=available.slice(1),order=secondary.length?[p.priority,...secondary.map((_,i)=>secondary[(i+cycle)%secondary.length])]:available;
 return Array.from({length:7},(_,day)=>{
  const idx=days.indexOf(day);
  if(idx<0)return {id:'personal-'+day,day,sport:'Repos',title:'Récupération',minutes:0};
  const sport=order[idx%order.length],limit=p.levels[sport]==='beginner'?(sport==='Course'?25:30):45;
  // Consolidation every fourth week; no automatic escalation.
  const minutes=Math.max(15,Math.min(p.minutes,limit)-(cycle%4===3?5:0));
  return {id:'personal-'+day,day,sport,title:titles[sport],minutes,source:'Programme personnel · effort facile'};
 });
}
export type LinkCandidate={id:string;key:string;adapted:boolean};
export function suggestLink(activities:Activity[],records:PlanRecords,s:CoachSession,key:string,date:string,all:CoachSession[]):LinkCandidate|null{
 if(s.sport==='Repos'||records[key]?.status==='missed'||activities.some(a=>a.planKey===key)||all.filter(x=>x.sport===s.sport&&x.day===s.day).length!==1)return null;
 const candidates=activities.filter(a=>a.id.startsWith('apple-health:')&&!a.planKey&&!a.ignorePlanLink&&a.date===date&&a.sport===s.sport);
 if(candidates.length!==1)return null;
 const a=candidates[0];return {id:a.id,key,adapted:Math.abs(a.minutes-s.minutes)>Math.max(5,s.minutes*.2)};
}
export function attachActivity(data:HybridData,c:LinkCandidate):HybridData{
 if(data.activities.some(a=>a.planKey===c.key)||!data.activities.some(a=>a.id===c.id&&!a.planKey))return data;
 return {...data,activities:data.activities.map(a=>a.id===c.id?{...a,planKey:c.key,adapted:c.adapted}:a),plan:{...data.plan,[c.key]:{...data.plan?.[c.key],status:c.adapted?'adapted':'done'}}};
}
export function canAutoLink(a:Activity,s:CoachSession,c:LinkCandidate,records:PlanRecords){
 if(c.adapted||records[c.key]?.status==='adapted'||records[c.key]?.edit)return false;
 if(s.distanceKm!==undefined){
  const expected=s.sport==='Natation'?s.distanceKm*1000:s.distanceKm;
  if(a.distance===undefined||Math.abs(a.distance-expected)>Math.max(.05,expected*.15))return false;
 }
 return true;
}
export function detachActivity(data:HybridData,id:string):HybridData{
 const a=data.activities.find(x=>x.id===id);if(!a?.planKey)return data;
 const key=a.planKey,plan={...data.plan};
 if(!data.activities.some(x=>x.id!==id&&x.planKey===key))plan[key]={...plan[key],status:undefined};
 return {...data,plan,activities:data.activities.map(x=>x.id===id?{...x,planKey:undefined,adapted:undefined,ignorePlanLink:true}:x)};
}
export function sessionSteps(s:CoachSession){
 if(s.sport==='Repos'||s.minutes<=0)return [];
 if(s.sport==='Course'&&/semi-marathon|compétition|test vma/i.test(s.title))return [{title:'Épreuve ou test prévu',minutes:s.minutes,text:'Durée indicative, consignes du plan et de l’organisateur. Aucun chrono supplémentaire imposé.'}];
 const warm=Math.min(10,Math.floor(s.minutes/4)),cool=Math.min(5,Math.floor(s.minutes/5)),main=s.minutes-warm-cool;
 const text=s.sport==='Course'?/endurance|footing|facile/i.test(s.title)?'Courir à une intensité conversationnelle.':'Suivre les blocs exacts de la séance prévue, récupérations comprises. Les durées de blocs restent indicatives si le plan n’en précise pas le détail.':s.sport==='Vélo'?'Pédaler facilement, sans cible de vitesse.':s.sport==='Natation'?'Travailler la technique et la respiration avec le maître-nageur. Faire des pauses si nécessaire.':'Exécuter les exercices du plan avec une technique propre et des charges maîtrisées.';
 return [{title:'Mise en route',minutes:warm,text:s.sport==='Natation'?'Entrer progressivement dans l’effort en bassin surveillé.':'Commencer progressivement.'},{title:'Corps de séance',minutes:main,text},{title:'Retour au calme',minutes:cool,text:'Réduire progressivement l’intensité.'}];
}
export function recovery(check?:FitnessCheck){
 if(!check)return 'unknown';
 if(check.state==='unwell'||check.state==='injury')return 'stop';
 if(check.state==='very_tired'||check.state==='tired'||check.state==='sore'||(check.energy!==undefined&&check.energy<=2)||(check.sleepHours!==undefined&&check.sleepHours<6))return 'easy';
 return 'normal';
}
export function coachAnswer(s:CoachSession,topic:'how'|'why'|'intensity'|'alternative'|'equipment',check?:FitnessCheck,advice=''){
 const r=recovery(check);
 if(r==='stop')return 'Reporter la séance si douleur ou symptômes inhabituels. Demander un avis médical si nécessaire ; douleur thoracique, malaise ou essoufflement sévère : contacter les urgences.';
 if(s.sport==='Repos')return 'Journée de récupération : sommeil, alimentation suffisante, mobilité douce si agréable. Aucun entraînement à rattraper.';
 if(topic==='alternative'||r==='easy')return 'Choisir le repos ou une version facile et plus courte, selon les sensations. Ne pas compenser une séance manquée par un double entraînement.';
 if(topic==='how')return advice||'Commencer progressivement, réaliser la séance prévue sans forcer, puis revenir au calme.';
 if(topic==='why')return ({Course:'Construire l’endurance et la régularité en course.',Vélo:'Développer l’endurance sur le vélo et l’aisance de pédalage.',Natation:'Améliorer la respiration et la technique avant la distance.',Force:'Renforcer les muscles et améliorer la maîtrise des mouvements.'})[s.sport];
 if(topic==='intensity')return 'Respecter les consignes du plan. En endurance, pouvoir parler en phrases ; ne pas accélérer pour battre un ami. Arrêter en cas de symptômes inhabituels.';
 return ({Course:'Chaussures adaptées, eau selon la durée et les conditions.',Vélo:'Vélo en bon état, casque, eau et éclairage adapté ; vélo d’intérieur possible.',Natation:'Maillot, lunettes, bonnet selon la piscine. Nager dans un cadre surveillé.',Force:'Charges maîtrisées, technique propre ; demander une aide si nécessaire.'})[s.sport];
}
export function passport(activities:Activity[],year:string){
 const rows=activities.filter(a=>a.date.startsWith(year+'-'));
 const max=(sport:Sport)=>Math.max(0,...rows.filter(a=>a.sport===sport).map(a=>a.distance??0));
 const sum=(sport:Sport)=>rows.filter(a=>a.sport===sport).reduce((n,a)=>n+(a.distance??0),0);
 const days=new Set(rows.map(a=>a.date)).size,disciplines=new Set(rows.map(a=>a.sport)).size;
 const pulls=Math.max(0,...rows.map(a=>a.pullups??0));
 return [{emoji:'🏃',title:'Premier 10 km',value:max('Course'),target:10,unit:'km'},{emoji:'🚴',title:'Cap 20 km à vélo',value:max('Vélo'),target:20,unit:'km'},{emoji:'🚲',title:'Exploration 50 km',value:max('Vélo'),target:50,unit:'km'},{emoji:'🐬',title:'Kilomètre aquatique',value:sum('Natation'),target:1000,unit:'m cumulés'},{emoji:'💪',title:'5 tractions strictes',value:pulls,target:5,unit:'rép.'},{emoji:'🌍',title:'Explorateur multisport',value:disciplines,target:4,unit:'disciplines'},{emoji:'⭐',title:'Régularité',value:days,target:20,unit:'jours actifs'},{emoji:'🏅',title:'Semi-distance',value:max('Course'),target:21.0975,unit:'km'}];
}

/** Measured personal reference, not a prescribed speed or automatic progression. */
export function recentSportReference(activities:Activity[],sport:CoachSession['sport'],date:string){
 if(sport==='Repos')return null;
 const rows=activities.filter(a=>a.sport===sport&&a.date<=date&&Number.isFinite(a.minutes)&&a.minutes>0).sort((a,b)=>b.date.localeCompare(a.date));
 const a=rows[0];if(!a)return null;
 const distance=typeof a.distance==='number'&&Number.isFinite(a.distance)&&a.distance>0?a.distance:undefined;
 return {date:a.date,minutes:a.minutes,distance,unit:sport==='Natation'?'m':'km',bikeSpeed:sport==='Vélo'&&distance!==undefined?distance*60/a.minutes:undefined};
}

/** A completed status without an associated activity is not a recorded result. */
export function needsResults(s:CoachSession,key:string,records:PlanRecords,activities:Activity[]){
 const status=records[key]?.status;
 return s.sport!=='Repos'&&(status==='done'||status==='adapted')&&!activities.some(a=>a.planKey===key);
}
