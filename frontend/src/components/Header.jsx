import { useSecurityResponse } from '../store/securityResponse';
import { sessionBadge } from '../utils/sessionBadge';
import LanguageSelector from './LanguageSelector';
import { translate, translateNode, useLanguage } from '../i18n/index.js';
import { Bell, LogOut, Menu, CircleAlert, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
export default function Header({ onMenu }) { useLanguage();
 const {user,logout} = useAuth();
 const security = useSecurityResponse();
 const badge = sessionBadge(user, security.state);
 const badgeColors = {
  authenticated: 'border-cyan-400/20 bg-cyan-400/10 text-cyan-200',
  success: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-200',
  warning: 'border-amber-400/20 bg-amber-400/10 text-amber-200',
  danger: 'border-rose-400/20 bg-rose-400/10 text-rose-200',
  neutral: 'border-slate-400/20 bg-slate-400/10 text-slate-200',
 };
 const BadgeIcon = ['authenticated', 'success'].includes(badge.tone) ? ShieldCheck : CircleAlert;
 return <header className="sticky top-0 z-20 flex min-h-20 items-center justify-between gap-3 border-b border-white/5 bg-[#0e1930]/95 px-5 backdrop-blur-xl sm:px-8">
  <div className="flex items-center gap-3"><button type="button" aria-label={translate("Ouvrir le menu")} onClick={onMenu} className="text-slate-300 lg:hidden"><Menu/></button><div><div className="text-xs text-slate-500">{translate("SECUREVOTE PLATFORM")}</div><div className="hidden text-sm font-medium text-slate-200 sm:block">{translate("Behavioral Security System")}</div></div></div>
  <div className="flex items-center gap-3 sm:gap-5"><LanguageSelector/><span role="status" title={translate(security.state === 'UNKNOWN' ? 'Signed in. Behavioral verification has not been performed.' : badge.label)} className={`hidden items-center gap-2 rounded-full border px-3 py-1.5 text-xs md:flex ${badgeColors[badge.tone]}`}><BadgeIcon size={14}/>{translate(badge.label)}</span><button type="button" title={translate("Notifications non disponibles")} aria-label={translate("Notifications non disponibles")} disabled className="cursor-not-allowed text-slate-500"><Bell size={19}/></button><div className="hidden text-right sm:block"><div className="text-sm font-semibold text-white">{user?.username ?? "Utilisateur"}</div><div className="text-xs text-slate-500">{translate("Session JWT active")}</div></div><div className="grid size-9 shrink-0 place-items-center rounded-full bg-cyan-400/15 text-sm font-bold text-cyan-200">{translateNode(user?.username?.slice(0,1).toUpperCase() ?? "U")}</div><button type="button" title={translate("Déconnexion")} aria-label={translate("Déconnexion")} onClick={logout} className="text-slate-400 transition hover:text-white"><LogOut size={19}/></button></div>
 </header>;
}
