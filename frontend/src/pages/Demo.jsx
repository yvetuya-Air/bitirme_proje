import { useEffect, useState } from 'react';
import { PageTitle, Panel } from '../components/Panel';
import { api, apiErrorMessage } from '../services/api';

const FEATURES = [
  ['average_dwell_ms', 'Durée moyenne d’appui', 'ms'],
  ['average_flight_ms', 'Intervalle moyen entre frappes', 'ms'],
  ['average_mouse_speed', 'Vitesse moyenne de la souris', 'px/s'],
];

const SCENARIOS = { regular: 'Régulier', fast: 'Rapide', slow_irregular: 'Lent et irrégulier' };
const STAGES = { incomplete: 'Collecte incomplète', reference: 'Apprentissage', comparison: 'Comparaison' };
const number = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 3 });
const format = value => value == null ? '—' : number.format(value);

export default function Demo() {
  const [demo, setDemo] = useState(null);
  const [selected, setSelected] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    api.get('/demo/timeline', { signal: controller.signal, silent: true })
      .then(({ data }) => setDemo(data))
      .catch(failure => { if (!controller.signal.aborted) setError(apiErrorMessage(failure)); });
    return () => controller.abort();
  }, []);

  const history = demo?.sessions ?? [];
  const last = history.length - 1;
  const current = history[selected];

  useEffect(() => {
    if (!playing || selected >= last) return;
    const timer = setTimeout(() => {
      setSelected(selected + 1);
      if (selected + 1 === last) setPlaying(false);
    }, 2200);
    return () => clearTimeout(timer);
  }, [playing, selected, last]);

  function select(index) {
    setPlaying(false);
    setSelected(index);
  }

  return <div className="space-y-6">
    <PageTitle title="Données synthétiques — Démonstration"
      description="Rejeu d’une expérience simulée. Ces résultats illustrent le moteur statistique et ne mesurent pas la précision biométrique."/>
    <p className="rounded-lg border border-cyan-400/30 px-4 py-2 text-sm text-cyan-100">Démonstration avec données synthétiques</p>
    {error && <p role="alert" className="text-rose-300">{error}</p>}
    {!current && !error && <p role="status">Chargement de la démonstration…</p>}
    {current && <>
      <Panel title="Rejouer l’expérience" subtitle={`Profil fictif ${demo.subject} · Graine fixe ${demo.seed}`}>
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" onClick={() => { setSelected(0); setPlaying(true); }}>Rejouer depuis le début</button>
          <button className="btn-secondary" disabled={!playing} onClick={() => setPlaying(false)}>Pause</button>
          <button className="btn-secondary" disabled={selected === last} onClick={() => select(selected + 1)}>Session suivante</button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {history.map((session, index) => session.kind === 'comparison' && <button
            key={session.id} className="btn-secondary aria-pressed:border-cyan-400"
            aria-pressed={index === selected} onClick={() => select(index)}>
            {SCENARIOS[session.scenario]}
          </button>)}
        </div>
      </Panel>

      <Decision session={current} threshold={demo.threshold} index={selected}/>

      <Panel title="Historique des sessions" subtitle="Les trois comparaisons utilisent le même profil de référence formé par les cinq sessions d’apprentissage.">
        <div className="grid gap-5 xl:grid-cols-3">
          {FEATURES.map(([key, label, unit]) => <HistoryChart key={key}
            feature={key} label={label} unit={unit} history={history} selected={selected} select={select}/>)}
        </div>
        <ol className="mt-5 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {history.map((session, index) => <li key={session.id}>
            <button className="btn-secondary w-full justify-start text-left aria-pressed:border-cyan-400"
              aria-pressed={selected === index} onClick={() => select(index)}>
              {index + 1} · {STAGES[session.kind]}{session.kind === 'comparison' && ` · ${SCENARIOS[session.scenario]}`}
            </button>
          </li>)}
        </ol>
      </Panel>
    </>}
  </div>;
}

function HistoryChart({ feature, label, unit, history, selected, select }) {
  const maximum = Math.max(1, ...history.map(session => session.features[feature] ?? 0));
  return <figure className="space-y-2 rounded-xl border border-white/10 p-3">
    <figcaption className="text-sm font-semibold">{label} ({unit})</figcaption>
    {history.map((session, index) => {
      const value = session.features[feature];
      return <button key={session.id} aria-label={`Session ${index + 1}, ${label}, ${format(value)} ${unit}`}
        aria-pressed={selected === index} onClick={() => select(index)}
        className="grid w-full grid-cols-[1.25rem_1fr_4.5rem] items-center gap-2 rounded p-1 text-right text-sm aria-pressed:bg-cyan-400/15">
        <span>{index + 1}</span>
        <span aria-hidden="true" className="h-2 rounded bg-white/5">
          <span className="block h-full rounded bg-cyan-400" style={{ width: `${100 * (value ?? 0) / maximum}%` }}/>
        </span>
        <span className="tabular-nums">{format(value)}</span>
      </button>;
    })}
  </figure>;
}

function Decision({ session, threshold, index }) {
  const analysis = session.analysis;
  const comparison = analysis.feature_comparison ?? {};
  const featuresAbove = analysis.unusual_features ?? [];
  const explanation = {
    INSUFFICIENT_DATA: 'La comparaison manque de mesures exploitables. La première session illustre l’absence de mouvements de souris.',
    LEARNING: 'Cette session alimente la référence. Il faut cinq sessions complètes avant une comparaison.',
    CONSISTENT: 'Moins de deux caractéristiques atteignent le seuil.',
    POTENTIAL_ANOMALY: 'Au moins deux caractéristiques atteignent le seuil.',
  };

  return <Panel title={`Session ${index + 1} · ${STAGES[session.kind]} · ${SCENARIOS[session.scenario]}`}>
    <div className="space-y-4">
      <div role="status">
        <p className="font-mono font-semibold text-cyan-200">{analysis.behavioral_status}</p>
        <p className="text-sm text-slate-300">{explanation[analysis.behavioral_status]}</p>
      </div>
      <p className="text-sm text-slate-300">{analysis.baseline_sessions} sessions de référence disponibles · Seuil {format(threshold)}</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[44rem] text-left text-sm">
          <thead>
            <tr>{['Caractéristique', 'Mesure', 'Médiane de référence', 'Dispersion (MAD)', 'Échelle', 'Écart normalisé', 'Seuil atteint'].map(label =>
              <th key={label} scope="col" className="p-2 text-slate-300">{label}</th>
            )}</tr>
          </thead>
          <tbody>{FEATURES.map(([key, label, unit]) => {
            const feature = comparison[key];
            const value = session.features[key];
            return <tr key={key} className="border-t border-white/10">
              <th scope="row" className="p-2 font-medium">{label} ({unit})</th>
              <td className="p-2">{format(value)}</td>
              <td className="p-2">{format(feature?.historical_median)}</td>
              <td className="p-2">{format(feature?.historical_mad)}</td>
              <td className="p-2">{format(feature?.normalization_scale)}</td>
              <td className="p-2">{format(feature?.deviation)}</td>
              <td className={`p-2 ${featuresAbove.includes(key) ? 'font-semibold text-amber-300' : 'text-slate-300'}`}>
                {feature ? (featuresAbove.includes(key) ? 'Oui' : 'Non') : '—'}
              </td>
            </tr>;
          })}</tbody>
        </table>
      </div>
      <p className="text-xs text-slate-400">La MAD est la médiane des écarts absolus à la médiane. L’échelle combine cette dispersion et un plancher avant normalisation.</p>
    </div>
  </Panel>;
}
