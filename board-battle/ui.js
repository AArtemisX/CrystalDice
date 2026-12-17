import {onlineRequest} from '../scenario-adventure/online-client.js';
import {CHARACTER_BY_ID} from '../characters/character-roster.js';

export const $=s=>document.querySelector(s);
export const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export async function api(path,input){
 const state=await onlineRequest('board-battle/'+path,input);
 if(path==='progress'&&state.wallet&&typeof window!=='undefined')window.dispatchEvent(new CustomEvent('crystal-wallet',{detail:state}));
 return state;
}
export const portrait=id=>CHARACTER_BY_ID[id].artwork.src.replace('assets/','assets/thumbs/');
const messages={
 NO_REVERSAL:'ยังไม่มีผลที่ย้อนคืนได้',NO_ULTIMATE_EFFECT:'สกิลยังไม่เกิดผล เลือกจังหวะใหม่',ULTIMATE_USED:'ใช้สกิลสกินไปแล้ว',MASTERY_REQUIRED:'ต้องฝึกสกินก่อน',ULTIMATE_PHASE:'ใช้หลังทอยตั้งแต่รอบ 4',
 LOW_CRYSTAL:'Crystal ไม่พอ',ALREADY_OWNED:'มีของชิ้นนี้แล้ว',INVALID_BOOTH:'ซุ้มเปลี่ยนไป เปิดใหม่อีกครั้ง',
 INCORRECT_PASSWORD:'รหัสผ่านห้องไม่ถูกต้อง',PASSWORD_REQUIRED:'กรุณาตั้งรหัสผ่านห้อง',INVALID_PASSWORD:'รหัสผ่านไม่ถูกต้อง',
 STALE_REVISION:'ข้อมูลเปลี่ยนแล้ว กำลังโหลดข้อมูลล่าสุด',ROOM_NOT_FOUND:'ไม่พบห้องนี้',FACTION_FULL:'ฝ่ายนี้เต็มแล้ว ลองเปลี่ยนฝ่าย',ROOM_FULL_OR_STARTED:'ห้องเต็มหรือเริ่มเล่นแล้ว',
 CASE_ACTIVE:'มีคดีที่สืบค้างอยู่ ปิดคดีเดิมก่อน',NO_CASE:'ยังไม่ได้รับคดี หรือคดีนี้ปิดไปแล้ว',
 NOT_ENOUGH_SHARDS:'เศษไม่พอ ทำภารกิจของการ์ดนี้หรือช่วยลูมิก่อน',INVALID_CARD:'ไม่พบการ์ดนี้',SKILL_LOCKED:'ต้องผ่านภารกิจของตัวละครนี้ก่อน',SKILL_COOLDOWN:'สกิลยังไม่พร้อม',
 INSUFFICIENT_COINS:'Coins ไม่พอ',DISCARD_REQUIRED:'ทิ้งหรือใช้การ์ดอย่างน้อย 1 ใบก่อนจบเทิร์น',NOT_AT_MARKET:'ต้องอยู่ช่องตลาด',MARKET_LIMIT:'ซื้อได้ครั้งเดียวต่อเทิร์น',
 NODE_LOCKED:'โหนดถูกปิดชั่วคราว',ITEM_WRONG_TILE:'ไอเทมนี้ใช้ไม่ได้ในช่องปัจจุบัน',TRAP_EXISTS:'มีการวางกับดักที่ช่องนี้แล้ว',
 SKILL_BEFORE_ROLL:'ต้องใช้ก่อนทอยลูกเต๋า',SKILL_AFTER_MOVE:'ต้องเดินก่อนใช้สกิล',UNBALANCED_FACTIONS:'จำนวนผู้เล่นทั้งสองฝ่ายต้องเท่ากัน',
 NO_EXTENDABLE_STATUS:'เป้าหมายยังไม่มีสถานะที่ยืดเวลาได้',INVALID_TARGET:'เลือกเป้าหมายใหม่',AUTH_REQUIRED:'กรุณาเข้าสู่ระบบอีกครั้ง'
};
export const explain=e=>messages[e.message]||'ทำรายการไม่ได้ · '+e.message;
export function notice(text){
 const box=$('#notice');
 box.textContent=text;box.hidden=false;
 clearTimeout(notice.timer);notice.timer=setTimeout(()=>box.hidden=true,4300);
}
