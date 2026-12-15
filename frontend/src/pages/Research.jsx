import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import KeyboardTelemetry from '../components/KeyboardTelemetry';
import MouseTelemetry from '../components/MouseTelemetry';
import { PageTitle, Panel } from '../components/Panel';
import { apiErrorMessage } from '../services/api';
import {
  acceptResearchConsent, completeResearchSession, getParticipation, getPilotProgress, getResearchEvaluation,
  openResearchSession, sendResearchMeasures, withdrawResearchConsent,
} from '../services/research';

const partitionNames = { train: 'Apprentissage', validation: 'Validation', test: 'Test' };
const noticeLabels = {
  contact: 'Contact du responsable',
  retention: 'Durée de conservation',
  data_access: 'Personnes habilitées',
  backups_exports: 'Sauvegardes et exports',
  institutional_validation: 'Validation du protocole et de la notice par l’établissement',
};
const percent = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 1 });

export default function Research() {
  const { user } = useAuth();
  const [study, setStudy] = useState(null);
  const [consent, setConsent] = useState(false);
  const [confirmWithdrawal, setConfirmWithdrawal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [task, setTask] = useState('keyboard');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [evaluation, setEvaluation] = useState({});
  const [pilotProgress, setPilotProgress] = useState(null);
  const active = study?.sessions.find(session => !session.complete);
  const completed = study?.sessions.filter(session => session.complete).length ?? 0;
  const canCollect = study?.pilot.ready && study?.consent_current;

  async function run(action) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (failure) {
      setError(apiErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => { void run(async () => setStudy(await getParticipation())); }, []);

  function updateSession(result) {
    setStudy(previous => {
      const alreadyListed = previous.sessions.some(session => session.session_id === result.session_id);
      return {
        ...previous,
        sessions: alreadyListed
          ? previous.sessions.map(session => session.session_id === result.session_id ? result : session)
          : [...previous.sessions, result],
      };
    });
  }

  async function send(payload) {
    setBusy(true);
    try {
      const result = await sendResearchMeasures(payload);
      updateSession(result);
      return result;
    } finally {
      setBusy(false);
    }
  }

  return <div className="space-y-6">
    <PageTitle title="Étude volontaire" description="Parcours de recherche séparé de la collecte habituelle et des décisions de sécurité."/>
    {error && <p role="alert" className="text-rose-300">{error}</p>}
    {notice && <p role="status" className="text-emerald-300">{notice}</p>}
    {!study && <button className="btn-secondary" disabled={busy}
      onClick={() => run(async () => setStudy(await getParticipation()))}>Charger ma participation</button>}
    {study && <Panel title="Information et consentement">
      <div className="space-y-4 text-sm leading-relaxed text-slate-200">
        <p>L’étude compare des sessions réalisées par la même personne et par des personnes différentes. La participation est facultative. Vous pouvez vous retirer depuis cette page.</p>
        <p>Le serveur conserve les sommes et les nombres de mesures des durées d’appui, des intervalles entre frappes et des vitesses de déplacement. L’exercice utilise un texte public. Saisissez uniquement le texte présenté. Le texte saisi et le tracé de souris restent dans l’exercice local.</p>
        <p>Le serveur attribue un pseudonyme aléatoire et le relie à votre compte pour que vous puissiez reprendre vos exercices ou supprimer vos données. La correspondance avec le compte limite l’accès à vos propres sessions. Les responsables habilités consultent des résultats agrégés.</p>
        <dl className="space-y-2">
          {Object.entries(noticeLabels).filter(([key]) => key !== 'institutional_validation').map(([key, label]) =>
            <div key={key}><dt className="font-semibold">{label}</dt><dd>{study.pilot[key] || 'À renseigner'}</dd></div>
          )}
        </dl>
        <p>Le retrait supprime les données actives de l’étude. Pour les sauvegardes et les exports déjà effectués, la notice du responsable précise la procédure applicable.</p>
        {!study.pilot.ready && <div className="rounded border border-amber-400/30 p-3 text-amber-200">
          <p>Collecte humaine non prête. Les éléments suivants restent à renseigner ou à confirmer.</p>
          <ul className="list-disc pl-5">{study.pilot.missing.map(key => <li key={key}>{noticeLabels[key]}</li>)}</ul>
        </div>}
        {!study.participant_id && <><label className="flex items-start gap-3"><input type="checkbox" checked={consent}
          onChange={event => setConsent(event.target.checked)}/>
          Je souhaite participer volontairement et j’accepte le traitement décrit pour le protocole {study.protocol}.
        </label>
        <button className="btn-primary" disabled={!consent || busy || !study.pilot.ready} onClick={() => run(async () => {
          const result = await acceptResearchConsent(study.protocol);
          setStudy(result);
          setConsent(false);
        })}>Confirmer mon consentement</button></>}
      </div>
    </Panel>}

    {study?.participant_id && <>
      <Panel title="Ma participation">
        <div className="space-y-4 text-sm">
          <p>Pseudonyme <code className="break-all text-cyan-200">{study.participant_id}</code></p>
          <p>Sessions terminées : {completed} sur {study.total_sessions}</p>
          <progress aria-label="Progression des sessions" max={study.total_sessions} value={completed}/>
          {completed < study.total_sessions && <p>Répartissez si possible les séances sur plusieurs jours. Utilisez le même matériel, la phrase publique et les six cibles dans l’ordre.</p>}
          {!study.consent_current && <p>Le consentement enregistré correspond à une version précédente. Vous pouvez retirer cette participation avant de commencer avec la notice actuelle.</p>}
          <ol className="space-y-1">
            {study.sessions.map(session => <li key={session.session_id}>
              Session {session.ordinal} · {partitionNames[session.split]} · {session.complete ? 'Terminée' : 'En cours'}
            </li>)}
          </ol>
          {canCollect && !active && study.sessions.length < study.total_sessions && <button className="btn-primary" disabled={busy}
            onClick={() => run(async () => {
              updateSession(await openResearchSession());
              setTask('keyboard');
            })}>Ouvrir la prochaine session</button>}
          {canCollect && active && <div className="space-y-3">
            <p className="font-semibold">Étape actuelle · Session {active.ordinal} · {partitionNames[active.split]}</p>
            {!active.eligible && <p className="text-amber-200">Session incomplète. À compléter : {[
              (active.key_samples < 5 || active.flight_samples < 5) && 'exercice clavier',
              active.mouse_samples < 5 && 'exercice souris',
            ].filter(Boolean).join(' et ')}.</p>}
            <p>Mesures reçues : {active.key_samples} appuis, {active.flight_samples} intervalles de frappe et {active.mouse_samples} vitesses souris. Il en faut au moins cinq de chaque type.</p>
            <div className="flex flex-wrap gap-2">
              <button className="btn-secondary" aria-pressed={task === 'keyboard'} disabled={busy} onClick={() => setTask('keyboard')}>Exercice clavier</button>
              <button className="btn-secondary" aria-pressed={task === 'mouse'} disabled={busy} onClick={() => setTask('mouse')}>Exercice souris</button>
              <button className="btn-primary" disabled={busy || !active.eligible}
                onClick={() => run(async () => {
                  const closed = await completeResearchSession(active.session_id);
                  updateSession(closed);
                  setNotice(`La session ${closed.ordinal} a été clôturée.`);
                })}>Clore cette session</button>
            </div>
          </div>}
        </div>
      </Panel>

      {canCollect && active && (task === 'keyboard'
        ? <KeyboardTelemetry key={active.session_id} research={{ sessionId: active.session_id, send }}/>
        : <MouseTelemetry key={active.session_id} research={{ sessionId: active.session_id, send }}/>)}

      <Panel title="Retirer mon consentement">
        <div className="space-y-3 text-sm">
          <p>La suppression retire votre pseudonyme, vos sessions d’étude, vos mesures et leurs identifiants d’envoi. Votre compte SecureVote et les données du parcours habituel restent utilisables.</p>
          <label className="flex items-center gap-2"><input type="checkbox" checked={confirmWithdrawal}
            onChange={event => setConfirmWithdrawal(event.target.checked)}/> Je confirme la suppression définitive de mes données d’étude.</label>
          <button className="btn-secondary" disabled={busy || !confirmWithdrawal} onClick={() => run(async () => {
            await withdrawResearchConsent();
            setStudy(previous => ({ ...previous, participant_id: null, sessions: [] }));
            setEvaluation({});
            setConfirmWithdrawal(false);
            setNotice('Votre consentement et vos données d’étude ont été supprimés.');
          })}>Supprimer ma participation</button>
        </div>
      </Panel>
    </>}

    {user?.role === 'admin' && <Panel title="Suivi du pilote">
      <p className="mb-3 text-sm">Vérifiez hors application qu’un compte pseudonymisé est attribué à une seule personne. Le suivi affiche le consentement et les journées de clôture en UTC, sans vérifier les présences physiques.</p>
      <button className="btn-secondary" disabled={busy} onClick={() => run(async () => setPilotProgress(await getPilotProgress()))}>Actualiser le suivi</button>
      {pilotProgress && <div className="mt-4 space-y-4 text-sm">
        {!pilotProgress.participants.length && <p>Aucune participation enregistrée.</p>}
        {pilotProgress.participants.map(participant => {
          const days = new Set(participant.sessions.map(item => item.completed_day_utc).filter(Boolean));
          return <section key={participant.pseudonym} className="rounded-xl border border-white/10 p-4">
            <p><code>{participant.pseudonym}</code> · {participant.consent_current ? 'Consentement courant confirmé' : 'Consentement à renouveler'}</p>
            <p>{participant.sessions.filter(item => item.complete).length} sur 7 clôturées · {days.size} jour(s) de clôture en UTC</p>
            <ol>{participant.sessions.map(item => <li key={item.session_id}>
              {item.ordinal}. {partitionNames[item.split]} · {item.complete ? 'Clôturée' : item.eligible ? 'À clôturer' : 'Incomplète'}
              {' · '}{item.key_samples} appuis, {item.flight_samples} intervalles, {item.mouse_samples} vitesses
            </li>)}</ol>
          </section>;
        })}
      </div>}
    </Panel>}

    {user?.role === 'admin' && <Panel title="Évaluation agrégée">
      <div className="space-y-4">
        <p className="text-sm">Consultez la validation avant l’analyse finale du test. Le seuil est fixé par le protocole.</p>
        <div className="flex flex-wrap gap-2">
          {['validation', 'test'].map(split => <button key={split} className="btn-secondary" disabled={busy}
            onClick={() => run(async () => {
              const data = await getResearchEvaluation(split);
              setEvaluation(previous => ({ ...previous, [split]: data }));
            })}>Calculer · {partitionNames[split]}</button>)}
        </div>
        <div className="grid gap-4 xl:grid-cols-2">
          {Object.values(evaluation).map(data => <Evaluation key={data.split} data={data}/>)}
        </div>
      </div>
    </Panel>}
  </div>;
}

function Evaluation({ data }) {
  const [genuine, impostor] = [data.histograms?.genuine, data.histograms?.impostor];
  const maxCount = data.histograms ? Math.max(1, ...[...genuine, ...impostor].map(bin => bin.count)) : 1;
  return <section className="space-y-3 rounded-xl border border-white/10 p-4 text-sm">
    <h3 className="font-bold">{partitionNames[data.split]}</h3>
    <p>{data.eligible_participants} participants éligibles, {data.paired_participants} appariés. {data.genuine_trials} essais intra et {data.impostor_trials} essais inter.</p>
    {data.status !== 'available' ? <p>Données insuffisantes pour calculer FAR, FRR et EER.</p> : <>
      <dl className="grid gap-3 sm:grid-cols-3">
        {['far', 'frr', 'eer'].map(metric => <div key={metric}>
          <dt className="font-semibold">{metric.toUpperCase()}</dt>
          <dd>{percent.format(data[metric].estimate)}</dd>
          <dd className="text-slate-400">IC 95 % · {data[metric].ci95.map(percent.format).join(' à ')}</dd>
        </div>)}
      </dl>
      <p>Seuil de rejet · {data.threshold}. Chaque barre indique un nombre d’essais.</p>
      <table className="w-full text-left">
        <thead><tr><th scope="col">Intervalle du score</th><th scope="col">Intra-utilisateur</th><th scope="col">Inter-utilisateurs</th></tr></thead>
        <tbody>{genuine.map((bin, index) => <tr key={bin.lower}>
          <th scope="row" className="py-1 font-normal">{bin.upper === null ? `≥ ${bin.lower}` : `[${bin.lower} ; ${bin.upper}[`}</th>
          {[bin, impostor[index]].map((item, group) => <td key={group} className="p-1">
            <span className="block">{item.count}</span>
            <div aria-hidden="true" className={`h-2 rounded ${group === 0 ? 'bg-cyan-400' : 'bg-amber-400'}`}
              style={{ width: `${100 * item.count / maxCount}%` }}/>
          </td>)}
        </tr>)}</tbody>
      </table>
    </>}
  </section>;
}
