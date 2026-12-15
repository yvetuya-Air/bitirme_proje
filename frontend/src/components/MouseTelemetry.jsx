import { getExperimentSession, newExperimentSession } from '../store/experimentSession';
import { useAuth } from '../context/AuthContext';
import { translate, translateNode, useLanguage } from '../i18n/index.js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MousePointer2, Play, Square, Send, RotateCcw, ShieldCheck } from 'lucide-react';
import { createId } from '../utils/id.js';
import { sendTelemetry } from '../services/api';
import { ingestSecurityResponse } from '../store/securityResponse';

const BATCH_SIZE = 50;
const MAX_EVENTS = 5000;
const round = (value) => Math.round(value * 100) / 100;
const mean = (values) => values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
const fmt = (value, unit = '') => `${round(value)}${unit}`;

export default function MouseTelemetry({ research } = {}) { useLanguage();
  const { user } = useAuth();
  const [sessionId, setSessionId] = useState(() => research?.sessionId ?? getExperimentSession(user?.id));
  useEffect(() => { setSessionId(research?.sessionId ?? getExperimentSession(user?.id)); }, [research?.sessionId, user?.id]);
  const [targetIndex, setTargetIndex] = useState(0);
  const [targetsHit, setTargetsHit] = useState(0);
  const areaRef = useRef(null);
  const sessionRef = useRef({ started: 0, lastMove: null, lastClick: null, batchIds: new Map(), totalDistance: 0, clicks: 0, movements: 0, intervals: [], speeds: [], events: [], sentCount: 0, sessionId: '' });
  const activeRef = useRef(false);
  const [phase, setPhase] = useState('idle');
  const [revision, setRevision] = useState(0);
  const [cursor, setCursor] = useState(null);
  const [path, setPath] = useState([]);
  const [message, setMessage] = useState('Les événements ne sont collectés que dans la zone ci-dessous.');
  const [sending, setSending] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (phase !== 'collecting') return;
    const timer = setInterval(() => {
      setElapsed((performance.now() - sessionRef.current.started) / 1000);
      setRevision(v => v + 1);
    }, 350);
    return () => clearInterval(timer);
  }, [phase]);

  const start = () => {
    if (sending) return;
    const currentId = research?.sessionId ?? getExperimentSession(user?.id);
    setSessionId(currentId);
    setTargetIndex(0); setTargetsHit(0);
    sessionRef.current = { started: performance.now(), lastMove: null, lastClick: null, batchIds: new Map(), totalDistance: 0, clicks: 0, movements: 0, intervals: [], speeds: [], events: [], sentCount: 0, sessionId: currentId };
    activeRef.current = true;
    setPhase('collecting'); setRevision(0); setPath([]); setCursor(null); setElapsed(0);
    setMessage('Collecte en cours. Déplacez la souris et cliquez uniquement dans la zone.');
  };

  const stop = () => {
    activeRef.current = false;
    setElapsed((performance.now() - sessionRef.current.started) / 1000);
    setPhase('stopped');
    setMessage('Collecte arrêtée. Vous pouvez envoyer les paquets volontairement.');
  };

  const locate = (event) => {
    const bounds = areaRef.current.getBoundingClientRect();
    return {
      x: round(Math.max(0, Math.min(bounds.width, event.clientX - bounds.left))),
      y: round(Math.max(0, Math.min(bounds.height, event.clientY - bounds.top))),
      nx: Math.max(0, Math.min(100, (event.clientX - bounds.left) / bounds.width * 100)),
      ny: Math.max(0, Math.min(100, (event.clientY - bounds.top) / bounds.height * 100)),
    };
  };

  const record = useCallback((eventType, nativeEvent) => {
    if (!activeRef.current || sending) return;
    const s = sessionRef.current;
    if (s.events.length >= MAX_EVENTS) {
      activeRef.current = false;
      setPhase('stopped');
      setMessage(`Limite de ${MAX_EVENTS} événements atteinte. Arrêt automatique.`);
      return;
    }
    const point = locate(nativeEvent);
    const now = performance.now();
    let distance = null, interval = null, speed = null, direction = null;
    let acceleration = null, turn = null, clickInterval = null;
    if (eventType === 'mousemove') {
      if (s.lastMove) {
        const dx = point.x - s.lastMove.x, dy = point.y - s.lastMove.y;
        distance = Math.hypot(dx, dy);
        interval = now - s.lastMove.t;
        if (interval > 0 && distance > 0) {
          speed = Math.min(1e6, distance * 1000 / interval);
          direction = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
          if (s.lastMove.speed !== null) {
            acceleration = Math.max(-1e9, Math.min(1e9, (speed - s.lastMove.speed) * 1000 / interval));
            turn = Math.abs((direction - s.lastMove.direction + 540) % 360 - 180);
          }
          s.totalDistance += distance;
          s.intervals.push(interval);
          s.speeds.push(speed);
        }
      }
      s.movements++;
      s.lastMove = { x: point.x, y: point.y, t: now, speed, direction };
      setCursor({ x: point.nx, y: point.ny });
      setPath(previous => [...previous.slice(-119), { x: point.nx, y: point.ny }]);
    }
    if (eventType === 'click') {
      s.clicks++;
      if (s.lastClick !== null && now - s.lastClick <= 3600000) clickInterval = now - s.lastClick;
      s.lastClick = now;
    }
    s.events.push({
      timestamp: Date.now(), event: eventType, x: point.x, y: point.y,
      speed, distance, acceleration, direction_change: turn, click_interval_ms: clickInterval,
      interval_ms: interval === null ? null : round(interval),
      button: eventType === 'mousemove' ? null : nativeEvent.button,
    });
    setRevision(v => v + 1);
  }, [sending]);

  const send = async () => {
    if (phase !== 'stopped' || sending || (research && targetsHit !== 6)) return;
    const s = sessionRef.current;
    if (research && s.sentCount === 0) {
      s.events = s.events.filter(event => event.speed !== null);
      setRevision(value => value + 1);
    }
    if (s.sentCount >= s.events.length) { setMessage('Aucun nouvel événement à envoyer.'); return; }
    setSending(true);
    try {
      while (s.sentCount < s.events.length) {
        const batch = s.events.slice(s.sentCount, s.sentCount + BATCH_SIZE);
        // Never send raw coordinates or clicked targets: only derived timing/motion signals.
        const safeBatch = batch.map(ev => ({ timestamp: ev.timestamp, event: ev.event,
          speed: ev.speed, distance: ev.distance, acceleration: ev.acceleration,
          direction_change: ev.direction_change, click_interval_ms: ev.click_interval_ms }));
        if (!s.batchIds.has(s.sentCount)) s.batchIds.set(s.sentCount, createId());
        const payload = { session_id: s.sessionId, batch_id: s.batchIds.get(s.sentCount), keyboard_events: [], mouse_events: safeBatch };
        const result = research ? await research.send(payload) : await sendTelemetry(payload);
        if (!research) ingestSecurityResponse(result, { source: 'telemetry', sessionId: s.sessionId });
        s.sentCount += batch.length;
        setRevision(v => v + 1);
      }
      setMessage(research ? `${s.sentCount} événements reçus pour l’étude.` : `${s.sentCount} événements confirmés par FastAPI. Session : ${s.sessionId}. Regarde Audit Logs et Behavioral Security pour les résultats.`);
    } catch (error) {
      const detail = error.response?.data?.detail;
      setMessage(`Envoi interrompu (${error.response?.status ?? 'réseau'}) : ${typeof detail === 'string' ? detail : error.message}. ${s.sentCount} événements confirmés; les autres restent en mémoire. Vérifiez /docs.`);
    } finally { setSending(false); }
  };

  const reset = () => {
    if (sending) return;
    activeRef.current = false;
    sessionRef.current = { started: 0, lastMove: null, lastClick: null, batchIds: new Map(), totalDistance: 0, clicks: 0, movements: 0, intervals: [], speeds: [], events: [], sentCount: 0, sessionId: '' };
    setTargetsHit(0); setTargetIndex(0);
    setPath([]); setCursor(null); setElapsed(0); setPhase('idle'); setRevision(v => v + 1);
    setMessage('Session effacée localement.');
  };

  const metrics = useMemo(() => {
    const s = sessionRef.current;
    const seconds = phase === 'collecting' ? elapsed : elapsed || 0;
    const averageFeature = (key, transform = value => value) => {
      const values = s.events.flatMap(event => event[key] == null ? [] : [transform(event[key])]);
      return values.length ? mean(values) : null;
    };
    return { acceleration: averageFeature('acceleration', Math.abs), turn: averageFeature('direction_change'),
      clickInterval: averageFeature('click_interval_ms'), speed: mean(s.speeds), distance: s.totalDistance, clicks: s.clicks,
      frequency: seconds ? s.movements / seconds : 0,
      averageMovement: mean(s.intervals), count: s.events.length, sent: s.sentCount };
  // revision tracks mutable ref updates from native mouse events.
  }, [revision, elapsed, phase]);

  const points = path.map(p => `${p.x},${p.y}`).join(' ');
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.2em] text-cyan-400">{translate("Day 3 / Behavioral Biometrics")}</p>
          <h1 className="mt-2 text-3xl font-bold text-white">{translate("Mouse Tracking")}</h1>
          <p className="mt-2 text-sm text-slate-400">{translate("Étude des mouvements, clics et rythmes de pointage dans une zone volontaire.")}</p>
        </div>
        <span className="rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-2 text-xs text-cyan-200">{translateNode(phase === 'collecting' ? '● Collecte active' : phase === 'stopped' ? '■ Arrêtée' : '○ En attente')}</span>
      </div>

      <section className="panel space-y-3">
        <p className="font-semibold text-white">Parcours guidé de la souris</p>
        <p className="text-sm text-slate-400">Session commune avec le clavier : <code className="break-all text-cyan-300">{sessionId}</code></p>
        <p className="text-sm text-slate-400">Clique les cibles numérotées dans l'ordre, puis effectue des déplacements naturels. Cibles atteintes : <strong className="text-white">{targetsHit}</strong>. Arrête et envoie les données pour compléter la session commencée au clavier.</p>
        {!research && <button type="button" className="btn-secondary disabled:opacity-40" disabled={phase === 'collecting' || sending} onClick={() => { reset(); setSessionId(newExperimentSession(user?.id)); setTargetIndex(0); setTargetsHit(0); }}>Nouvelle session expérimentale</button>}
      </section>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn-primary disabled:cursor-not-allowed disabled:opacity-40" onClick={start} disabled={phase === 'collecting' || sending}><Play size={16}/>{translate(" Start Collection")}</button>
        <button type="button" className="btn-secondary disabled:opacity-40" onClick={stop} disabled={phase !== 'collecting'}><Square size={15}/>{translate(" Stop Collection")}</button>
        <button type="button" className="btn-secondary disabled:opacity-40" onClick={send} disabled={phase !== 'stopped' || sending || metrics.sent >= metrics.count || (research && targetsHit !== 6)}><Send size={15}/> {translateNode(sending ? 'Envoi…' : 'Send Data')}</button>
        <button type="button" className="btn-secondary disabled:opacity-40" onClick={reset} disabled={sending || phase === 'collecting'}><RotateCcw size={15}/>{translate(" Effacer")}</button>
      </div>

      {!research && <div className="grid grid-cols-2 gap-3 xl:grid-cols-5">
        {translateNode([
          ['Mouse Speed', fmt(metrics.speed, ' px/s')],
          ['Mouse Distance', fmt(metrics.distance, ' px')],
          ['Number of Clicks', metrics.clicks],
          ['Movement Frequency', fmt(metrics.frequency, ' /s')],
          ['Average Movement Time', fmt(metrics.averageMovement, ' ms')],
          ['Accélération absolue moyenne', metrics.acceleration === null ? '—' : fmt(metrics.acceleration, ' px/s²')],
          ['Changement de direction moyen', metrics.turn === null ? '—' : fmt(metrics.turn, '°')],
          ['Intervalle moyen entre clics', metrics.clickInterval === null ? '—' : fmt(metrics.clickInterval, ' ms')],
        ].map(([label, value]) => <div className="panel" key={label}><p className="text-xs text-slate-400">{translateNode(label)}</p><p className="mt-3 text-2xl font-bold text-white">{translateNode(value)}</p></div>))}
      </div>}

      <section className="panel space-y-3">
        <div className="flex items-center justify-between gap-4"><h2 className="text-lg font-semibold text-white">{translate("Live Mouse Movement")}</h2>{!research && <span className="text-xs text-slate-400">{translate("Trajectoire des 120 derniers points")}</span>}</div>
        <div ref={areaRef} aria-label={translate("Zone de suivi de la souris")} role="region"
          onMouseMove={e => record('mousemove', e)} onMouseDown={e => record('mousedown', e)}
          onMouseUp={e => record('mouseup', e)} onClick={e => record('click', e)}
          className={`relative h-72 overflow-hidden rounded-xl border border-cyan-500/25 bg-[#081729] sm:h-96 ${phase === 'collecting' ? 'cursor-crosshair' : 'cursor-default'}`}
          style={{ backgroundImage: 'linear-gradient(#1a385244 1px, transparent 1px), linear-gradient(90deg, #1a385244 1px, transparent 1px)', backgroundSize: '30px 30px' }}>
          {phase === 'collecting' && targetsHit < 6 && <button type="button"
            aria-label={`Cible ${targetIndex + 1} sur 6`}
            title={`Cible ${targetIndex + 1} / 6`}
            onClick={() => { setTargetsHit(v => v + 1); setTargetIndex(v => Math.min(5, v + 1)); }}
            className="absolute z-10 flex size-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-cyan-500/80 font-bold text-slate-950 shadow-[0_0_18px_#22d3ee]"
            style={{ left: `${[18, 76, 40, 85, 25, 63][targetIndex]}%`, top: `${[22, 30, 72, 78, 58, 18][targetIndex]}%` }}>
            {targetIndex + 1}
          </button>}
          {!research && <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
            <polyline points={points} fill="none" stroke="#22d3ee" strokeWidth="0.45" vectorEffect="non-scaling-stroke" opacity="0.85" />
          </svg>}
          {translateNode(!research && cursor && <span className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-cyan-400 shadow-[0_0_18px_#22d3ee]" style={{ left: `${cursor.x}%`, top: `${cursor.y}%` }} />)}
          {translateNode(phase !== 'collecting' && <div className="pointer-events-none absolute inset-0 grid place-items-center text-center text-sm text-slate-400">{translateNode(phase === 'idle' ? 'Cliquez sur Start Collection pour commencer' : 'Collecte arrêtée')}</div>)}
        </div>
        {!research && <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-400"><span>{translateNode(metrics.count)}{translate(" événements dans le buffer · ")}{translateNode(metrics.sent)}{translate(" confirmés par API")}</span><span>{translateNode(fmt(elapsed, ' s'))}{translate(" · Paquets de ")}{translateNode(BATCH_SIZE)}</span></div>}
      </section>

      <div className="panel flex items-start gap-3 text-sm text-slate-300"><ShieldCheck className="mt-0.5 shrink-0 text-emerald-400" size={19}/><div><p className="font-semibold text-white">{translate("Collecte limitée et envoi contrôlé")}</p><p className="mt-1 text-slate-400">{translate("Aucune écoute globale et aucun envoi automatique par mouvement. Les positions sont relatives à la zone, stockées en mémoire jusqu'à l'envoi volontaire; maximum ")}{translateNode(MAX_EVENTS)}{translate(" événements. Aucun clic à l'extérieur n'est enregistré.")}</p><p className="mt-3 break-words text-cyan-300" role="status">{translateNode(message)}</p></div></div>
    </div>
  );
}
