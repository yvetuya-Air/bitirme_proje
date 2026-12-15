import { useEffect, useState } from 'react';
import { PageTitle, Panel } from '../components/Panel';
import { api, apiErrorMessage } from '../services/api';

const modelNames = { statistical: 'Médiane / MAD', isolation: 'Isolation Forest' };
const partitions = { validation: 'Validation synthétique', test: 'Test synthétique' };
const measures = {
  average_dwell_ms: ['Durée moyenne d’appui', 'ms'],
  average_flight_ms: ['Intervalle moyen entre frappes', 'ms'],
  average_mouse_speed: ['Vitesse moyenne de la souris', 'px/s'],
};
const number = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 3 });
const percent = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 1 });

export default function ModelComparison() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [split, setSplit] = useState('test');
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api.get('/ml-experiment/synthetic-comparison', { signal: controller.signal, silent: true })
      .then(response => setData(response.data))
      .catch(failure => { if (!controller.signal.aborted) setError(apiErrorMessage(failure)); });
    return () => controller.abort();
  }, []);

  const partition = data?.partitions[split];
  const observation = partition?.observations[selected];

  return <div className="space-y-6">
    <PageTitle title="Comparaison des modèles" description="Données synthétiques — banc d’essai distinct du DEMO et de l’étude volontaire."/>
    <p className="rounded-lg border border-cyan-400/30 px-4 py-2 text-sm text-cyan-100">Démonstration avec données synthétiques</p>
    {error && <p role="alert" className="text-rose-300">{error}</p>}
    {!data && !error && <p role="status">Calcul du banc synthétique…</p>}
    {data && <>
      <Panel title="Étude humaine">
        <p className="font-mono text-amber-200">{data.pilot.status}</p>
        <p className="mt-2 text-sm">Le protocole prévoit {data.pilot.planned_sessions} sessions d’apprentissage par personne. Le garde-fou expérimental exige {data.pilot.experimental_minimum} sessions admissibles au minimum. Ce nombre ne garantit pas une taille d’étude suffisante. Les métriques humaines sont indisponibles.</p>
      </Panel>
      <Panel title="Banc synthétique" subtitle={`Graine des données ${data.data_seed} · scikit-learn ${data.sklearn_version}`}>
        <div className="flex flex-wrap gap-2">
          {Object.entries(partitions).map(([key, label]) => <button key={key} type="button" className="btn-secondary aria-pressed:border-cyan-400"
            aria-pressed={split === key} onClick={() => { setSplit(key); setSelected(0); }}>{label}</button>)}
        </div>
        <p className="mt-3 text-sm">{data.training.sessions} sessions d’apprentissage communes · {partition.pairs} essais par classe · {partition.excluded_pairs} paires exclues.</p>
        <p className="mt-2 text-sm text-slate-300">Les étiquettes sont générées. Les résultats vérifient le pipeline sur ce jeu et n’estiment pas la précision biométrique.</p>
      </Panel>

      {observation && <Panel title="Mesures et décisions par observation">
        <label className="block text-sm font-semibold">Observation synthétique
          <select className="field mt-2 max-w-md" value={selected} onChange={event => setSelected(Number(event.target.value))}>
            {partition.observations.map((item, index) => <option key={item.id} value={index}>{item.id} · {item.label === 'genuine' ? 'Intra' : 'Inter'}</option>)}
          </select>
        </label>
        <dl className="mt-4 grid gap-4 sm:grid-cols-3">
          {Object.entries(measures).map(([key, [label, unit]]) => <div key={key}>
            <dt className="text-sm text-slate-300">{label}</dt>
            <dd className="font-semibold">{number.format(observation.features[key])} {unit}</dd>
          </div>)}
        </dl>
        <p className="mt-4 text-sm text-slate-400">Chaque graphique utilise sa propre échelle. Les scores bruts des deux méthodes ne se comparent pas entre eux.</p>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          {Object.keys(modelNames).map(key => <Score key={key}
            name={modelNames[key]} result={observation[key]} threshold={data.thresholds[key]}
            scores={partition.observations.map(item => item[key].score)}/>)}
        </div>
      </Panel>}

      <Panel title="Erreurs et temps de calcul" subtitle="Mêmes observations admissibles pour les deux méthodes. Aucun réglage sur la validation ou le test.">
        <div className="grid gap-4 lg:grid-cols-2">
          {Object.keys(modelNames).map(key => <section key={key} className="space-y-3 rounded-xl border border-white/10 p-4">
            <h3 className="font-semibold">{modelNames[key]}</h3>
            <p className="text-sm">{data.training.sessions} références · {partition.observations.length} observations scorées</p>
            <p className="text-sm">Préparation{key === 'isolation' && ' et entraînement'} · {number.format(data.training.preparation_ms[key])} ms</p>
            <p className="text-sm">Prédiction totale sur la partition · {number.format(partition.prediction_ms[key])} ms</p>
            <Metrics metrics={partition.metrics[key]}/>
          </section>)}
        </div>
        <p className="mt-4 text-xs text-slate-400">Le temps statistique de prédiction inclut le calcul des médianes et de la MAD. Les temps varient selon la machine. Les intervalles sont calculés sur les essais du générateur synthétique.</p>
      </Panel>
    </>}
  </div>;
}

function Score({ name, result, threshold, scores }) {
  const low = Math.min(threshold, ...scores);
  const high = Math.max(threshold, ...scores);
  const position = value => high === low ? 50 : 100 * (value - low) / (high - low);

  return <figure className="space-y-3 rounded-xl border border-white/10 p-4">
    <figcaption className="font-semibold">{name}</figcaption>
    <p className="text-sm">Score {number.format(result.score)} · seuil {number.format(threshold)} · {result.rejected ? 'Rejet expérimental' : 'Acceptation expérimentale'}</p>
    <div aria-hidden="true" className="relative h-3 rounded bg-white/10">
      <span className="absolute top-0 h-3 rounded bg-cyan-400" style={{ width: `${position(result.score)}%` }}/>
      <span className="absolute -top-1 h-5 border-l-2 border-amber-300" style={{ left: `${position(threshold)}%` }}/>
    </div>
    <p className="flex justify-between text-xs text-slate-400"><span>{number.format(low)}</span><span>{number.format(high)}</span></p>
  </figure>;
}

function Metrics({ metrics }) {
  if (!metrics) return <p>Données étiquetées insuffisantes.</p>;
  return <>
    {['far', 'frr', 'eer'].map(name => {
      const result = metrics[name];
      return <div key={name} className="space-y-1 text-sm">
        <p>{name.toUpperCase()} · {percent.format(result.estimate)} · IC 95 % {result.ci95.map(percent.format).join(' à ')} · n = {result.n}</p>
        <div aria-hidden="true" className="h-2 rounded bg-white/10">
          <div className="h-full rounded bg-cyan-400" style={{ width: `${result.estimate * 100}%` }}/>
        </div>
      </div>;
    })}
    <table className="w-full text-left text-sm">
      <caption className="my-2 text-left font-semibold">Matrice de confusion</caption>
      <thead><tr><th scope="col">Étiquette</th><th scope="col">Acceptés</th><th scope="col">Rejetés</th></tr></thead>
      <tbody>
        <tr><th scope="row">Intra</th><td>{metrics.confusion.genuine_accepted}</td><td>{metrics.confusion.genuine_rejected}</td></tr>
        <tr><th scope="row">Inter</th><td>{metrics.confusion.impostor_accepted}</td><td>{metrics.confusion.impostor_rejected}</td></tr>
      </tbody>
    </table>
  </>;
}
