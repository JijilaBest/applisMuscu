// Suggested durations for the optional Hybrid 2027 programme.
export function bikeProgression(week:string):{first:number;second?:number}|null{
 if(week<'2026-12-14'||week>'2027-08-31')return null;
 const monday=new Date(week+'T12:00:00Z');
 if(!Number.isFinite(monday.getTime()))return null;
 const thursday=new Date(monday);thursday.setUTCDate(thursday.getUTCDate()+3);
 const month=thursday.getUTCMonth()+1,year=thursday.getUTCFullYear(),slot=Math.min(3,Math.floor((thursday.getUTCDate()-1)/7));
 if(year===2026&&month===12)return {first:slot<3?25:30};
 if(year!==2027)return null;
 if(month===1)return {first:[30,35,40,45][slot]};
 if(month===2)return {first:[40,45,45,50][slot]};
 if(month>=3&&month<=5)return {first:[45,45,50,60][slot]};
 if(month===6)return {first:[45,45,50,60][slot],second:[60,75,75,90][slot]};
 if(month===7)return {first:[60,60,65,75][slot],second:[75,90,105,120][slot]};
 if(month===8)return {first:[60,60,45,30][slot],second:[90,75,60,30][slot]};
 return null;
}
