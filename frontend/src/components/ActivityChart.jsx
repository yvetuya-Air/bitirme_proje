import { translate, translateNode, useLanguage } from '../i18n/index.js';
import { useId } from 'react';

export default function ActivityChart({ points = [], color = '#22d3ee', unit = 'événements', emptyText = 'Aucune activité collectée' }) { useLanguage();
  const id = useId().replace(/:/g, '');
  if (!points.length) return <div className="flex h-52 items-center justify-center rounded-xl border border-dashed border-white/10 bg-slate-950/20 text-center text-sm text-slate-500">{translateNode(emptyText)}</div>;
  const max = Math.max(1, ...points.map(p => p.count));
  const minT = points[0].second;
  const maxT = Math.max(minT+1, points[points.length-1].second);
  const xy = points.map(p => [20+(p.second-minT)/(maxT-minT)*560, 170-p.count/max*140]);
  const path = xy.map(([x,y],i) => `${i?'L':'M'} ${x} ${y}`).join(' ');
  const area = `${path} L ${xy[xy.length-1][0]} 180 L ${xy[0][0]} 180 Z`;
  return <div className="w-full">
    <svg role="img" aria-label={`${unit} par seconde, ${points.length} intervalles`} className="h-52 w-full" viewBox="0 0 600 205" preserveAspectRatio="none">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity=".30"/><stop offset="100%" stopColor={color} stopOpacity="0"/></linearGradient></defs>
      {translateNode([40,85,130,175].map(y=><line key={y} x1="20" x2="580" y1={y} y2={y} stroke="#64748b" strokeOpacity=".16" strokeDasharray="3 5"/>))}
      <path className="chart-line" d={area} fill={`url(#${id})`}/><path className="chart-line" d={path} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
      {translateNode(xy.map(([x,y],i)=><circle key={i} cx={x} cy={y} r="3" fill={color}><title>{translateNode(`t+${points[i].second}s : ${points[i].count} ${unit}`)}</title></circle>))}
      <text x="20" y="199" fill="#94a3b8" fontSize="12">{translateNode(`+${minT}s`)}</text><text x="580" y="199" textAnchor="end" fill="#94a3b8" fontSize="12">{translateNode(`+${maxT}s`)}</text>
    </svg>
    <p className="text-xs text-slate-500">{translateNode(unit)}{translate(" / seconde · activité réelle de la session courante")}</p>
  </div>;
}
