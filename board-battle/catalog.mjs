// Core Integrity rules, from the owner's board scope. Kept separate from lesson rewards.
export const RULES = Object.freeze({version:'core-integrity-v1',rounds:15,deckSize:12,maxCopiesPerCard:2,initialHand:2,handLimit:5,coins:50,coinCap:300,firewall:3,firewallCap:5,core:100,endCoins:10,coreDefense:80,requiredNodes:4,requiredFragments:4});
const tileGroups = {
 MAINFRAME:[1,17], DATA_NODE:[3,7,11,15,19,23,27,31], SECURITY_CHECK:[5,13,21,29],
 ETHICS_COUNCIL:[4,12,20,28], BLACK_MARKET:[6,14,22,30], CRISIS_ZONE:[2,8,10,18,24,26], CORE_CHAMBER:[9,16,25,32],
};
export const TILES = Object.freeze(Array.from({length:32},(_,index)=>Object.freeze({index,number:index+1,type:Object.keys(tileGroups).find(type=>tileGroups[type].includes(index+1))})));
export const TILE_LABELS = Object.freeze({MAINFRAME:'เมนเฟรม',DATA_NODE:'โหนดข้อมูล',SECURITY_CHECK:'ด่านตรวจ',ETHICS_COUNCIL:'สภาจริยธรรม',BLACK_MARKET:'ตลาด',CRISIS_ZONE:'เขตวิกฤต',CORE_CHAMBER:'แกนกลาง AI'});
export const CARDS = Object.freeze([
 ['CRD-01','Firewall Overdrive','Guardian','DEFENSE',15,'ฟื้น Firewall 2 และกันการแฮกจนจบเทิร์นถัดไปของตน'],
 ['CRD-02','Subnet Lockdown','Guardian','CONTROL',25,'ปิด Data Node ที่เลือก 2 รอบ'],
 ['CRD-03','Algorithm Audit','Guardian','UTILITY',10,'ตรวจการ์ดคู่แข่งสูงสุด 2 ใบ หากพบ Attack ยึด 10 Coins'],
 ['CRD-04','Ethics Shield','Guardian','SUPPORT',20,'ฟื้น Core 8% และยุติผลปิดโหนดจากวิกฤต'],
 ['CRD-05','Brute Force Injection','Rogue','ATTACK',20,'ลด Firewall เป้าหมาย 2 หรือ Core 6%'],
 ['CRD-06','Trojan Beacon','Rogue','SABOTAGE',30,'วางกับดักบนช่องที่เลือก โอน 25 Coins จากผู้เหยียบ'],
 ['CRD-07','Zero-Day Exploit','Rogue','ATTACK',35,'เจาะ Core โดยตรง 12%'],
 ['CRD-08','Data Phantom','Rogue','STEALTH',15,'พรางตัวจนจบเทิร์นถัดไปของตนและเดินเพิ่ม 2 ช่อง'],
 ['CRD-09','System Reboot','Neutral','RESET',20,'ย้ายทุกคนไปเมนเฟรมใกล้ที่สุด โดยไม่มีโบนัสผ่านทาง'],
 ['CRD-10','Quantum Compute','Neutral','BUFF',25,'ทอย 2D6 ใน 2 เทิร์นถัดไป'],
 ['CRD-11','Black Box Mystery','Neutral','GAMBLE',10,'50% รับ 40 Coins / 50% ทิ้งการ์ดอีก 1 ใบ'],
 ['CRD-12','Singularity Surge','Neutral','ULTIMATE',45,'เปิดวิกฤต 2 ครั้งและรับ 30 Coins'],
].map(([id,name,faction,type,cost,description])=>Object.freeze({id,name,faction,type,cost,description})));
export const CARD_BY_ID=Object.freeze(Object.fromEntries(CARDS.map(c=>[c.id,c])));
export const ITEMS=Object.freeze([
 ['ITM-01','Hardware Security Key',35,'ป้องกันการแฮก/ขโมย Coins ได้ 3 ครั้ง','ใช้ในช่วง ACTION เมื่อยังไม่มี Charges คงเหลือ'],
 ['ITM-02','Neural Bypass Cable',25,'ออกจากด่านตรวจไปช่องถัดไป','ใช้ในช่วง ACTION ขณะอยู่ช่อง Security Check'],
 ['ITM-03','Quantum Decryptor',40,'ยึด Data Node ปัจจุบันและรับ 15 Coins','ใช้ในช่วง ACTION บน Data Node ที่ไม่ถูกล็อกหรือปิดใช้งาน'],
 ['ITM-04','AI Ethics Handbook',20,'ผ่านสภาจริยธรรมปัจจุบันและรับ 30 Coins','ใช้ในช่วง ACTION ที่ Ethics Council ได้ครั้งเดียวต่อการลงช่อง'],
].map(([id,name,cost,description,useCondition])=>Object.freeze({id,name,cost,description,useCondition})));
export const SKILLS=Object.freeze({
 alexander:{name:'Vanguard Protocol',Guardian:'โล่กันเสีย Coin 1 หน่วยให้ตนหรือพันธมิตร',Rogue:'เพิ่มต้นทุนการ์ดป้องกันครั้งถัดไปของคู่แข่ง 1 Coin'},
 mamasan:{name:'AI Jackpot',Guardian:'สุ่มเท่ากัน: +1 Coin / Firewall +1 / Shield',Rogue:'สุ่มเท่ากัน: โอน 1 Coin / Pressure / Jam'},
 milo:{name:'Quantum Shift',Guardian:'หลังเดิน ย้อน 1 ช่องโดยไม่เปิดผลช่องซ้ำ',Rogue:'คู่แข่งเดินเพิ่ม 1 ช่องในการทอยถัดไป'},
 nicolas:{name:'District Protocol',Guardian:'ป้องกันการโอน Coin ของพันธมิตรครั้งถัดไป',Rogue:'ลด Coin ที่คู่แข่งรับจากช่องถัดไป 1'},
 albert:{name:'Route Intelligence',Guardian:'ก่อนเดิน เลือกเดินน้อยกว่าผลทอย 1 (ต่ำสุด 1)',Rogue:'คู่แข่งเดินเพิ่ม 1 ช่องในการทอยถัดไป'},
 dylan:{name:'Rapid Uplink',Guardian:'คืนการ์ด 1 ใบเข้ากอง สับแล้วจั่วทดแทน',Rogue:'เตรียมจัดการ์ดบนสุดหลังโจมตีสำเร็จ'},
 nancy:{name:'Harmony Pulse',Guardian:'ฟื้น Firewall ตนและเพื่อน 1 หรือฟื้นตน 2 ใน 1v1',Rogue:'ลด Coin จากช่องถัดไปของคู่แข่ง 1'},
 alice:{name:'Truth Lens',Guardian:'ตรวจว่าคู่แข่งมีการ์ดป้องกันหรือไม่',Rogue:'ทายประเภทการ์ดหลักถัดไป ATTACK/DEFENSE ถ้าถูกรับ 1 Coin'},
 noah:{name:'Chrono Archive',Guardian:'ลดความเสียหาย Coin/Firewall ครั้งถัดไป 1',Rogue:'ใช้ CRD-05 เจาะ Firewall สำเร็จจะติด Jam แล้วใช้สกิลยืดผลได้อีก 1 เทิร์นครั้งเดียว'},
});
export function deckCardPool(faction){
 if(!['Guardian','Rogue'].includes(faction))return [];
 return CARDS.filter(card=>card.faction===faction||card.faction==='Neutral').map(card=>card.id);
}
export function validateDeck(ids,faction){
 if(!Array.isArray(ids)||ids.length!==RULES.deckSize||!['Guardian','Rogue'].includes(faction))return false;
 const allowed=new Set(deckCardPool(faction)),counts=new Map();
 for(const id of ids){
  if(!CARD_BY_ID[id]||!allowed.has(id))return false;
  const count=(counts.get(id)||0)+1;
  if(count>RULES.maxCopiesPerCard)return false;
  counts.set(id,count);
 }
 return true;
}
