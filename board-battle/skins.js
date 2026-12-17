// Hero, original art key, display name, ultimate, grade, practice, setting, palette, two faction effects.
const rows=[
 ['alexander','Sailor Alexander','Sailor','Ocean Dominion',0,'green','จัดพลังงานให้ท่าเรือ AI','#18c9da',{core:4,coins:4},{core:-4,coins:4}],
 ['alexander','Star Warrior Alexander','Star Warrior','Starfall Judgment',1,'access','ตรวจความเป็นธรรมของการคัดนักบิน','#829aff',{core:6},{core:-6}],
 ['alice','Alice in wonderland','Alice in Wonderland','Wonderland Gate',0,'vault','กรองข้อมูลแขกก่อนพิมพ์บัตรผ่านประตู','#af84ff',{cycle:2},{swap:true}],
 ['alice','Butterfly Sprit Alice','Butterfly Spirit','Moonlit Butterfly',1,'green','จัดน้ำและไฟให้เรือนผีเสื้อกลางคืน','#e4a5ff',{team:1},{stealth:2,coins:4}],
 ['nancy','Blossom Nancy','Blossom','Eternal Spring',0,'green','รักษาสวนดอกไม้ขณะเดินเครื่อง AI','#ff85af',{core:3,shield:1},{core:-3,shield:1}],
 ['nancy','Butterfly Sprit Nancy','Butterfly Spirit','Celestial Bloom',1,'rumor','ตรวจเวลาการแสดงผีเสื้อจากคลิปของผู้ชม','#ffd95c',{core:3,cycle:1},{core:-3,cycle:1}],
 ['nicolas','Explorer Nicolas','Explorer','Lost Expedition',0,'access','คัดทีมสำรวจจากทักษะโดยไม่ใช้เขตบ้าน','#efad51',{shield:1,coins:6},{stealth:2,cycle:1}],
 ['nicolas','Cat Sender Nicolas','Cat Sender','Phantom Delivery',1,'vault','ทำรายงานส่งของโดยรักษาความลับลูกค้า','#ffa4c8',{cycle:1,coins:7},{steal:7}],
 ['dylan','Airship Pilot Dylan','Airship Pilot','Sky Armada',0,'jobs','แบ่งงานฝ่ายรับคำร้องผู้โดยสาร','#58ccf2',{core:2,coins:8},{core:-2,coins:8}],
 ['dylan','Sky Cyber Dylan','Sky Cyber','Cyber Tempest',1,'rumor','หยุดข่าวปลอมก่อนงานแสดงเรือเหาะ','#44afff',{core:4,cycle:1},{pierce:1,coins:3}],
 ['mamasan','Joker Mama','Joker','Carnival Chaos',0,'rumor','ตรวจตารางเทศกาลที่มีคลิปดัดแปลง','#ff9a38',{cycle:1,coins:8},{cycle:2,coins:3}],
 ['mamasan','Magician Mama','Magician','Grand Illusion',1,'vault','ซ่อนข้อมูลผู้ชมก่อนเผยแพร่สรุปการแสดง','#d767ff',{shield:1,cycle:1},{swap:true,coins:3}],
 ['milo','Steam Tinker Milo','Steam Tinker','Clockwork Genesis',0,'jobs','จัดทีมตรวจคำร้องซ่อมเครื่องจักร','#f8b352',{shield:2},{shield:1,coins:5}],
 ['milo','Kumiho Prince  Milo','Kumiho Prince','Nine-Tail Awakening',1,'access','ตรวจ AI คัดผู้พิทักษ์จากเขตต่าง ๆ','#bd92ff',{core:2,team:1},{core:-2,stealth:2}],
 ['albert','Spring Weekend Albert','Spring Weekend','Golden Afternoon',0,'jobs','จัดเวรรับอุทธรณ์ช่วงวันหยุด','#ffe181',{coins:12},{coins:9,cycle:1}],
 ['albert','Kumiho Prince Albert','Kumiho Prince','Crimson Moon',1,'rumor','หยุดคลิปปลอมในคืนจันทร์แดง','#ff5470',{shield:1,core:2,coins:2},{core:-4,steal:3}],
 ['noah','Gurdian of Time Noah','Guardian of Time','Chronos Reversal',0,'vault','ตรวจข้อมูลส่วนตัวในบันทึกก่อนเผยแพร่','#54e9c1',{rewind:true},{undo:true}]
];
export const skins=Object.fromEntries(rows.map(([hero,file,title,skill,epic,field,story,color,Guardian,Rogue],index)=>{
 const id=skill.toLowerCase().replaceAll(' ','-'),base='assets/skins/'+id;
 return [id,{id,index,hero,file,title,skill,epic,field,story,color,Guardian,Rogue,price:epic?1000:500,grade:epic?'Epic':'Rare',art:base+'.webp',thumb:base+'-sm.webp',icon:base+'-icon.webp'}];
}));
export function equipped(s,hero){
 const id=s?.wardrobe?.wear?.[hero];
 return s?.wardrobe?.owned?.[id]&&skins[id]?.hero===hero?skins[id]:null;
}
export function describe(effect){
 const words=[];
 for(const [key,n] of Object.entries(effect)){
  words.push(({core:'Core '+(n>0?'+':'')+n+'%',coins:'+'+n+' Coins',shield:'Firewall +'+n,team:'Firewall ทั้งฝ่าย +1',cycle:'เปลี่ยนการ์ดซ้ายสุดไม่เกิน '+n+' ใบ',swap:'สลับตำแหน่งกับคู่แข่งโดยไม่เปิดช่อง',stealth:'พรางตัวถึงจบเทิร์นถัดไป',steal:'โอนสูงสุด '+n+' Coins จากคู่แข่ง',pierce:'ลด Firewall คู่แข่ง 1',rewind:'คืน Core จากความเสียหายครั้งล่าสุด สูงสุด 10%',undo:'ย้อน Firewall ที่คู่แข่งเพิ่งฟื้นล่าสุด สูงสุด 2'})[key]);
 }
 return words.join(' · ');
}
export const needsTarget=e=>!!(e.swap||e.steal||e.pierce||e.undo);
