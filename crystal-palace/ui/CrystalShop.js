import {openWardrobe} from '../../board-battle/wardrobe.js';
import {api,escape as esc,explain} from '../../board-battle/ui.js';
import {CARDS,CARD_BY_ID} from '../../board-battle/catalog.mjs';
import {art} from '../../board-battle/card-art.js';
import {shelf,rewardGuide} from '../../board-battle/crystal.js';

export function mountShop(){
 const box=document.createElement('dialog');
 box.id='crystal-shop';
 box.setAttribute('aria-label','ร้าน Crystal');
 document.body.append(box);
 let state,busy=false,selected=CARDS[0].id,revision=-1;
 const update=({detail:s})=>{
  if(s.revision<revision)return;
  revision=s.revision;
  document.getElementById('crystal-total').textContent=s.wallet.balance.toLocaleString('en-US');
  document.getElementById('avatar-letter').classList.toggle('crystal-frame',!!s.wallet.equipped.frame);
  document.body.classList.toggle('crystal-aura',!!s.wallet.equipped.aura);
 };
 window.addEventListener('crystal-wallet',update);
 const head='<header><div><small>CRYSTAL PALACE · Z06</small><h2>ร้าน Crystal</h2></div><button data-exit aria-label="ปิดร้าน">×</button></header>';
 const info={wild:'ใช้แทนเศษของการ์ดใดก็ได้',box:'สุ่มอิสระ 3 ครั้ง · โอกาส 1/12 ต่อใบ อาจซ้ำได้',frame:'ขอบทองรอบรูปโปรไฟล์ในวัง',aura:'วงแสงใต้เท้าในวัง 3D · เห็นบนเครื่องของคุณ'};
 function draw(msg=''){
  const w=state.wallet,card=CARD_BY_ID[selected],counts=w.day.counts;
  const offer=item=>{
   const [name,price]=shelf[item],owned=w.owned[item];
   return `<article>${item==='card'?art(selected,'badge'):'<i aria-hidden="true">'+({wild:'✧',box:'🎁',frame:'☀',aura:'◎'})[item]+'</i>'}
    <div><b>${name}</b>
    ${item==='card'?`<select aria-label="เลือกการ์ด">${CARDS.map(c=>`<option value="${c.id}" ${selected===c.id?'selected':''}>${c.id} · ${c.name}</option>`).join('')}</select>
    <small>มี ${state.cardShards[selected]||0} เศษ · <a href="power-lab.html#${selected}">ไปสุ่มบัฟ</a></small>`:`<small>${info[item]}</small>`}</div>
    <button data-item="${item}" ${!owned&&w.balance<price?'disabled':''}>${owned?w.equipped[item]?'ถอด':'ใส่':'💎 '+price}</button></article>`;
  };
  box.innerHTML=head+`<section class="cs-sum"><b>💎 ${w.balance.toLocaleString('en-US')} Crystal</b><span>✦ เศษกลาง ${state.shards}</span></section>
   <div class="cs-note" role="status">${esc(msg)||'ใช้ 3 เศษเพื่อสุ่มบัฟ · Crystal แยกจาก Coins ในแมตช์'}</div>
   <details><summary>ภารกิจรายวัน · ${counts.daily?'รับ 100 Crystal แล้ว':'จบ 5E หนึ่งภารกิจ รับ 100 Crystal'}</summary>
   <p>รับอัตโนมัติจากตัวละคร การ์ด หรือคดี · เริ่มวันใหม่เวลา 00.00 น. ไทย</p>
   <ul>${rewardGuide.map(t=>'<li>'+t+'</li>').join('')}</ul>
   วันนี้ · ลูมิ ${counts.lumi||0}/3 · กระดาน ${counts.matches||0}/5 · ซุ้ม ${Object.keys(counts).filter(k=>k.startsWith('booth-')).length}/8</details>
   <nav class="cs-jump" aria-label="หมวดร้านค้า"><button data-section="shards">แลกเศษ</button><button data-section="looks">ของตกแต่ง</button><button data-section="receipts">ประวัติ</button></nav>
   <button class="sk-open" data-skins>✦ สกินตัวละคร · คอลเลกชัน 17 ใบ</button><h3 id="shards">แลกเศษ</h3>${offer('card')}${offer('wild')}${offer('box')}
   <h3 id="looks">ของตกแต่งถาวร</h3>${offer('frame')}${offer('aura')}
   <details id="receipts"><summary>รายการล่าสุด · ${w.ledger.length}</summary>${w.ledger.map(t=>`<p>${esc(t.label)} <b>${t.amount>0?'+':''}${t.amount}</b> 💎</p>`).join('')||'<p>ยังไม่มีรายการ</p>'}</details>
   <footer><a href="power-lab.html#${card.id}">ทำภารกิจและสุ่มบัฟ →</a></footer>`;
 }
 async function load(msg=''){
  box.innerHTML=head+'<p>กำลังเปิดร้าน…</p>';
  try{
   state=await api('progress');
   if(!state.wallet)throw Error('SERVER_UPDATE_REQUIRED');
   draw(msg);
  }catch{box.innerHTML=head+'<p>โหลดร้านไม่ได้ ตรวจสอบการเชื่อมต่อแล้วเปิดใหม่</p>'}
 }
 const open=()=>{
  if(box.open||busy)return;
  box.showModal();box.scrollTop=0;load();
 };
 document.addEventListener('click',e=>{
  const btn=e.target.closest?.('[data-crystal-shop]');
  if(!btn)return;
  btn.closest('dialog')?.close();open();
 });
 box.onchange=e=>{selected=e.target.value;draw();box.querySelector('select').focus({preventScroll:true})};
 box.oncancel=e=>{if(busy)e.preventDefault()};
 box.onclick=async e=>{
  if(busy)return;
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-skins'))return openWardrobe(null,()=>load());
  if(b.dataset.section){
   const target=box.querySelector('#'+b.dataset.section);
   if(target.tagName==='DETAILS')target.open=true;
   target.scrollIntoView({block:'start'});return;
  }
  const item=b.dataset.item;
  if(!item){box.close();return}
  const owned=state.wallet.owned[item], [title,price]=shelf[item];
  if(!owned&&!confirm('แลก '+title+(item==='card'?' · '+CARD_BY_ID[selected].name:'')+' ด้วย '+price+' Crystal? เหลือ '+(state.wallet.balance-price)+' Crystal'))return;
  busy=true;box.inert=true;
  try{
   state=await api('progress',{type:owned?'equip':'buy',item,cardId:selected,revision:state.revision});
   draw(owned?title+(state.wallet.equipped[item]?' · ใส่แล้ว':' · ถอดแล้ว'):'ได้รับ '+state.wallet.ledger[0].label);
   box.scrollTop=0;
  }catch(error){await load(error.message==='STALE_REVISION'?'ยอดเปลี่ยนแล้ว ตรวจสอบก่อนแลกอีกครั้ง':explain(error))}
  finally{busy=false;box.inert=false}
 };
 if(location.hash==='#shop')open();
 else api('progress').catch(()=>{});
 window.addEventListener('focus',()=>{if(!box.open)api('progress').catch(()=>{})});
}
