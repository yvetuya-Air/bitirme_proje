import { translate, translateNode, useLanguage } from '../i18n/index.js';
import { useEffect, useState } from 'react';
import { subscribeNotifications } from '../store/notifications';
export default function NotificationCenter() { useLanguage();
 const [items,setItems] = useState([]);
 useEffect(() => subscribeNotifications(item => setItems(current => [...current.slice(-3),item])), []);
 return <div aria-live="polite" aria-atomic="false" className="fixed right-4 top-24 z-[70] flex w-[min(350px,calc(100vw-2rem))] flex-col gap-2">
 {translateNode(items.map(item => <div key={item.id} role={item.type==='error'?'alert':'status'} className={`rounded-xl border bg-slate-900 p-4 text-sm shadow-xl ${item.type==='error'?'border-rose-400/40 text-rose-200':item.type==='warning'?'border-amber-400/40 text-amber-200':'border-emerald-400/40 text-emerald-200'}`}>
 <div className="flex items-start justify-between gap-2"><span>{translateNode(item.message)}</span><button aria-label={translate("Fermer le message")} type="button" onClick={()=>setItems(current=>current.filter(x=>x.id!==item.id))} className="shrink-0 text-slate-300">{translate("×")}</button></div>
 </div>))}
 </div>;
}
