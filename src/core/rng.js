// Small deterministic helpers. No Math.random in game rules, so a seed always replays the same way.
export function hashString(text){let h=2166136261>>>0;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}return h>>>0;}
export function mulberry32(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
// A stable number in [0,1) for a seed and a label, independent of call order.
export const seededUnit=(seed,label)=>mulberry32(hashString(`${seed>>>0}:${label}`))();
export const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
