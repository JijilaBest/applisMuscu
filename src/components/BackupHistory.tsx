import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { parseData } from '../store/hybridData';
type Row={revision:number;created_at:string};
export default function BackupHistory({uid}:{uid:string}){
 const [rows,setRows]=useState<Row[]>([]),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 async function load(){setBusy(true);try{const r=await supabase.from('hybrid_account_backups').select('revision,created_at').eq('user_id',uid).order('revision',{ascending:false}).limit(10);if(r.error)throw r.error;setRows(r.data as Row[]);setNotice(r.data?.length?'':'Aucune copie encore disponible.');}catch{setNotice('Historique indisponible.');}finally{setBusy(false);}}
 async function download(revision:number){setBusy(true);try{const r=await supabase.from('hybrid_account_backups').select('snapshot').eq('user_id',uid).eq('revision',revision).single();if(r.error)throw r.error;const data=parseData(r.data.snapshot);const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='hybrid-revision-'+revision+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch{setNotice('Téléchargement impossible.');}finally{setBusy(false);}}
 return <details><summary>Copies automatiques récentes</summary><small>Jusqu’à 10 versions dans Supabase. Exporter une copie pour une sauvegarde indépendante.</small><button className="hy-button" disabled={busy} onClick={()=>void load()}>Afficher les versions</button>{rows.map(r=><div key={r.revision} className="hy-between"><small>{new Date(r.created_at).toLocaleString('fr-FR')} · v{r.revision}</small><button className="hy-link" disabled={busy} onClick={()=>void download(r.revision)}>Exporter</button></div>)}{notice&&<small role="status">{notice}</small>}</details>;
}
