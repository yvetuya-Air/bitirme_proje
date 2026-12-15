import { translate, translateNode, useLanguage, getLocale } from '../i18n/index.js';
import { useEffect, useState } from 'react';

// Anime uniquement les valeurs numériques connues, jamais une valeur simulée.
export default function SecurityStatCard({ label, value, unit = '', detail, icon: Icon, accent = 'cyan', animateNumber = false, delay = 0 }) { useLanguage();
  const [animated, setAnimated] = useState(0);
  const numeric = typeof value === 'number' && Number.isFinite(value);
  useEffect(() => {
    if (!numeric || !animateNumber) return;
    let frame;
    const started = performance.now();
    const duration = 650;
    const tick = t => {
      const progress = Math.min(1, (t-started)/duration);
      setAnimated(value * (1-Math.pow(1-progress, 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [numeric, value, animateNumber]);
  const shown = numeric ? (animateNumber ? animated : value) : value;
  const display = typeof shown === 'number' ? Math.round(shown).toLocaleString(getLocale()) : shown;
  return <div className="security-stat-card panel group min-w-0" style={{animationDelay:`${delay}ms`}}>
    <div className="mb-5 flex items-start justify-between gap-3"><span className="text-xs font-semibold uppercase tracking-wider text-slate-400">{translateNode(label)}</span><span className={`rounded-xl p-2 ${accent === 'emerald' ? 'bg-emerald-400/10 text-emerald-300' : accent === 'amber' ? 'bg-amber-400/10 text-amber-300' : 'bg-cyan-400/10 text-cyan-300'}`}><Icon size={19}/></span></div>
    <div className="flex items-baseline gap-1"><span className="truncate text-2xl font-bold tracking-tight text-white sm:text-3xl" title={String(value)}>{translateNode(display)}</span>{translateNode(numeric && unit && <span className="text-sm text-cyan-300">{translateNode(unit)}</span>)}</div>
    <p className="mt-3 text-xs leading-5 text-slate-400">{translateNode(detail)}</p>
    {translateNode(numeric && unit === '%' && <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="score-progress h-full rounded-full bg-cyan-400" style={{width:`${Math.min(100,Math.max(0,value))}%`}}/></div>)}
  </div>;
}
