import { translate, translateNode, useLanguage } from '../i18n/index.js';
import { ShieldCheck } from 'lucide-react';
export default function Logo({ compact = false }) { useLanguage();
 return <div className="flex items-center gap-3"><div className="grid size-11 place-items-center rounded-2xl bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-500/15"><ShieldCheck size={24} strokeWidth={2.5}/></div>{translateNode(!compact && <div><div className="text-lg font-extrabold tracking-tight text-white">Secure<span className="text-cyan-300">Vote</span></div><div className="text-[10px] font-semibold tracking-[.22em] text-slate-400">{translate("BEHAVIORAL SECURITY")}</div></div>)}</div>;
}
