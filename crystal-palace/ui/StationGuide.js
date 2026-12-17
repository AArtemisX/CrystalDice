import { html, React } from "../../map-3d/runtime.js";
import { COURIER, STATIONS } from "../config/lobby-stations.js";
import { EXHIBITS } from "../config/exhibits.js";
import {GATES} from "../systems/travel.mjs";
import { QUARTERS } from "../config/quarters.js";
import { ZONES } from "../config/palace-layout.js";

export function StationGuide({onWalk,onExhibit,onPortal}) {
  const dialog=React.useRef(), hall=React.useRef();
  return html`<${React.Fragment}>
    <button class="cp-guide-trigger cp-btn" aria-haspopup="dialog" onClick=${()=>dialog.current.showModal()}>
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10"/><path d="m17 7-3 7-7 3 3-7Z" fill="#ffcc6d"/>
      </svg>นำทาง
    </button>
    <dialog id="station-guide" class="pl-dialog" ref=${dialog} aria-labelledby="guide-title">
      <header><h2 id="guide-title">AI Core · จุดบริการในวัง</h2><button aria-label="ปิด" onClick=${()=>dialog.current.close()}>×</button></header>
      <p>เลือกจุดให้ตัวละครเดินไป แล้วกด E หรือแตะปุ่มเมื่อถึง</p>
      <button class="cp-warp-button" onClick=${()=>{dialog.current.close();onPortal();}}>✦ ประตูวาร์ป · เลือกปลายทาง</button>
      <div class="cp-gates">
        ${GATES.map(g=>html`<button key=${g.id} data-gate=${g.id} onClick=${()=>{dialog.current.close();onWalk(g);}}>
          <strong>${g.title}</strong><small>${g.detail}</small>
        </button>`)}
      </div>
      <details class="cp-quarters">
        <summary>เดินชมปีกวัง · 8 จุด</summary>
        <div class="cp-gates">
          ${QUARTERS.map(q=>html`<button key=${q.id} data-quarter=${q.id} onClick=${()=>{dialog.current.close();onWalk(q);}}>
            <strong>${q.title}</strong><small>${q.detail}</small>
          </button>`)}
        </div>
      </details>
      <div class="cp-destinations">
        ${[COURIER,...STATIONS].map(item=>html`<button key=${item.id} style=${{"--accent":item.color}} onClick=${()=>{
          dialog.current.close();
          onWalk(item);
        }}><b>${item.number}</b><span>${item.title}<small>${item.detail}</small></span><i aria-hidden="true">›</i></button>`)}
      </div>
    </dialog>
    <dialog id="exhibit-guide" class="pl-dialog" ref=${hall} aria-labelledby="exhibit-guide-title">
      <header><h2 id="exhibit-guide-title">หอนิทรรศการ · นิทรรศการทั้งหมดในวัง</h2><button aria-label="ปิด" onClick=${()=>hall.current.close()}>×</button></header>
      <p>เลือกนิทรรศการให้ตัวละครเดินไปที่แท่น แล้วกด E หรือแตะแท่นเพื่อเปิด</p>
      <div class="cp-destinations">
        ${ZONES.filter(zone=>zone.open).map(zone=>EXHIBITS.filter(item=>item.zone===zone.id).map((item,i)=>html`<button key=${item.id} style=${{"--accent":zone.color}} onClick=${()=>{
          hall.current.close();
          onExhibit(item);
        }}><b>${i+1}</b><span>${item.title}<small>${zone.nameTh}</small></span><i aria-hidden="true">›</i></button>`))}
      </div>
    </dialog>
  </${React.Fragment}>`;
}
