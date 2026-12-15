import { translate, translateNode, useLanguage, getLocale } from '../i18n/index.js';
import { useEffect, useMemo, useState } from 'react';
import { Download, Search, ScrollText, ShieldAlert } from 'lucide-react';
import { PageTitle } from '../components/Panel';
import { useAuditLogs } from '../store/auditLogs';
import { getAuditLogs, apiErrorMessage } from '../services/api';

const TYPES = ['All', 'Keyboard', 'Mouse', 'Security', 'Authentication'];
const LEVELS = ['All', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const LIMIT = 10;
const formatTime = iso => new Date(iso).toLocaleString(getLocale(), { dateStyle: 'short', timeStyle: 'medium' });
const safeCsv = value => {
  const str = String(value ?? '—');
  // Empêche l'interprétation de formules à l'ouverture dans un tableur.
  const neutral = /^[\s]*[=+@\-\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutral.replace(/"/g, '""')}"`;
};

export default function AuditLogs() { const language = useLanguage();
  const localLogs = useAuditLogs();
  const [serverLogs, setServerLogs] = useState([]);
  const [serverCount, setServerCount] = useState(null);
  const [serverError, setServerError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [source, setSource] = useState('server');
  async function refreshServerLogs() {
    setRefreshing(true);
    setServerError('');
    try {
      const data = await getAuditLogs({limit:100});
      setServerCount(data.total ?? 0);
      setServerLogs((data.items || []).map(entry => ({
        id: entry.id,
        timestamp: entry.timestamp,
        event: entry.event,
        type: entry.type || 'Security',
        device: 'FastAPI',
        riskLevel: entry.risk_level ?? null,
        confidence: entry.confidence ?? null,
        status: entry.status || 'Info'
      })));
    } catch (error) {
      setServerError(apiErrorMessage(error));
      setServerCount(null);
      setServerLogs([]);
    } finally {
      setRefreshing(false);
    }
  }
  useEffect(() => { refreshServerLogs(); }, []);
  const logs = source === 'server' ? serverLogs : localLogs;
  const [type, setType] = useState('All');
  const [level, setLevel] = useState('All');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const filtered = useMemo(() => logs.filter(entry =>
    (type === 'All' || entry.type === type) &&
    (level === 'All' || entry.riskLevel === level) &&
    translate(entry.event).toLocaleLowerCase(getLocale()).includes(query.trim().toLocaleLowerCase(getLocale()))
  ), [logs, type, level, query, language]);
  useEffect(() => { setPage(1); }, [type, level, query]);
  const pages = Math.max(1, Math.ceil(filtered.length / LIMIT));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * LIMIT, current * LIMIT);

  function exportCsv() {
    if (!filtered.length) return;
    const fields = ['Timestamp', 'Event', 'Type', 'Device', 'Risk Level', 'Confidence', 'Status'];
    const lines = [fields.map(translate).map(safeCsv).join(','), ...filtered.map(entry => [
      entry.timestamp, translate(entry.event), translate(entry.type), translate(entry.device),
      entry.riskLevel ?? '—', entry.confidence == null ? '—' : `${entry.confidence}%`, translate(entry.status),
    ].map(safeCsv).join(','))];
    const blob = new Blob(['\uFEFF', lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `securevote-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <div className="space-y-6">
    <PageTitle eyebrow={translate("SECUREVOTE / JOUR 06")} title={translate("Audit Logs")} description={translate("Journaux FastAPI et événements locaux du navigateur, affichés séparément. Les scores non calculés restent inconnus.")} />
    <div className="grid gap-4 sm:grid-cols-3">
      <div className="panel"><p className="text-xs uppercase tracking-widest text-slate-400">{translate("Recorded events")}</p><p className="mt-3 text-3xl font-bold text-white">{translateNode(logs.length)}</p><p className="mt-1 text-xs text-slate-400">{translate(source === "server" ? "Événements FastAPI chargés (100 maximum)" : "Événements locaux (500 maximum)")}</p></div>
      <div className="panel"><p className="text-xs uppercase tracking-widest text-slate-400">{translate("Filtered events")}</p><p className="mt-3 text-3xl font-bold text-cyan-300">{translateNode(filtered.length)}</p><p className="mt-1 text-xs text-slate-400">{translate("Selon les filtres actifs")}</p></div>
      <div className="panel"><p className="text-xs uppercase tracking-widest text-slate-400">{translate("Backend audit feed")}</p><p className="mt-3 text-lg font-bold text-cyan-300">{translateNode(serverError ? "Erreur de chargement" : serverCount === null ? "Chargement…" : `${serverCount} événements`)}</p><p className="mt-1 text-xs text-slate-400">{translate("GET /audit-logs/ · authentification JWT")}</p></div>
    </div>
    <section className="panel space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm text-slate-200">Source
          <select className="field ml-3 !w-auto" value={source} onChange={e=>setSource(e.target.value)}>
            <option value="server">FastAPI (persistant)</option>
            <option value="local">Navigateur (temporaire)</option>
          </select>
        </label>
        <button type="button" onClick={refreshServerLogs} disabled={refreshing} className="btn-secondary disabled:opacity-50">{translateNode(refreshing ? 'Chargement…' : 'Actualiser le serveur')}</button>
      </div>
      {serverError && <p role="alert" className="text-sm text-rose-300">{translateNode(`Journaux FastAPI : ${serverError}`)}</p>}
      {source === 'server' && serverCount > serverLogs.length && <p className="text-xs text-amber-300">{translateNode(`Les ${serverLogs.length} événements les plus récents sur ${serverCount} sont affichés.`)}</p>}
    </section>
    <section className="panel space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="flex items-center gap-2 text-lg font-bold"><ScrollText size={20} className="text-cyan-300"/>{translate(" Security Events")}</h2><p className="mt-1 text-xs text-slate-400">{translate("Les alertes de risque et les scores ne sont pas calculés artificiellement.")}</p></div><button type="button" onClick={exportCsv} disabled={!filtered.length} className="btn-primary disabled:cursor-not-allowed disabled:opacity-40"><Download size={16}/>{translate(" Export Logs CSV")}</button></div>
      <div className="flex flex-wrap gap-2" role="group" aria-label={translate("Filtrer par type")}>{translateNode(TYPES.map(item => <button type="button" key={item} aria-pressed={type === item} onClick={() => setType(item)} className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${type === item ? 'border-cyan-400/50 bg-cyan-400/15 text-cyan-200' : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'}`}>{translateNode(item)}</button>))}</div>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <label className="relative block"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><span className="sr-only">{translate("Search events")}</span><input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={translate("Search events...")} className="field pl-10" /></label>
        <label className="flex items-center gap-2 text-xs text-slate-300"><span>{translate("Risk Level")}</span><select value={level} onChange={e => setLevel(e.target.value)} className="field !w-auto" aria-label={translate("Risk level")}>{translateNode(LEVELS.map(l => <option key={l} value={l}>{translateNode(l)}</option>))}</select></label>
      </div>
      <div className="overflow-x-auto rounded-xl border border-white/10"><table className="w-full min-w-[850px] text-left text-xs sm:text-sm"><thead className="bg-white/[.05] text-[11px] uppercase tracking-wide text-slate-400"><tr>{translateNode(['Timestamp','Event','Type','Device','Risk Level','Confidence','Status'].map(h => <th className="px-4 py-4 font-semibold" key={h} scope="col">{translateNode(h)}</th>))}</tr></thead><tbody className="divide-y divide-white/10">{translateNode(visible.map(entry => <tr key={entry.id} className="hover:bg-white/[.035]"><td className="whitespace-nowrap px-4 py-4 text-slate-300">{translateNode(formatTime(entry.timestamp))}</td><td className="px-4 py-4 font-medium text-white">{translateNode(entry.event)}</td><td className="px-4 py-4 text-cyan-200">{translateNode(entry.type)}</td><td className="px-4 py-4 text-slate-300">{translateNode(entry.device)}</td><td className="px-4 py-4 text-slate-400">{translateNode(entry.riskLevel ?? '—')}</td><td className="px-4 py-4 text-slate-400">{translateNode(entry.confidence == null ? '—' : `${entry.confidence}%`)}</td><td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${entry.status === 'Failed' ? 'bg-rose-400/10 text-rose-300' : 'bg-cyan-400/10 text-cyan-200'}`}>{translateNode(entry.status)}</span></td></tr>))}</tbody></table>{translateNode(!visible.length && <div className="px-5 py-12 text-center text-sm text-slate-400"><ShieldAlert className="mx-auto mb-3 text-slate-500"/>{translate("Aucun événement correspondant dans la source sélectionnée.")}</div>)}</div>
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400"><span>{translateNode(filtered.length ? `${(current - 1) * LIMIT + 1}–${Math.min(current * LIMIT, filtered.length)} sur ${filtered.length}` : '0 résultat')}{translate(" · Page ")}{translateNode(current)}{translate("/")}{translateNode(pages)}</span><div className="flex gap-2"><button className="btn-secondary disabled:opacity-40" disabled={current <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>{translate("Précédent")}</button><button className="btn-secondary disabled:opacity-40" disabled={current >= pages} onClick={() => setPage(p => Math.min(pages, p + 1))}>{translate("Suivant")}</button></div></div>
    </section>
    <p className="text-xs leading-5 text-slate-400">{translate("Seuls les événements de cycle de session et d'envoi API sont journalisés ici. Les niveaux de risque, les scores de confiance, les événements d'authentification et les audits historiques nécessitent des données supplémentaires du backend. Les journaux sont conservés uniquement en mémoire et disparaissent au rechargement.")}</p>
  </div>;
}
