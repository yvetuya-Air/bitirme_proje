import { useEffect, useState } from 'react';
import { translate, getLocale, useLanguage } from '../i18n/index.js';
import { PageTitle, Panel } from '../components/Panel';
import { apiBaseUrl, apiErrorMessage, getHealth } from '../services/api';

export default function Settings() {
  useLanguage();
  const [check, setCheck] = useState({ pending: true });

  async function refresh() {
    setCheck(previous => ({ ...previous, pending: true }));
    try {
      const health = await getHealth();
      setCheck({ message: health?.status === 'ok' ? 'Backend disponible' : 'Réponse de diagnostic inattendue',
        time: new Date(), pending: false });
    } catch (error) {
      setCheck({ message: apiErrorMessage(error), time: new Date(), pending: false });
    }
  }

  useEffect(() => { refresh(); }, []);

  return <>
    <PageTitle eyebrow={translate('WORKSPACE')} title={translate('Settings')} description={translate('Configuration et diagnostic de la connexion FastAPI.')}/>
    <Panel title={translate('Connexion API')} action={<button type="button" className="btn-secondary" disabled={check.pending} onClick={refresh}>{translate('Actualiser')}</button>}>
      <dl className="space-y-4 text-sm">
        <div><dt className="text-slate-400">Backend FastAPI</dt><dd className="break-all font-mono text-cyan-300">{apiBaseUrl}</dd></div>
        <div><dt className="text-slate-400">Swagger</dt><dd><a href={apiBaseUrl + '/docs'} target="_blank" rel="noreferrer" className="text-cyan-300 underline">{apiBaseUrl}/docs</a></dd></div>
        <div><dt className="text-slate-400">{translate('État du backend')}</dt><dd role="status">{translate(check.pending ? 'Vérification en cours…' : check.message)}</dd></div>
        <div><dt className="text-slate-400">{translate('Dernière vérification')}</dt><dd>{check.time?.toLocaleString(getLocale()) ?? '—'}</dd></div>
      </dl>
    </Panel>
  </>;
}