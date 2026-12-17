const KEY='ai-district-display-mode';
export function readDisplayMode(storage=globalThis.localStorage){try{const v=storage.getItem(KEY);return ['auto','mobile','pc'].includes(v)?v:'auto';}catch{return 'auto';}}
export function resolveDisplayMode(mode,smallScreen){return mode==='mobile'||mode==='pc'?mode:smallScreen?'mobile':'pc';}
export function applyDisplayMode(mode,smallScreen,root=document.documentElement,storage=globalThis.localStorage){root.dataset.displayMode=resolveDisplayMode(mode,smallScreen);try{storage.setItem(KEY,mode);}catch{}}
