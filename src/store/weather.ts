export type WeatherPlace={name:string;latitude:number;longitude:number;admin1?:string;country?:string};
export function validPlace(x:unknown):x is WeatherPlace{
 if(!x||typeof x!=='object')return false;
 const p=x as WeatherPlace;
 return typeof p.name==='string'&&p.name.trim().length>0&&p.name.length<=160&&typeof p.latitude==='number'&&Number.isFinite(p.latitude)&&Math.abs(p.latitude)<=90&&typeof p.longitude==='number'&&Number.isFinite(p.longitude)&&Math.abs(p.longitude)<=180&&(p.admin1===undefined||typeof p.admin1==='string')&&(p.country===undefined||typeof p.country==='string');
}
export function weatherLabel(code:number){
 if(code===0)return 'Ciel dégagé';
 if(code===1||code===2)return 'Éclaircies';
 if(code===3)return 'Couvert';
 if(code===45||code===48)return 'Brouillard';
 if([51,53,55,56,57].includes(code))return 'Bruine';
 if([61,63,65,66,67,80,81,82].includes(code))return 'Pluie';
 if([71,73,75,77,85,86].includes(code))return 'Neige';
 if([95,96,99].includes(code))return 'Orages';
 return 'Conditions non précisées';
}
export type WeatherSummary={temperature:number;feels:number;wind:number;code:number;rain:number|null;min:number;max:number;sunset:string;time:string;day:string};
export function parseWeather(raw:unknown):WeatherSummary{
 const r=raw as {current?:Record<string,unknown>;daily?:Record<string,unknown[]>}|null;
 const c=r?.current,d=r?.daily;
 const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
 const temperature=c?.temperature_2m,feels=c?.apparent_temperature,wind=c?.wind_speed_10m,code=c?.weather_code,min=d?.temperature_2m_min?.[0],max=d?.temperature_2m_max?.[0],rain=d?.precipitation_probability_max?.[0],sunset=d?.sunset?.[0],time=c?.time,day=d?.time?.[0];
 if(!finite(temperature)||!finite(feels)||!finite(wind)||wind<0||!finite(code)||!finite(min)||!finite(max)||typeof sunset!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(sunset)||typeof time!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(time)||typeof day!=='string'||day!==time.slice(0,10)||day!==sunset.slice(0,10))throw Error('Météo indisponible');
 return {temperature,feels,wind,code,rain:finite(rain)&&rain>=0&&rain<=100?rain:null,min,max,sunset:sunset.slice(11),time,day};
}
export function forecastURL(p:WeatherPlace){
 const q=new URLSearchParams({latitude:String(p.latitude),longitude:String(p.longitude),current:'temperature_2m,apparent_temperature,weather_code,wind_speed_10m',daily:'temperature_2m_min,temperature_2m_max,precipitation_probability_max,sunset',timezone:'auto',forecast_days:'1'});
 return 'https://api.open-meteo.com/v1/forecast?'+q;
}
