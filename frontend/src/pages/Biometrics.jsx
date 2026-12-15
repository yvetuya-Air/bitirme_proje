import { translate, translateNode, useLanguage } from '../i18n/index.js';
import KeyboardTelemetry from '../components/KeyboardTelemetry';

export default function Biometrics() { useLanguage();
  return <div className="space-y-6">
    <div><div className="mb-2 text-xs font-bold tracking-[.2em] text-cyan-300">{translate("BEHAVIORAL BIOMETRICS · JOUR 2")}</div>
      <h1 className="text-3xl font-bold text-white">{translate("Keyboard Behavioral Biometrics")}</h1>
      <p className="mt-2 text-sm text-slate-400">{translate("Analyse expérimentale de la dynamique de frappe, sans reconnaissance d'identité à ce stade.")}</p></div>
    <KeyboardTelemetry />
  </div>;
}
