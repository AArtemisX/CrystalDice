import {openWardrobe} from '../../board-battle/wardrobe.js';
import {caseStore} from '../case/case-store.js';
import {openField} from '../../board-battle/field-view.js';

const groups={
 hero:['ตัวละคร',['hero','skills','skins']],
 cards:['คลังการ์ด',['cards','buff','album']],
 study:['การเรียนรู้',['missions','cases','lessons','reports','daily']],
 friends:['เพื่อน',['friends','add']]
};
const pages={
 skins:['สกิน'],hero:['เลือกตัวละคร','character-selection.html'],skills:['สกิลและภารกิจ','power-lab.html'],
 cards:['การ์ด 12 ใบ','card-inventory.html'],buff:['เสริมพลัง','power-lab.html'],album:['สมุดภาพ','action-card-preview.html'],
 missions:['ภารกิจ 5E','power-lab.html'],cases:['สืบคดี'],lessons:['บทเรียน','learning.html'],reports:['ผลการเรียน','power-lab.html'],daily:['ภารกิจวันนี้'],
 friends:['รายชื่อ','friends.html'],add:['เพิ่มเพื่อน','friends.html?action=add']
};
let show;
export function openDestination(url){
 const u=new URL(url,location.href);
 if(!show||u.origin!==location.origin)return false;
 const page=Object.keys(pages).find(k=>pages[k][1]===u.pathname.split('/').pop()+u.search);
 if(!page)return false;
 show(page,u.hash);return true;
}
function camera(){
 const tools=document.getElementById('photo-tools'),note=tools.querySelector('small');
 const command=(action,done)=>window.dispatchEvent(new CustomEvent('palace-photo',{detail:{action,done}}));
 const hint='ลากเพื่อหมุนกล้อง · Esc เพื่อกลับ';
 let last;
 function exit(){
  tools.hidden=true;document.body.classList.remove('taking-photo');
  command('exit');last?.focus();
 }
 window.addEventListener('keydown',e=>{
  if(!tools.hidden&&e.key==='Escape'){e.preventDefault();exit()}
 });
 document.querySelectorAll('[data-camera]').forEach(btn=>btn.onclick=()=>{
  btn.closest('dialog')?.close();
  let ready=false;
  command('enter',ok=>ready=ok);
  if(!ready){alert('รอให้วัง 3D โหลดเสร็จก่อนเปิดกล้อง');return}
  last=btn;document.body.classList.add('taking-photo');tools.hidden=false;note.textContent=hint;
  tools.querySelector('[data-photo=snap]').focus();
 });
 tools.onclick=e=>{
  const key=e.target.dataset.photo;
  if(!key)return;
  if(key==='exit')return exit();
  if(key!=='snap')return command(key);
  note.textContent='กำลังเตรียมภาพ…';
  command('snap',blob=>{
   if(!blob){note.textContent='บันทึกไม่ได้ ลองอีกครั้ง';return}
   const link=document.createElement('a');
   link.href=URL.createObjectURL(blob);link.download='Crystal-Palace-'+Date.now()+'.png';
   link.textContent='ดาวน์โหลด PNG';note.replaceChildren(link);
   link.click();setTimeout(()=>URL.revokeObjectURL(link.href),120000);
  });
 };
}
export function mountHub(){
 const hub=document.getElementById('palace-hub'),view=hub.querySelector('.hub-view'),nav=hub.querySelector('nav');
 window.addEventListener('crystal-wallet',event=>{
  const s=event.detail;
  const missions=document.querySelector('[data-hub=missions]');
  const note=s.field||s.run?'มีภารกิจที่ทำค้างอยู่':'';
  missions.classList.toggle('has-update',!!note);
  missions.title=note||'การเรียนรู้ 5E';
 });
 const trigger=name=>window.dispatchEvent(new Event(name));
 const close=()=>{if(hub.open)hub.close()};
 const daily=()=>{close();trigger('palace-fold-case');document.getElementById('pl-progress').showModal()};
 const sync=()=>caseStore.load();
 hub.querySelector('[data-hub-close]').onclick=close;
 hub.onclose=()=>{if(!hub.open){view.replaceChildren();sync()}};
 const route=(a,event)=>{
  if(!a||event.defaultPrevented||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  const u=new URL(a.href,location.href);
  if(u.origin!==location.origin)return;
  const path=u.pathname.split('/').pop();
  if(path==='power-lab.html'&&u.hash==='#shop'){event.preventDefault();close();document.querySelector('.cs-wallet').click();return}
  if(path==='crystal-palace.html'&&!u.search){
   event.preventDefault();close();
   if(u.hash==='#shop')document.querySelector('.cs-wallet').click();
  }else if(path==='ai-world.html'){
   if(a.ownerDocument!==document){event.preventDefault();location.assign(u.href)}
  }else if(openDestination(u.href))event.preventDefault();
 };
 function attach(frame,key){
  const doc=frame.contentDocument;
  if(!doc||doc.location.href==='about:blank')return;
  const path=doc.location.pathname.split('/').pop();
  if(['ai-world.html','login.html','crystal-palace.html'].includes(path)){
   if(path==='crystal-palace.html')close();else location.assign(doc.location.href);
   return;
  }
  doc.documentElement.classList.add('in-palace');
  if(!doc.querySelector('link[href="crystal-palace/hub-page.css"]')){
  const css=doc.createElement('link');
  css.rel='stylesheet';css.href='crystal-palace/hub-page.css';doc.head.append(css);
  }
  doc.addEventListener('click',e=>route(e.target.closest('a[href]'),e));
  doc.addEventListener('keydown',e=>{if(e.key==='Escape'&&!doc.querySelector('dialog[open]')){e.preventDefault();close()}});
  frame.contentWindow.addEventListener('crystal-wallet',e=>window.dispatchEvent(new CustomEvent('crystal-wallet',{detail:e.detail})));
  const confirm=doc.querySelector('#confirm-character');
  if(confirm)confirm.textContent='เลือกและกลับวัง';
  if(path==='character-selection.html'){
   const desc=doc.querySelector('#selection-note');
   if(desc)desc.textContent='เลือกตัวละครที่ใช้ได้เพื่อกลับวัง';
  }
  if(path==='card-inventory.html'){
   const bar=doc.createElement('div');bar.className='hub-filter';
   doc.querySelector('#card-library').before(bar);
   for(const name of ['ทั้งหมด','Guardian','Rogue','Neutral']){
    const button=doc.createElement('button');button.type='button';button.textContent=name;
    button.setAttribute('aria-pressed',name==='ทั้งหมด');
    button.onclick=()=>{
     for(const other of bar.children)other.setAttribute('aria-pressed',other===button);
     for(const c of doc.querySelectorAll('[data-card-id]'))c.hidden=name!=='ทั้งหมด'&&c.dataset.faction!==name;
    };
    bar.append(button);
   }
  }

 }
 show=(key,hash='')=>{
  if(key==='daily')return daily();
  if(key==='skins')return openWardrobe(null,()=>show('hero'));
  const [title,tabs]=Object.values(groups).find(([,tabs])=>tabs.includes(key));
  hub.querySelector('h2').textContent=title;
  nav.innerHTML=tabs.map(id=>`<button data-tab="${id}" aria-pressed="${key===id}">${pages[id][0]}</button>`).join('');
  if(!hub.open)hub.showModal();
  nav.querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest',inline:'nearest'});
  if(key==='cases'){
   view.innerHTML=`<section class="hub-cases"><small>CRYSTAL PALACE · 5E</small><h3>เลือกแฟ้มสืบคดี</h3>
   <button data-night><strong>กล้องตาบอดยามค่ำ</strong><span>เดินสำรวจวังและเก็บหลักฐานในฉาก 3D</span></button>
   <button data-field-files><strong>อีก 5 คดีจำลอง</strong><span>เล่นคนเดียวหรือผลัดกันสืบกับเพื่อนบนจอเดียว</span></button>
   <p role="status"></p></section>`;
   view.querySelector('[data-night]').onclick=()=>{close();trigger('palace-show-case')};
   view.querySelector('[data-field-files]').onclick=async()=>{
    await sync();const {progress,error}=caseStore.get();
    if(!progress||error){const msg=view.querySelector('[role=status]');if(msg)msg.textContent=error||'กรุณาลองใหม่';return}
    if(hub.open&&view.querySelector('[data-field-files]'))openField(progress,input=>caseStore.act(input));
   };
   return;
  }
  const frame=document.createElement('iframe');
  frame.title=pages[key][0];frame.onload=()=>attach(frame,key);
  const url=new URL(pages[key][1],location.href);
  url.searchParams.set('palaceHub',key);url.hash=hash;
  frame.src=url.href;view.replaceChildren(frame);
 };
 nav.onclick=e=>{if(e.target.dataset.tab)show(e.target.dataset.tab)};
 document.addEventListener('click',event=>{
  const el=event.target.closest('a,button');
  if(!el)return;
  if(el.matches('[data-open-daily]')){el.closest('dialog')?.close();daily();return}
  if(el.matches('.pl-quest'))trigger('palace-fold-case');
  if(el.dataset.hub){event.preventDefault();show(el.dataset.hub);return}
  if(el.matches('#palace-menu a,#palace-lobby a,#crystal-shop a,.cp-case-dialog a')){
   if(el.hasAttribute('data-view-link'))return;
   route(el,event);if(event.defaultPrevented&&hub.open)el.closest('dialog')?.close();
  }
 });
 window.addEventListener('message',event=>{
  if(!hub.open||event.origin!==location.origin||event.source!==view.querySelector('iframe')?.contentWindow||event.data?.type!=='palace-character')return;
  close();trigger('palace-selection');
 });
 camera();
}
