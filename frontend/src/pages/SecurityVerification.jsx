import { translate, translateNode, useLanguage } from '../i18n/index.js';
import { Link } from 'react-router-dom';
import IdentityVerification from '../components/IdentityVerification';
export default function SecurityVerification() { useLanguage();
  return <div className="space-y-6"><header><p className="text-xs font-bold uppercase tracking-[.2em] text-cyan-400">{translate("SecureVote / Day 7")}</p><h1 className="mt-2 text-3xl font-bold text-white">{translate("Identity Verification")}</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">{translate("Aperçu local de la caméra et état de la vérification renvoyé par FastAPI. Pour collecter des interactions, ouvrez ")}<Link className="text-cyan-300 underline" to="/behavioral-security">{translate("Behavioral Security")}</Link>{translate(".")}</p></header><IdentityVerification/></div>;
}
