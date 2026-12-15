import { getLanguage, setLanguage, translate, useLanguage } from '../i18n';

export default function LanguageSelector() {
  useLanguage();
  return <label className="inline-flex items-center gap-2 text-xs text-slate-300">
    <span className="sr-only">{translate('Language')}</span>
    <select aria-label={translate('Language')} value={getLanguage()} onChange={event => setLanguage(event.target.value)} className="max-w-32 rounded-lg border border-white/20 bg-[#0a1429] px-2 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-cyan-400">
      <option value="fr" lang="fr">Français</option>
      <option value="en" lang="en">English</option>
      <option value="tr" lang="tr">Türkçe</option>
    </select>
  </label>;
}
