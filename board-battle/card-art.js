import {CARD_BY_ID} from './catalog.mjs';
export const typeLabels={DEFENSE:'ป้องกัน',ATTACK:'โจมตี',SUPPORT:'สนับสนุน',CONTROL:'ควบคุม',UTILITY:'ตรวจสอบ',SABOTAGE:'ก่อกวน',STEALTH:'พรางตัว',RESET:'รีเซ็ต',BUFF:'เสริมพลัง',GAMBLE:'เสี่ยงโชค',ULTIMATE:'พลังสูงสุด'};
export function artUrl(id,full=false){
 const c=CARD_BY_ID[id];
 if(!c?.name)return '';
 const slug=(c.id+'-'+c.name).toLowerCase().replaceAll(' ','-');
 return 'assets/cards/'+(full?'':'thumbs/')+slug+'.webp';
}
export function art(id,size='mini'){
 const src=artUrl(id,size==='full');
 if(!src)return '';
 return `<img class="crd-art crd-${size}" data-art-id="${id}" src="${src}" alt="" width="512" height="640" decoding="async" loading="${size==='cover'?'lazy':'eager'}">`;
}
