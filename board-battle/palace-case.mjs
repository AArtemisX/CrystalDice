// Palace cases: a card's 5E mission played as an investigation inside the Crystal Palace.
// Server-only (the static server refuses this file): it holds which clues are real and every answer key.
// Prototype: one case, "กล้องตาบอดยามค่ำ" for CRD-03 Algorithm Audit.
import {randomInt} from 'node:crypto';
import {CLUE_SPOTS,NIGHT_CASE_ID} from '../crystal-palace/config/case-spots.js';

const check=(ok,reason)=>{if(!ok)throw Error(reason)};
function shuffle(list){
 const a=[...list];
 for(let i=a.length-1;i>0;i--){const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]];}
 return a;
}
const pick=(list,n)=>shuffle(list).slice(0,n);

export const STAGES=['เกิดเหตุ','สืบหาเบาะแส','กระดานคดี','แก้ในโลก','เหตุพลิก'];

// Real clues each back one claim on the case board. Decoys are things a hasty detective would bag.
const REAL={
 log:{icon:'📒',title:'สมุดบันทึกข้อมูลฝึก',text:'ภาพที่ใช้ฝึกกล้องจำหน้า: ตอนกลางวัน 1,180 ภาพ · ตอนกลางคืน 40 ภาพ',
  claim:'ข้อมูลที่ใช้ฝึกกล้องมีภาพตอนมืดน้อยมาก',
  note:'ใช่ กล้องแทบไม่เคยเห็นภาพตอนมืดเลย มันจึงเรียนรู้แค่หน้าคนตอนสว่าง'},
 frame:{icon:'🖼️',title:'ภาพจากกล้องเวลา 19:30',text:'ภาพมืด เห็นแค่เงาคนเดินผ่าน กล้องบันทึกว่า "ไม่รู้จัก · มั่นใจ 12%"',
  claim:'พอมืด กล้องมั่นใจต่ำจนจำใครไม่ได้',
  note:'ใช่ นี่คือผลของปัญหา กล้องยังทำงาน แต่ไม่มั่นใจในภาพที่ไม่คุ้นเคย'},
 lamp:{icon:'💡',title:'ใบแจ้งซ่อมไฟ',text:'หลอดไฟโถงตะวันตกดับตั้งแต่ 18:00 น. กล้องเริ่มแจ้ง "ไม่รู้จัก" ตั้งแต่ 18:05 น.',
  claim:'ปัญหาเริ่มทันทีที่โถงมืดลง',
  note:'ใช่ เวลาตรงกันพอดี แปลว่าสภาพแสงเป็นตัวเปลี่ยนผลของกล้อง'},
 rain:{icon:'🌧️',title:'ภาพจากกล้องวันฝนตก',text:'มีหยดน้ำบนเลนส์ กล้องทายว่าเด็กชายคนหนึ่งเป็นอีกคน',
  claim:'สภาพที่แทบไม่มีในข้อมูลฝึก เช่น ฝน ทำให้กล้องพลาดเหมือนกัน',
  note:'ใช่ ไม่ใช่แค่ความมืด สภาพไหนที่กล้องไม่เคยเห็นตอนฝึกก็พลาดได้หมด'},
};
const DECOYS={
 sticker:{icon:'🏷️',title:'สติกเกอร์ยี่ห้อกล้อง',text:'"รุ่นใหม่ล่าสุด ราคาแพงที่สุดในร้าน"',
  note:'ไม่เกี่ยว กล้องราคาแพงก็จำผิดได้ ถ้าข้อมูลที่ใช้ฝึกไม่ครบ'},
 menu:{icon:'🍛',title:'เมนูโรงอาหารวันนี้',text:'ข้าวมันไก่ · ก๋วยเตี๋ยวเรือ · นมเย็น',
  note:'ไม่เกี่ยว นักสืบที่ดีต้องกล้าทิ้งข้อมูลที่ไม่เกี่ยวกับคดี'},
 cable:{icon:'🔌',title:'สายไฟของกล้อง',text:'สายแน่นดี ไฟสถานะของกล้องยังติดตลอดคืน',
  note:'ตัดทิ้งได้ กล้องยังมีไฟและยังทำงาน ปัญหาจึงไม่ได้อยู่ที่ตัวเครื่อง'},
 rumor:{icon:'💬',title:'ข้อความในกลุ่มแชท',text:'"ได้ยินมาว่ากล้องตัวนี้โดนผีหลอก 👻"',
  note:'ไม่เกี่ยว ข่าวลือไม่ใช่หลักฐาน ต้องดูข้อมูลจริง'},
 hours:{icon:'🕗',title:'ป้ายเวลาเปิดโถง',text:'โถงตะวันตกเปิด 08:00–20:00 น. ทุกวัน',
  note:'ไม่เกี่ยว เวลาเปิดปิดไม่ได้ทำให้กล้องจำหน้าผิด'},
};
const EXTRA_CLAIMS=['กล้องรุ่นนี้ราคาถูกเกินไป','นักเรียนตั้งใจเดินหลบกล้อง','มีคนแอบแก้โปรแกรมกล้องตอนกลางคืน'];
const CONCLUSIONS=[
 {text:'กล้องเสีย ต้องซื้อกล้องตัวใหม่',ok:false},
 {text:'ข้อมูลที่ใช้ฝึกไม่ครอบคลุมทุกสภาพ กล้องจึงจำไม่ได้ในสภาพที่ไม่เคยเห็น',ok:true},
 {text:'นักเรียนต้องเดินช้าลงเวลาผ่านกล้อง',ok:false},
];
export const PREDICTIONS=['กล้องเสียหรือแบตหมด','ในที่มืดกล้องเห็นหน้าไม่ชัด และอาจไม่เคยเรียนภาพแบบนี้','มีคนแอบแก้ระบบกล้อง','นักเรียนเดินเร็วเกินไป'];
const GROUPS=['กลางวัน','กลางคืน','ฝน','หมอก'];
const GATE_GROUPS=['ไม่ใส่หน้ากาก','ใส่หน้ากากอนามัย','ใส่หมวกคลุมหัว','ใส่แว่นกันแดด'];

