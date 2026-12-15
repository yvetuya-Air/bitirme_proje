import { translate, translateNode, useLanguage, getLocale } from '../i18n/index.js';
import { useEffect, useState } from 'react';
import { getDashboardSummary, getAuditLogs, apiErrorMessage } from '../services/api';
import { Activity, AlertTriangle, ArrowUpRight, Clock3, Fingerprint, FolderKanban, Keyboard, MousePointer2, ShieldCheck, ShieldQuestion, Signal, TimerReset } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageTitle, Panel, Placeholder } from '../components/Panel';
import SecurityStatCard from '../components/SecurityStatCard';
import ActivityChart from '../components/ActivityChart';
import { useSecuritySession } from '../store/securitySession';
import { useSecurityResponse } from '../store/securityResponse';
import { useProjects } from '../hooks/useProjects';
import { projectLabel } from '../utils/projects';

const fmt = time => time ? new Date(time).toLocaleString(getLocale()) : 'Non disponible';
export default function Dashboard() { useLanguage();
  const [serverStats,setServerStats]=useState(null);
  const [recentLogs,setRecentLogs]=useState([]);
  const [dashboardError,setDashboardError]=useState('');
  useEffect(()=>{let active=true;Promise.all([getDashboardSummary(),getAuditLogs({limit:5})]).then(([stats,logs])=>{if(active){setServerStats(stats);setRecentLogs(logs.items||[]);}}).catch((error)=>{if(active)setDashboardError(apiErrorMessage(error));});return()=>{active=false;};},[]);
  const s = useSecuritySession();
  const securityResponse = useSecurityResponse();
  const { projects, loading, error, refresh } = useProjects();
  const sessionLabel = s.phase === 'collecting' ? 'ACTIVE' : s.phase === 'stopped' ? 'TERMINÉE' : 'INACTIVE';
  const cards = [
    { label: 'Security Score', value: '—', detail: 'Score non fourni par FastAPI', icon: ShieldQuestion },
    { label: 'Behavioral Confidence', value: securityResponse.confidence === null ? '—' : `${securityResponse.confidence}%`, detail: securityResponse.confidence === null ? 'Score non disponible' : 'Dernier score retourné par FastAPI', icon: Fingerprint },
    { label: 'Keyboard Confidence', value: '—', detail: 'Aucun score de vérification clavier', icon: Keyboard },
    { label: 'Mouse Confidence', value: '—', detail: 'Aucun score de vérification souris', icon: MousePointer2 },
    { label: 'Session Status', value: securityResponse.state === 'UNKNOWN' ? 'UNVERIFIED' : securityResponse.state, detail: securityResponse.state === 'UNKNOWN' ? `Collecte locale : ${sessionLabel}` : 'État explicite renvoyé par FastAPI', icon: ShieldCheck, accent: securityResponse.state === 'NORMAL' ? 'emerald' : 'cyan' },
    { label: 'Number of Events', value: serverStats?.events_analyzed ?? '—', detail: serverStats ? 'Événements reçus par FastAPI' : 'Données serveur indisponibles', icon: Activity, animateNumber: true },
    { label: 'Sessions enregistrées', value: serverStats?.sessions ?? '—', detail: 'Sessions de votre compte', icon: Activity },
    { label: 'Analyses effectuées', value: serverStats?.analyses ?? '—', detail: 'Comparaisons avec une référence suffisante', icon: Fingerprint },
    { label: 'Anomalies potentielles', value: serverStats?.potential_anomalies ?? '—', detail: 'Sessions présentant des écarts signalés', icon: AlertTriangle, accent: 'amber' },
    { label: 'Last Verification', value: '—', detail: 'Aucune API de vérification historique', icon: Clock3 },
  ];
  return <div className="space-y-6">
    <PageTitle eyebrow={translate("SECUREVOTE / JOUR 05")} title={translate("Security Dashboard")} description={translate("Historique comportemental du compte et mesures de la collecte locale.")} />
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-400/20 bg-gradient-to-r from-[#163958] to-[#12243d] p-5 sm:p-6">
      <div><p className="text-xs font-bold uppercase tracking-[.19em] text-cyan-300">{translate("Behavioral security overview")}</p><h2 className="mt-2 text-xl font-bold">{translate("Surveillance des interactions")}</h2><p className="mt-1 text-sm text-slate-300">{translateNode(s.sessionId ? `Dernier événement : ${fmt(s.lastEventAt)}` : 'Aucune session active. Lancez un test clavier + souris.')}</p></div>
      <Link to="/behavioral-security" className="btn-primary">{translate("Ouvrir la collecte ")}<ArrowUpRight size={16}/></Link>
    </div>
    {dashboardError && <p role="alert" className="rounded-lg border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-200">FastAPI : {dashboardError}. Vérifiez que le backend est actif et que votre session est valide.</p>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{translateNode(cards.map((card,i)=><SecurityStatCard key={card.label} {...card} delay={i*45}/>))}</div>
    <div className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
      <Panel title={translate("Évolution des mesures par session")} subtitle={translate("Jusqu’aux 12 dernières sessions enregistrées")}>
        {serverStats?.history?.length ? <div className="overflow-x-auto"><table className="w-full text-left text-sm">
          <thead><tr><th scope="col">Date</th><th scope="col">Appui moyen (ms)</th><th scope="col">Vitesse souris (px/s)</th></tr></thead>
          <tbody>{serverStats.history.map(session => <tr key={session.session_id} className="border-t border-white/10">
            <td className="py-2">{fmt(session.timestamp)}</td><td>{session.average_dwell_ms ?? '—'}</td><td>{session.average_mouse_speed ?? '—'}</td>
          </tr>)}</tbody>
        </table></div> : <Placeholder text={translate(serverStats ? "Aucune session enregistrée. Envoyez les mesures d’un exercice pour commencer." : "Historique en attente des données FastAPI.")}/>}
      </Panel>
      <Panel title={translate("Session details")} subtitle={translate("Statistiques locales de la session duale")}>
        <div className="space-y-4"><Detail icon={Keyboard} label={translate("Typing Speed")} value={s.typingSpeed === null ? '—' : `${Math.round(s.typingSpeed)} WPM`}/><Detail icon={Signal} label={translate("Typing Rhythm")} value={s.typingRhythm === null ? '—' : `${Math.round(s.typingRhythm)} % (régularité)`}/><Detail icon={MousePointer2} label={translate("Mouse Speed")} value={s.mouseSpeed === null ? '—' : `${Math.round(s.mouseSpeed)} px/s`}/><Detail icon={TimerReset} label={translate("Distance souris")} value={`${Math.round(s.mouseDistance)} px`}/><Detail icon={Activity} label={translate("Clicks")} value={s.clicks}/></div>
      </Panel>
      <Panel title={translate("Keyboard Activity")} subtitle={translate("Nombre d’appuis par seconde")}><ActivityChart points={s.keyboardActivity} color="#22d3ee" unit={translate("appuis")}/></Panel>
      <Panel title={translate("Mouse Activity")} subtitle={translate("Nombre de mouvements par seconde")}><ActivityChart points={s.mouseActivity} color="#a78bfa" unit={translate("mouvements")}/></Panel>
      <Panel title={translate("Security Events")} subtitle={translate("Derniers événements consignés côté serveur")}>{translateNode(recentLogs.length?<div className="space-y-3">{translateNode(recentLogs.map((e,i)=><div key={i} className="rounded-lg bg-white/[.03] p-3 text-sm"><span className="font-semibold text-white">{e.event}</span><span className="ml-2 text-slate-400">{translateNode(e.status)}</span><p className="text-xs text-slate-500">{translateNode(fmt(e.timestamp))}</p></div>))}</div>:<Placeholder text={translate("Aucun journal chargé depuis FastAPI.")}/>)}</Panel>
      <Panel title={translate("Projets FastAPI")} subtitle={translate("GET /projects/ (connexion réseau réelle)")} action={<button type="button" className="btn-secondary" onClick={refresh}>{translate("Actualiser")}</button>}>
        {translateNode(loading?<Placeholder text={translate("Chargement des projets…")}/>:error?<p className="text-sm text-rose-300" role="alert">{translateNode(error)}</p>:!projects?.length?<Placeholder text={translate("Aucun projet disponible.")}/>:<div className="space-y-3">{translateNode(projects.slice(0,4).map((p,i)=><div key={p?.id??i} className="flex items-center justify-between gap-3 rounded-lg bg-white/[.03] p-3 text-sm"><span className="truncate">{projectLabel(p,i)}</span><FolderKanban size={16} className="shrink-0 text-cyan-300"/></div>))}</div>)}
      </Panel>
    </div>
    <p className="text-xs leading-5 text-slate-500">{translate("Les mesures de session ne persistent pas après un rechargement complet. Les échantillons bruts de saisie et de souris ne sont pas sauvegardés sur le Dashboard. « Active » n’implique pas que la session est protégée ou authentifiée.")}</p>
  </div>;
}
function Detail({icon:Icon,label,value}) { useLanguage(); return <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3 text-sm"><span className="flex items-center gap-2 text-slate-400"><Icon size={16} className="text-cyan-400"/>{translateNode(label)}</span><span className="font-semibold text-white">{translateNode(value)}</span></div>; }
