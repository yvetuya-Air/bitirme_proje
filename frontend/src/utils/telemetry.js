export function safeInterval(previous,current){return Number.isFinite(previous)?Math.max(0,current-previous):null;}
export function distance2d(a,b){return Math.hypot((b.x??0)-(a.x??0),(b.y??0)-(a.y??0));}