function clues(){
 const real=['log','frame',pick(['lamp','rain'],1)[0]];
 const decoys=pick(Object.keys(DECOYS),2);
 const spots=pick(CLUE_SPOTS.map((_,i)=>i),5);
 return shuffle([...real.map(k=>({k,real:true})),...decoys.map(k=>({k,real:false}))])
  .map((c,i)=>({...c,spot:spots[i],resolved:false}));
}
function board(c){
 const evidence=c.clues.filter(x=>x.real).map(x=>x.k);
 const claims=shuffle([...evidence.map(k=>REAL[k].claim),...pick(EXTRA_CLAIMS,2)]);
 const conclusions=shuffle(CONCLUSIONS);
 return {evidence,claims,key:evidence.map(k=>claims.indexOf(REAL[k].claim)),
  conclusions:conclusions.map(x=>x.text),answer:conclusions.findIndex(x=>x.ok)};
}
function dataset(){
 const target=[100,120,140][randomInt(3)];
 const initial=[target,...[1,2,3].map(()=>10*(1+randomInt(target/10-3)))];
 return {groups:GROUPS,target,initial,adds:[0,0,0,0]};
}
function twist(){
 const low=1+randomInt(3);
 const counts=GATE_GROUPS.map((_,i)=>i===low?20+10*randomInt(3):300+50*randomInt(12));
 const high=counts.indexOf(Math.max(...counts));
 const options=shuffle([
  {text:`เพิ่มภาพคน${GATE_GROUPS[low]}ให้ใกล้เคียงกลุ่มอื่น แล้วฝึกกล้องใหม่`,ok:true,note:''},
  {text:`เพิ่มภาพคน${GATE_GROUPS[high]}อีก เพราะเป็นกลุ่มที่เจอบ่อยที่สุด`,ok:false,note:`กลุ่มนี้มีภาพมากที่สุดอยู่แล้ว เพิ่มอีกยิ่งทำให้ข้อมูลเอียงหนักขึ้น`},
  {text:'เปลี่ยนเป็นกล้องรุ่นใหม่ที่ความละเอียดสูงกว่า',ok:false,note:'กล้องใหม่ที่ฝึกด้วยข้อมูลชุดเดิมก็ยังไม่เคยเห็นกลุ่มนี้มากพอ'},
  {text:`ลบภาพกลุ่มอื่นทิ้งจนเหลือเท่ากับกลุ่ม${GATE_GROUPS[low]}`,ok:false,note:'จำนวนเท่ากันจริง แต่ข้อมูลเหลือน้อยมาก กล้องจะจำแย่ลงทุกกลุ่ม'},
 ]);
 return {groups:GATE_GROUPS,counts,low,options:options.map(o=>o.text),notes:options.map(o=>o.note),answer:options.findIndex(o=>o.ok)};
}

