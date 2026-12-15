import { translate, translateNode, useLanguage } from '../i18n/index.js';
import { useState } from 'react';
import { createProject, getHealth, getProjects, sendTelemetry, verifyLiveness, voteProject, apiErrorMessage } from '../services/api';
import { notify } from '../store/notifications';
const checks = [
 {name:'Health',method:'GET',path:'/',action:getHealth},
 {name:'Projects',method:'GET',path:'/projects/',action:getProjects},
 {name:'Create project',method:'POST',path:'/projects/',action:createProject},
 {name:'Vote',method:'POST',path:'/projects/vote',action:voteProject},
 {name:'Interactive liveness',method:'POST',path:'/auth/verify-interactive-liveness',action:verifyLiveness},
 {name:'Telemetry',method:'POST',path:'/security/process-telemetry',action:sendTelemetry},
];
export default function IntegrationTests() { useLanguage();
 const [selected,setSelected]=useState(1);
 const [payload,setPayload]=useState('{}');
 const [confirm,setConfirm]=useState(false);
 const [busy,setBusy]=useState(false);
 const [result,setResult]=useState(null);
 const chosen=checks[selected];
 function change(index){setSelected(index);setResult(null);setConfirm(false);setPayload('{}');}
 async function run(){
  let json;
  if(chosen.method==='POST') {
    try {json=JSON.parse(payload);if(json===null||typeof json!=='object'||Array.isArray(json)) throw new Error();}
    catch {notify('warning','Entrez un objet JSON valide avant le test.');return;}
    if(!confirm){notify('warning','Confirmez explicitement l’envoi : cette API peut modifier le serveur.');return;}
  }
  setBusy(true);setResult(null);
  try {const response=chosen.method==='GET'?await chosen.action():await chosen.action(json);
   setResult({ok:true,message:'HTTP success — réponse reçue (ne garantit pas une vérification biométrique).',response});notify('success',`${chosen.name}: réponse reçue.`);
  } catch(err) {setResult({ok:false,message:apiErrorMessage(err),status:err.response?.status??null,detail:err.response?.data?.detail??null});}
  finally {setBusy(false);}
 }
 return <div className="space-y-6"><div><p className="text-xs font-bold tracking-widest text-cyan-300">{translate("DAY 9 / INTEGRATION")}</p><h1 className="mt-2 text-3xl font-bold">{translate("API Integration Tests")}</h1><p className="mt-3 text-sm text-slate-400">{translate("Requêtes réelles vers FastAPI. Aucun backend fictif. Les tests POST exigent un JSON conforme à Swagger et une confirmation.")}</p></div>
 <section className="panel space-y-4"><label className="block text-sm font-semibold" htmlFor="endpoint">{translate("Endpoint")}</label><select id="endpoint" value={selected} onChange={e=>change(Number(e.target.value))} className="field">{translateNode(checks.map((item,i)=><option key={item.path+item.method} value={i}>{translateNode(item.method)} {translateNode(item.path)}{translate(" — ")}{translateNode(item.name)}</option>))}</select>
 {translateNode(chosen.method==='POST'&&<><label htmlFor="json" className="block text-sm font-semibold">{translate("JSON conforme au schéma Pydantic (/docs)")}</label><textarea id="json" spellCheck={false} className="field min-h-40 font-mono" value={payload} onChange={e=>setPayload(e.target.value)} aria-label={translate("Corps JSON de la requête")}/><label className="flex items-start gap-3 text-sm text-amber-200"><input type="checkbox" checked={confirm} onChange={e=>setConfirm(e.target.checked)} className="mt-1"/>{translate("J'autorise cette requête sur mon vrai backend. Elle peut créer un projet, enregistrer un vote ou transmettre des données.")}</label></>)}
 <div className="flex flex-wrap items-center gap-4"><button className="btn-primary disabled:opacity-50" type="button" disabled={busy||chosen.method==='POST'&&!confirm} onClick={run}>{translateNode(busy?'Testing…':'Run Test')}</button><a href={(import.meta.env.VITE_API_URL||'http://127.0.0.1:8001')+'/docs'} target="_blank" rel="noreferrer" className="text-sm text-cyan-300 underline">{translate("Open Swagger")}</a></div>
 {translateNode(result&&<div role="status" className={`rounded-lg border p-4 text-sm ${result.ok?'border-emerald-400/30 text-emerald-200':'border-rose-400/30 text-rose-200'}`}><p>{translateNode(result.message)}{translateNode(result.status?` (HTTP ${result.status})`:'')}</p><pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap break-words text-xs text-slate-300">{JSON.stringify(result.response??result.detail??{},null,2)}</pre></div>)}</section>
 <section className="panel"><h2 className="font-semibold">{translate("Checklist manuelle")}</h2><p className="mt-2 text-sm text-slate-400">{translate("Vérifiez Dashboard, Projects, Voting, Keyboard Biometrics, Mouse Tracking, Behavioral Security, Security Verification, Audit Logs et Settings dans Chrome et Edge, aux largeurs 375px, 768px et 1440px. Vérifiez la console, les permissions caméra et les erreurs CORS.")}</p><p className="mt-3 text-sm text-amber-200">{translate("Impossible de garantir ces tests depuis cet environnement : FastAPI sur 127.0.0.1 désigne l'ordinateur où tourne le navigateur.")}</p></section></div>;
}
