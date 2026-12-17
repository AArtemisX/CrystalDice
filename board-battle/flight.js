import {routes} from './dispatch.mjs';
import {escape as esc} from './ui.js';

// The same winged courier as the 3D palace guide, with independent wings and visor.
const lumi=`<svg class="airbot" viewBox="0 0 160 120" aria-hidden="true">
 <g fill="#42cebd" stroke="#187e85" stroke-width="3">
 <path class="fin" d="M49 61 Q6 21 5 47 Q2 74 47 77Z"/>
 <path class="fin right" d="M111 61 Q154 21 155 47 Q158 74 113 77Z"/></g>
 <path stroke="#274c5a" stroke-width="5" d="M80 35V12"/>
 <path fill="#ffcc47" stroke="#fff2af" stroke-width="3" d="M80 1 92 12 80 25 68 12Z"/>
 <rect x="54" y="91" width="52" height="20" rx="10" fill="#ed843e"/>
 <ellipse cx="80" cy="64" rx="49" ry="42" fill="#ebbf81" stroke="#fff9da" stroke-width="3"/>
 <ellipse cx="80" cy="60" rx="48" ry="39" fill="#fff6d6"/>
 <rect x="41" y="37" width="78" height="52" rx="25" fill="#173e50"/>
 <path fill="#326173" d="M48 54Q56 34 93 42L78 48Z"/>
 <g class="eyes" stroke="#76ffe5" stroke-linecap="round" stroke-width="8"><path d="M62 58V69M98 58V69"/></g>
 <path d="M74 71Q80 78 86 71" stroke="#fff" stroke-width="3" fill="none"/></svg>`;