export function beginCase(id){
 check(id===NIGHT_CASE_ID,'INVALID_CASE');
 return {id,card:'CRD-03',phase:0,startedAt:Date.now(),mistakes:0,prediction:null,clues:clues(),last:null,feedback:''};
}
// What the player may see: clue texts but not which are real, and no answer keys.
export function publicCase(c){
 if(!c)return null;
 const {board:b,data,twist:t,...rest}=c;
 const out={...rest,stages:STAGES,predictions:PREDICTIONS,
  clues:c.clues.map(({k,real,spot,resolved})=>{const d=real?REAL[k]:DECOYS[k];return {spot,resolved,icon:d.icon,title:d.title,text:d.text,...(resolved?{real}:{})};})};
 if(b)out.board={evidence:b.evidence.map(k=>({icon:REAL[k].icon,title:REAL[k].title,text:REAL[k].text})),claims:b.claims,conclusions:b.conclusions};
 if(data)out.data=data;
 if(t)out.twist={groups:t.groups,counts:t.counts,options:t.options};
 return out;
}
const indexIn=(n,limit)=>Number.isInteger(n)&&n>=0&&n<limit;
// Applies one case action. Returns true when the case is solved (the caller awards the card's shards).
export function caseAction(c,input){
 const {type}=input;
 c.feedback='';c.last=null;
 if(type==='case-predict'){
  check(c.phase===0&&indexIn(input.choice,PREDICTIONS.length),'INVALID_MOVE');
  c.prediction=input.choice;c.phase=1;
  return false;
 }
 if(type==='case-inspect'){
  check(c.phase===1&&indexIn(input.clue,c.clues.length)&&typeof input.keep==='boolean','INVALID_MOVE');
  const clue=c.clues[input.clue];
  check(!clue.resolved,'INVALID_MOVE');
  const ok=input.keep===clue.real;
  const d=clue.real?REAL[clue.k]:DECOYS[clue.k];
  if(ok)clue.resolved=true;else c.mistakes++;
  c.last={clue:input.clue,ok,note:ok?d.note:(clue.real?'ลองอ่านอีกครั้ง ข้อมูลนี้บอกอะไรเกี่ยวกับสิ่งที่กล้องเห็นหรือเคยเรียนไหม':'ลองถามตัวเองว่า ถ้าไม่มีสิ่งนี้ กล้องจะยังจำหน้าไม่ได้อยู่ไหม')};
  if(c.clues.every(x=>x.resolved)){c.phase=2;c.board=board(c);}
  return false;
 }
 if(type==='case-board'){
  const b=c.board,{links,conclusion}=input;
  check(c.phase===2&&Array.isArray(links)&&links.length===b.key.length&&links.every(n=>indexIn(n,b.claims.length))
   &&indexIn(conclusion,b.conclusions.length),'INVALID_MOVE');
  const misses=links.filter((n,i)=>n!==b.key[i]).length;
  const wrongEnd=conclusion!==b.answer;
  if(misses||wrongEnd){
   c.mistakes++;
   c.feedback=[misses?`ยังโยงผิด ${misses} เส้น`:'',wrongEnd?'ข้อสรุปยังไม่ตรงกับหลักฐาน':''].filter(Boolean).join(' · ');
   return false;
  }
  c.phase=3;c.data=dataset();
  return false;
 }
 if(type==='case-photo'){
  const d=c.data,{group,add}=input;
  check(c.phase===3&&indexIn(group,4)&&group>0&&Number.isInteger(add)&&add>=0&&add%10===0&&add<=2*d.target,'INVALID_MOVE');
  d.adds[group]=add;
  return false;
 }
 if(type==='case-retrain'){
  check(c.phase===3,'INVALID_MOVE');
  const d=c.data,count=d.initial.map((n,i)=>n+d.adds[i]);
  const short=count.flatMap((n,i)=>n<d.target?[d.groups[i]]:[]);
  const over=count.flatMap((n,i)=>n>d.target?[d.groups[i]]:[]);
  if(short.length||over.length){
   c.mistakes++;
   c.feedback=[short.length?`กล้องยังจำไม่ได้ตอน${short.join(' ')} เพราะภาพยังน้อยกว่ากลางวัน`:'',
    over.length?`ภาพ${over.join(' ')}มากเกินไป กล้องเริ่มเอียงไปทางนั้นแทน`:''].filter(Boolean).join(' · ');
   return false;
  }
  c.phase=4;c.twist=twist();
  return false;
 }
 if(type==='case-answer'){
  const t=c.twist;
  check(c.phase===4&&indexIn(input.choice,t.options.length),'INVALID_MOVE');
  if(input.choice!==t.answer){c.mistakes++;c.feedback=t.notes[input.choice];return false;}
  return true;
 }
 throw Error('INVALID_ACTION');
}
export const caseStars=mistakes=>mistakes<=1?3:mistakes<=3?2:1;
