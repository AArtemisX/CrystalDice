import {art} from './card-art.js';
import {lessons} from './lessons.js';
import {flight,sky} from './flight.js';
import {escape as esc,portrait} from './ui.js';
import {SKILLS} from './catalog.mjs';
import {CHARACTER_BY_ID} from '../characters/character-roster.js';
import {CARD_BY_CASE,CARD_MISSIONS,CARD_SHARD_REWARD,WILD_SHARD_REWARD} from './card-missions.mjs';
import {CARD_BY_ID} from './catalog.mjs';

const stages=['ลองเล่น','สำรวจ','เหตุผล','ต่อยอด','ลงสนาม'];
const tools={
 balance:['เติมชุดทดสอบ','แตะ + เพื่อเติม · แตะ − เพื่อคืน','กระจายให้ถึงขีดทุกกลุ่ม'],
 mask:['ติดเกราะ','แตะเพื่อปิด · แตะซ้ำเพื่อเปิด','เปิดเฉพาะข้อมูลที่จำเป็น'],
 wire:['ต่อสาย','ลากเส้น หรือแตะซ้ายแล้วแตะขวา','แตะปลายใหม่เพื่อสลับสาย']
};
const intro={
 bias:'กล้องเจอแต่แดด ลองฝึกตอนมืดดู',news:'ข่าวหลุดจากต้นฉบับ ช่วยตามกลับที',privacy:'แฟ้มคะแนนกำลังจะส่งชื่อออกไปด้วย',
 mamasan:'สีบางสีมีตัวอย่างน้อยไป',nancy:'ทีมเสียงเบาแทบไม่มีตัวอย่าง',albert:'บางเส้นทางยังตรวจไม่ครบ',
 alexander:'รหัสลับปนมากับประกาศ',nicolas:'มีพิกัดบ้านในแผนที่สาธารณะ',dylan:'ภาพที่ AI เคยฝึกปนเข้ามาแล้ว',
 milo:'ผล AI ปนกันหลายรุ่น',alice:'บทความหลุดจากแหล่งอ้างอิง',noah:'ตารางรถคนละวันปนกัน'
};
const token=t=>{
 const [icon,...words]=t.split(' ');
 return `<span class="glyph">${icon}</span><span>${esc(words.join(' '))}</span>`;
};
function workspace(b){
 if(b.kind==='mask')return `<div class="vault size-${b.cards.length}">${b.cards.map((t,i)=>
  `<button data-mask="${i}" aria-pressed="false">${token(t)}<i aria-hidden="true">🔒</i></button>`).join('')}</div>`;
 if(b.kind==='balance')return b.groups.map((t,i)=>`<div class="channel">
  <b>${token(t)}</b><div class="cells">${Array.from({length:b.target},()=>'<i></i>').join('')}</div>
  <button data-minus="${i}" aria-label="คืน ${t}">−</button><output></output><button data-plus="${i}" aria-label="เพิ่ม ${t}">+</button>
 </div>`).join('');
 return `<div class="ports"><b>${b.headings[0]}</b><b>${b.headings[1]}</b></div>
 <div class="wires"><svg preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden="true"></svg>
 ${b.left.map((t,i)=>`<button data-from="${i}">${token(t)}</button><button data-to="${i}">${token(b.right[i])}</button>`).join('')}</div>`;
}
export function mountWorkshop(app,r,submit){
 if(r.board.kind==='flight')return flight(app,r,submit);
 const b=r.board,hero=CHARACTER_BY_ID[r.id],tool=tools[b.kind];
 const card=CARD_BY_CASE[r.id],mission=CARD_MISSIONS[card];
 const guide=hero?.id||mission?.guide||'alice';
 const explore={mask:'ดูตัววัดข้อมูลรั่วตอนแตะ',balance:'ลองเติมเกิน แล้วคืนให้กลุ่มอื่น',wire:'ดูสัญญาณเมื่อภาพตรงกัน'};
 const tip=r.phase===2&&!r.rescue?lessons[r.id].coach:
  r.phase===3&&!r.rescue?lessons[r.id].summary:[intro[r.id]||mission?.intro,explore[b.kind],'เชื่อมสิ่งที่ทำกับผลที่เกิดขึ้น','ระวัง เงื่อนไขเปลี่ยนแล้ว','รอบสุดท้าย ลองทำด้วยตัวเอง'][r.phase];
 app.innerHTML=`<section class="workshop panel">
 <div class="line"><div>${art(card,"badge")}<small>${hero?hero.displayName+' · '+SKILLS[r.id].name:r.rescue?'รางวัล · ◆ '+WILD_SHARD_REWARD+' เศษกลาง':'รางวัล · ◆ '+CARD_SHARD_REWARD+' เศษ '+(card?CARD_BY_ID[card].name:'')}</small><h1>${esc(r.title)}</h1></div><button class="soft" data-cancel>ออกจากรอบ</button></div>
 ${!r.rescue?'<small class="learn-topic">'+esc(lessons[r.id].title)+'</small>':''}
 <ol class="steps">${stages.map((s,i)=>`<li class="${i<r.phase?'done':r.phase===i?'active':''}" ${i===r.phase?'aria-current="step"':''}>${i<r.phase?'✓':i+1} ${s}</li>`).join('')}</ol>
 ${r.rescue?sky(r.id,r.phase,'journey'):''}
 <div class="bench"><aside><img src="${portrait(guide)}" alt="${CHARACTER_BY_ID[guide].displayName}"><div><small>${CHARACTER_BY_ID[guide].displayName}</small><strong>${esc(tip)}</strong></div></aside>
 <div class="console"><h2>${b.goal}</h2><p>${tool[1]}</p>
 <div class="playfield">${workspace(b)}</div>
 <div class="readout" role="status"></div></div></div>
 <div class="bar"><button class="soft" data-reset>↺ เริ่มใหม่</button><button class="gold" data-run>${r.phase===4?'ส่งภารกิจ':'เดินเครื่อง'} ▶</button></div></section>`;
 const el=s=>app.querySelector(s);
 const n=b.left?.length;
 const fresh=()=>b.kind==='balance'?b.groups.map(()=>0):b.kind==='mask'?[]:Array(n).fill(-1);
 let moves=r.moves.length?[...r.moves]:fresh(),selected=-1,drag=null,warning=r.feedback;
 const remaining=()=>b.groups.reduce((sum,_,i)=>sum+b.target-b.initial[i]-moves[i],0);
 const colors=['#ff9455','#46dcce','#bc9dfc','#ffcf4d'];
 const row=i=>100*(i+.5)/n;
 function draw(){
  let info,ready;
  if(b.kind==='balance'){
   const left=remaining();
   app.querySelectorAll('.channel').forEach((ch,i)=>{
    const value=b.initial[i]+moves[i];
    ch.querySelectorAll('i').forEach((cell,j)=>cell.className=j<b.initial[i]?'base':j<value?'added':'');
    ch.classList.toggle('over',value>b.target);
    ch.querySelector('output').textContent=value;
    ch.querySelector('[data-plus]').disabled=!left||moves[i]>=b.target;
    ch.querySelector('[data-minus]').disabled=!moves[i];
   });
   const excess=moves.some((v,i)=>v+b.initial[i]>b.target);
   const filled=moves.filter((v,i)=>v+b.initial[i]===b.target).length;
   info='◆ เหลือ '+left+' ชิ้น';
   if(r.phase<4)info+=excess?' · คืนส่วนเกินด้วย −':' · ครบ '+filled+' / '+moves.length+' กลุ่ม';
   ready=moves.some(Boolean);
  }else if(b.kind==='mask'){
   app.querySelectorAll('[data-mask]').forEach((button,i)=>button.setAttribute('aria-pressed',moves.includes(i)));
   info='🔒 ปิด '+moves.length+'   ·   ส่งออก '+(b.cards.length-moves.length);
   if(b.sensitive){
    const open=b.sensitive.filter((risk,i)=>risk&&!moves.includes(i)).length;
    const lost=moves.filter(i=>!b.sensitive[i]).length;
    info=(open?'⚠ หลุด '+open:'✓ ปลอดภัย')+' · '+(lost?'ปิดเกิน '+lost:'✓ ข้อมูลครบ');
   }
   ready=moves.length>0;
  }else{
   const count=moves.filter(i=>i>=0).length;
   el('.wires svg').innerHTML=moves.map((j,i)=>j<0?'':`<path d="M 0 ${row(i)} C 50 ${row(i)} 50 ${row(j)} 100 ${row(j)}" stroke="${colors[i]}"/>`).join('')+'<path id="lead" stroke="white" stroke-dasharray="5 6"/>';
   for(let i=0;i<n;i++){
    const from=el('[data-from="'+i+'"]'),to=el('[data-to="'+i+'"]');
    from.setAttribute('aria-pressed',i===selected);
    from.style.setProperty('--pin',colors[i]);
    to.style.setProperty('--pin',colors[moves.indexOf(i)]||'#aec5cd');
    from.setAttribute('aria-label',b.left[i]+(moves[i]<0?'':' → '+b.right[moves[i]]));
   }
   info=selected<0?'เชื่อมแล้ว '+count+' / '+n:'เลือกปลายสายฝั่งขวา';
   if(r.phase===1&&selected<0){
    const signal=moves.filter((j,i)=>j>=0&&b.left[i].split(' ')[0]===b.right[j].split(' ')[0]).length;
    info='📡 สัญญาณตรงกัน '+signal+' / '+n;
   }
   ready=count===n;
  }
  el('.readout').textContent=warning||info;
  el('.readout').classList.toggle('warn',!!warning);
  el('[data-run]').disabled=!ready;
 }
 function connect(j){
  if(selected<0){warning='แตะต้นสายทางซ้ายก่อน';return;}
  const old=moves.indexOf(j);
  if(old!==-1)moves[old]=moves[selected];
  moves[selected]=j;selected=-1;
 }
 const panel=el('.workshop');
 // Keep in-progress gestures local. The server persists each submitted attempt.
 const focus=el('[data-mask],[data-plus],[data-from]');
 if(focus)focus.focus({preventScroll:true});
 panel.onclick=e=>{
  const button=e.target.closest('button');
  if(!button||button.disabled||drag!==null)return;
  const d=button.dataset;
  warning='';
  if('run' in d)return submit({type:'play',moves:[...moves]});
  if('reset' in d){moves=fresh();selected=-1;}
  if('mask' in d){
   const i=+d.mask;
   moves=moves.includes(i)?moves.filter(j=>j!==i):[...moves,i];
  }
  if('plus' in d)moves[+d.plus]++;
  if('minus' in d)moves[+d.minus]--;
  if('from' in d)selected=+d.from;
  if('to' in d)connect(+d.to);
  draw();
 };
 if(n){
  const wires=el('.wires');
  wires.onpointerdown=e=>{
   const src=e.target.closest('[data-from]');
   if(!src||!e.isPrimary||e.button!==0)return;
   drag=e.pointerId;selected=+src.dataset.from;warning='';draw();
   wires.setPointerCapture(drag);
  };
  wires.onpointermove=e=>{
   if(drag!==e.pointerId)return;
   const rect=el('.wires svg').getBoundingClientRect();
   el('#lead').setAttribute('d',`M0 ${row(selected)} L${100*(e.clientX-rect.left)/rect.width} ${100*(e.clientY-rect.top)/rect.height}`);
  };
  wires.onpointerup=e=>{
   if(drag!==e.pointerId)return;
   const end=app.getRootNode().elementFromPoint(e.clientX,e.clientY)?.closest('[data-to]');
   drag=null;
   if(end)connect(+end.dataset.to);
   draw();
  };
  wires.onlostpointercapture=()=>{if(drag!==null){drag=null;draw();}};
  wires.onpointercancel=()=>{drag=null;selected=-1;draw();};
 }
 draw();
}
