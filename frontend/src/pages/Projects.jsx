import { translate, translateNode, useLanguage } from '../i18n/index.js';
import { useState } from 'react';
import { ExternalLink, FolderKanban } from 'lucide-react';
import { PageTitle, Panel, Placeholder } from '../components/Panel';
import { useProjects } from '../hooks/useProjects';
import { projectLabel } from '../utils/projects';
import { createProject, voteProject, apiErrorMessage } from '../services/api';
export default function Projects() { useLanguage();
 const {projects,loading,error,refresh} = useProjects();
 const [name,setName]=useState(''),[description,setDescription]=useState('');
 const [busy,setBusy]=useState(false),[feedback,setFeedback]=useState('');
 const [voted,setVoted]=useState(null);
 const create=async e=>{e.preventDefault();setBusy(true);setFeedback('');try{await createProject({name,description});setFeedback('Projet créé.');setName('');setDescription('');refresh();}catch(err){setFeedback(apiErrorMessage(err));}finally{setBusy(false);}};
 const vote=async id=>{setBusy(true);setFeedback('');try{await voteProject({project_id:id});setVoted(id);setFeedback('Vote enregistré.');}catch(err){setFeedback(apiErrorMessage(err));}finally{setBusy(false);}};
 return <div className="space-y-6"><PageTitle eyebrow={translate("PROJECTS / VOTING")} title={translate("Projects & Voting")} description={translate("Projets et votes réels, vérifiés par FastAPI. Un seul vote par utilisateur et par projet.")}/>
 <Panel title={translate("Créer un projet")} subtitle={translate("POST /projects/")}>
 <form onSubmit={create} className="grid gap-3 md:grid-cols-[1fr_2fr_auto]">
 <input className="rounded-lg border border-white/20 bg-slate-800 px-3 py-2 text-white" value={name} onChange={e=>setName(e.target.value)} minLength={2} maxLength={120} placeholder={translate("Nom du projet")} required aria-label={translate("Nom du projet")}/>
 <input className="rounded-lg border border-white/20 bg-slate-800 px-3 py-2 text-white" value={description} onChange={e=>setDescription(e.target.value)} maxLength={2000} placeholder={translate("Description (facultatif)")} aria-label={translate("Description")}/>
 <button className="btn-primary" disabled={busy} type="submit">{translateNode(busy?'Envoi…':'Créer')}</button></form>{translateNode(feedback&&<p role="status" className="mt-3 text-sm text-cyan-200">{translateNode(feedback)}</p>)}</Panel>
 <Panel title={translate("Projets enregistrés")} subtitle={translate("GET /projects/")} action={<button className="btn-secondary" type="button" onClick={refresh}>{translate("Actualiser")}</button>}>
 {translateNode(loading?<Placeholder text={translate("Chargement des projets…")}/>:error?<p role="alert" className="text-rose-300">{translateNode(error)}</p>:projects.length===0?<Placeholder text={translate("Aucun projet disponible.")}/>:<div className="grid gap-3 md:grid-cols-2">{translateNode(projects.map((pr,i)=><article key={pr.id??i} className="rounded-xl border border-white/10 bg-white/[.03] p-5"><div className="mb-3 flex items-center gap-2 text-cyan-300"><FolderKanban size={18}/>{translate("Projet ")}{translateNode(i+1)}</div><h3 className="font-bold text-white">{projectLabel(pr,i)}</h3>{translateNode(pr.description&&<p className="mt-2 text-sm text-slate-400">{pr.description}</p>)}<button type="button" disabled={busy||voted===pr.id} className="btn-secondary mt-4" onClick={()=>vote(pr.id)}>{translateNode(voted===pr.id?'Vote envoyé':'Voter')}</button></article>))}</div>)}
 </Panel><a className="inline-flex items-center gap-2 text-sm text-cyan-300" href={(import.meta.env.VITE_API_URL||'http://127.0.0.1:8001')+'/docs'} target="_blank" rel="noreferrer">{translate("Documentation API ")}<ExternalLink size={15}/></a></div>;
}