const landmarks={
 bias:'<path d="M0 0V-53H74V0" fill="#f1debf"/><path d="M-8-53a45 45 0 0 1 90 0" fill="#6277bd"/><path d="M39-75 76-106" stroke="#244c76" stroke-width="16"/><path d="M66-116 86-95" stroke="#ffce78" stroke-width="9"/><circle cx="37" cy="-28" r="14" fill="#ffcd71" stroke="white" stroke-width="4"/>',
 news:'<path d="M0 0 12-106H53L64 0" fill="#fff6d6"/><path d="M5-40H59L56-72H8Z" fill="#ea7055"/><path d="M10-106V-140H55V-106Z" fill="#ffdb66" stroke="#365971" stroke-width="6"/><path d="M0-142 32-164 65-142Z" fill="#ce513b"/>',
 privacy:'<path d="M0 0V-92H70V0" fill="#fbe1a8"/><path d="M-10-92 35-130 80-92Z" fill="#287c89"/><circle cx="35" cy="-67" r="17" fill="white" stroke="#96523d" stroke-width="3"/><path d="M35-80V-67H46" fill="none" stroke="#24465b" stroke-width="4"/><path d="M21 0V-26a14 14 0 0 1 28 0V0" fill="#237e88"/>'
};
function house(x,y,s,roof){
 return `<g transform="translate(${x} ${y}) scale(${s})">
  <rect x="-46" y="-70" width="92" height="70" rx="7" fill="#ffefd0"/>
  <path d="M-46-70H46V-59H-46Z" fill="#dfa58a"/>
  <path d="M-60-68 -30-112H30L60-68Z" fill="${roof}"/>
  <path d="M-58-68H58" stroke="#9b544a" stroke-width="6" stroke-linecap="round"/>
  <path d="M-17 0V-27a17 17 0 0134 0V0" fill="#31878d" stroke="white" stroke-width="5"/>
  <path d="M-38-42h13v18h-13zM25-42h13v18H25z" fill="#ffbe5e" stroke="white" stroke-width="3"/></g>`;
}
export function sky(id,phase=0,variant=''){
 const route=routes[id];
 return `<div class="sky ${id} ${variant}" aria-hidden="true" style="--progress:${17+phase*13}%">
 <svg class="town" viewBox="0 0 800 290" preserveAspectRatio="xMidYMax slice">
 <circle cx="635" cy="87" r="50" fill="#fff0be"/>
 <g class="mist" fill="#fff" opacity=".76"><ellipse cx="170" cy="73" rx="90" ry="15"/><circle cx="150" cy="55" r="31"/><circle cx="191" cy="62" r="22"/><ellipse cx="720" cy="110" rx="84" ry="13"/><circle cx="695" cy="96" r="24"/></g>
 <path d="M0 181Q135 45 266 176T545 163Q670 75 800 156V290H0" fill="#79bfaf"/>
 <path d="M0 155Q145 216 340 186T800 165V290H0" fill="#a8d990"/>
 ${house(75,216,1.2,'#e67758')}${house(190,206,.75,'#498ca9')}${house(550,203,.87,'#da7855')}${house(720,216,1.36,route?.tint||'#519ccb')}
 <g transform="translate(455 211) scale(.9)">${landmarks[id]||landmarks.privacy}</g>
 <path d="M0 221Q255 195 430 219T800 207V290H0" fill="#64c8c4"/>
 <path d="M0 222Q255 196 430 220T800 208M134 260h50m128-24h70m280 29h60" stroke="#fff7d9" stroke-width="6" fill="none" stroke-linecap="round"/>
 ${[5,243,482,625,780].map((x,i)=>`<g transform="translate(${x} ${213+i*2})"><path d="M0 0v-50" stroke="#956443" stroke-width="9"/><ellipse cy="-57" rx="21" ry="39" fill="#378c77"/><ellipse cy="-70" cx="-5" rx="15" ry="22" fill="#64bb81"/></g>`).join('')}
 </svg>${lumi}</div>`;
}
export function flight(app,r,submit){
 const route=routes[r.id],waves=r.board.waves;
 let moves=[...r.moves],index=moves.length===3?0:moves.length;
 app.innerHTML=`<section class="workshop panel flight">
 <div class="line"><div><small>✦ ลูมิ · ${route.place} · 1/5</small><h1>${route.title}</h1></div><button class="soft" data-cancel>ออกจากรอบ</button></div>
 <div class="runway">${sky(r.id)}<div class="signal"></div><div class="parcels"></div></div>
 <div class="cargo"></div><div class="readout" role="status"></div>
 <div class="bar"><button data-reset class="soft">↺ เก็บใหม่</button><button class="gold" data-run>ส่งของ ▶</button></div></section>`;
 const el=q=>app.querySelector(q);
 function paint(msg=''){
  const wave=waves[index];
  el('.signal').textContent=route.goal+'   '+wave.hint;
  el('.parcels').innerHTML=wave.items.map((item,i)=>`<button data-parcel="${i}" aria-pressed="${moves[index]===i}" aria-label="${esc(item)}"><span>${esc(item.split(' ')[0])}</span>${esc(item.split(' ').slice(1).join(' '))}</button>`).join('');
  el('.cargo').innerHTML=waves.map((w,i)=>`<button class="soft" data-stop="${i}" aria-pressed="${i===index}" ${i>moves.length?'disabled':''}>${i+1} · ${esc(w.items[moves[i]]||'◇')}</button>`).join('');
  el('.readout').textContent=msg||(moves.length===3?'แตะช่องด้านบนเพื่อเปลี่ยนของ':'ลากลูมิไปเก็บ หรือแตะของ · '+moves.length+'/3');
  el('[data-run]').disabled=moves.length!==3;
 }
 // Drag is optional. Keep the native buttons for taps and keyboard use.
 const bot=el('.airbot'),field=el('.sky');
 let pointer=null;
 const drop=e=>app.getRootNode().elementFromPoint(e.clientX,e.clientY)?.closest('[data-parcel]');
 bot.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  pointer=e.pointerId;
  bot.setPointerCapture(pointer);
  bot.classList.add('carrying');
 };
 bot.onpointermove=e=>{
  if(pointer!==e.pointerId)return;
  const rect=field.getBoundingClientRect();
  const clamp=v=>Math.min(88,Math.max(12,v))+'%';
  bot.style.left=clamp(100*(e.clientX-rect.left)/rect.width);
  bot.style.top=clamp(100*(e.clientY-rect.top)/rect.height);
 };
 function release(){
  pointer=null;
  bot.style.left=bot.style.top='';
  bot.classList.remove('carrying');
 }
 bot.onpointerup=e=>{
  if(pointer!==e.pointerId)return;
  const parcel=drop(e);
  release();
  parcel?.click();
 };
 bot.onlostpointercapture=release;
 bot.onpointercancel=release;
 el('.flight').onclick=e=>{
  const btn=e.target.closest('button');
  if(!btn||btn.disabled)return;
  const d=btn.dataset;
  if('parcel' in d){
   const i=Number(d.parcel);
   const filled=index;
   moves[index]=i;
   el('.sky').style.setProperty('--progress',(17+i*33)+'%');
   index=moves.length<3?moves.length:(index+1)%3;
   paint();
   el('[data-stop="'+filled+'"]').classList.add('received');
   el('[data-parcel="'+i+'"]').focus({preventScroll:true});
  }else if('stop' in d){index=Number(d.stop);paint();}
  else if('reset' in d){index=0;moves=[];paint();}
  else if('run' in d)submit({type:'play',moves:[...moves]});
 };
 paint(r.feedback||'ลากลูมิไปเก็บ หรือแตะของ · 0/3');
}
