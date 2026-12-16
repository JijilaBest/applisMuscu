import { coachAnswer,recovery,recentSportReference,sessionSteps } from './coach.ts';
import type { CoachSession } from './coach.ts';
import type { Activity,FitnessCheck } from './hybridData.ts';

export type CoachContext={session:CoachSession;advice:string;date:string;check?:FitnessCheck;activities?:Activity[];displayName?:string};
export type CoachTopic='how'|'why'|'intensity'|'alternative'|'equipment'|'duration'|'distance'|'reference'|'terms'|'unknown';
const normalize=(q:string)=>q.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']/g,' ').replace(/\s+/g,' ').trim();
const fmt=(n:number)=>n.toLocaleString('fr-FR',{maximumFractionDigits:2});
const medical=/\b(douleurs?|blessures?|malade|maladie|malaise|vertiges?|palpitations?|anemie|essoufflement (?:inhabituel|severe)|fievre|medicaments?|douleur thoracique|syncope|enceinte|grossesse|suicide)\b/;
const fatigue=/\b(fatiguee?s?|epuisee?s?|courbatures?|dormi|sommeil|manque de temps|trop dur|trop difficile|raccourcir|plus court|repos|annuler|reporter)\b/;
export const quickQuestions=[
 ['Comment réaliser ma séance ?','how'],['Pourquoi cette séance ?','why'],['À quelle intensité ?','intensity'],['Je manque de temps','alternative'],['Quel matériel prévoir ?','equipment'],['Mes dernières performances ?','reference']
] as const;
export function detectTopic(question:string):CoachTopic{
 const q=normalize(question);
 if(medical.test(q)||fatigue.test(q)||/\b(?:je n ai que|j ai seulement|j ai que|il me reste|seulement)\b/.test(q))return 'alternative';
 if(/\b(?:derniere?s? (?:sorties?|seances?|performances?)|mes (?:performances|resultats|records)|mon niveau|derniere fois)\b/.test(q))return 'reference';
 if(/\b(?:materiel|equipement|casque|chaussures|lunettes|bonnet|velo d interieur|home trainer|tapis|halt[e]res|elastique|gourde)\b/.test(q))return 'equipment';
 if(/\b(?:c est quoi|que signifie|definition|veut dire|qu est ce que|explique le terme)\b/.test(q))return 'terms';
 if(/\b(?:pourquoi|objectif|a quoi (?:sert|ca sert)|benefice|interet)\b/.test(q))return 'why';
 if(/\b(?:allure|vitesse|intensite|rythme|bpm|cardiaque|frequence|zone|effort|rapide)\b/.test(q))return 'intensity';
 if(/\b(?:combien de (?:km|kilometres|metres|longueurs)|quelle distance|distance prevue)\b/.test(q))return 'distance';
 if(/\b(?:combien de temps|duree|combien de minutes|combien de min)\b/.test(q))return 'duration';
 if(/\b(?:comment|detail|detaille|deroule|deroulement|etapes|exercices?|series|repetitions|echauffement|recuperation|fractionne|faire|seance|programme)\b/.test(q))return 'how';
 return 'unknown';
}
function detail(c:CoachContext){
 const s=c.session;
 if(s.sport==='Repos')return coachAnswer(s,'how',c.check,c.advice);
 // Explicit plan instructions take precedence over a generic split.
 // Do not infer interval recoveries, distances, pool lengths or strength loads.
 const heading=s.title+' · '+fmt(s.minutes)+' min indicatives'+(s.distanceKm!==undefined?' · '+fmt(s.distanceKm)+' km prévus':'')+'.';
 if(c.advice.trim())return heading+'\n\n'+c.advice.trim();
 return heading+'\n\n'+sessionSteps(s).map(x=>x.title+' : '+x.minutes+' min — '+x.text).join('\n');
}
function explainTerm(q:string,c:CoachContext){
 if(/\b(?:ef|endurance fondamentale|endurance facile)\b/.test(q))return 'Endurance fondamentale : effort facile et régulier, permettant de parler en phrases. La vitesse dépend du terrain et des sensations.';
 if(/\b(?:30\/30|fractionne|intervalles)\b/.test(q))return 'Le fractionné alterne des blocs d’effort et de récupération. Un 30/30 signifie 30 secondes d’effort puis 30 secondes de récupération. Respecter les répétitions et l’intensité du plan, sans chercher le sprint maximal.';
 if(/\bvma\b/.test(q))return 'La VMA est une estimation de la vitesse maximale aérobie. Elle peut servir à calibrer certaines séances, mais ne permet pas de déduire une allure sûre sans référence individuelle.';
 if(/\b(?:full body|fullbody)\b/.test(q))return 'Full body : renforcement de plusieurs grands groupes musculaires dans la même séance. Respecter les séries, répétitions et consignes de technique du plan.';
 if(/\b(?:gainage|planche)\b/.test(q))return 'Le gainage travaille la stabilité du tronc. Garder une position maîtrisée et respirer normalement, sans douleur.';
 if(/\b(?:cadence|rpm)\b/.test(q))return 'À vélo, la cadence correspond au nombre de tours de pédale par minute. Choisir un braquet qui permet de pédaler confortablement, sans cible imposée.';
 if(/\b(?:educatif|educatifs)\b/.test(q))return 'Un éducatif est un exercice technique ciblé. En natation, suivre les indications du maître-nageur, dans un bassin surveillé.';
 return 'Je peux expliquer l’endurance fondamentale, le fractionné, la VMA, le full body, le gainage, la cadence et les éducatifs. Pour les consignes exactes :\n'+detail(c);
}
export function localCoachReply(question:string,c:CoachContext,topic?:CoachTopic):string{
 const q=normalize(question),s=c.session,r=recovery(c.check);
 if(medical.test(q)||r==='stop')return 'En cas de douleur ou de symptômes inhabituels, reporter la séance et demander un avis médical si nécessaire. Douleur thoracique, malaise ou essoufflement sévère : contacter les urgences.';
 const t=topic??detectTopic(question);
 if(s.sport==='Repos')return coachAnswer(s,'how',c.check,c.advice);
 if(r==='easy'||fatigue.test(q)&&t==='alternative'&&!/\b(?:manque de temps|raccourcir|plus court)\b/.test(q))return 'Aujourd’hui, privilégier la récupération ou une séance très facile et plus courte si les sensations le permettent. Ne pas chercher à rattraper une séance manquée.';
 if(t==='alternative'){
  if(/semi-marathon|competition|test vma|course officielle/.test(normalize(s.title)))return 'Cette séance est une épreuve ou un test : mieux vaut la reporter ou en discuter avec un encadrant plutôt que de modifier ses blocs au hasard.';
  const m=q.match(/\b(\d{1,3})\s*(?:min(?:ute)?s?)\b/);
  const available=m?Math.min(s.minutes,Number(m[1])):Math.min(s.minutes,Math.max(15,Math.round(s.minutes*.65)));
  if(available<15)return 'Avec ce temps disponible, choisir le repos ou une courte mobilité douce, sans essayer de condenser une séance exigeante.';
  const warm=Math.min(5,Math.floor(available/3)),cool=Math.min(5,Math.floor(available/3));
  const main=available-warm-cool;
  const activity=s.sport==='Vélo'?'pédalage facile':s.sport==='Course'?'footing facile ou marche':s.sport==='Natation'?'technique facile en bassin surveillé, pauses comprises':'mouvements de renforcement maîtrisés, sans charge supplémentaire';
  return 'Version facile possible : '+available+' min.\n'+warm+' min de mise en route.\n'+main+' min de '+activity+'.\n'+cool+' min de retour au calme.\nCe n’est qu’une proposition : le planning ne change pas automatiquement.';
 }
 if(t==='reference'){
  const ref=recentSportReference(c.activities??[],s.sport,c.date);
  if(!ref)return 'Aucune performance enregistrée dans cette discipline pour le moment. Les prochaines séances permettront de construire un repère personnel.';
  return 'Dernière séance enregistrée ('+ref.date+') : '+fmt(ref.minutes)+' min'+(ref.distance!==undefined?' · '+fmt(ref.distance)+' '+ref.unit:'')+(ref.bikeSpeed!==undefined?' · '+fmt(ref.bikeSpeed)+' km/h de moyenne':'')+'. Ce résultat est un repère, pas une obligation de le dépasser.';
 }
 if(t==='duration')return 'La durée indicative prévue est de '+fmt(s.minutes)+' min, échauffement et retour au calme compris sauf indication contraire du plan.\n'+c.advice;
 if(t==='distance')return s.distanceKm!==undefined?'Distance prévue : '+fmt(s.distanceKm)+' km. Respecter les consignes de séance et les sensations.':'Aucune distance cible n’est définie pour cette séance. Suivre la durée et les consignes, sans inventer un objectif kilométrique.';
 if(t==='terms')return explainTerm(q,c);
 if(t==='how')return detail(c);
 if(t==='intensity')return (s.sport==='Force'?'Privilégier la maîtrise du mouvement et les consignes de charge du plan. Ne pas rechercher l’échec musculaire.':s.sport==='Natation'?'Privilégier une nage maîtrisée avec des pauses adaptées. Respecter les consignes du maître-nageur.':coachAnswer(s,'intensity',c.check,c.advice))+(c.advice?'\nConsignes prévues : '+c.advice:'');
 if(t==='equipment'&&/velo d interieur|home trainer/.test(q)&&s.sport==='Vélo')return 'Oui, un vélo d’intérieur peut convenir pour une séance d’endurance. Reproduire la durée et un effort confortable plutôt que la vitesse extérieure. Prévoir de l’eau et une ventilation adaptée.';
 if(t==='why'||t==='equipment')return coachAnswer(s,t,c.check,c.advice);
 return 'Je suis un assistant de séance local. Je peux détailler le programme, expliquer son objectif, son intensité, le matériel, les termes sportifs et proposer une version courte. Essaie une des questions rapides.';
}
