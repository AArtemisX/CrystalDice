import {art} from './card-art.js';
import {fields,simulate,stages,tileField} from './field.js';
import {lessonView} from './lesson-view.js';
import {CARD_SHARD_REWARD} from './card-missions.mjs';
import {TILE_LABELS} from './catalog.mjs';

const button=(action,label,css='')=>`<button type="button" class="${css}" data-field-action="${action}">${label}</button>`;
export function practiceTile(tile){
 const id=tileField[tile.type];
 openField({field:{id,phase:4,seed:tile.index%3}},null,null,tile);
}
export function openField(state,send,close,tile){
 if(!state||document.querySelector('.field-sheet[open]'))return;
 const box=document.createElement('dialog');
 box.className='field-sheet';
 box.setAttribute('aria-label','แฟ้มสืบคดี');
 document.body.append(box);
 box.onclose=()=>{box.remove();close?.()};
 let clue=0,id=state.field?.id,moves=[],feedback='',pending=false,review=false,done=false;
 function draw(focus){
  const r=state.field,f=fields[id];
  let body='';
  if(!f){
   body='<h2>แฟ้มสืบคดี · Crystal Palace</h2><p>จริยธรรม AI คือการคำนึงถึงสิทธิ ความเป็นธรรม และผลต่อผู้อื่น ลองเปลี่ยนวิธีใช้ AI แล้วดูว่าใครได้รับผล</p>'+
    Object.entries(fields).map(([key,x])=>button('pick:'+key,art(x.card)+x.title+' · '+(state.lessonResults?.[key]?'ผ่านแล้ว ✓':x.card),'folder')).join('');
  }else if(done&&state.mastery){
   body=`<h2>✦ ปลดสกิล ${state.mastery.skill}</h2>${lessonView(id,state.wardrobe.mastered[state.mastery.id])}${button('close','กลับคอลเลกชัน')}`;
  }else if(done){
   body=tile?`<h2>✓ ผ่านการฝึก · ${TILE_LABELS[tile.type]}</h2><p>${f.summary}</p><p>${f.reflect}</p>${button('close','กลับกระดาน')}`:
    `<b>ปิดคดี · ◆ +${CARD_SHARD_REWARD} เศษ ${f.card}${state.wallet?.delta?' · 💎 +'+state.wallet.delta+' Crystal':''}</b>${lessonView(id,state.lessonResults[id])}${button('list','แฟ้มคดี')}`;
  }else if(!r){
   body=lessonView(id)+'<p>เล่นคู่แบบผลัดกันใช้จอเดียว คนหนึ่งสืบ อีกคนตรวจและส่งกลับได้ บันทึกผลในบัญชีที่เปิดเกม</p>'+
    button('solo','เริ่มคนเดียว','primary')+button('pair','เล่นคู่จอเดียว')+button('list','ย้อนกลับ');
  }else{
   const {phase,seed,pair}=r;
   if(pair&&phase===2&&clue<4){
    const person=clue<2?1:2;
    body=`<small>5E · 3/5 · แลกหลักฐาน</small><h2>ส่งจอให้ผู้เล่น ${person}</h2>`+
      (clue%2===0?button('clue','เปิดหลักฐานส่วนตัว','primary'):
      `<p>${person===1?'บันทึกต้นทาง':'รายงานผู้ได้รับผล'} · ${f.chain[person===1?0:2]}</p>
      <p>จำเบาะแสไว้แล้วเล่าให้เพื่อนฟัง</p>${button('clue',person===1?'ซ่อนและส่งจอ':'ซ่อนและเรียงเหตุการณ์ร่วมกัน','primary')}`);
   }else{
   const model=simulate(id,phase,seed,moves);
   if(!moves.length)moves=model.controls.map(()=>0);
   const blind=phase===4&&!feedback;
   const controls=model.controls.map(({label,max,labels},i)=>{
    if(phase===2)return button('order:'+i,(moves[i]||'○')+' · '+label,moves[i]?'selected':'');
    if(id==='green'&&phase)return `<label>${label}<input aria-label="${label}" type="range" min="0" max="${max}" value="${moves[i]}" data-slider="${i}"><b>${moves[i]} ชุด</b></label>`;
    return button('cycle:'+i,label+' · '+labels[moves[i]],moves[i]?'selected':'');
   }).join('');
   const gauges=model.meters.map(m=>`<div>${m.label} <b>${m.n} / ${m.target}</b>
    <div class="track"><i class="${blind?'neutral':m.ok?'ok':'warn'}" style="width:${Math.min(100,m.n/Math.max(1,m.target)*100)}%"></i></div></div>`).join('');
   body=`<small>${tile?'ช่อง '+tile.number+' · '+TILE_LABELS[tile.type]+' · ฝึกฟรี ไม่หยุดแมตช์ ไม่มีรางวัล':'5E · '+(phase+1)+'/5 · '+stages[phase]}</small>
    <h2>${state.mastery?`<img class="crd-art crd-mini" src="${state.mastery.icon}" alt="">${state.mastery.story}`:art(f.card)+f.title}</h2>
    ${pair?'<b>ผู้เล่น '+((phase+Number(review))%2+1)+(review?' · ตรวจแผนของเพื่อน บอกเหตุผลก่อนยืนยัน':' · ลงมือแล้วส่งจอให้เพื่อน')+'</b>':''}
    <p>${model.aim}</p>
    <fieldset ${review?'disabled':''}>${controls}</fieldset>
    <div class="meters" aria-live="polite">${blind&&phase===4&&['rumor','vault'].includes(id)?'ตรวจผลเมื่อส่งแผน':gauges}</div>
    <p role="status">${feedback||((phase===2||!phase)?model.hint:'')||'ข้อมูลจำลอง · ปรับได้ก่อนส่ง'}</p>
    ${review?button('reject','ส่งคืนให้ปรับ'):button('reset','เริ่มขั้นนี้ใหม่')}
    ${button('submit',review?'เห็นด้วย · ยืนยัน':pair?'ส่งให้เพื่อนตรวจ':tile?'ทดลองใช้แผน':'ส่งแผน →','primary')}
    ${tile?'':button('quit','ยกเลิกคดี','quiet')}`;
   }
  }
  const scroll=box.scrollTop;
  box.innerHTML=button('close','×','exit')+body;
  box.querySelector('.exit').setAttribute('aria-label','ปิด');
  if(focus){box.querySelector(focus)?.focus({preventScroll:true});box.scrollTop=scroll}
  else box.scrollTop=0;
 }
 box.oninput=e=>{
  const i=e.target.dataset.slider;
  if(i===undefined||pending||review)return;
  moves[i]=+e.target.value;
  const {phase,seed}=state.field;
  const model=simulate(id,phase,seed,moves);
  e.target.nextElementSibling.textContent=moves[i]+' ชุด';
  model.meters.forEach((m,j)=>{
   const row=box.querySelector('.meters').children[j],bar=row.querySelector('i');
   row.querySelector('b').textContent=m.n+' / '+m.target;
   bar.style.width=Math.min(100,m.n/Math.max(1,m.target)*100)+'%';
   bar.className=phase===4?'neutral':m.ok?'ok':'warn';
  });
 };
 box.oncancel=e=>{if(pending)e.preventDefault()};
 box.onclick=async e=>{
  const action=e.target.closest('button')?.dataset.fieldAction;
  if(!action||pending)return;
  const [op,key]=action.split(':'),i=+key,r=state.field;
  if(op==='close')return box.close();
  if(op==='clue'){clue++;return draw()}
  if(op==='list'||op==='quit')clue=0;
  if(op==='list'||op==='pick'){id=key;done=false;return draw()}
  if(op==='reset'||op==='reject'){review=false;feedback='';if(op==='reset')moves=[];return draw()}
  if(op==='cycle'||op==='order'){
   const {controls}=simulate(id,r.phase,r.seed,moves);
   if(op==='cycle')moves[i]=(moves[i]+1)%(controls[i].max+1);
   else if(moves[i])moves=moves.map(n=>n===moves[i]?0:n>moves[i]?n-1:n);
   else moves[i]=Math.max(...moves)+1;
   feedback='';
   return draw('[data-field-action="'+action+'"]');
  }
  if(op==='quit'&&!confirm('ล้างขั้นที่ทำค้างไว้ในคดีนี้? กด × เพื่อพักแทนได้'))return;
  if(op==='submit'){
   const model=simulate(id,r.phase,r.seed,moves);
   if(!r.phase&&!moves[0]){feedback='แตะสแกนก่อนส่ง';return draw()}
   if(r.pair&&!review){review=true;feedback='';return draw()}
   if(tile){done=model.ok;feedback=done?'':model.hint;return draw()}
  }
  pending=true;
  box.inert=true;
  try{
   const next=await send({type:op==='quit'?'field-quit':op==='submit'?'field-submit':'field-start',id,phase:r?.phase,moves,pair:op==='pair'});
   if(!next)throw Error();
   state=next;
   review=false;feedback='';
   if(op==='quit'){if(state.mastery)return box.close();id=undefined;done=false;}
   else if(op==='submit'&&state.field?.phase===r.phase){
    feedback='ลองอีกครั้ง · '+simulate(id,r.phase,r.seed,moves).hint;
    if(r.phase===2)moves=[];
   }else done=op==='submit'&&!state.field;
   if(!feedback)moves=[];
   draw();
  }catch(error){
   console.warn('Field session',error.message);
   box.innerHTML='<p>บันทึกไม่สำเร็จ ปิดแล้วเปิดแฟ้มใหม่เพื่อตรวจขั้นล่าสุด</p>'+button('close','ปิด');
  }finally{pending=false;box.inert=false}
 };
 draw();box.showModal();
}
