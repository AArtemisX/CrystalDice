import {art} from './card-art.js';
import {RULES,CARDS,CARD_BY_ID,ITEMS,SKILLS,TILE_LABELS} from './catalog.mjs';
import {teamScore} from './engine.mjs';
import {BUFF_ROLL_COST,CARD_BUFFS,CARD_MISSIONS,CARD_SHARD_REWARD,WILD_SHARD_REWARD,buffOf} from './card-missions.mjs';
import {CHARACTER_BY_ID} from '../characters/character-roster.js';

export const effects={
 MAINFRAME:'เดินผ่านหรือมาหยุดรับ 20 Coins และ Firewall 1 ล้างสถานะชั่วคราว การย้ายด้วย System Reboot ไม่มีโบนัส',
 DATA_NODE:'ยึดโหนดว่างได้เมื่อเปิดใช้งาน ลงทับฝ่ายตรงข้ามยึดไม่ได้ Guardian รับ 15 Coins ที่โหนดเปิด Rogue เก็บเศษกุญแจส่วนตัว 1 ชิ้นทุกครั้ง แม้โหนดถูกล็อก',
 SECURITY_CHECK:'Rogue ที่ไม่พรางตัวทอยตรวจ ถ้าต่ำกว่า 4 เสีย 15 Coins ถ้าเงินไม่พอจะถูกกักตัว',
 ETHICS_COUNCIL:'ใช้ ITM-04 ได้ครั้งเดียวต่อการลงช่อง รับ 30 Coins และ Ethics 1',
 BLACK_MARKET:'ซื้อได้ 1 ชิ้นต่อเทิร์นในช่วง ACTION กระเป๋าเก็บได้ 8 ชิ้น',
 CRISIS_ZONE:'สุ่มทิ้งการ์ดและลด Core, หัก Coins, ปิดโหนด หรือทอยเปลี่ยน Core',
 CORE_CHAMBER:'Guardian ฟื้น Core 10% · Rogue ลด Core 15%'
};
const reasons={
 CORE_DESTROYED:'Core ถูกทำลาย',FOUR_DATA_NODES:'Rogue ครอง 4 โหนด',MASTER_KEY:'Rogue คนเดียวเก็บเศษกุญแจครบ 4 ชิ้น',
 ROGUE_CAPTURED:'Rogue ทุกคนเหลือ Coins หรือ Firewall เป็นศูนย์',CORE_DEFENDED:'จบ 15 รอบโดยรักษา Core ไว้อย่างน้อย 80%',
 RESOURCE_SCORE:'ครบ 15 รอบและ Core ต่ำกว่า 80% จึงตัดสินด้วยคะแนน',PLAYER_LEFT:'มีผู้เล่นออกจากห้อง'
};
export function outcome(s){
 const {winner,reason}=s.result;
 return `<h1>${winner==='DRAW'?'เสมอ':winner?winner+' ชนะ':'ยุติการแข่งขัน'}</h1>
 <p>Core ${s.core}% · ${reasons[reason]||''}</p>
 ${reason==='RESOURCE_SCORE'?['Guardian','Rogue'].map(f=>{
  const v=teamScore(s,f);
  return `<p><b>${f} · ${v.total} คะแนน</b><br>Coins ${v.coins} + Firewall ${v.firewall} + คะแนน Ethics ${v.ethics} + คะแนนโหนด ${v.nodes}</p>`;
 }).join(''):''}`;
}
export function preparation(progress,id,ready=false){
 if(!progress)return '';
 const unlocked=progress.skills.includes(id);
 const buffs=Object.entries(progress.cardBuffs||{}).map(([card,b])=>[card,buffOf(card,b)]).filter(([,b])=>b);
 const action=(type,title,disabled=false)=>`<button data-act="${type}" ${disabled?'disabled':''}>${title}</button>`;
 return `<section class="prep"><div class="line"><b>แมตช์ถัดไป</b><b>◆ ${progress.shards||0} เศษกลาง</b></div>
 <div>${SKILLS[id].name} · ${unlocked?'พร้อมใช้':'ยังล็อก'}</div>
 <div class="prep-buffs"><b>บัฟการ์ดของคุณ ${buffs.length}/12</b>${buffs.length?buffs.map(([card,b])=>`<span>${art(card)}<small>${card} · ${CARD_BY_ID[card].name}</small>✦ ${b.name} · ${b.text}</span>`).join(''):'<small>ยังไม่มี · ทำภารกิจของการ์ดเพื่อรับเศษแล้วสุ่มบัฟ</small>'}</div>
 <div>ช่วยลูมิแล้ว ${progress.rescues||0} ครั้ง</div>
 ${ready?'<small>ยกเลิกพร้อมเพื่อไปทำภารกิจหรือเปลี่ยนพลัง</small>':`<div class="actions">
 ${progress.run?action('continue','เล่นต่อ · '+progress.run.title+' '+(progress.run.phase+1)+'/5'):action('rescue','✦ ช่วยลูมิ')+(unlocked?'':action('train','ฝึก '+CHARACTER_BY_ID[id].displayName))}
 ${action('enhance','ภารกิจการ์ดและสุ่มบัฟ')}</div>`}
 </section>`;
}
export function rulesText(){
 return `<p>Guardian และ Rogue ฝ่ายละ 1 หรือ 2 คน เริ่มช่อง 1 · Core ${RULES.core}% · ${RULES.coins} Coins สูงสุด ${RULES.coinCap} · Firewall ${RULES.firewall} สูงสุด ${RULES.firewallCap}</p>
 <p>ทอย D6 เดินตามเข็มนาฬิกา ใช้การ์ด ไอเทม หรือปรับ Core จากนั้นจบเทิร์นรับ ${RULES.endCoins} Coins และจั่ว 1 ใบ</p>
 <p>ระบบสับกอง ${RULES.deckSize} ใบจากฝ่ายตนและ Neutral ซ้ำได้ไม่เกิน ${RULES.maxCopiesPerCard} ใบต่อชนิด เริ่มมือ ${RULES.initialHand} ใบ เมื่อเต็ม ${RULES.handLimit} ใบให้ใช้หรือทิ้งก่อนจั่ว</p>
 <p><b>Rogue</b> ชนะทันทีเมื่อ Core เหลือ 0 ครอง ${RULES.requiredNodes} โหนด หรือคนเดียวเก็บ ${RULES.requiredFragments} เศษกุญแจครบ Master Key</p>
 <p><b>Guardian</b> ชนะทันทีเมื่อ Rogue ทุกคนหมด Coins หรือ Firewall หรือรักษา Core อย่างน้อย ${RULES.coreDefense}% เมื่อครบ ${RULES.rounds} รอบ ถ้าต่ำกว่านั้นเทียบ Coins + Firewall + Ethics × 10 + โหนด × 20 ของแต่ละทีม คะแนนเท่ากันเสมอ</p>
 <details open><summary>บัฟการ์ดจากภารกิจ 5E</summary><p>การ์ดทุกใบมีภารกิจของตัวเอง ผ่านครบ 5 ขั้นได้ ${CARD_SHARD_REWARD} เศษของการ์ดนั้น ใช้ ${BUFF_ROLL_COST} เศษสุ่มบัฟ 1 ใน 3 แบบของการ์ดใบนั้น การ์ดหนึ่งใบมีบัฟได้ 1 แบบ สุ่มใหม่จะได้แบบอื่นแทน ผู้เล่นแต่ละคนจึงได้บัฟต่างกันแม้ใช้การ์ดใบเดียวกัน ช่วยลูมิได้ ${WILD_SHARD_REWARD} เศษกลางใช้กับการ์ดใบไหนก็ได้ เศษไม่ใช่เศษกุญแจและไม่มีคะแนนในกระดาน บอทไม่มีบัฟ</p>
 ${CARDS.map(c=>`<p class="crd-rule">${art(c.id,"badge")}<b>${c.id} ${c.name}</b> · ภารกิจ ${CARD_MISSIONS[c.id].title}<br>${CARD_BUFFS[c.id].map(b=>b.name+' · '+b.text).join(' / ')}</p>`).join('')}
 <p>ผ่านภารกิจประจำตัวเพื่อใช้สกิลทั้งสองฝ่าย ครั้งละ 1 Coin ใช้ได้อีกครั้งเมื่อผ่าน 2 เทิร์นของตน</p></details>
 <details><summary>ช่องบนกระดาน</summary>${Object.entries(effects).map(([k,v])=>`<p><b>${TILE_LABELS[k]}</b> · ${v}</p>`).join('')}</details>
 <details><summary>ตลาดและไอเทม</summary>${ITEMS.map(i=>`<p><b>${i.name} · ${i.cost} Coins</b><br>${i.description} · ${i.useCondition}</p>`).join('')}</details>
 <details><summary>การ์ดทั้ง 12 ใบ</summary>${CARDS.map(c=>`<article class="entry crd-rule">${art(c.id,"badge")}<b>${c.id} · ${c.name}</b><small>${c.faction} · ${c.cost} Coins</small>${c.description}</article>`).join('')}</details>`;
}
