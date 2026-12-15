import { translate, translateNode, useLanguage } from '../i18n/index.js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Keyboard, Play, Square, Send, ShieldCheck } from 'lucide-react';
import { createId } from '../utils/id.js';
import { sendTelemetry } from '../services/api';
import { ingestSecurityResponse } from '../store/securityResponse';
import { useAuth } from '../context/AuthContext';
import { getExperimentSession, newExperimentSession } from '../store/experimentSession';

const SOURCE_PROMPT = 'La sécurité numérique commence par des gestes attentifs et réguliers.';
const round = (n) => n == null ? null : Math.round(n * 100) / 100;
const average = (arr) => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
const variance = (arr) => {
  const center = average(arr);
  return average(arr.map(x => (x - center) ** 2));
};
const display = (n, suffix = '') => n == null ? '—' : `${round(n)}${suffix}`;

export default function KeyboardTelemetry({ research } = {}) { useLanguage();
  const { user } = useAuth();
  const [sessionId, setSessionId] = useState(() => research?.sessionId ?? getExperimentSession(user?.id));
  useEffect(() => { setSessionId(research?.sessionId ?? getExperimentSession(user?.id)); }, [research?.sessionId, user?.id]);
  const [PROMPT] = useState(() => research ? SOURCE_PROMPT : translate(SOURCE_PROMPT));
  const [phase, setPhase] = useState('idle');
  const [typed, setTyped] = useState('');
  const [events, setEvents] = useState([]);
  const [clock, setClock] = useState(0);
  const [status, setStatus] = useState(null);
  const [sending, setSending] = useState(false);
  const fieldRef = useRef(null);
  const phaseRef = useRef('idle');
  const startedRef = useRef(null);
  const pressedRef = useRef(new Map());
  const lastDownRef = useRef(null);
  const lastUpRef = useRef(null);
  const eventsRef = useRef([]);
  const batchId = useRef(null);
  const lastInput = useRef(null);
  const sentRef = useRef(false);

  const setPhaseSafe = useCallback((next) => { phaseRef.current = next; setPhase(next); }, []);

  useEffect(() => {
    if (phase !== 'collecting') return;
    const id = window.setInterval(() => setClock(performance.now()), 250);
    return () => window.clearInterval(id);
  }, [phase]);

  const start = () => {
    setSessionId(research?.sessionId ?? getExperimentSession(user?.id));
    pressedRef.current.clear();
    eventsRef.current = [];
    batchId.current = createId();
    lastInput.current = null;
    lastDownRef.current = null;
    lastUpRef.current = null;
    startedRef.current = performance.now();
    sentRef.current = false;
    setEvents([]);
    setTyped('');
    setClock(startedRef.current);
    setStatus(null);
    setPhaseSafe('collecting');
    requestAnimationFrame(() => fieldRef.current?.focus());
  };

  const stop = () => {
    if (phaseRef.current !== 'collecting') return;
    pressedRef.current.clear();
    setClock(performance.now());
    setPhaseSafe('stopped');
  };

  const record = (item) => {
    if (eventsRef.current.length >= 2000) { stop(); return; }
    eventsRef.current = [...eventsRef.current, item];
    setEvents(eventsRef.current);
  };

  const onKeyDown = (e) => {
    if (phaseRef.current !== 'collecting' || e.repeat || e.isComposing) return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const now = performance.now();
    // Ne collecter que les événements de la zone de recopie (jamais de listener global).
    // Le texte demandé est public, mais on évite de conserver d'autres touches sensibles.
    const key = e.key === 'Backspace' ? 'Backspace' : (e.key.length === 1 ? 'Character' : 'Other');
    if (key === 'Other') return;
    pressedRef.current.set(e.code, { t: now, key });
    const flight = lastUpRef.current == null ? null : now - lastUpRef.current;
    const interval = lastDownRef.current == null ? null : now - lastDownRef.current;
    record({ timestamp: Date.now(), key, event: 'keydown', dwell_time: null, flight_time: flight == null ? null : round(Math.max(0, flight)), interval_time: round(interval) });
    lastDownRef.current = now;
  };

  const onKeyUp = (e) => {
    if (phaseRef.current !== 'collecting' || e.isComposing) return;
    const down = pressedRef.current.get(e.code);
    if (!down) return;
    const now = performance.now();
    pressedRef.current.delete(e.code);
    record({ timestamp: Date.now(), key: down.key, event: 'keyup', dwell_time: round(now - down.t), flight_time: null });
    lastUpRef.current = now;
  };

  const onChange = (e) => {
    if (phaseRef.current !== 'collecting') return;
    // Empêche les collages et les saisies longues hors protocole.
    const value = e.target.value.slice(0, PROMPT.length + 30);
    lastInput.current = performance.now();
    setTyped(value);
  };

  const keydown = events.filter(e => e.event === 'keydown');
  const dwell = events.flatMap(e => e.dwell_time == null ? [] : [e.dwell_time]);
  const flight = events.flatMap(e => e.flight_time == null ? [] : [e.flight_time]);
  const duration = startedRef.current == null ? 0 : Math.max(1, ((lastInput.current ?? clock) - startedRef.current) / 1000);
  const corrected = [...typed].filter((letter, i) => letter !== PROMPT[i]).length;
  const backspaces = keydown.filter(e => e.key === 'Backspace').length;
  const speed = typed.length ? (typed.length / 5) / (duration / 60) : 0;
  // Régularité : 100 = frappe très régulière, sur la variation des temps entre touches.
  const consistency = flight.length < 2 || !average(flight) ? null : Math.max(0, 100 - Math.sqrt(variance(flight)) / average(flight) * 100);
  const chart = useMemo(() => dwell.slice(-36), [events]);
  const maxBar = Math.max(1, ...chart);

  const send = async () => {
    if (phaseRef.current !== 'stopped' || !eventsRef.current.length || sentRef.current) return;
    setSending(true);
    setStatus(null);
    // Backend contract: one shared session_id for keyboard and mouse, no raw text/keys.
    const safeEvents = eventsRef.current.map(ev => ({
      timestamp: ev.timestamp,
      event: ev.event,
      dwell_time: ev.dwell_time <= 60000 ? ev.dwell_time : null,
      flight_time: ev.flight_time <= 60000 ? ev.flight_time : null,
    }));
    const payload = {
      session_id: sessionId,
      batch_id: batchId.current,
      typing_speed_wpm: round(speed),
      typing_consistency: round(consistency),
      keyboard_events: safeEvents,
      mouse_events: [],
    };
    // À adapter exclusivement au contrat Pydantic réellement défini par /docs.
    try {
      const result = research ? await research.send(payload) : await sendTelemetry(payload);
      if (!research) ingestSecurityResponse(result, { source: 'telemetry', sessionId: payload.session_id });
      sentRef.current = true;
      setStatus({ kind: 'success', message: research ? `${result.key_samples} durées d’appui et ${result.flight_samples} intervalles enregistrés pour l’étude.` : `FastAPI : ${result.keyboard_events_received} mesures reçues. Statut : ${result.behavioral_status}. Sessions de référence : ${result.baseline_sessions}.` });
    } catch (err) {
      const code = err.response?.status;
      setStatus({ kind: 'error', message: code === 422
        ? 'FastAPI répond 422 : les mesures ne respectent pas les limites de validation.'
        : `Envoi échoué${code ? ` (HTTP ${code})` : ''}. Vérifie le serveur et CORS.` });
    } finally { setSending(false); }
  };

  const metrics = [
    ['Typing Speed', display(round(speed), ' WPM')],
    ['Keys Pressed', keydown.length],
    ['Average Dwell Time', dwell.length ? display(average(dwell), ' ms') : '—'],
    ['Average Flight Time', flight.length ? display(average(flight), ' ms') : '—'],
    ['Typing Consistency', display(consistency, ' %')],
  ];

  return <div className="space-y-6">
    <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/5 p-5 text-sm text-slate-300">
      <div className="mb-2 flex items-center gap-2 font-semibold text-cyan-300"><ShieldCheck size={18}/>{translate(" Confidentialité de la collecte")}</div>{translate(" La saisie est limitée à cette zone de test. Ne tape aucun mot de passe ni donnée privée. Les données restent en mémoire jusqu'à l'envoi volontaire. Les temps sont mesurés en millisecondes et aucune écoute globale du clavier n'est activée. ")}</div>

    <section className="panel space-y-3">
      <p className="font-semibold text-white">Exercice guidé : clavier + souris dans une même session</p>
      <p className="text-sm text-slate-400">Identifiant de session : <code className="break-all text-cyan-300">{sessionId}</code></p>
      {!research && <><p className="text-sm text-slate-400">Recopie le texte, arrête puis envoie. Va ensuite dans Mouse Tracking et utilise le même identifiant. Crée une nouvelle session uniquement après les deux envois. Pour constituer une référence statistique, réalise au moins 5 sessions complètes.</p>
      <button type="button" className="btn-secondary disabled:opacity-40" disabled={phase === 'collecting' || sending} onClick={() => { setSessionId(newExperimentSession(user?.id)); eventsRef.current=[]; setEvents([]); setTyped(''); sentRef.current=false; setStatus(null); setPhaseSafe('idle'); }}>Nouvelle session expérimentale</button></>}
    </section>
    <section className="panel space-y-5">
      <div className="flex items-center gap-2 text-xl font-semibold"><Keyboard className="text-cyan-300"/>{translate(" Keyboard Behavioral Biometrics")}</div>
      <div>
        <div className="mb-2 text-sm font-bold text-slate-200">{translate("Type the following text")}</div>
        <p className="rounded-xl border border-white/10 bg-slate-950/40 p-4 text-lg leading-8 text-cyan-100">{PROMPT}</p>
      </div>
      <label className="block space-y-2">
        <span className="text-sm text-slate-400">{translate("Zone de recopie")}</span>
        <textarea ref={fieldRef} value={typed} onChange={onChange} onKeyDown={onKeyDown} onKeyUp={onKeyUp}
          onPaste={e => e.preventDefault()} onDrop={e => e.preventDefault()}
          disabled={phase !== 'collecting'} spellCheck={false} autoComplete="off" autoCorrect="off" autoCapitalize="off"
          placeholder={translate(phase === 'collecting' ? 'Commence à recopier ici…' : 'Clique sur Start Collection pour saisir…')}
          className="field min-h-32 resize-y" aria-label={translate("Texte à recopier")} />
      </label>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn-primary disabled:cursor-not-allowed disabled:opacity-40" onClick={start} disabled={phase === 'collecting' || sending}><Play size={16}/>{translate(" Start Collection")}</button>
        <button type="button" className="btn-secondary disabled:opacity-40" onClick={stop} disabled={phase !== 'collecting'}><Square size={16}/>{translate(" Stop Collection")}</button>
        <button type="button" className="btn-secondary disabled:opacity-40" onClick={send} disabled={phase !== 'stopped' || !events.length || sending || sentRef.current}><Send size={16}/> {translateNode(sending ? 'Sending…' : 'Send Data')}</button>
      </div>
      <div className="text-sm text-slate-400">{translate("État : ")}<span className="text-cyan-300">{translateNode(phase === 'idle' ? 'Prêt' : phase === 'collecting' ? 'Collecte en cours' : 'Collecte arrêtée')}</span>{!research && <>{translate(" · Différences visibles : ")}{translateNode(corrected)}{translate(" · Retours arrière : ")}{translateNode(backspaces)}</>}</div>
      {translateNode(status && <p role="status" className={`rounded-xl p-3 text-sm ${status.kind === 'success' ? 'bg-emerald-400/10 text-emerald-300' : 'bg-rose-400/10 text-rose-300'}`}>{translateNode(status.message)}</p>)}
    </section>

    {!research && <>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {translateNode(metrics.map(([name, val]) => <div className="panel" key={name}><div className="mb-3 text-sm text-slate-400">{translateNode(name)}</div><div className="text-2xl font-bold text-white">{translateNode(val)}</div></div>))}
    </div>
    <section className="panel">
      <div className="mb-2 flex items-center gap-2 text-lg font-semibold"><Activity className="text-cyan-300"/>{translate(" Live Dwell Time")}</div>
      <p className="mb-5 text-sm text-slate-400">{translate("Durée d'appui des 36 dernières touches relâchées (ms). Graphe alimenté exclusivement par ta saisie réelle.")}</p>
      <div className="flex h-52 items-end gap-1 rounded-xl border border-white/10 bg-slate-950/25 p-4" role="img" aria-label={translate("Graphique des durées d'appui clavier")}>
        {translateNode(chart.length ? chart.map((d, i) => <div key={i} title={`${round(d)} ms`} className="min-w-0 flex-1 rounded-t-sm bg-gradient-to-t from-blue-600 to-cyan-300" style={{ height: `${Math.max(2, d / maxBar * 100)}%` }}/>) : <div className="m-auto text-sm text-slate-500">{translate("Le graphique apparaîtra pendant la saisie.")}</div>)}
      </div>
    </section></>}
  </div>;
}
