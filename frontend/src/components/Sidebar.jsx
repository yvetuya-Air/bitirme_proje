import { translate, translateNode, useLanguage } from '../i18n/index.js';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, FolderKanban, Shield, Fingerprint, MousePointer2, ScrollText, Settings2, X, LockKeyhole, ScanFace, FlaskConical, Info, Server } from 'lucide-react';
import Logo from './Logo';
const links = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Démonstration', to: '/demo', icon: FlaskConical },
  { label: 'Comparaison des modèles', to: '/model-comparison', icon: FlaskConical },
  { label: 'Projects & Voting', to: '/projects', icon: FolderKanban },
  { label: 'Behavioral Security', to: '/behavioral-security', icon: Shield },
  { label: 'Biometrics', to: '/biometrics', icon: Fingerprint },
  { label: 'Mouse Tracking', to: '/mouse-tracking', icon: MousePointer2 },
  { label: 'Identity Verification', to: '/security-verification', icon: ScanFace },
  { label: 'Audit Logs', to: '/audit-logs', icon: ScrollText },
  { label: 'Étude volontaire', to: '/research', icon: FlaskConical },
  { label: 'Settings', to: '/settings', icon: Settings2 },
  { label: 'System Status', to: '/system-status', icon: Server },
  { label: 'About', to: '/about', icon: Info },
  { label: 'API Tests', to: '/integration-tests', icon: FlaskConical },
];
export default function Sidebar({ open, onClose }) { useLanguage();
 return <><div onClick={onClose} className={`fixed inset-0 z-30 bg-slate-950/70 lg:hidden ${open ? '' : 'hidden'}`}/><aside className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-white/10 bg-[#0a1429] p-6 transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
   <div className="mb-11 flex items-center justify-between"><Logo/><button type="button" onClick={onClose} aria-label={translate("Fermer le menu")} className="text-slate-300 lg:hidden"><X/></button></div>
   <div className="mb-4 px-3 text-[11px] font-bold tracking-[.18em] text-slate-500">{translate("WORKSPACE")}</div>
   <nav aria-label={translate("Navigation principale")} className="min-h-0 space-y-1 overflow-y-auto">{translateNode(links.map(({label,to,icon:Icon}) => <NavLink key={to} to={to} onClick={onClose} className={({isActive}) => `flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${isActive ? 'bg-cyan-400/12 text-cyan-300 ring-1 ring-cyan-400/15' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}><Icon size={19}/>{translateNode(label)}</NavLink>))}</nav>
   <div className="mt-auto rounded-2xl border border-cyan-400/10 bg-white/[.035] p-4"><LockKeyhole className="mb-3 text-cyan-300" size={20}/><div className="text-sm font-semibold text-white">{translate("Security workspace")}</div><p className="mt-1 text-xs leading-5 text-slate-400">{translate("Interface de démonstration. L’authentification réelle sera intégrée ultérieurement.")}</p></div>
 </aside></>;
}
