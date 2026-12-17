import {art} from './card-art.js';
import {openField} from './field-view.js';
import {lessonView} from './lesson-view.js';
import {lessons} from './lessons.js';
import {mountWorkshop} from './workshop.js';
import {requirePlayer} from '../flow-common.js';
import {CHARACTER_ROSTER,CHARACTER_BY_ID} from '../characters/character-roster.js';
import {CARDS,CARD_BY_ID,SKILLS} from './catalog.mjs';
import {BUFF_ROLL_COST,CARD_BUFFS,CARD_BY_CASE,CARD_MISSIONS,CARD_SHARD_REWARD,WILD_SHARD_REWARD,buffOf} from './card-missions.mjs';
import {$,api,notice,escape as esc,explain,portrait} from './ui.js';

// Card hub (owner's design): no deck building. Each action card has its own 5E mission; clearing it earns
// shards for that card, and shards roll one of that card's three buffs. Character missions unlock skills.
const app=$('#app'),dialog=$('#modal');
const FACTIONS=[['Guardian','ฝ่าย Guardian'],['Rogue','ฝ่าย Rogue'],['Neutral','การ์ดกลาง ใช้ได้ทั้งสองฝ่าย']];
let state,busy=false,result='',focus=location.hash.slice(1);
const shardsOf=id=>state.cardShards?.[id]||0;
const canRoll=id=>shardsOf(id)+(state.shards||0)>=BUFF_ROLL_COST;

