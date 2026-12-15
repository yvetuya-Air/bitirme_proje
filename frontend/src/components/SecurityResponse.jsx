import { translate, translateNode, useLanguage } from '../i18n/index.js';
import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Lock, ShieldAlert, ShieldQuestion, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { bandForConfidence, useSecurityResponse } from '../store/securityResponse';

const copy = {
  NORMAL: { label: 'NORMAL', message: 'Your behavior matches your normal profile.', color: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200', Icon: CheckCircle2 },
  WARNING: { label: 'WARNING', message: 'Unusual behavior detected.', color: 'border-amber-400/30 bg-amber-400/10 text-amber-200', Icon: AlertTriangle },
  SUSPICIOUS: { label: 'SUSPICIOUS', message: 'Security verification required.', color: 'border-rose-400/30 bg-rose-400/10 text-rose-200', Icon: ShieldAlert },
  LOCKED: { label: 'LOCKED', message: 'The backend has reported a locked session.', color: 'border-rose-500/60 bg-rose-500/15 text-rose-100', Icon: Lock },
  UNKNOWN: { label: 'UNVERIFIED', message: 'No authoritative session status has been received from FastAPI.', color: 'border-slate-400/25 bg-slate-400/10 text-slate-200', Icon: ShieldQuestion },
};

export default function SecurityResponse() { useLanguage();
  const result = useSecurityResponse();
  const [dismissedKey, setDismissedKey] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const behavioralMessages = {
    LEARNING: 'Learning your habits. More keyboard and mouse sessions are needed.',
    INSUFFICIENT_DATA: 'Collect more keyboard and mouse samples, then send your session.',
    CONSISTENT: 'No significant behavioral deviation detected. Identity remains unverified.',
    POTENTIAL_ANOMALY: 'A behavioral deviation was detected. Review is recommended; identity remains unverified.',
  };
  const current = result.state === 'UNKNOWN'
    ? { ...copy.UNKNOWN, message: result.source
      ? behavioralMessages[result.behavioralStatus] ?? 'Server response received. Behavioral identity verification is unavailable.'
      : 'Start a keyboard and mouse collection, then send it for analysis.' }
    : copy[result.state] ?? copy.UNKNOWN;
  const hint = bandForConfidence(result.confidence);
  const key = `${result.updatedAt}:${result.state}`;
  const alert = result.state === 'WARNING' || result.state === 'SUSPICIOUS' || result.state === 'LOCKED';
  const modalOpen = alert && dismissedKey !== key;
  useEffect(() => { if (!alert) setShowDetails(false); }, [alert]);
  function acknowledge() { setDismissedKey(key); setShowDetails(false); }
  return <>
    <section role="status" aria-live="polite" className={`mb-6 flex flex-wrap items-center gap-3 rounded-2xl border p-4 ${current.color}`}>
      <current.Icon size={21} className="shrink-0" />
      <div className="min-w-0 flex-1"><p className="text-sm font-bold tracking-wide">{translateNode(current.label)}{translate(" · ")}{translateNode(current.message)}</p>
        <p className="mt-1 text-xs opacity-85">{translateNode(result.confidence === null ? 'No calibrated confidence score is available' : `Confidence: ${result.confidence}% · Suggested band: ${hint} (UI only)`)}{translate(" · ")}{translateNode(result.source ? `Source: ${result.source}` : 'Awaiting API response')}</p>
      </div>
      {translateNode(alert && <button type="button" onClick={() => { setDismissedKey(null); setShowDetails(true); }} className="rounded-lg border border-current px-3 py-2 text-xs">{translate("View alert")}</button>)}
    </section>
    {translateNode((modalOpen || showDetails) && alert && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 p-4" role="presentation">
      <section role="alertdialog" aria-modal="true" aria-labelledby="security-alert-heading" aria-describedby="security-alert-description" className="w-full max-w-lg rounded-2xl border border-amber-400/30 bg-[#10223a] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4"><h2 id="security-alert-heading" className="flex items-center gap-2 text-xl font-bold text-white"><AlertTriangle className="text-amber-300"/>{translate(" SECURITY ALERT")}</h2><button type="button" onClick={acknowledge} aria-label={translate("Close alert")}><X size={20}/></button></div>
        <p id="security-alert-description" className="mt-4 text-slate-200">{translate("An unusual behavioral pattern has been detected.")}</p>
        <p className="mt-2 text-sm text-slate-400">{translate("Backend state: ")}<strong className="text-white">{translateNode(result.state)}</strong>{translate(". An acknowledgement does not change the backend decision or unlock a session.")}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link to="/security-verification" onClick={acknowledge} className="btn-primary">{translate("Verify Identity")}</Link>
          <button type="button" onClick={acknowledge} className="btn-secondary">{translate("Continue Session")}</button>
          <button type="button" disabled title={translate("A backend lock endpoint is required")} className="btn-secondary cursor-not-allowed opacity-50">{translate("Lock Session")}</button>
        </div>
        <p className="mt-3 text-xs text-slate-400">{translate("Lock Session is unavailable until FastAPI exposes an authenticated session-lock endpoint. Continue Session only dismisses this browser alert.")}</p>
      </section>
    </div>)}
  </>;
}
