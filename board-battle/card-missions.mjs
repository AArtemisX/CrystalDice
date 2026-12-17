// Card missions and card buffs (owner's design, 13 Dec 2026): no deck building. Every action card has its own
// 5E mission; clearing it earns shards for that card, and shards roll a random buff from that card's own pool.
// Two players holding the same card can therefore play it with different buffs.
// Shared by the server (progression, engine) and the browser (card hub, board UI): no secrets here.
// The mission puzzles and their answer keys stay server-side in cases.mjs.

export const CARD_SHARD_REWARD = 3; // shards for one cleared run of a card's mission
export const BUFF_ROLL_COST = 3;    // shards per roll; a card holds one buff, a new roll replaces it
export const WILD_SHARD_REWARD = 3; // Lumi's errands give wild shards, spendable on any card

// What each card does before buffs. The engine reads every number from here, so a buff only overrides values.
export const CARD_BASE = Object.freeze({
  "CRD-01": { firewall: 2, coins: 0 },
  "CRD-02": { lock: 2, firewall: 0 },
  "CRD-03": { look: 2, seize: 10 },
  "CRD-04": { core: 8, firewall: 0 },
  "CRD-05": { hack: 2, core: 6, steal: 0 },
  "CRD-06": { trap: 25, coins: 0 },
  "CRD-07": { core: 12, firewall: 0 },
  "CRD-08": { steps: 2, coins: 0 },
  "CRD-09": { firewall: 0, coins: 0 },
  "CRD-10": { turns: 2, draw: 0 },
  "CRD-11": { prize: 40, keep: 0 },
  "CRD-12": { coins: 30, firewall: 0 },
});

const buff = (id, name, text, change) => Object.freeze({ id, name, text, change: Object.freeze(change) });
// Three buffs per card, equal odds; a re-roll never gives back the buff the card already has.
// `cost` lowers the card's price; every other key overrides the CARD_BASE value of the same name.
export const CARD_BUFFS = Object.freeze({
  "CRD-01": [buff("thrifty", "ประหยัดไฟ", "ราคาลด 3 Coins", { cost: 3 }), buff("thick", "กำแพงหนา", "ฟื้น Firewall 3 แทน 2", { firewall: 3 }), buff("refund", "ค่าดูแลระบบ", "รับ 5 Coins เมื่อใช้", { coins: 5 })],
  "CRD-02": [buff("thrifty", "สายแลนราคาถูก", "ราคาลด 5 Coins", { cost: 5 }), buff("long", "ล็อกยาว", "ปิดโหนด 3 รอบแทน 2", { lock: 3 }), buff("guard", "ยามเฝ้าประตู", "ฟื้น Firewall 1 เมื่อใช้", { firewall: 1 })],
  "CRD-03": [buff("thrifty", "ตรวจไว", "ราคาลด 3 Coins", { cost: 3 }), buff("wide", "ตรวจรอบด้าน", "ดูการ์ดคู่แข่งได้ 3 ใบแทน 2", { look: 3 }), buff("fine", "ค่าปรับสูง", "พบ Attack ยึด 15 Coins แทน 10", { seize: 15 })],
  "CRD-04": [buff("thrifty", "อาสาสมัคร", "ราคาลด 4 Coins", { cost: 4 }), buff("heal", "ซ่อมลึก", "ฟื้น Core 11% แทน 8%", { core: 11 }), buff("guard", "โล่จริยธรรม", "ฟื้น Firewall 1 เมื่อใช้", { firewall: 1 })],
  "CRD-05": [buff("thrifty", "สคริปต์สำเร็จรูป", "ราคาลด 4 Coins", { cost: 4 }), buff("deep", "เจาะลึก", "ถ้าไม่เลือกเป้าหมาย ลด Core 8% แทน 6%", { core: 8 }), buff("loot", "ฉกข้อมูล", "เจาะ Firewall สำเร็จ โอน 5 Coins จากเป้าหมาย", { steal: 5 })],
  "CRD-06": [buff("thrifty", "ม้าไม้มือสอง", "ราคาลด 5 Coins", { cost: 5 }), buff("greedy", "กับดักโลภ", "ผู้เหยียบเสีย 30 Coins แทน 25", { trap: 30 }), buff("kickback", "ค่าคอมมิชชัน", "รับ 5 Coins เมื่อวาง", { coins: 5 })],
  "CRD-07": [buff("thrifty", "ช่องโหว่ราคาถูก", "ราคาลด 5 Coins", { cost: 5 }), buff("critical", "ช่องโหว่ร้ายแรง", "ลด Core 14% แทน 12%", { core: 14 }), buff("cover", "ลบร่องรอย", "ฟื้น Firewall 1 เมื่อใช้", { firewall: 1 })],
  "CRD-08": [buff("thrifty", "เงาบาง", "ราคาลด 3 Coins", { cost: 3 }), buff("dash", "เงาวิ่ง", "เดินเพิ่ม 3 ช่องแทน 2", { steps: 3 }), buff("pickpocket", "ล้วงกระเป๋า", "รับ 5 Coins เมื่อใช้", { coins: 5 })],
  "CRD-09": [buff("thrifty", "รีบูตเร็ว", "ราคาลด 4 Coins", { cost: 4 }), buff("patch", "ลงแพตช์ระหว่างรีบูต", "ฟื้น Firewall 1 ให้ตน", { firewall: 1 }), buff("insurance", "ประกันระบบ", "รับ 10 Coins เมื่อใช้", { coins: 10 })],
  "CRD-10": [buff("thrifty", "เช่าคลาวด์", "ราคาลด 5 Coins", { cost: 5 }), buff("overclock", "โอเวอร์คล็อก", "ทอย 2D6 ใน 3 เทิร์นแทน 2", { turns: 3 }), buff("cache", "แคชผลลัพธ์", "จั่วการ์ด 1 ใบเมื่อใช้", { draw: 1 })],
  "CRD-11": [buff("thrifty", "กล่องลดราคา", "ราคาลด 3 Coins", { cost: 3 }), buff("jackpot", "แจ็กพอต", "ออกด้านดีได้ 50 Coins แทน 40", { prize: 50 }), buff("padded", "กล่องกันกระแทก", "ออกด้านเสียไม่ต้องทิ้งการ์ด", { keep: 1 })],
  "CRD-12": [buff("thrifty", "พลังสำรอง", "ราคาลด 8 Coins", { cost: 8 }), buff("surge", "ไฟกระชาก", "รับ 40 Coins แทน 30", { coins: 40 }), buff("anchor", "สมอข้อมูล", "ฟื้น Firewall 1 เมื่อใช้", { firewall: 1 })],
});

