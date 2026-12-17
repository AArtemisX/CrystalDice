import { html, React } from "../map-3d/runtime.js";
import { ActionCard } from "./ActionCard.js";

const { useMemo, useState } = React;
const FILTERS = Object.freeze(["ALL", "DEFENSE", "ATTACK", "SUPPORT", "STRATEGY", "SPECIAL"]);

export function CardCollection({ cards }) {
  const [filter, setFilter] = useState("ALL");
  const [selectedCardId, setSelectedCardId] = useState(null);
  const visible = useMemo(() => filter === "ALL" ? cards : cards.filter((card) => card.type === filter), [cards, filter]);
  const selectedCard = cards.find((card) => card.id === selectedCardId) || null;
  return html`<section className="prototype-collection">
    <div className="prototype-toolbar"><div><small>CARD COLLECTION</small><h2>คลังการ์ดต้นแบบ</h2><p>แตะการ์ดเพื่อดูรายละเอียด การ์ดที่ใช้เล่นจะจั่วบนกระดาน</p></div></div>
    <nav className="prototype-filters" aria-label="กรองประเภทการ์ด">${FILTERS.map((type) => html`<button type="button" className=${filter === type ? "active" : ""} aria-pressed=${filter === type} onClick=${() => setFilter(type)}>${type}</button>`)}</nav>
    <aside className=${`prototype-detail-panel ${selectedCard ? `type-${selectedCard.type.toLowerCase()}` : "is-empty"}`} aria-live="polite">
      ${selectedCard ? html`<div className="prototype-detail-icon" aria-hidden="true">✦</div><div><small>SELECTED CARD DETAILS · PROTOTYPE</small><h3>${selectedCard.name}</h3><p>${selectedCard.description}</p><dl><div><dt>ประเภท / ความหายาก</dt><dd>${selectedCard.type} · ${selectedCard.rarity}</dd></div><div><dt>เป้าหมายต้นแบบ</dt><dd>${selectedCard.target.rule}</dd></div><div><dt>เงื่อนไข</dt><dd>${selectedCard.activationCondition.requirement}</dd></div><div><dt>Effect Status</dt><dd>${selectedCard.effect.note}</dd></div></dl></div>` : html`<div className="prototype-detail-icon" aria-hidden="true">◇</div><div><small>SELECTED CARD DETAILS</small><h3>เลือกการ์ดเพื่อดูรายละเอียด</h3><p>รายละเอียดทั้งหมดอ่านจาก Card Data โดยตรง และยังไม่มีผลกับแมตช์จริง</p></div>`}
    </aside>
    <div className="prototype-card-grid">${visible.map((card) => html`<${ActionCard} key=${card.id} card=${card} selected=${selectedCardId === card.id} disabled=${card.status !== "ACTIVE"} onToggle=${setSelectedCardId} />`)}</div>
  </section>`;
}

