import {skins,equipped,describe} from './skins.js';
import {CHARACTER_BY_ID as heroes} from '../characters/character-roster.js';
import {api,explain} from './ui.js';
import {openField} from './field-view.js';
import {openSkinDemo} from './skin-preview.js';

export function openWardrobe(initialHero,refresh){
 if(document.querySelector('.wardrobe[open]'))return;
 const box=document.createElement('dialog');
 box.className='wardrobe';
 box.setAttribute('aria-label','สกินภาพการ์ด');
 document.body.append(box);
 const all=Object.values(skins);
 let choice=all.find(s=>s.hero===initialHero)||all[0],state,busy=false,demo=null;
 const stopDemo=()=>{demo?.close();demo=null};
 box.onclose=()=>{stopDemo();box.remove();refresh?.(state)};
 box.oncancel=e=>{if(busy)e.preventDefault()};
 const top='<header><div><small>CRYSTAL PALACE · COLLECTION</small><h2>สกินภาพการ์ด</h2></div><button data-x aria-label="ปิด">×</button></header>';
 function draw(message=''){
  stopDemo();
  const w=state.wardrobe||{},s=choice,hero=heroes[s.hero],owned=w.owned?.[s.id],on=equipped(state,s.hero)===s;
  const unlocked=w.mastered?.[s.id],locked=s.epic&&!state.skills.includes(s.hero);
  box.innerHTML=top+`<div class="sk-count">สะสม ${Object.keys(w.owned||{}).length}/17 <b>💎 ${state.wallet.balance} Crystal</b></div>
  <div class="sk-layout"><nav aria-label="เลือกสกิน">${all.map(k=>`<button data-preview="${k.id}" aria-pressed="${k===s}" style="--accent:${k.color}"><img src="${k.thumb}" alt=""><strong>${heroes[k.hero].displayName}</strong><em>✦ ${k.skill}</em><small>${equipped(state,k.hero)===k?'✓ ใส่อยู่':w.owned?.[k.id]?'เป็นเจ้าของ':k.grade}</small></button>`).join('')}</nav>
  <section style="--accent:${s.color}"><div class="sk-card"><div class="sk-art"><img src="${s.art}" alt="${s.title}"><img src="${s.icon}" alt=""><button type="button" class="sk-play" data-demo aria-label="ดูเอฟเฟกต์ตัวอย่างของ ${s.skill}"><span aria-hidden="true">▶</span> ดูเอฟเฟกต์</button></div>
  <div class="sk-plate"><b>✦ ${s.skill}</b><span><i>🛡️ Guardian</i>${describe(s.Guardian)}</span><span><i>⚔️ Rogue</i>${describe(s.Rogue)}</span></div></div>
  <div class="sk-info"><small>${hero.displayName} · ${s.grade}</small><h2>${s.title}</h2>
  <small>ใช้หลังทอย ตั้งแต่รอบ 4 · ครั้งเดียวต่อแมตช์<br>เปลี่ยนภาพการ์ดเท่านั้น ตัวหมากและโมเดลในวังคงเดิม</small>
  <p class="sk-study">5E · ${s.story}<br>${unlocked?'✓ ปลดสกิลแล้ว':locked?'ต้องผ่านภารกิจ '+hero.displayName+' ก่อนซื้อ Epic':'สวมได้หลังซื้อ · ผ่านการฝึกเพื่อปลดสกิล'}</p>
  <div role="status"></div>
  ${owned?`<button data-wear>${on?'กลับภาพเดิม':'สวมใส่'}</button>
  ${unlocked?'':`<button data-train>${w.run?'ฝึกต่อ · '+skins[w.run.skin].title:'ฝึกสกิล 5E'}</button>`}`:`<button data-buy ${locked||state.wallet.balance<s.price?'disabled':''}>ซื้อ · 💎 ${s.price}</button>`}
  ${!owned&&(locked||state.wallet.balance<s.price)?'<small>ทำภารกิจตัวละครหรือสะสม Crystal ในห้องเรียนรู้</small>':''}
  </div></section></div>`;
  box.querySelector('[role=status]').textContent=message;
  box.querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest',inline:'nearest'});
 }
 async function request(input){
  state=await api('progress',{...input,revision:state.revision});
  return state;
 }
 async function load(msg){
  try{state=await api('progress');draw(msg)}
  catch{box.innerHTML=top+'<p>โหลดสกินไม่ได้ กรุณาเปิดใหม่หลังเชื่อมต่อเซิร์ฟเวอร์</p>'}
 }
 box.innerHTML=top+'<p>กำลังโหลดคอลเลกชัน…</p>';box.showModal();load();
 box.onclick=async e=>{
  const d=e.target.closest('button')?.dataset;
  if(!d||busy)return;
  if('x'in d)return box.close();
  if(d.preview){choice=skins[d.preview];draw();return}
  if('demo'in d){
   stopDemo();
   demo=openSkinDemo(box.querySelector('.sk-layout section'),choice,heroes[choice.hero].displayName,()=>{demo=null;box.querySelector('[data-demo]')?.focus()});
   box.querySelector('.sk-demo [data-side]')?.focus();
   return;
  }
  if(!('buy'in d||'wear'in d||'train'in d))return;
  const id=choice.id;
  if('buy'in d&&!confirm('ซื้อ '+choice.title+' สำหรับ '+heroes[choice.hero].displayName+' ราคา '+choice.price+' Crystal?'))return;
  busy=true;
  try{
   if('train'in d){
    if(!state.wardrobe.run)await request({type:'skin-start',id});
    choice=skins[state.wardrobe.run.skin];
    const project=()=>({...state,field:state.wardrobe.run,mastery:choice});
    openField(project(),async input=>{
     await request({...input,id:choice.id,type:input.type==='field-quit'?'skin-quit':'skin-step'});
     return project();
    },()=>load());
   }else{
    await request({type:'buy'in d?'skin-buy':'skin-wear',id});
    draw('buy'in d?'ซื้อแล้ว · เลือกสวมใส่ได้เลย':'บันทึกแล้ว · ใช้เมื่อเริ่มแมตช์ใหม่');
   }
  }catch(error){await load(explain(error))}
  finally{busy=false}
 };
}
