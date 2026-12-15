import { createId } from '../utils/id.js';
import { translate, translateNode, useLanguage, getLocale } from '../i18n/index.js';
import { ingestSecurityResponse } from '../store/securityResponse';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Keyboard, MousePointer2, Play, Square, Send, ShieldCheck } from 'lucide-react';
import { sendTelemetry } from '../services/api';
import { addAuditLog } from '../store/auditLogs';
import { publishSecuritySession, clearSecuritySession } from '../store/securitySession';

const SOURCE_SENTENCE = 'La sécurité des élections dépend de chaque interaction numérique.';
const MAX_PER_MODALITY = 1500;
const round = n => Math.round(n * 100) / 100;
const mean = a => a.length ? a.reduce((s, n) => s + n, 0) / a.length : 0;
const format = (n, suffix = '') => Number.isFinite(n) ? `${round(n)}${suffix}` : '—';
const newSession = () => ({ id: createId(), started: 0, finished: null, keyboard: [], mouse: [], downs: new Map(), lastKeyDown: null, lastKeyUp: null, lastMouse: null, distance: 0, clicks: 0, chars: 0, backspaces: 0 });

export default function DualModalTelemetry() { useLanguage();
  const [SENTENCE] = useState(() => translate(SOURCE_SENTENCE));
  const session = useRef(newSession());
  const collecting = useRef(false);
  const field = useRef(null);
  const surface = useRef(null);
  const [phase, setPhase] = useState('idle');
  const [typed, setTyped] = useState('');
  const [revision, setRevision] = useState(0);
  const [duration, setDuration] = useState(0);
  const [cursor, setCursor] = useState(null);
  const [trail, setTrail] = useState([]);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [feedback, setFeedback] = useState('Aucune donnée collectée.');

  useEffect(() => {
    if (phase !== 'collecting') return;
    const timer = setInterval(() => {
      setDuration((performance.now() - session.current.started) / 1000);
      setRevision(n => n + 1);
    }, 250);
    return () => clearInterval(timer);
  }, [phase]);

  const start = () => {
    if (sending) return;
    const s = newSession();
    setAnalysis(null);
    s.started = performance.now();
    s.startedAt = Date.now();
    clearSecuritySession();
    publishSecuritySession({ sessionId: s.id, phase: 'collecting', startedAt: s.startedAt });
    addAuditLog({ event: 'Dual-modal collection started', type: 'Security', status: 'Started', sessionId: s.id });
    session.current = s;
    collecting.current = true;
    setPhase('collecting'); setTyped(''); setCursor(null); setTrail([]);
    setRevision(0); setDuration(0); setSent(false); setFeedback('Collecte active uniquement dans les deux zones de test.');
    requestAnimationFrame(() => field.current?.focus());
  };

  const stop = () => {
    if (!collecting.current) return;
    collecting.current = false;
    session.current.finished = Date.now();
    publishSecuritySession({ phase: 'stopped', endedAt: session.current.finished });
    addAuditLog({ event: 'Dual-modal collection stopped', type: 'Security', status: 'Completed', sessionId: session.current.id });
    session.current.downs.clear();
    setPhase('stopped'); setRevision(n => n + 1);
    setDuration((performance.now() - session.current.started) / 1000);
    setFeedback('Session arrêtée. Vérifiez les événements avant l’envoi volontaire.');
  };

  const onKeyDown = e => {
    if (!collecting.current || e.repeat || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    const s = session.current;
    if (s.keyboard.length >= MAX_PER_MODALITY) { stop(); setFeedback('Limite clavier atteinte, collecte arrêtée.'); return; }
    const key = e.key.length === 1 ? 'character' : e.key === 'Backspace' ? 'Backspace' : null;
    if (!key || s.downs.has(e.code)) return;
    const now = performance.now();
    const flight = s.lastKeyUp == null ? null : round(now - s.lastKeyUp);
    const interval = s.lastKeyDown == null ? null : round(now - s.lastKeyDown);
    s.downs.set(e.code, now);
    s.keyboard.push({ timestamp: Date.now(), key, event: 'keydown', dwell_time: null, flight_time: flight, interval_ms: interval });
    s.lastKeyDown = now;
    if (key === 'Backspace') s.backspaces += 1;
    else s.chars += 1;
    setRevision(n => n + 1);
  };

  const onKeyUp = e => {
    if (!collecting.current || e.isComposing) return;
    const s = session.current;
    const startTime = s.downs.get(e.code);
    if (startTime == null) return;
    s.downs.delete(e.code);
    if (s.keyboard.length >= MAX_PER_MODALITY) { stop(); return; }
    const now = performance.now();
    s.keyboard.push({ timestamp: Date.now(), key: e.key === 'Backspace' ? 'Backspace' : 'character', event: 'keyup', dwell_time: round(now - startTime), flight_time: null });
    s.lastKeyUp = now;
    setRevision(n => n + 1);
  };

  const recordMouse = (kind, e) => {
    if (!collecting.current || !surface.current) return;
    const s = session.current;
    if (s.mouse.length >= MAX_PER_MODALITY) { stop(); setFeedback('Limite souris atteinte, collecte arrêtée.'); return; }
    const rect = surface.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    const now = performance.now();
    let distance = 0, interval = null, speed = 0, direction = null;
    if (kind === 'mousemove') {
      if (s.lastMouse) {
        const dx = x - s.lastMouse.x, dy = y - s.lastMouse.y;
        distance = Math.hypot(dx, dy);
        interval = now - s.lastMouse.t;
        speed = interval > 0 ? distance * 1000 / interval : 0;
        direction = round((Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360);
        s.distance += distance;
      }
      s.lastMouse = { x, y, t: now };
      const point = { x: rect.width ? x / rect.width * 100 : 0, y: rect.height ? y / rect.height * 100 : 0 };
      setCursor(point);
      setTrail(prev => [...prev.slice(-99), point]);
    }
    if (kind === 'click') s.clicks += 1;
    s.mouse.push({ timestamp: Date.now(), event: kind, x: round(x), y: round(y), distance: round(distance), speed: round(speed), direction, interval_ms: interval == null ? null : round(interval), button: kind === 'mousemove' ? null : e.button });
    setRevision(n => n + 1);
  };

  const metrics = useMemo(() => {
    const s = session.current;
    const dwell = s.keyboard.filter(e => e.dwell_time != null).map(e => e.dwell_time);
    const flight = s.keyboard.filter(e => e.flight_time != null && e.flight_time >= 0).map(e => e.flight_time);
    const speed = s.mouse.filter(e => e.event === 'mousemove' && e.interval_ms > 0).map(e => e.speed);
    const intervals = s.mouse.filter(e => e.event === 'mousemove' && e.interval_ms > 0).map(e => e.interval_ms);
    const avgFlight = mean(flight);
    const stdev = Math.sqrt(mean(flight.map(n => (n - avgFlight) ** 2)));
    const consistency = flight.length >= 2 && avgFlight ? Math.max(0, 100 - stdev / avgFlight * 100) : null;
    const timeline = [
      ...s.keyboard.map((event, index) => ({ ...event, kind: 'Keyboard', index })),
      ...s.mouse.map((event, index) => ({ ...event, kind: 'Mouse', index })),
    ].sort((a,b) => a.timestamp - b.timestamp || (a.kind === b.kind ? a.index - b.index : a.kind.localeCompare(b.kind)));
    return { dwell: mean(dwell), flight: avgFlight, consistency, typingSpeed: duration ? (s.chars / 5) * 60 / duration : 0, mouseSpeed: mean(speed), mouseInterval: mean(intervals), distance: s.distance, clicks: s.clicks, keys: s.keyboard.length, moves: s.mouse.length, timeline, interaction: `${s.keyboard.length} clavier / ${s.mouse.length} souris` };
  }, [revision, duration]);

  // Publication uniquement des agrégats : pas de touches, coordonnées ni trajectoires brutes.
  useEffect(() => {
    const s = session.current;
    if (!s.started) return;
    const buckets = (events, predicate) => {
      const start = s.startedAt;
      const counts = new Map();
      for (const evt of events) {
        if (!predicate(evt)) continue;
        const second = Math.floor((evt.timestamp - start) / 1000);
        if (second < 0) continue;
        counts.set(second, (counts.get(second) || 0) + 1);
      }
      return [...counts].sort((a,b) => a[0]-b[0]).slice(-40).map(([second,count]) => ({ second, count }));
    };
    publishSecuritySession({
      sessionId: s.id,
      keyboardCount: s.keyboard.length,
      mouseCount: s.mouse.length,
      keyboardPresses: s.chars + s.backspaces,
      mouseMoves: s.mouse.filter(e => e.event === 'mousemove').length,
      clicks: s.clicks,
      typingSpeed: metrics.keys ? metrics.typingSpeed : null,
      typingRhythm: metrics.consistency,
      mouseSpeed: metrics.moves ? metrics.mouseSpeed : null,
      mouseDistance: metrics.distance,
      lastEventAt: Math.max(0, ...s.keyboard.slice(-1).map(e => e.timestamp), ...s.mouse.slice(-1).map(e => e.timestamp)) || null,
      keyboardActivity: buckets(s.keyboard, e => e.event === 'keydown'),
      mouseActivity: buckets(s.mouse, e => e.event === 'mousemove'),
    });
  }, [revision, duration, metrics]);

  const send = async () => {
    if (phase !== 'stopped' || sent || sending) return;
    const s = session.current;
    if (!s.keyboard.length && !s.mouse.length) return;
    setSending(true); setFeedback('Envoi en cours…');
    const payload = {
      session_id: s.id,
      batch_id: s.id,
      keyboard_events: s.keyboard.map(({event, dwell_time, flight_time}) => ({
        event, dwell_time: dwell_time <= 60000 ? dwell_time : null,
        flight_time: flight_time <= 60000 ? flight_time : null,
      })),
      mouse_events: s.mouse.map(({event, speed, distance, interval_ms}) => ({
        event, speed: event === 'mousemove' && interval_ms > 0 ? Math.min(1e6, speed) : null, distance,
      })),
      timestamp: new Date(s.finished).toISOString(),
    };
    try {
      const apiResult = await sendTelemetry(payload);
      ingestSecurityResponse(apiResult, {source: 'telemetry', sessionId: s.id});
      setSent(true);
      setFeedback(`Session duale reçue par FastAPI. État : ${apiResult.behavioral_status}. Référence : ${apiResult.baseline_sessions} sessions.`);
      setAnalysis(apiResult);
      addAuditLog({ event: 'Telemetry API request accepted', type: 'Security', status: 'Sent', sessionId: s.id });
    } catch (error) {
      const status = error.response?.status;
      addAuditLog({ event: `Telemetry API request failed${status ? ` (HTTP ${status})` : ' (network)'}`, type: 'Security', status: 'Failed', sessionId: s.id });
      setFeedback(status === 422 ? 'HTTP 422 : adapter le payload au schéma Pydantic de /docs. Les données restent en mémoire.' : `Envoi non confirmé (${status ? `HTTP ${status}` : 'réseau / CORS'}). Les données restent en mémoire.`);
    } finally { setSending(false); }
  };

  const points = trail.map(p => `${p.x},${p.y}`).join(' ');
  return <div className="space-y-6">
    <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/5 p-4 text-sm text-slate-300 flex gap-3"><ShieldCheck className="shrink-0 text-cyan-300"/><p>{translate("Collecte volontaire limitée aux zones de test, sans mots de passe ni écoute globale. Les caractères tapés ne sont pas transmis : seule la catégorie « character » et les durées le sont. Aucune identité n'est authentifiée par ces indicateurs.")}</p></div>
    <div className="flex flex-wrap gap-3 items-center">
      <button type="button" className="btn-primary disabled:opacity-40" disabled={phase === 'collecting' || sending} onClick={start}><Play size={16}/>{translate(" Start Collection")}</button>
      <button type="button" className="btn-secondary disabled:opacity-40" disabled={phase !== 'collecting'} onClick={stop}><Square size={16}/>{translate(" Stop Collection")}</button>
      <button type="button" className="btn-secondary disabled:opacity-40" disabled={phase !== 'stopped' || sending || sent || (!metrics.keys && !metrics.moves)} onClick={send}><Send size={16}/> {translateNode(sending ? 'Sending…' : 'Send Data')}</button>
      <span className="text-xs text-slate-400">{translate("Session : ")}<code className="text-cyan-300 break-all">{session.current.id}</code>{translate(" · ")}{translateNode(format(duration, ' s'))}{translate(" · ")}{translateNode(phase)}</span>
    </div>
    <p className="text-sm text-cyan-200" role="status">{translateNode(feedback)}</p>
    {analysis?.unusual_features?.length > 0 && <ul className="space-y-1 text-sm text-amber-200">
      {analysis.unusual_features.map(key => {
        const { observed, historical_median: reference } = analysis.feature_comparison[key];
        const label = {
          average_dwell_ms: 'Durée d’appui (ms)',
          average_flight_ms: 'Intervalle entre frappes (ms)',
          average_mouse_speed: 'Vitesse souris (px/s)',
        }[key];
        return <li key={key}>{translate(label)} · {observed} mesuré, {reference} médiane historique</li>;
      })}
    </ul>}
    <div className="grid gap-4 xl:grid-cols-3">
      <section className="panel space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-bold"><Keyboard className="text-cyan-300"/>{translate(" KEYBOARD BEHAVIOR")}</h2>
        <p className="text-sm text-slate-400">{translate("Type the following text")}</p>
        <p className="rounded-lg bg-slate-950/40 border border-white/10 p-3 text-sm text-cyan-100">{SENTENCE}</p>
        <textarea ref={field} className="field min-h-28" value={typed} maxLength={SENTENCE.length + 30} disabled={phase !== 'collecting'} onKeyDown={onKeyDown} onKeyUp={onKeyUp} onPaste={e => e.preventDefault()} onDrop={e => e.preventDefault()} onChange={e => setTyped(e.target.value)} spellCheck={false} autoComplete="off" placeholder={translate("Recopiez la phrase ici (sans données privées)")}/>
        <Metric label={translate("Typing Speed")} value={format(metrics.typingSpeed, ' WPM')}/>
        <Metric label={translate("Typing Rhythm")} value={metrics.consistency == null ? '—' : format(metrics.consistency, ' %')}/>
        <Metric label={translate("Average Dwell")} value={metrics.keys ? format(metrics.dwell, ' ms') : '—'}/>
        <Metric label={translate("Average Flight")} value={metrics.keys ? format(metrics.flight, ' ms') : '—'}/>
      </section>
      <section className="panel space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-bold"><Activity className="text-cyan-300"/>{translate(" BEHAVIORAL IDENTITY")}</h2>
        <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/5 p-5 text-center"><p className="text-xs uppercase tracking-widest text-cyan-300">{translate("Dual-modal session")}</p><p className="mt-3 text-3xl font-bold">{translateNode(metrics.keys + metrics.moves)}</p><p className="mt-1 text-sm text-slate-400">{translate("Événements synchronisés")}</p></div>
        <Metric label={translate("Typing Speed")} value={format(metrics.typingSpeed, ' WPM')}/>
        <Metric label={translate("Typing Rhythm")} value={metrics.consistency == null ? '—' : format(metrics.consistency, ' %')}/>
        <Metric label={translate("Mouse Speed")} value={format(metrics.mouseSpeed, ' px/s')}/>
        <Metric label={translate("Mouse Movement")} value={format(metrics.distance, ' px')}/>
        <Metric label={translate("Interaction Pattern")} value={metrics.interaction}/>
        <p className="text-xs leading-5 text-slate-400">{translate("Profil descriptif, pas une authentification ni une prédiction de risque. Les timestamps proviennent de la même horloge du navigateur.")}</p>
      </section>
      <section className="panel space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-bold"><MousePointer2 className="text-cyan-300"/>{translate(" MOUSE BEHAVIOR")}</h2>
        <p className="text-sm text-slate-400">{translate("Live Mouse Movement · Déplacez la souris ici.")}</p>
        <div ref={surface} role="region" aria-label={translate("Zone de mesure des mouvements")} className="relative h-56 overflow-hidden rounded-xl border border-cyan-500/30 bg-slate-950/50 cursor-crosshair" onMouseMove={e => recordMouse('mousemove',e)} onMouseDown={e => recordMouse('mousedown',e)} onMouseUp={e => recordMouse('mouseup',e)} onClick={e => recordMouse('click',e)} style={{ backgroundImage:'linear-gradient(#16405c66 1px, transparent 1px),linear-gradient(90deg,#16405c66 1px,transparent 1px)', backgroundSize:'28px 28px' }}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full"><polyline points={points} stroke="#22d3ee" strokeWidth=".5" vectorEffect="non-scaling-stroke" fill="none"/></svg>
          {translateNode(cursor && <span className="absolute pointer-events-none size-3 rounded-full bg-cyan-300 ring-2 ring-white -translate-x-1/2 -translate-y-1/2" style={{left:`${cursor.x}%`,top:`${cursor.y}%`}}/>)}
        </div>
        <Metric label={translate("Mouse Speed")} value={format(metrics.mouseSpeed, ' px/s')}/>
        <Metric label={translate("Mouse Movement")} value={format(metrics.distance, ' px')}/>
        <Metric label={translate("Mouse Clicks")} value={metrics.clicks}/>
        <Metric label={translate("Movement Interval")} value={format(metrics.mouseInterval, ' ms')}/>
      </section>
    </div>
    <section className="panel">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4"><h2 className="text-lg font-semibold">{translate("Timeline synchronisée")}</h2><span className="text-xs text-slate-400">{translateNode(metrics.timeline.length)}{translate(" événements · les 80 derniers affichés")}</span></div>
      <div className="max-h-96 overflow-auto space-y-2" aria-label={translate("Timeline des événements")}>
        {translateNode(metrics.timeline.length ? metrics.timeline.slice(-80).map((item,i) => <div key={`${item.kind}-${item.index}`} className="flex items-center gap-3 rounded-lg bg-slate-950/30 px-3 py-2 text-xs sm:text-sm">
          <span className="w-28 shrink-0 text-slate-500 tabular-nums">{translateNode(new Date(item.timestamp).toLocaleTimeString(getLocale(),{hour12:false,fractionalSecondDigits:3}))}</span>
          <span className={`size-2 shrink-0 rounded-full ${item.kind === 'Keyboard' ? 'bg-cyan-400' : 'bg-violet-400'}`}/>
          <span className="font-semibold text-slate-200">{translateNode(item.kind)}</span>
          <span className="text-slate-400">{translateNode(item.event === 'mousemove' ? 'movement' : item.event)} {translateNode(item.kind === 'Keyboard' ? `(${item.key})` : '')}</span>
        </div>) : <p className="text-sm text-slate-500">{translate("Lancez la collecte puis interagissez avec les deux zones.")}</p>)}
      </div>
    </section>
  </div>;
}
function Metric({label,value}) { useLanguage(); return <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-2 text-sm"><span className="text-slate-400">{translateNode(label)}</span><span className="font-semibold text-white text-right">{translateNode(value)}</span></div>; }