function cardTile(card){
 const m=CARD_MISSIONS[card.id],buff=buffOf(card.id,state.cardBuffs?.[card.id]);
 return `<article class="panel mission-card ${card.faction}${focus===card.id?' is-focus':''}" id="${card.id}">
 <div class="mission-face">${art(card.id,'cover')}<span><small>${card.id} · ${card.cost} Coins</small><b>${esc(card.name)}</b></span></div>
 <p class="mission-text">${esc(card.description)}</p>
 <div class="mission-buff ${buff?'has-buff':''}">${buff?`<b>✦ ${esc(buff.name)}</b><span>${esc(buff.text)}</span>`:'<span>ยังไม่มีบัฟ</span>'}</div>
 <div class="mission-quest"><small>ภารกิจ · ${esc(m.topic)}</small><b>${esc(m.title)}</b></div>
 <div class="mission-actions"><button data-begin="${m.caseId}">ทำภารกิจ · +◆${CARD_SHARD_REWARD}</button>
 <button class="gold" data-roll="${card.id}" ${canRoll(card.id)?'':'disabled'}>${buff?'สุ่มใหม่':'สุ่มบัฟ'} · ◆${BUFF_ROLL_COST}</button></div>
 <small class="mission-shards">◆ ${shardsOf(card.id)} เศษของการ์ดนี้</small>
 </article>`;
}
function render(){
 const mode=new URLSearchParams(location.search).get('palaceHub');
 if(mode==='reports'){app.innerHTML='<button data-reports>ดูผลการเรียนของฉัน</button>';historyList();return}
 if(state.run)return mountWorkshop(app,state.run,send);
 const buffed=Object.keys(state.cardBuffs||{}).length;
 app.innerHTML=`<section class="lab-banner panel">
 <div><small>AI DISTRICT / การ์ดและภารกิจ 5E</small><h1>เสริมพลังการ์ด</h1><p>ไม่ต้องจัดเด็ค การ์ดทุกใบมีภารกิจของตัวเอง ผ่านครบ 5 ขั้นได้ <b>◆ ${CARD_SHARD_REWARD} เศษของการ์ดนั้น</b> ใช้ ◆ ${BUFF_ROLL_COST} สุ่มบัฟ 1 ใน 3 แบบ บัฟของแต่ละคนจึงไม่เหมือนกัน</p>
 <a class="balance" href="crystal-palace.html#shop">💎 ${state.wallet?.balance||0} Crystal · ร้านค้า ↗</a> <strong class="balance">✦ บัฟ ${buffed}/12 ใบ</strong> <span>ผ่านแล้ว ${state.completed} รอบ</span>
 <button data-field>🔎 คดีในวัง · ${state.field?'สืบต่อ':'5 คดีใหม่'}</button>
 <button class="soft" data-reports>ผลการเรียนของฉัน · ${Object.keys(state.lessonResults||{}).length}/${Object.keys(lessons).length}</button></div>
 <div class="power"><small>เศษกลาง · ใช้กับการ์ดใบไหนก็ได้</small><h2>◆ ${state.shards||0}</h2>
 <p>ช่วยลูมิส่งของครบ 5 ขั้นได้ ◆ ${WILD_SHARD_REWARD} เศษกลาง เมื่อสุ่มบัฟ ระบบใช้เศษของการ์ดนั้นก่อน แล้วค่อยใช้เศษกลาง</p>
 <button class="gold" data-rescue>✦ ช่วยลูมิ · ${state.rescues||0} ครั้ง</button></div></section>
 ${result?`<div class="panel award" role="status">${art(focus)}<b>✦ ${esc(result)}</b> <a href="ai-world.html">ไปเล่น AI World →</a></div>`:''}
 ${FACTIONS.map(([faction,title])=>`<section class="section-head"><h2>${title}</h2></section>
 <section class="grid mission-grid">${CARDS.filter(c=>c.faction===faction).map(cardTile).join('')}</section>`).join('')}
 <section class="section-head"><div><h2>ภารกิจประจำตัวละคร</h2>ผ่านครบ 5 ขั้นเพื่อเปิดสกิลของตัวนั้นทั้งสองฝ่าย ภารกิจนี้ไม่แจกเศษ</div><b>${state.skills.length}/9</b></section>
 <section class="grid">${CHARACTER_ROSTER.map(c=>`<article class="panel agent"><img loading="lazy" decoding="async" src="${portrait(c.id)}" alt=""><div><h3>${c.displayName}</h3><small>${SKILLS[c.id].name}</small>
 <button data-begin="${c.id}">${state.skills.includes(c.id)?'✓ ผ่านแล้ว · ทบทวน':'รับภารกิจ'}</button></div></article>`).join('')}</section>`;
 if(mode==='skills'){
  for(const grid of app.querySelectorAll('.mission-grid')){grid.previousElementSibling.remove();grid.remove()}
  app.querySelector('.lab-banner').remove();
 }
 if(mode==='missions'){
  const banner=app.querySelector('.lab-banner');
  banner.querySelector('h1').textContent='ภารกิจเรียนรู้ 5E';
  banner.querySelector('p').textContent='ลงมือแก้สถานการณ์เพื่อรับเศษการ์ด หรือฝึกภารกิจตัวละครเพื่อเปิดสกิล';
  const heroes=app.querySelector('.agent')?.parentElement;
  if(heroes)banner.after(heroes.previousElementSibling,heroes);
 }
 if(mode==='buff'){
  const heroes=app.querySelector('.agent')?.parentElement;
  if(heroes){heroes.previousElementSibling.remove();heroes.remove()}
 }
 if(focus){document.getElementById(focus)?.scrollIntoView({block:'center'});focus='';}
}
function rewardText(prev,before){
 if(prev.rescue)return 'ช่วยลูมิสำเร็จ · ได้ ◆ '+WILD_SHARD_REWARD+' เศษกลาง';
 if(SKILLS[prev.id])return 'ผ่านภารกิจ '+CHARACTER_BY_ID[prev.id].displayName+' · ใช้ '+SKILLS[prev.id].name+' ได้ในแมตช์ถัดไป';
 const card=CARD_BY_CASE[prev.id];
 return card?'ผ่านภารกิจ '+CARD_MISSIONS[card].title+' · ได้ ◆ '+CARD_SHARD_REWARD+' เศษของ '+CARD_BY_ID[card].name+(canRoll(card)?' · สุ่มบัฟได้แล้ว':''):'ผ่านครบ 5 ขั้น';
}
async function send(input){
 if(busy)return;
 busy=true;app.inert=true;
 const prev=state.run,before=state;
 try{
  state=await api('progress',{...input,revision:state.revision});
  result='';
  if(input.type==='reroll'){
   const buff=buffOf(input.cardId,state.cardBuffs[input.cardId]);
   result=CARD_BY_ID[input.cardId].name+' ได้บัฟ '+buff.name+' · '+buff.text+' มีผลตั้งแต่แมตช์ถัดไป';
   focus=input.cardId;
  }
  if(input.type==='play'&&!state.run){result=rewardText(prev,before)+(state.wallet?.delta?' · 💎 +'+state.wallet.delta+' Crystal':'');focus=CARD_BY_CASE[prev.id]||'';}
  render();
  if(input.type==='play' && prev && !prev.rescue && !state.run)showReport(prev.id,result);
  if(!state.run?.feedback&&!focus)window.scrollTo(0,0);
 }catch(e){notice(explain(e));if(e.message==='STALE_REVISION')await load();}
 finally{busy=false;app.inert=false;}
}
function confirmAction(title,text,action){
 dialog.innerHTML=`<h2>${title}</h2>${text}<div class="line"><button class="soft" data-no>ยกเลิก</button><button data-yes>ยืนยัน</button></div>`;
 dialog.querySelector('[data-no]').onclick=()=>dialog.close();
 dialog.querySelector('[data-yes]').onclick=()=>{dialog.close();send(action)};
 dialog.showModal();
}
function confirmRoll(cardId){
 const card=CARD_BY_ID[cardId],current=state.cardBuffs?.[cardId];
 const pool=CARD_BUFFS[cardId].filter(b=>b.id!==current);
 const own=Math.min(shardsOf(cardId),BUFF_ROLL_COST),wild=BUFF_ROLL_COST-own;
 confirmAction('สุ่มบัฟ '+esc(card.name)+'?',`${art(cardId,"feature")}<p>ใช้ ◆ ${own} เศษของการ์ดนี้${wild?' และ ◆ '+wild+' เศษกลาง':''} สุ่มเท่ากัน 1 ใน ${pool.length} แบบ${current?' บัฟใหม่แทนที่บัฟเดิมทันที':''}</p>
 ${pool.map(b=>`<p><b>${esc(b.name)}</b> · ${esc(b.text)}</p>`).join('')}`,{type:'reroll',cardId});
}
function openSheet(markup){
 dialog.innerHTML='<div class="learn-dismiss"><button class="soft" data-dismiss aria-label="ปิดหน้าต่าง">×</button></div>'+markup;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
 dialog.querySelector('button')?.focus({preventScroll:true});
}
function showReport(id,reward=''){
 openSheet((reward?'<p class="award">'+esc(reward)+'</p>':'')+lessonView(id,state.lessonResults[id])+
 '<div class="line"><button class="soft" data-history>ผลทั้งหมด</button><button data-done>ปิด</button></div>');
}
function historyList(){
 const rows=Object.entries(state.lessonResults||{}).sort((a,b)=>b[1].finished-a[1].finished);
 openSheet(`<h2>ผลการเรียนของฉัน</h2><p>ผลล่าสุดรายภารกิจ · นับตั้งแต่เริ่มบันทึกผล</p>
 <div class="learn-list">${rows.map(([id,r])=>`<button data-report="${esc(id)}">${art(lessons[id].card||CARD_BY_CASE[id]||(id==='night-camera'?'CRD-03':''))}<small>${esc(CHARACTER_BY_ID[id]?.displayName||CARD_BY_CASE[id]||'คดีในวัง')} · ผ่าน ${Number(r.count)} รอบ</small>${esc(lessons[id].title)}</button>`).join('')||'เมื่อผ่านภารกิจใหม่ ผลของคุณจะแสดงที่นี่'}</div><button data-done>ปิด</button>`);
}
dialog.addEventListener('click',e=>{
 const d=e.target.closest('button')?.dataset;
 if(!d)return;
 if('done' in d||'dismiss' in d)dialog.close();
 if('history' in d)historyList();
 if(d.report)showReport(d.report);
});
app.onclick=e=>{
 const b=e.target.closest('button');if(!b||busy)return;
 const d=b.dataset;
 if('field' in d)return openField(state,async input=>{
  state=await api('progress',{...input,revision:state.revision});
  return state;
 },()=>load().catch(e=>notice(explain(e))));
 if('rescue' in d)return send({type:'rescue'});
 if('reports' in d)return historyList();
 if(d.begin){
  openSheet(lessonView(d.begin)+'<div class="line"><button class="soft" data-done>กลับ</button><button data-start>เริ่มภารกิจ ▶</button></div>');
  dialog.querySelector('[data-start]').onclick=()=>{dialog.close();send({type:'begin',id:d.begin});};
  return;
 }
 if(d.roll)return confirmRoll(d.roll);
 if('cancel' in d)return confirmAction('ออกจากรอบนี้?','<p>ความคืบหน้ารอบนี้จะหายไป เศษที่มีอยู่ยังอยู่ครบ</p>',{type:'cancel'});
};
async function load(){state=await api('progress');render();}
try{await requirePlayer();await load();}
catch(e){app.textContent=explain(e);}
