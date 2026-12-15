import { getExperimentSession } from '../store/experimentSession';
import { useSecurityResponse } from '../store/securityResponse';
import { useAuth } from '../context/AuthContext';
import { translate, translateNode, useLanguage, getLocale } from '../i18n/index.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, CircleCheck, CircleAlert, CircleX, ScanFace, ShieldCheck, RefreshCw, Send, Square, VideoOff } from 'lucide-react';
import { verifyLiveness, apiErrorMessage } from '../services/api';
import { addAuditLog } from '../store/auditLogs';

const stages = ['Aperçu caméra (facultatif)', 'Demander le statut à FastAPI', 'Afficher le résultat'];
const behaviorLabels = {
  INSUFFICIENT_DATA: 'Données insuffisantes',
  LEARNING: 'Apprentissage',
  CONSISTENT: 'Analyse effectuée : profil cohérent',
  POTENTIAL_ANOMALY: 'Analyse effectuée : écart potentiel',
};
export default function IdentityVerification() { useLanguage();
  const video = useRef(null);
  const stream = useRef(null);
  const { user } = useAuth();
  const latestSession = useSecurityResponse().sessionId;
  const [cameraReady, setCameraReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(-1);
  const [decision, setDecision] = useState(null);
  const [behavior, setBehavior] = useState(null);
  const [message, setMessage] = useState('Consultez le statut auprès de FastAPI. Vous pouvez aussi ouvrir l’aperçu local de la caméra.');
  const [verifiedAt, setVerifiedAt] = useState(null);
  const stopCamera = useCallback(() => {
    stream.current?.getTracks().forEach(track => track.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
    setCameraReady(false);
  }, []);
  useEffect(() => () => { stream.current?.getTracks().forEach(track => track.stop()); }, []);
  async function prepareCamera() {
    setStep(0);
    if (!navigator.mediaDevices?.getUserMedia) {
      setMessage('Caméra indisponible. Utilisez localhost ou HTTPS et un navigateur compatible.');
      return;
    }
    try {
      const media = await navigator.mediaDevices.getUserMedia({video: {facingMode: 'user'}, audio: false});
      stream.current?.getTracks().forEach(track => track.stop());
      stream.current = media;
      if (video.current) { video.current.srcObject = media; await video.current.play(); }
      setCameraReady(true);
      setMessage('Caméra prête. L’aperçu reste dans le navigateur.');
    } catch (error) {
      setCameraReady(false);
      setMessage(`Accès caméra impossible : ${error.name === 'NotAllowedError' ? 'autorisation refusée' : error.message}`);
    }
  }
  async function verify() {
    if (busy) return;
    setBusy(true);
    setDecision(null);
    setBehavior(null);
    setVerifiedAt(null);
    setStep(1);
    const sessionId = latestSession ?? getExperimentSession(user?.id);
    try {
      const response = await verifyLiveness({ session_id: sessionId });
      const result = response.verification_status ?? 'UNAVAILABLE';
      setDecision(result);
      setBehavior(response.behavioral_status);
      setVerifiedAt(response.timestamp);
      setStep(2);
      setMessage(result === 'UNAVAILABLE' ? 'Le moteur de vérification faciale et de vivacité est indisponible.' : 'Résultat retourné par FastAPI.');
      addAuditLog({ event: `Identity verification: ${result}`, type: 'Authentication', status: result, sessionId });
    } catch (error) {
      setDecision('ERROR');
      setMessage(apiErrorMessage(error));
      addAuditLog({ event: 'Identity verification request failed', type: 'Authentication', status: 'Error', sessionId });
    } finally {
      setBusy(false);
    }
  }
  const verdict = decision === 'VERIFIED'
    ? {text: 'Vérification effectuée', color: 'text-emerald-300 border-emerald-400/30 bg-emerald-400/10', Icon: CircleCheck}
    : decision === 'SUSPICIOUS'
    ? {text: 'WARNING', color: 'text-amber-300 border-amber-400/30 bg-amber-400/10', Icon: CircleAlert}
    : decision === 'FAILED'
    ? {text: 'Échec', color: 'text-rose-300 border-rose-400/30 bg-rose-400/10', Icon: CircleX}
    : {text: decision === 'ERROR' ? 'Erreur technique' : decision === 'UNAVAILABLE' ? 'Non disponible' : 'Non évalué', color: 'text-slate-300 border-white/10 bg-white/5', Icon: ScanFace};
  return <div className="space-y-5">
    <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
      <section className="panel space-y-4">
        <div className="flex items-center justify-between gap-3"><h2 className="font-semibold text-white">{translate("Live Camera Verification")}</h2><span className="text-xs text-slate-400">{translate("Autorisation explicite")}</span></div>
        <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-2xl border border-cyan-400/15 bg-slate-950">
          <video ref={video} muted playsInline autoPlay className={`h-full w-full object-cover ${cameraReady ? '' : 'hidden'}`} aria-label={translate("Aperçu de la caméra")} />
          {translateNode(!cameraReady && <div className="flex flex-col items-center gap-3 text-slate-400"><VideoOff size={43}/><p className="text-sm">{translate("Camera off")}</p></div>)}
          {translateNode(busy && <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/55"><div className="h-20 w-20 animate-pulse rounded-full border-4 border-cyan-300/80"/><span className="text-sm font-semibold text-cyan-100">{translate("Verification in progress…")}</span></div>)}
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-secondary" type="button" onClick={prepareCamera} disabled={busy}><Camera size={16}/> {translateNode(cameraReady ? 'Restart camera' : 'Prepare camera')}</button>
          <button className="btn-primary disabled:cursor-not-allowed disabled:opacity-40" type="button" disabled={busy} onClick={verify}><Send size={16}/> {translateNode(busy ? 'Verifying…' : 'Consulter le statut')}</button>
          <button className="btn-secondary disabled:opacity-40" type="button" disabled={!cameraReady || busy} onClick={stopCamera}><Square size={15}/>{translate(" Stop camera")}</button>
        </div>
        <p role="status" className="min-h-10 text-sm leading-6 text-slate-300">{translateNode(message)}</p>
        <p className="text-xs leading-5 text-slate-500">{translate("L’aperçu de la caméra reste local. La requête transmet l’identifiant de session.")}</p>
      </section>
      <section className="panel space-y-5"><h2 className="font-semibold text-white">{translate("Verification Pipeline")}</h2>
        <ol className="space-y-3">{translateNode(stages.map((label,index)=><li key={label} className={`flex items-center gap-3 rounded-xl border p-3 text-sm transition-colors ${step === index ? 'border-cyan-400/40 bg-cyan-400/10 text-cyan-100' : step > index ? 'border-emerald-400/20 bg-emerald-400/5 text-slate-200' : 'border-white/5 bg-white/[.025] text-slate-400'}`}><span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${step > index ? 'bg-emerald-400/15 text-emerald-300' : 'bg-white/10'}`}>{translateNode(step > index ? <CircleCheck size={17}/> : index + 1)}</span><span>{translateNode(label)}</span>{translateNode(busy && step === index && <RefreshCw size={16} className="ml-auto animate-spin text-cyan-300"/>)}</li>))}</ol>
        <p className="text-xs leading-5 text-slate-500">{translate("Les étapes sont des états d’interface. Une requête HTTP réussie ne prouve pas l'identité : seule une décision explicite du backend est affichée comme vérifiée.")}</p>
      </section>
    </div>
    <section className="panel space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-lg font-bold">{translate("Identity Verification Result")}</h2><p className="mt-1 text-xs text-slate-400">{translateNode(verifiedAt ? `Dernière réponse : ${new Date(verifiedAt).toLocaleString(getLocale())}` : 'Aucun résultat reçu')}</p></div><div className={`inline-flex items-center gap-2 rounded-xl border px-4 py-3 font-bold ${verdict.color}`}><verdict.Icon size={20}/>{translateNode(verdict.text)}</div></div>
      <div className="grid gap-4 sm:grid-cols-3">
        {['Identity Confidence', 'Liveness Confidence', 'Behavioral Confidence'].map(label => <div key={label} className="rounded-xl border border-white/10 bg-white/[.035] p-4">
          <p className="text-xs text-slate-400">{translate(label)}</p>
          <p className="mt-3 text-lg font-bold">{translate('Non disponible')}</p>
          {label === 'Behavioral Confidence' && <p className="mt-1 text-sm text-slate-400">{translate(behaviorLabels[behavior] ?? 'Non évalué')}</p>}
        </div>)}
      </div>
    </section>
  </div>;
}
