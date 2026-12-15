import { translate, translateNode, useLanguage } from '../i18n/index.js';
import DualModalTelemetry from '../components/DualModalTelemetry';
export default function Security() { useLanguage();
  return <div className="space-y-6">
    <header><p className="text-xs font-bold uppercase tracking-[.2em] text-cyan-400">{translate("Day 4 / Dual Modal Behavioral Biometrics")}</p><h1 className="mt-2 text-3xl font-bold text-white">{translate("Behavioral Security")}</h1><p className="mt-2 text-slate-400">{translate("Clavier et souris, une session commune et une timeline synchronisée.")}</p></header>
    <DualModalTelemetry />
  </div>;
}