// One 5E mission per card. `caseId` names the puzzle set in cases.mjs; bias, news and privacy are the three
// activities the old Power Lab ran as free-standing mini-games. `guide` is the character who coaches it.
const mission = (caseId, title, topic, intro, guide) => Object.freeze({ caseId, title, topic, intro, guide });
export const CARD_MISSIONS = Object.freeze({
  "CRD-01": mission("firewall", "ด่านกรองเครือข่าย", "กรองภัยโดยไม่ปิดงานเรียน", "ของแปลกปนมากับงานเรียน ช่วยกรองที", "alexander"),
  "CRD-02": mission("lockdown", "แยกวงเครือข่าย", "แยกระบบสำคัญออกจากระบบสาธารณะ", "ระบบคะแนนอยู่วงเดียวกับบอร์ดประกาศ", "nicolas"),
  "CRD-03": mission("bias", "กล้องหน้าโรงเรียน", "ข้อมูลฝึกต้องครอบคลุมทุกกลุ่ม", "กล้องเจอแต่แดด ลองฝึกตอนมืดดู", "nancy"),
  "CRD-04": mission("news", "สายข่าวตัวจริง", "ตรวจต้นทางก่อนเชื่อและแชร์", "ข่าวหลุดจากต้นฉบับ ช่วยตามกลับที", "alice"),
  "CRD-05": mission("password", "ห้องทดสอบรหัสผ่าน", "รหัสที่เดาง่ายแพ้การสุ่มเดา", "รหัสอ่อนปนอยู่กับรหัสแข็งแรง", "dylan"),
  "CRD-06": mission("phishing", "ตู้ไปรษณีย์หลอก", "ตรวจผู้ส่งจริงก่อนกดลิงก์", "อีเมลปลอมหน้าตาเหมือนของจริง", "mamasan"),
  "CRD-07": mission("patch", "คลังแพตช์", "อัปเดตปิดช่องโหว่ที่รู้แล้ว", "เครื่องหลายรุ่นปนกัน ใครยังไม่อัปเดต", "milo"),
  "CRD-08": mission("privacy", "เกราะข้อมูล", "เปิดเฉพาะข้อมูลที่จำเป็น", "แฟ้มคะแนนกำลังจะส่งออก ปิดข้อมูลส่วนตัวก่อน", "alexander"),
  "CRD-09": mission("backup", "ห้องสำรองข้อมูล", "สำรองไฟล์ให้ย้อนกลับได้", "ไฟล์สำรองหลายวันปนกัน หาฉบับที่ถูก", "noah"),
  "CRD-10": mission("compute", "ฟาร์มคำนวณ", "แบ่งงานให้ทุกเครื่องเท่ากัน", "งานคำนวณกองอยู่ที่เครื่องเดียว", "albert"),
  "CRD-11": mission("blackbox", "กล่องปริศนา", "ต้องลองหลายครั้งถึงรู้โอกาสจริง", "เปิดกล่องครั้งเดียวยังสรุปอะไรไม่ได้", "mamasan"),
  "CRD-12": mission("surge", "สนามทดสอบทุกพื้นที่", "ทดสอบ AI ให้ครบทุกสภาพก่อนปล่อย", "AI เก่งแค่ในเมือง ลองพาไปที่อื่น", "noah"),
});
export const CARD_BY_CASE = Object.freeze(Object.fromEntries(Object.entries(CARD_MISSIONS).map(([card, m]) => [m.caseId, card])));

// Card face art used until each card gets its illustration (same glyphs as the card vault page).
export const CARD_SYMBOLS = Object.freeze({ "CRD-01": "🛡️", "CRD-02": "🔒", "CRD-03": "🔎", "CRD-04": "⚖️", "CRD-05": "⚡", "CRD-06": "📡", "CRD-07": "🔥", "CRD-08": "👻", "CRD-09": "🔄", "CRD-10": "🎲", "CRD-11": "🎁", "CRD-12": "🌌" });

export const buffOf = (cardId, buffId) => CARD_BUFFS[cardId]?.find((b) => b.id === buffId) || null;
// Only buffs from each card's own pool survive; anything else is dropped (old saves, forged input).
export function validBuffs(input) {
  const out = {};
  if (input && typeof input === "object") for (const [card, id] of Object.entries(input)) if (buffOf(card, id)) out[card] = id;
  return out;
}
// The value a card resolves with for this player.
export function cardParam(buffs, cardId, key) {
  const change = buffOf(cardId, buffs?.[cardId])?.change;
  return change && key in change ? change[key] : CARD_BASE[cardId][key];
}
export const buffDiscount = (buffs, cardId) => buffOf(cardId, buffs?.[cardId])?.change.cost || 0;
