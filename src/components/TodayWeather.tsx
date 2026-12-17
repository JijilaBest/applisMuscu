import { useEffect,useState } from 'react';
import { CloudSun, Droplets, Wind, Sunset } from 'lucide-react';
import { validPlace,weatherLabel,parseWeather,forecastURL } from '../store/weather';
import type { WeatherPlace,WeatherSummary } from '../store/weather';

function readPlace(key:string):WeatherPlace|null{try{const p=JSON.parse(localStorage.getItem(key)||'null');return validPlace(p)?p:null;}catch{return null;}}
const label=(p:WeatherPlace)=>[p.name,p.admin1,p.country].filter(Boolean).join(' · ');
export default function TodayWeather({userId}:{userId:string}){
 const key='hy-weather-place-v1:'+userId;
 const [place,setPlace]=useState<WeatherPlace|null>(()=>readPlace(key)),[query,setQuery]=useState(''),[editing,setEditing]=useState(false),[choices,setChoices]=useState<WeatherPlace[]>([]),[searching,setSearching]=useState(false),[searchError,setSearchError]=useState(''),[weather,setWeather]=useState<WeatherSummary|null>(null),[error,setError]=useState(false),[refresh,setRefresh]=useState(0);
 useEffect(()=>{
  if(!place){setWeather(null);setError(false);return;}
  const controller=new AbortController();
  const load=async()=>{try{const r=await fetch(forecastURL(place),{signal:controller.signal});if(!r.ok)throw Error();const v=parseWeather(await r.json());if(!controller.signal.aborted){setWeather(v);setError(false);}}catch{if(!controller.signal.aborted){setWeather(null);setError(true);}}};
  setWeather(null);setError(false);void load();
  const timer=window.setInterval(()=>void load(),30*60*1000);
  return()=>{controller.abort();window.clearInterval(timer);};
 },[place,refresh]);
 async function search(e:React.FormEvent){e.preventDefault();if(searching||query.trim().length<2)return;setSearching(true);setSearchError('');setChoices([]);try{
 const q=new URLSearchParams({name:query.trim(),count:'5',language:'fr',format:'json'});
 const r=await fetch('https://geocoding-api.open-meteo.com/v1/search?'+q);if(!r.ok)throw Error();
 const raw=await r.json();const rows=Array.isArray(raw.results)?raw.results.filter(validPlace):[];setChoices(rows);if(!rows.length)setSearchError('Aucune ville trouvée. Préciser le nom.');
 }catch{setSearchError('Recherche indisponible. Réessayer.');}finally{setSearching(false);}}
 function select(p:WeatherPlace){const city={name:p.name,latitude:p.latitude,longitude:p.longitude,admin1:p.admin1,country:p.country};try{localStorage.setItem(key,JSON.stringify(city));}catch{/* optional */}setPlace(city);setWeather(null);setEditing(false);setChoices([]);setQuery('');}
 function remove(){try{localStorage.removeItem(key);}catch{/* optional */}setPlace(null);setWeather(null);setEditing(false);setChoices([]);}
 return <section className="hy-card hy-weather"><div className="hy-between"><div className="hy-weather-title"><CloudSun size={21}/><strong>Météo du jour</strong></div><button type="button" className="hy-link" onClick={()=>setEditing(v=>!v)}>{editing?'Fermer':place?'Changer de ville':'Choisir ma ville'}</button></div>
 {place&&<small>{label(place)}</small>}
 {place&&weather&&!error&&<><div className="hy-weather-main"><strong>{Math.round(weather.temperature)} °C</strong><div><b>{weatherLabel(weather.code)}</b><small>Ressenti {Math.round(weather.feels)} °C · {Math.round(weather.min)} / {Math.round(weather.max)} °C</small></div></div><div className="hy-weather-grid"><span><Droplets size={16}/> Pluie {weather.rain===null?'—':Math.round(weather.rain)+' %'}</span><span><Wind size={16}/> Vent {Math.round(weather.wind)} km/h</span><span><Sunset size={16}/> {weather.sunset}</span></div><small>Pluie : probabilité maximale du jour. Prévision locale à {weather.time.slice(11)}.</small></>}
 {place&&!weather&&!error&&<small>Chargement de la météo…</small>}
 {place&&error&&<div><small>Météo indisponible. Le planning reste accessible.</small> <button type="button" className="hy-link" onClick={()=>setRefresh(v=>v+1)}>Réessayer</button></div>}
 {!place&&!editing&&<small>Préparer les sorties en extérieur. Choisir une ville, sans géolocalisation automatique.</small>}
 {editing&&<div className="hy-fields"><form className="hy-weather-search" onSubmit={search}><input aria-label="Ville pour la météo" placeholder="Ex. Tours" value={query} maxLength={100} onChange={e=>setQuery(e.target.value)}/><button type="submit" className="hy-button" disabled={searching||query.trim().length<2}>Rechercher</button></form>{searchError&&<small role="status">{searchError}</small>}{choices.map((p,i)=><button type="button" className="hy-button" key={p.latitude+':'+p.longitude+':'+i} onClick={()=>select(p)}>{label(p)}</button>)}{place&&<button type="button" className="hy-link" onClick={remove}>Retirer la ville</button>}<small>La ville choisie reste sur cet appareil. Seuls son nom et ses coordonnées de centre-ville sont transmis au service météo.</small></div>}
 <small>Source : <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> · Prévisions indicatives.</small></section>;
}
