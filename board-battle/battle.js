import {skins,describe,equipped,needsTarget} from './skins.js';
import {openWardrobe} from './wardrobe.js';
import {art} from './card-art.js';
import {pawnColor} from './world-state.mjs';
import {requirePlayer} from '../flow-common.js';
import {CHARACTER_BY_ID,CHARACTER_ROSTER} from '../characters/character-roster.js';
import {readScenarioCharacterSelection} from '../characters/character-session.js';
import {TILES,TILE_LABELS,CARD_BY_ID,SKILLS,ITEMS,RULES} from './catalog.mjs';
import {marketOptions,cardCost} from './engine.mjs';
import {rulesText,preparation,outcome,effects} from './rulebook.js';
import {openQuest} from '../crystal-palace/ui/Quest.js';
import {buffOf} from './card-missions.mjs';
import {$,api,notice,escape as esc,explain,portrait} from './ui.js';

import {practiceTile} from './field-view.js';
const app=$('#app'),modal=$('#modal');
let listings=[];
const name=id=>CHARACTER_BY_ID[id].displayName;
const colors={Guardian:'#147e82',Rogue:'#bc4858'};
const symbols={MAINFRAME:'⌂',DATA_NODE:'◆',BLACK_MARKET:'▣',CRISIS_ZONE:'!',ETHICS_COUNCIL:'⚖',CORE_CHAMBER:'✦',SECURITY_CHECK:'⬡'};
let progress,room,busy=false,polling=false;
let character=readScenarioCharacterSelection()?.characterId||'alexander',faction='Guardian';
const btn=(action,label,disabled=false,css='')=>`<button class="${css}" data-act="${action}" ${disabled?'disabled':''}>${label}</button>`;
// a card's buff for this player (card missions), shown on the hand and in the play dialog
const buffFor=(p,id)=>buffOf(id,p.cardBuffs?.[id]);
function popup(title,body){
 modal.innerHTML=`<header class="line"><h2>${esc(title)}</h2>${btn('close','×',false,'soft')}</header>${body}`;
 if(!modal.open)modal.showModal();
}
function preview(){
 $('#prep').innerHTML=preparation(progress,character);
 const skill=SKILLS[character],unlocked=progress.skills.includes(character);
 $('#preview').innerHTML=`<img src="${equipped(progress,character)?.thumb||portrait(character)}" alt=""><div><small>${name(character)} · ${faction}</small>
 <h3>${skill.name}</h3><p>${skill[faction]}</p><b>${unlocked?'✓ เปิดใช้แล้ว · 1 Coin':'ยังล็อก · ผ่านภารกิจประจำตัว'}</b></div>`;
}
async function lobby(){
 clearWorld();
 document.body.dataset.roomStatus='LOBBY';
 room=null;
 const [p,rooms]=await Promise.all([api('progress'),api('rooms')]);
 progress=p;listings=rooms;
 app.innerHTML=`<section class="battle-banner panel"><small>AI DISTRICT / 32 ช่อง · 15 รอบ</small><h1>AI World</h1><h2>Guardian vs Rogue</h2>
 <p>ปกป้องแกนกลาง หรือชิง 4 Data Nodes เพื่อคว้าชัย</p>${btn('rules','กติกาและการ์ดทั้ง 12 ใบ',false,'soft')}</section>
 <div class="columns"><section class="panel"><h2>เลือกฝ่ายและตัวละคร</h2>
 <div class="pair"><label>ฝ่าย<select id="faction"><option>Guardian</option><option>Rogue</option></select></label>
 <label>ตัวละคร<select id="character">${CHARACTER_ROSTER.map(c=>`<option value="${c.id}">${c.displayName}</option>`).join('')}</select></label></div>
 <div id="preview" class="agent"></div>
 <div id="prep"></div>
 ${btn('skins','✦ สกินและสกิลพิเศษ',false,'soft')}
 <a class="link" href="power-lab.html">ทำภารกิจการ์ดและสุ่มบัฟ →</a>
 <p>เลือกตัวหมากได้ทั้ง 9 ตัว · สกิลปลดด้วยภารกิจประจำตัว</p><a class="link" href="card-inventory.html">ดูการ์ดทั้ง 12 ใบ →</a></section>
 <section class="panel"><h2>สร้างห้อง</h2><label>ชื่อห้อง<input id="title" maxlength="60" value="Crystal Palace"></label>
 <div class="pair"><label>จำนวนผู้เล่น<select id="seats"><option value="2">2 คน · 1v1</option><option value="4">4 คน · 2v2</option></select></label>${btn('create','สร้างห้อง',false,'gold')}</div>
 <details><summary>ห้องส่วนตัว</summary><label>ตั้งรหัสผ่านก่อนสร้างห้อง<input id="private-key" type="password" autocomplete="new-password" maxlength="64"></label></details>
 <hr><h3>เข้าด้วยเลขห้อง</h3><div class="pair"><input id="room-code" aria-label="เลขห้อง" inputmode="numeric" placeholder="เลขห้อง 8 หลัก" maxlength="8">${btn('code','เข้าห้อง')}</div>
 <div class="line"><h3>ห้องที่เปิดอยู่</h3>${btn('refresh','รีเฟรช',false,'soft')}</div>
 <p>เลือกฝ่ายก่อนเข้าห้อง เล่นกับเพื่อนหรือเติมบอทในที่นั่งว่าง</p>
 ${rooms.length?rooms.map(r=>`<div class="seat"><span>${r.requiresPassword?'🔒 ':''}${esc(r.name)} · ${esc(r.code)}<small>${r.memberCount}/${r.maxPlayers} คน</small></span>${btn((r.isMember?'resume:':'join:')+r.code,r.isMember?'กลับเข้าห้อง':'เข้าร่วม',!r.isMember&&r.memberCount>=r.maxPlayers)}</div>`).join(''):'ยังไม่มีห้อง'}</section></div>`;
 $('#character').value=character;$('#faction').value=faction;preview();
}
function rules(){popup('กติกา AI World',rulesText());}
async function refreshProgress(){
 const updated=await api('progress');
 if(progress&&updated.revision<progress.revision)return;
 progress=updated;
 if(!$('#prep'))return;
 if(room)$('#prep').innerHTML=preparation(progress,self().characterId,self().ready);
 else preview();
}
function prepare(type){
 if(!progress||room&&(self().ready||!['WAITING','FINISHED'].includes(room.status)))return;
 const id=room?self().characterId:character;
 if(type==='enhance'){
  location.href='power-lab.html'; // buffs belong to each card: rolled on the card hub
  return;
 }
 openQuest({progress,action:type==='train'?{type:'begin',id}:{type:'rescue'},onClose:()=>refreshProgress().catch(e=>notice(explain(e)))});
}
const self=()=>room.members.find(m=>m.isSelf);
const player=()=>room.match.players.find(p=>p.id===self().id);
const label=p=>p.name===name(p.characterId)?name(p.characterId):esc(p.name)+' · '+name(p.characterId);
function seats(){
 const list=room.status==='PLAYING'?room.match.players:room.members;
 return list.map((p,i)=>`<div class="seat" style="--team:${colors[p.faction]}">
 <img style="border:4px solid ${pawnColor(list,i)}" src="${skins[p.skinId]?.thumb||portrait(p.characterId)}" alt=""><span><b>${label(p)} ${p.id===self().id?'(คุณ)':''}</b>
 ${skins[p.skinId]?`<small>✦ ${skins[p.skinId].title}${p.ultimateUsed?' · ใช้แล้ว':''}</small>`:''}
 <small>${p.faction} · ${room.status==='PLAYING'?`ช่อง ${p.position+1} · ${p.coins} Coins · Firewall ${p.firewall} ${p.faction==='Rogue'?'· กุญแจ '+p.fragments+'/4':''}`:p.ready?'พร้อม':'รอ'}</small>
 <small class="bb-away" role="status" data-member="${esc(p.id)}" ${room.members.find(m=>m.id===p.id)?.connected===false?'':'hidden'}>รอเชื่อมต่อใหม่</small></span>
 ${room.status==='WAITING'&&self().id===room.ownerId&&!p.isSelf?btn('manage:'+i,'จัดการ',false,'soft'):''}</div>`).join('');
}
function board(s){
 return `<div class="board">${TILES.map(t=>{
  const i=t.index,x=i<9?i:i<17?8:i<25?24-i:0,y=i<9?0:i<17?i-8:i<25?8:32-i;
  const node=s.nodes[i],here=s.players.filter(p=>p.position===i);
  return `<button class="tile ${t.type}" data-act="tile:${i}" style="grid-column:${x+1};grid-row:${y+1};--owner:${colors[node?.faction]||'white'}" title="${TILE_LABELS[t.type]}" aria-label="ช่อง ${t.number} ${TILE_LABELS[t.type]}">
  <small>${t.number}</small>${symbols[t.type]}${node?.faction?`<b>${node.faction[0]}</b>`:''}
  <span>${here.map(p=>`<img style="border-color:${colors[p.faction]}" src="${portrait(p.characterId)}" alt="${name(p.characterId)}">`).join('')}</span></button>`;
 }).join('')}
 <div class="city"><section><small>CORE INTEGRITY</small><strong>${s.core}%</strong><meter value="${s.core}" min="0" max="100"></meter>
 <p>โหนด Rogue · ${Object.values(s.nodes).filter(n=>n.faction==='Rogue').length}/4</p>
 <b>${s.dice?.length?'ทอยได้ '+s.dice.join(' + '):'รอบ '+s.round+' / '+RULES.rounds}</b></section></div></div>`;
}
let worldHost,world,failed=false;
function clearWorld(){
 folded=false;
 world?.dispose();world=null;worldHost=null;failed=false;
}
function updateWorld(s){
 const slot=$('#world-slot');
 if(!slot||failed)return;
 if(worldHost){
  slot.append(worldHost);world?.update(s);
  return;
 }
 const host=document.createElement('div');
 worldHost=host;host.className='world-scene';slot.append(host);
 const timeout=setTimeout(()=>fallback(),25000);
 function fallback(force=false){
  clearTimeout(timeout);
  if(host.dataset.ready&&!force)return;
  if(worldHost!==host)return;
  failed=true;worldHost=null;host.remove();$('#world-slot').innerHTML=board(room.match);const broken=world;world=null;queueMicrotask(()=>broken?.dispose());
  notice('เปิดภาพ 3D ไม่ได้ ใช้แผนผังกระดานในแมตช์เดิม');
 }
 import('./world.js').then(({createWorld})=>{
  if(host!==worldHost)return;
  world=createWorld(host,t=>showTile(t.index),()=>fallback(true),()=>clearTimeout(timeout));
  world.update(room.match);
 }).catch(fallback);
}
function showTile(index){
 if(room?.status!=='PLAYING')return;
 const tile=TILES[index],node=room.match.nodes[index];
 popup('ช่อง '+tile.number+' · '+TILE_LABELS[tile.type],`<p>${effects[tile.type]}</p>${btn('practice:'+index,'🔎 ทดลองสถานการณ์ช่องนี้')}<p>${node?'ฝ่ายครองโหนด · '+(node.faction||'ว่าง')+(Math.max(node.lockedUntil,room.match.dataDisabledUntil)>room.match.round?' · ปิดอยู่':''):''}</p>${room.match.players.filter(p=>p.position===index).map(p=>`<p>${label(p)}</p>`).join('')}`);
}
let lastFx='',fxTimer,fxEnd,liveFx;
function announce(skill){
 if(localStorage.getItem('skin-announcer')!=='yes'||!window.speechSynthesis)return;
 const voice=speechSynthesis.getVoices().find(v=>v.localService&&v.lang.startsWith('en'));
 if(!voice)return;
 const speech=new SpeechSynthesisUtterance(skill);
 speech.voice=voice;speech.lang=voice.lang;speech.rate=.95;
 speechSynthesis.speak(speech);
}
function animateUltimate(r){
 const event=r.match?.audit.findLast(a=>a.type==='SKIN_ULTIMATE');
 const key=r.matchId+'-'+event?.sequence;
 if(!event)return;
 if(lastFx===key){
  if(liveFx&&performance.now()<liveFx.start+liveFx.duration)r.match.fx=liveFx;
  return;
 }
 liveFx=null;
 lastFx=key;
 const skin=skins[event.skinId],delay=event.at-r.serverTime,duration=skin.epic?4200:3000;
 if(!skin||!Number.isFinite(delay)||delay < -duration)return;
 const start=performance.now()+delay;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(!reduced&&r.status==='PLAYING')r.match.fx=liveFx={...event,start,duration};
 const card=document.createElement('div');
 card.className='sk-cut';card.setAttribute('role','status');
 const caster=r.match.players.find(x=>x.id===event.actor);
 card.style.setProperty('--accent',skin.color);
 card.innerHTML=`<img src="${skin.thumb}" alt=""><div><small>${esc(caster.name)} · ${skin.title}</small><b>${skin.skill}</b><span>${describe(skin[caster.faction])}</span></div>`;
 clearTimeout(fxTimer);clearTimeout(fxEnd);
 document.querySelector('.sk-cut')?.remove();
 fxTimer=setTimeout(()=>{
  if(room?.matchId!==r.matchId)return;
  document.body.append(card);announce(skin.skill);
  if(!reduced)$('#world-slot')?.scrollIntoView({block:'nearest'});
  fxEnd=setTimeout(()=>card.remove(),reduced?1900:1450);
 },Math.max(0,delay));
}
function toolIcon(name){
 const body={
  bag:'<rect x="3" y="8" width="18" height="13" rx="4" fill="#ffd56b"/><path d="M8 8V6a4 4 0 0 1 8 0v2M4 13q8 5 16 0M12 13v4"/>',
  pin:'<path fill="#ff9981" d="M12 22Q4 14 4 10a8 8 0 1 1 16 0q0 4-8 12Z"/><circle cx="12" cy="10" r="3" fill="white"/>',
  book:'<path fill="#bcafff" d="M2 4q6-2 10 2 4-4 10-2v15q-6-2-10 2-4-4-10-2Z"/><path d="M12 6v14"/>',
  view:'<circle cx="12" cy="12" r="8" fill="#85ddd5"/><circle cx="12" cy="12" r="3" fill="white"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/>'
 };
 return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">${body[name]}</svg>`;
}
function showRoom(r){
 animateUltimate(r);
 document.body.dataset.roomStatus=r.status;
 room=r;
 const m=self(),s=r.match;
 const top=`<div class="line room-head"><h2>${esc(r.name)} · ${esc(r.code)}</h2><div>${btn('rules','กติกา',false,'soft')} ${btn('leave','ออกจากห้อง',false,'soft')}</div></div>`;
 if(!s||s.status==='FINISHED'){
  clearWorld();
  if(s&&room.status==='FINISHED')void refreshProgress().catch(e=>notice(explain(e)));
  const full=r.members.length===r.maxPlayers,owner=m.id===r.ownerId;
  app.innerHTML=`<section class="panel waiting">${top}
  ${s?outcome(s):'<p>บอทเติมที่ว่างให้ครบสองฝ่าย เพื่อนเลือกห้องด้วยรหัสที่แสดงด้านบน</p>'}
  ${r.crystalReward!==undefined?`<p>💎 ${r.crystalReward?'+'+r.crystalReward+' Crystal':'รับครบโควตาวันนี้แล้ว'} · <a href="crystal-palace.html#shop">ไปร้าน Crystal ↗</a></p>`:''}
  ${seats()}
  ${r.status==='ABANDONED'?'':`<div id="prep">${preparation(progress,m.characterId,m.ready)}</div>`}
  ${r.status==='ABANDONED'?'':`<div class="actions">${!full&&r.status==='WAITING'?btn('invite','ชวนเพื่อน')+(owner?btn('fill-bots','เติมบอท'):''):''}${btn('ready',m.ready?'ยกเลิกพร้อม':'พร้อมเล่น',false,'soft')}
  ${owner?btn('start',s?'เล่นอีกครั้ง':'เริ่มเกม',!full||!r.members.every(p=>p.ready),'gold'):''}</div>`}</section>`;return;
 }
 const p=player(),active=s.players[s.turn],mine=p.id===active.id,action=mine&&s.phase==='ACTION',skill=SKILLS[p.characterId],cool=Math.max(0,p.skillReadyAt-p.turns);
 const tile=TILES[p.position],hand=p.hand,skin=skins[p.skinId];
 const mustDiscard=hand.length+Number(Boolean(p.drawCount||p.discard.length))>RULES.handLimit;
 const nodes=Object.values(s.nodes).filter(n=>n.faction==='Rogue').length;
 const skillBlocked=!p.skillUnlocked||!mine||cool||p.coins<1||(p.faction==='Guardian'&&((p.characterId==='albert'&&action)||(p.characterId==='milo'&&(!action||s.lastEvent?.type==='QUARANTINE'))));
 const status=(x,i)=>`<button class="bb-person ${x.id===active.id?'current':''}" data-act="details" style="--team:${pawnColor(s.players,i)}">
  <img src="${skins[x.skinId]?.thumb||portrait(x.characterId)}" alt="">
  <span><b>${label(x)}${x.id===p.id?' (คุณ)':''}</b><small>${x.faction} · <i class="bb-coin"></i> ${x.coins}</small>
  <span class="bb-fire" aria-label="Firewall ${x.firewall}/5">${[1,2,3,4,5].map(v=>`<i class="${v<=x.firewall?'lit':''}"></i>`).join('')}</span>
  <small class="bb-away" data-member="${esc(x.id)}" ${room.members.find(m=>m.id===x.id)?.connected===false?'':'hidden'}>ขาดการเชื่อมต่อ</small></span></button>`;
 const playersOn=own=>s.players.map((x,i)=>(x.faction===p.faction)===own?status(x,i):'').join('');
 const face=(id,i)=>{
  const c=CARD_BY_ID[id],price=cardCost(p,c),buff=buffFor(p,id);
  const slot=i-(hand.length-1)/2;
  return `<button class="card ${c.faction}" data-act="card:${id}" style="--tilt:${slot*3.4}deg;--lift:${slot*slot*2}px" aria-label="${c.name} · ${price} Coins${buff?' · '+buff.name:''}" title="${c.name} · ${c.description}">
   ${art(id,'hand')}<span class="bb-price ${price>p.coins?'poor':''}">${price}</span>
   <strong>${c.name}</strong>${buff?`<em title="${buff.name}">✦ ${buff.name}</em>`:''}</button>`;
 };
 app.innerHTML=`<section class="bb-table">
 <div id="world-slot">${failed?board(s):''}</div>
 <header class="bb-bar"><div class="bb-brand"><img src="assets/ai-district-logo.png" alt="">AI World</div>
 <span class="bb-code">ห้อง <b>${esc(r.code)}</b></span>
 ${btn('details','ข้อมูลเกม'+(s.privateReports?' •':''),false,'soft')}${btn('rules','กติกา',false,'soft')}${btn('leave','ออก',false,'soft')}</header>
 <div class="bb-rivals">${playersOn(false)}</div>
 <div class="bb-team">${playersOn(true)}</div>
 <div class="bb-turn" aria-live="polite">
 <div><small>รอบ ${s.round}/15</small><b>${mine?'เทิร์นของคุณ':'ตาของ '+label(active)}</b><small>${s.dice.length?'⚄ '+s.dice.join(' + '):'ทอยลูกเต๋า'}</small></div>
 <div><span>Core ${s.core}%</span><meter min="0" max="100" value="${s.core}"></meter><span>Rogue ◆ ${nodes}/4</span></div>
 </div>
 <div class="bb-tools">${btn('shop',toolIcon('bag')+'ไอเทม · '+p.items.length,false,'soft')}
 ${btn('tile:'+p.position,toolIcon('pin')+'ช่อง '+tile.number+' · '+TILE_LABELS[tile.type],false,'soft')}
 ${btn('practice:'+tile.index,toolIcon('book')+'ฝึก 5E',false,'soft')}
 ${btn('camera',toolIcon('view')+'จัดกล้อง',failed,'soft')}</div>
 <div class="bb-hand" data-size="${hand.length}">
 <button class="bb-hand-toggle" data-act="hand" aria-expanded="${!folded}">มือ ${hand.length}/5 · กองจั่ว ${p.drawCount} <span>${folded?'▲':'▼'}</span></button>
 <div class="cards" ${folded?'hidden':''}>${hand.map(face).join('')||'<small>ไม่มีการ์ดในมือ</small>'}</div>
 
 </div>
 <div class="bb-actions">
 ${mustDiscard&&action?'<small class="bb-warning">ใช้หรือทิ้งการ์ดก่อนจบเทิร์น</small>':''}
 ${skin?btn('ultimate',`<img src="${skin.icon}" alt="">${!p.mastered?'ฝึก 5E ก่อน':p.ultimateUsed?'ใช้แล้ว':s.round<4?'เปิดรอบ 4':'สกิลสกิน'}`,!action||s.round<4||!p.mastered||p.ultimateUsed,'bb-special'):''}
 ${btn('skill',p.skillUnlocked?(cool?'รอ '+cool+' เทิร์น':'สกิล · 1 Coin'):'สกิลล็อก',skillBlocked,'soft')}
 ${action?btn('patch',p.faction==='Guardian'?'ซ่อม Core +5':'ลด Core −5',s.patchUsed,'soft')+btn('end','จบเทิร์น',mustDiscard,'gold'):mine?btn('roll','⚄ ทอยลูกเต๋า',false,'gold'):'<span>รอเทิร์นของคุณ</span>'}
 </div></section>`;
 updateWorld(s);
}
let folded=false;
function matchDetails(){
 const s=room.match,p=player(),skin=skins[p.skinId],skill=SKILLS[p.characterId];
 popup('ข้อมูลเกม · '+room.code,`<div class="bb-details">${seats()}
 <p>บัฟการ์ด ${Object.keys(p.cardBuffs||{}).length}/12 · ทิ้งแล้ว ${p.discard.length} ใบ</p>
 <div class="ability"><b>${skill.name}</b> · ${skill[p.faction]}${p.skillUnlocked?'':' · ผ่านภารกิจประจำตัวเพื่อปลดล็อก'}</div>
 ${skin?`<div class="sk-power"><img src="${skin.icon}" alt=""><b>${skin.skill}</b><small>${describe(skin[p.faction])}</small>ใช้หลังทอยตั้งแต่รอบ 4 ครั้งเดียวต่อเกม</div>`:''}
 ${skin&&window.speechSynthesis?`<label class="sk-voice"><input type="checkbox" id="sk-voice" ${localStorage.getItem('skin-announcer')==='yes'?'checked':''}> อ่านชื่อสกิล</label>`:''}
 ${s.privateReports?`<p>ผลตรวจ · ${s.privateReports.cards?.map(id=>art(id)+CARD_BY_ID[id].name).join(', ')||(s.privateReports.hasDefense?'มีการ์ดป้องกัน':'ไม่พบการ์ดป้องกัน')}</p>`:''}
 <p>ลากเพื่อหมุน · เลื่อนหรือจีบเพื่อซูม · แตะช่องเพื่อดูผล</p>
 <select id="inspect" aria-label="สำรวจช่อง"><option value="">ดูช่อง</option>${TILES.map(t=>`<option value="${t.index}">${t.number} · ${TILE_LABELS[t.type]}</option>`).join('')}</select>
 <section class="legend">${Object.entries(symbols).map(([k,v])=>`<span>${v} ${TILE_LABELS[k]}</span>`).join('')}</section>
 <details><summary>บันทึกล่าสุด</summary>${s.audit.slice(-10).reverse().map(a=>`<p>${art(a.cardId)}${a.sequence} · ${esc(a.type)} ${esc(skins[a.skinId]?.skill||a.cardId||a.itemId||a.characterId||'')}</p>`).join('')}</details></div>`);
}
function chooseSkillOrCard(id){
 const s=room.match,p=player(),c=CARD_BY_ID[id],guardian=p.faction==='Guardian',skill=SKILLS[p.characterId];
 const action=s.phase==='ACTION'&&s.players[s.turn].id===p.id;
 const targets=ally=>s.players.filter(x=>(x.faction===p.faction)===ally).map(x=>`<option value="${esc(x.id)}">${label(x)}</option>`).join('');
 let fields='';
 if(c){
  if(id==='CRD-03'||id==='CRD-05') fields=`เป้าหมาย<select name="targetId">${id==='CRD-05'?'<option value="">Core</option>':''}${targets(false)}</select>`;
  if(id==='CRD-02'||id==='CRD-06')fields=`เลือกช่อง<select name="tileIndex">${TILES.filter(t=>id==='CRD-06'||t.type==='DATA_NODE').map(t=>`<option value="${t.index}">${t.number} · ${TILE_LABELS[t.type]}</option>`).join('')}</select>`;
  if(p.statuses.filter&&c.type==='ATTACK')fields+='<label><input name="bottom" type="checkbox"> ย้ายการ์ดบนสุดไปท้ายกอง</label>';
 }else{
  if(!guardian||p.characterId==='alice')fields=`คู่แข่ง<select name="targetId">${targets(false)}</select>`;
  if(guardian&&['alexander','nancy','nicolas'].includes(p.characterId))fields=`ผู้รับผล<select name="targetId">${targets(true)}</select>`;
  if(guardian&&p.characterId==='dylan')fields=`<div id="return-art">${art(p.hand[0])}</div>ส่งคืน<select name="cardId">${p.hand.map(k=>`<option value="${k}">${CARD_BY_ID[k].name}</option>`).join('')}</select>`;
  if(!guardian&&p.characterId==='alice')fields+='<select name="prediction"><option>ATTACK</option><option>DEFENSE</option></select>';
 }
 popup(c?.name||skill.name,`${c?art(id,"feature"):""}${c?`<div class="bb-card-id">${c.id} · ${c.faction} · ${cardCost(p,c)} Coins</div>`:''}<p>${c?.description||skill[p.faction]}</p>${c&&!action?'<small>ใช้หรือทิ้งการ์ดได้หลังทอยในเทิร์นของคุณ</small>':c&&p.coins<cardCost(p,c)?'<small>Coins ไม่พอสำหรับการ์ดนี้</small>':''}${c&&buffFor(p,id)?`<p class="card-buff">✦ บัฟของคุณ · ${buffFor(p,id).name} · ${buffFor(p,id).text}</p>`:''}<form id="command">${fields}<div class="actions">${c?btn('discard:'+id,'ทิ้งการ์ด',!action,'soft'):''}
 <button class="gold" ${c&&(!action||p.coins<cardCost(p,c))?'disabled':''}>ใช้ · ${c?cardCost(p,c):1} Coins</button></div></form>`);
 const pick=$('#command select[name="cardId"]');
 if(pick)pick.onchange=()=>$('#return-art').innerHTML=art(pick.value);
 $('#command').onsubmit=e=>{
  e.preventDefault();
  const cmd={type:c?'card':'skill',...Object.fromEntries(new FormData(e.target))};
  if(c)cmd.cardId=id;
  if('tileIndex' in cmd)cmd.tileIndex=Number(cmd.tileIndex);
  if(!cmd.targetId)delete cmd.targetId;
  submit('command',cmd);
 };
}
function shop(){
 const s=room.match,p=player();
 popup('ตลาดและไอเทม',`<p>${p.coins} Coins · ซื้อได้ที่ช่องตลาดเท่านั้น</p>
 <h3>กระเป๋า · ${p.items.length}/8</h3>
 ${p.items.map(id=>btn('item:'+id,'ใช้ '+ITEMS.find(i=>i.id===id).name,s.phase!=='ACTION'||s.players[s.turn].id!==p.id)).join('')}
 ${marketOptions(s,p.id).map(i=>`<article class="entry"><b>${i.name}</b><p>${i.description} · ${i.useCondition}</p>${btn('buy:'+i.id,'ซื้อ '+i.cost+' Coins',!i.available,'gold')}</article>`).join('')}`);
}
function saveRoom(next){
 history.replaceState(null,'','ai-world.html?room='+encodeURIComponent(next.code));
 showRoom(next);
}
const connection=document.createElement('div');
connection.className='bb-connection';
connection.setAttribute('role','status');
connection.hidden=true;
connection.textContent='ขาดการติดต่อกับห้อง · กำลังเชื่อมต่อใหม่…';
app.before(connection);
async function refresh(){
 if(!room||busy||polling)return;
 const code=room.code;polling=true;
 try{
  const r=await api('room?code='+encodeURIComponent(code));
  if(room?.code!==code||busy)return;
  connection.hidden=true;
  if(r.revision>room.revision){modal.close();showRoom(r);}
  else if(r.revision===room.revision){
   // Presence alone must never interrupt card selection.
   room.members=r.members;
   for(const tag of app.querySelectorAll('.bb-away')){
    tag.hidden=r.members.find(m=>m.id===tag.dataset.member)?.connected!==false;
   }
  }
 }catch(e){
  if(room?.code!==code||busy)return;
  if(e.message==='ROOM_NOT_FOUND')await exit();
  else if(e.message==='AUTH_REQUIRED')notice(explain(e));
  else connection.hidden=false;
 }
 finally{polling=false;}
}
async function exit(){connection.hidden=true;history.replaceState(null,'','ai-world.html');await lobby();}
async function submit(type,command){
 if(busy)return;
 busy=true;
 try{
  const updated=await api('action',{type,targetId:command?.targetId,code:room.code,revision:room.revision,ready:!self().ready,commandId:crypto.randomUUID(),command});
  modal.close();
  if(type==='leave')await exit();else showRoom(updated);
 }catch(e){modal.close();notice(explain(e));}
 finally{busy=false;}
}
app.onchange=modal.onchange=e=>{
 if(e.target.id==='sk-voice'){
  localStorage.setItem('skin-announcer',e.target.checked?'yes':'no');
  if(e.target.checked&&!speechSynthesis.getVoices().some(v=>v.localService&&v.lang.startsWith('en')))notice('ยังไม่พบเสียงภาษาอังกฤษในเครื่อง');
  return;
 }
 if(e.target.id==='inspect'&&e.target.value!==''){showTile(+e.target.value);e.target.value='';return;}if(!room){faction=$('#faction').value;character=$('#character').value;preview();}};
