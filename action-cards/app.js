import { createRoot } from "react-dom/client";
import { html, React } from "../map-3d/runtime.js";
import {CARDS} from '../board-battle/catalog.mjs';
import {artUrl,typeLabels} from '../board-battle/card-art.js';
import {CARD_MISSIONS} from '../board-battle/card-missions.mjs';
const { useEffect, useMemo, useRef, useState } = React;
const FILTERS=['ALL','Guardian','Rogue','Neutral'];

function CardArt({card,full=false}){
 return html`<img src=${artUrl(card.id,full)} data-art-id=${card.id} alt=${full?card.name:''} loading=${full?'eager':'lazy'} decoding="async" />`;
}

function AlbumCard({ card, index, onOpen }) {
  
  return html`<button type="button" className=${`album-card ${card.faction}`} style=${{ "--i": index }} onClick=${() => onOpen(card.id)} aria-label=${`เปิดดู ${card.name}`}>
    <span className="album-card-art"><${CardArt} card=${card} /></span>
    <span className="album-card-body"><span className="album-type-chip">${card.faction}</span><b>${card.name}</b><small>${card.id} · ${card.cost} Coins</small></span>
  </button>`;
}

function CardBook({ cards, cardId, onClose, onStep }) {
  const dialog = useRef(null);
  const index = cards.findIndex((card) => card.id === cardId);
  const card = cards[index];
  useEffect(() => {
    const element = dialog.current;
    if (card && !element.open) element.showModal();
    if (!card && element.open) element.close();
  }, [card]);
  useEffect(() => {
    const onKey = (event) => {
      if (!card) return;
      if (event.key === "ArrowRight") onStep(1);
      if (event.key === "ArrowLeft") onStep(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [card, onStep]);
  
  return html`<dialog ref=${dialog} className="album-book" aria-label=${card ? `รายละเอียด ${card.name}` : "รายละเอียดการ์ด"} onCancel=${(event) => { event.preventDefault(); onClose(); }} onClick=${(event) => { if (event.target === dialog.current) onClose(); }}>
    ${card ? html`<div key=${card.id} className=${`album-spread ${card.faction}`}>
      <section className="album-page album-page-art">
        <${CardArt} card=${card} full=${true} />
        <span className="album-page-number">${index + 1} / ${cards.length}</span>
      </section>
      <section className="album-page album-page-info">
        <button type="button" className="album-close" aria-label="ปิดสมุด" onClick=${onClose}>×</button>
        <span className="album-type-chip">${card.faction}</span>
        <h2>${card.name}</h2>
        <small>${card.id} · ${card.cost} Coins</small>
        <p className="album-description">${card.description}</p>
        <dl>
          <div><dt>ประเภท</dt><dd>${typeLabels[card.type]}</dd></div>
          <div><dt>ภารกิจ 5E</dt><dd>${CARD_MISSIONS[card.id].title}</dd></div>
        </dl>
        <a className="album-link" href=${'power-lab.html#'+card.id}>เสริมพลังการ์ด →</a>
        <nav className="album-flip" aria-label="เปลี่ยนหน้า">
          <button type="button" onClick=${() => onStep(-1)} aria-label="การ์ดก่อนหน้า">‹ ก่อนหน้า</button>
          <button type="button" onClick=${() => onStep(1)} aria-label="การ์ดถัดไป">ถัดไป ›</button>
        </nav>
      </section>
    </div>` : null}
  </dialog>`;
}

function App() {
  const cards = CARDS;
  const [filter, setFilter] = useState("ALL");
  const [openId, setOpenId] = useState(null);
  const visible = useMemo(() => (filter === "ALL" ? cards : cards.filter((card) => card.faction === filter)), [cards, filter]);
  const step = React.useCallback((direction) => {
    setOpenId((current) => {
      const index = visible.findIndex((card) => card.id === current);
      if (index < 0) return current;
      return visible[(index + direction + visible.length) % visible.length].id;
    });
  }, [visible]);
  return html`<main className="album-page-shell">
    <header className="album-header">
      <a className="album-back" href="crystal-palace.html">← กลับวัง</a>
      <div className="album-title"><small>AI DISTRICT · CARD ALBUM</small><h1>สมุดภาพการ์ด</h1><p>เลือกฝ่ายแล้วแตะภาพเพื่อดูความสามารถและภารกิจ</p></div>
      <a className="album-link" href="card-inventory.html">🗃️ คลังการ์ดของฉัน</a>
    </header>
    <p className="album-sandbox">AI World · การ์ดพลัง 12 ใบ · จั่วจากกองในเกม</p>
    <nav className="album-tabs" aria-label="กรองประเภทการ์ด">${FILTERS.map((type) => {
      const count = type === "ALL" ? cards.length : cards.filter((card) => card.faction === type).length;
      return html`<button type="button" key=${type} className=${`tab-${type.toLowerCase()}`} aria-pressed=${filter === type} onClick=${() => setFilter(type)}>${type === "ALL" ? "ทั้งหมด" : type}<b>${count}</b></button>`;
    })}</nav>
    <section className="album-shelf" aria-label="การ์ดในสมุดภาพ">${visible.map((card, index) => html`<${AlbumCard} key=${card.id} card=${card} index=${index} onOpen=${setOpenId} />`)}</section>
    <footer className="album-footer">ใช้ปุ่มลูกศรซ้ายและขวาเพื่อพลิกหน้าสมุด</footer>
    <${CardBook} cards=${visible} cardId=${openId} onClose=${() => setOpenId(null)} onStep=${step} />
  </main>`;
}

createRoot(document.querySelector("#action-card-preview-root")).render(html`<${App} />`);
