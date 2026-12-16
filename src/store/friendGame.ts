export type GameMode='custom'|'coop'|'champion'|'revelation'|'surprise';
export type GameMetric='run'|'swim'|'bike'|'strength'|'days'|'multi';
export type Outcome='creator'|'friend'|'tie'|'together'|'none';
export type MatchScore={left:number|null;right:number|null;outcome:Outcome;ties:number;pending:number;rounds:{metric:string;left:number|null;right:number|null;outcome:Outcome}[]};
export type FriendMatch={id:string;creator_id:string;friend_id:string;mode:GameMode;metric:GameMetric;target:number;duration_days:number;status:'pending'|'accepted'|'declined'|'cancelled'|'finished';created_at:string;starts_on:string|null;ends_on:string|null;result:MatchScore|null};
export const modes:Record<GameMode,string>={custom:'🎯 Défi personnalisé',coop:'🤝 Mission coopérative',champion:'🏆 Champion du mois',revelation:'📈 Révélation du mois',surprise:'🎲 Défi surprise'};
export const metricLabels:Record<GameMetric,string>={run:'Course (km)',swim:'Natation (m)',bike:'Vélo (km)',strength:'Musculation (séances)',days:'Jours actifs',multi:'Multisport'};
export const units:Record<GameMetric,string>={run:'km',swim:'m',bike:'km',strength:'séances',days:'jours',multi:'points'};
export function resultFor(m:FriendMatch,uid:string){
 if(m.status!=='finished'||!m.result)return 'pending';
 const outcome=m.result.outcome;
 if(outcome==='none')return 'none';
 if(outcome==='together')return 'together';
 if(outcome==='tie')return 'tie';
 return (outcome==='creator')===(m.creator_id===uid)?'win':'loss';
}
export function trophies(matches:FriendMatch[],uid:string){
 const done=matches.filter(m=>m.status==='finished'&&(m.creator_id===uid||m.friend_id===uid));
 const count=(r:string)=>done.filter(m=>resultFor(m,uid)===r).length;
 return [{emoji:'🎟️',title:'Premier défi terminé',earned:done.length>=1},{emoji:'🏅',title:'Première victoire',earned:count('win')>=1},{emoji:'🤝',title:'Duo de choc',earned:count('together')>=1},{emoji:'🏆',title:'Champion multisport',earned:done.some(m=>m.mode==='champion'&&resultFor(m,uid)==='win')},{emoji:'📈',title:'Révélation',earned:done.some(m=>m.mode==='revelation'&&resultFor(m,uid)==='win')},{emoji:'🎲',title:'Surprise réussie',earned:done.some(m=>m.mode==='surprise'&&['win','tie'].includes(resultFor(m,uid)))},{emoji:'🌟',title:'Cinq défis terminés',earned:done.length>=5}];
}
export function canClose(m:FriendMatch,today:string){
 if(m.status!=='accepted'||!m.ends_on)return false;
 const cutoff=new Date(m.ends_on+'T00:00:00Z');cutoff.setUTCDate(cutoff.getUTCDate()+1);
 return today>cutoff.toISOString().slice(0,10);
}