async function click(e){
 const button=e.target.closest('[data-act]');if(!button||busy)return;
 e.preventDefault();
 let [type,id]=button.dataset.act.split(':');
 if(type==='details')return matchDetails();
 if(type==='camera')return world?.reset();
 if(type==='hand'){
  folded=!folded;
  app.querySelector('.cards').hidden=folded;
  button.setAttribute('aria-expanded',String(!folded));
  button.querySelector('span').textContent=folded?'▲':'▼';
  return;
 }
 if(type==='close')return modal.close();
 if(type==='skins')return openWardrobe(character,updated=>{if(updated){progress=updated;preview()}});
 if(type==='ultimate'){
  const p=player(),skin=skins[p.skinId],effect=skin[p.faction];
  return popup(skin.skill,`<div class="sk-confirm"><img src="${skin.thumb}" alt=""><p>${describe(effect)}</p>
   ${needsTarget(effect)?'<label>คู่แข่ง<select id="sk-target">'+room.match.players.filter(x=>x.faction!==p.faction).map(x=>'<option value="'+esc(x.id)+'">'+label(x)+'</option>').join('')+'</select></label>':''}
   ${btn('cast','ยืนยัน · ครั้งเดียวต่อแมตช์',false,'gold')}</div>`);
 }
 if(type==='cast')return submit('command',{type:'ultimate',targetId:$('#sk-target')?.value});
 if(type==='rules')return rules();
 if(['rescue','continue','train','enhance'].includes(type))return prepare(type);
 if(type==='leave')return popup('ออกจากห้อง?',`<p>หากกำลังเล่น การออกจะยุติแมตช์ของทุกคน</p>${btn('confirm-leave','ยืนยันออก')}`);
 if(type==='confirm-leave')return submit('leave');
 if(type==='card'||type==='skill')return chooseSkillOrCard(id);
 if(type==='shop')return shop();
 if(type==='practice'){modal.close();return practiceTile(TILES[Number(id)]);}
 if(type==='tile')return showTile(Number(id));
 if(type==='manage'){
  const member=room.members[+id];
  return popup(label(member),member.isBot?btn('remove-bot:'+id,'นำบอทออก'):btn('transfer:'+id,'โอนหัวหน้าห้อง')+' '+btn('kick:'+id,'นำออกจากห้อง',false,'soft'));
 }
 if(['transfer','kick','remove-bot'].includes(type))return submit(type,{targetId:room.members[+id].id});
 if(type==='invite')return window.dispatchEvent(new CustomEvent('district-invite-friends',{detail:{code:room.code}}));
 if(['ready','fill-bots','start'].includes(type))return submit(type);
 if(room)return submit('command',{type,cardId:type==='discard'?id:undefined,itemId:['item','buy'].includes(type)?id:undefined});
 busy=true;
 try{
  if(type==='refresh')return await lobby();
  const setup={characterId:character,faction};
  if(type==='create'){
   saveRoom(await api('rooms',{...setup,maxPlayers:Number($('#seats').value),name:$('#title').value,password:$('#private-key').value}));
   if(sessionStorage.getItem('aiDistrict.inviteAfterCreate')){
    sessionStorage.removeItem('aiDistrict.inviteAfterCreate');
    window.dispatchEvent(new CustomEvent('district-invite-friends',{detail:{code:room.code}}));
   }
  }
  if(type==='code'){
   id=$('#room-code').value.trim();
   if(!/^\d{8}$/.test(id))return notice('กรอกเลขห้อง 8 หลัก');
   listings=await api('rooms');
   type=listings.find(r=>r.code===id)?.isMember?'resume':'join';
  }
  if(type==='join'&&listings.find(r=>r.code===id)?.requiresPassword){
   return popup('เข้าห้องส่วนตัว',`<label>รหัสผ่าน<input id="join-key" type="password" maxlength="64"></label>${btn('unlock:'+id,'เข้าร่วม')}`);
  }
  if(type==='unlock'){
   const next=await api('join',{...setup,code:id,password:$('#join-key').value});
   modal.close();saveRoom(next);
  }
  if(type==='join')saveRoom(await api('join',{...setup,code:id}));
  if(type==='resume')saveRoom(await api('room?code='+encodeURIComponent(id)));
 }catch(err){notice(explain(err));}
 finally{busy=false;}
}
app.onclick=modal.onclick=click;
try{
 await requirePlayer();
 const code=new URLSearchParams(location.search).get('room');
 if(code){
  try{saveRoom(await api('room?code='+encodeURIComponent(code)));if($('#prep'))void refreshProgress().catch(e=>notice(explain(e)));}
  catch(e){await exit();if(listings.some(r=>r.code===code)&&!listings.find(r=>r.code===code).isMember){
    $('#room-code').value=code;notice('เลือกฝ่ายและตัวละคร แล้วกดเข้าห้อง');
   }else notice(explain(e));}
 }else await lobby();
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){void refresh();if($('#prep'))void refreshProgress().catch(e=>notice(explain(e)));}});
 setInterval(()=>{if(!document.hidden)void refresh();},1800);
 setInterval(()=>{if(document.hidden)void refresh();},6000);
}catch(e){app.textContent=explain(e);}
