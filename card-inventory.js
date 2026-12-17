import { requirePlayer,toast } from "./flow-common.js";
import {CARDS} from "./board-battle/catalog.mjs";

const $=(selector)=>document.querySelector(selector);
const esc=(value="")=>String(value).replace(/[&<>"']/g,(char)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char]);
import {art,typeLabels as TYPE_LABELS} from './board-battle/card-art.js';
const state={cards:[]};
function renderCards(){
  $("#unlock-summary").textContent=`พร้อมจั่ว ${state.cards.length} ใบ · ไม่ต้องปลดล็อก`;
  $("#card-library").innerHTML=state.cards.map(card=>`<article class="vault-card ${esc(card.type.toLowerCase())}" data-card-id="${esc(card.id)}" data-faction="${card.faction}" tabindex="0" role="button">
    <div class="vault-card-art">${art(card.id,'cover')}</div>
    <div class="vault-card-meta"><strong>${esc(TYPE_LABELS[card.type]||card.type)}</strong><span>${card.id} · ${card.faction} · ${card.cost} Coins</span></div><h3>${esc(card.name)}</h3><p>${esc(card.description)}</p><footer><b>ดูรายละเอียด →</b></footer></article>`).join("");
}
function openDetail(card){

  $("#card-detail-content").innerHTML=`<div class="detail-card-art">${art(card.id,'full')}</div><div class="crd-details"><h2>${esc(card.name)}</h2><p>${esc(card.description)}</p>
    <section><b>${card.faction} · ${card.cost} Coins</b><p>กองจั่วแต่ละกองมีการ์ดชนิดนี้ได้สูงสุด 2 ใบตามฝ่าย</p></section><a href="power-lab.html#${card.id}">เสริมพลังการ์ด</a> <a href="ai-world.html">ไป AI World</a></div>`;
  $("#card-detail").showModal();
}

document.addEventListener("click",(event)=>{
  if(event.target.closest("[data-close-detail]"))$("#card-detail").close();
  const cardNode=event.target.closest("[data-card-id]");if(cardNode){const card=state.cards.find((entry)=>entry.id===cardNode.dataset.cardId);if(card)openDetail(card);}
});
document.addEventListener("keydown",(event)=>{const node=event.target.closest?.("[data-card-id]");if(node&&(event.key==="Enter"||event.key===" ")){event.preventDefault();node.click();}});


try{
  await requirePlayer();
  state.cards=CARDS;
  renderCards();
}catch(error){toast(error.message,"error");}
