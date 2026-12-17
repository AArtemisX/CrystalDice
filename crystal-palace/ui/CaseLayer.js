import {artUrl} from "../../board-battle/card-art.js";
import { lessons } from "../../board-battle/lessons.js";
import { lessonView } from "../../board-battle/lesson-view.js";
// Screen side of the palace case: the case alert, the 5E tracker, the clue scanner, the dataset bars,
// the flashlight darkness inside the gallery and the case dialog (clues, case board, photos, the twist, the reward).
import { html, React } from "../../map-3d/runtime.js";
import { buffOf, CARD_BUFFS } from "../../board-battle/card-missions.mjs";
import {openField} from "../../board-battle/field-view.js";
import { NIGHT_CASE_ID, darkness } from "../config/case-spots.js";
import { caseTargets, lightsOut, nearestClue, objective } from "../case/case-targets.js";
import { caseDialog, caseStore, useCase, useCaseDialog } from "../case/case-store.js";

const { useEffect, useRef, useState } = React;
const E5 = ["Engage", "Explore", "Explain", "Elaborate", "Evaluate"];
const CARD = "CRD-03";
const SOUND_KEY = "cp-case-sound";
const HIDE_KEY = "cp-case-hidden";

// Short scanner beep; the AudioContext is created on the player's first case click.
let audio = null;
function beep(freq = 880) {
  try {
    audio ??= new (globalThis.AudioContext || globalThis.webkitAudioContext)();
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(.08, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + .09);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + .1);
  } catch { /* no audio: the radar still pulses */ }
}

function Bars({ data, preview = null }) {
  const max = data.target * 1.6;
  return html`<div class="cp-case-bars" role="img" aria-label=${data.groups.map((g, i) => `${g} ${data.initial[i] + (preview?.[i] ?? data.adds[i])} ภาพ`).join(", ")}>
    ${data.groups.map((group, i) => {
      const n = data.initial[i] + (preview?.[i] ?? data.adds[i]);
      const state = n === data.target ? "is-ok" : n > data.target ? "is-over" : "";
      return html`<div key=${group} class=${"cp-case-bar " + state}>
        <span class="cp-case-bar-track"><i style=${{ height: Math.min(100, n / max * 100) + "%" }}></i><em style=${{ bottom: data.target / max * 100 + "%" }}></em></span>
        <b>${n}</b><small>${group}</small>
      </div>`;
    })}
  </div>`;
}

function Stars({ n }) {
  return html`<span class="cp-case-stars" aria-label=${n + " ดาว"}>${[1, 2, 3].map((i) => html`<i key=${i} class=${i <= n ? "on" : ""}>★</i>`)}</span>`;
}

// ---------- dialog ----------
function CaseDialog({ onGuide }) {
  const { progress, busy, error } = useCase();
  const open = useCaseDialog();
  const ref = useRef(null);
  const [view, setView] = useState(null); // per-open local step
  const [pick, setPick] = useState(null);
  const [links, setLinks] = useState([]);
  const [add, setAdd] = useState(0);
  const [buff, setBuff] = useState(null);
  const c = progress?.case || null;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if(open)dialog.scrollTop=0;
    if (!open && dialog.open) dialog.close();
    setView(null); setPick(null); setBuff(null);
    if (open?.mode === "board") setLinks((c?.board?.evidence || []).map(() => null));
    if (open?.mode === "photo") setAdd(c?.data?.adds[open.item.group] || 0);
  }, [open?.at]);

  const close = () => caseDialog.close();
  const guideAndClose = (target) => { close(); if (target) onGuide(target); };
  const act = (input) => caseStore.act(input);
  if (!open) return html`<dialog id="case-dialog" ref=${ref} class="cp-case-dialog" onClose=${close}></dialog>`;

  let body = null;
  const mode = open.mode;
  const head = (kicker, title) => html`<header><small>${kicker}</small><h2>${title}</h2><button type="button" class="cp-case-x" onClick=${close} aria-label="ปิด">×</button></header>`;

  if(mode==="preview"){
    body=html`${head("Crystal Palace · คดีสืบสวน","กล้องตาบอดยามค่ำ")}
      <div dangerouslySetInnerHTML=${{__html:lessonView(NIGHT_CASE_ID)}}></div>
      <footer><button type="button" class="cp-case-go" disabled=${busy} onClick=${async()=>{
        if(await act({type:"case-begin",id:NIGHT_CASE_ID}))caseDialog.open("brief");
      }}>เริ่มสืบคดี ▶</button></footer>`;
  } else if (mode === "brief") {
    body = html`${head("🚨 คดีด่วน · Engage", "กล้องตาบอดยามค่ำ")}
      <div class="cp-case-lumi"><span aria-hidden="true">✦</span><p>ลูมิ: "แย่แล้ว! ไฟในหอจริยธรรม AI ดับตั้งแต่หัวค่ำ แล้วกล้อง AI ที่ทางเข้าก็จำนักเรียนไม่ได้สักคน ทุกคนถูกกันไว้นอกโถง ช่วยสืบหน่อยนะ!"</p></div>
      <ul class="cp-case-steps">${c?.stages?.map((s, i) => html`<li key=${i}><b>${E5[i]}</b> ${s}</li>`)}</ul>
      <p class="cp-case-reward">รางวัลเมื่อปิดคดี: ◆ 3 เศษของ <b><img class="crd-art crd-mini" src=${artUrl(CARD)} alt="" />Algorithm Audit</b> · ใช้สุ่มบัฟการ์ดใบนี้</p>
      <footer><button type="button" class="cp-case-go" onClick=${() => guideAndClose(objective(c)?.target)}>ไปที่กล้อง ▶</button></footer>`;
  } else if (!c && mode !== "result") {
    body = html`${head("คดีในวัง", "คดีนี้ปิดไปแล้ว")}<footer><button type="button" onClick=${close}>ปิด</button></footer>`;
  } else if (mode === "camera" && c.phase === 0) {
    body = html`${head("Engage · เกิดเหตุ", "ภาพจากกล้องทางเข้า")}
      <div class="cp-case-feed">
        <figure class="is-day"><span>🧒</span><figcaption>14:10 · <b>มิโล ✓</b> มั่นใจ 98%</figcaption></figure>
        <figure class="is-night"><span>👤</span><figcaption>19:30 · <b>ไม่รู้จัก ✕</b> มั่นใจ 12%</figcaption></figure>
      </div>
      <p class="cp-case-q">ก่อนเริ่มสืบ ลองเดาก่อน: <b>ทำไมกล้องจำนักเรียนไม่ได้?</b> <small>(ยังไม่มีคำตอบผิด ไว้มาเทียบตอนปิดคดี)</small></p>
      <div class="cp-case-options">${c.predictions.map((p, i) => html`<button type="button" key=${i} class=${pick === i ? "is-picked" : ""} onClick=${() => setPick(i)}>${p}</button>`)}</div>
      <footer><button type="button" class="cp-case-go" disabled=${pick === null || busy} onClick=${async () => { if (await act({ type: "case-predict", choice: pick })) close(); }}>เก็บคำเดาไว้ แล้วเริ่มสืบ 🔦</button></footer>`;
  } else if (mode === "camera" && (c.phase === 3 || view === "fixed")) {
    const done = view === "fixed";
    body = done ? html`${head("Elaborate · สำเร็จ", "ไฟกลับมาแล้ว!")}
        <p class="cp-case-big">💡 กล้องฝึกใหม่ด้วยข้อมูลครบทุกสภาพ ตอนนี้จำทุกคนได้ทั้งกลางวัน กลางคืน ฝน และหมอก</p>
        <div class="cp-case-alert">🚨 เดี๋ยวก่อน! มีรายงานใหม่: กล้องที่ประตูใหญ่จำนักเรียนบางกลุ่มไม่ได้ ไปตรวจด่วน คราวนี้ไม่มีตัวช่วยแล้วนะ</div>
        <footer><button type="button" class="cp-case-go" onClick=${() => guideAndClose(objective(c)?.target)}>ไปที่ประตูใหญ่ ▶</button></footer>`
      : html`${head("Elaborate · แก้ในโลก", "ฝึกกล้องใหม่")}
        <p>ชุดภาพที่จะใช้ฝึกกล้องตอนนี้ (เส้นประ = จำนวนภาพกลางวัน)</p>
        <${Bars} data=${c.data} />
        ${c.feedback && html`<p class="cp-case-feedback" role="status">✕ ${c.feedback}</p>`}
        <footer><button type="button" onClick=${close}>ไปถ่ายภาพเพิ่ม</button>
          <button type="button" class="cp-case-go" disabled=${busy} onClick=${async () => { const p = await act({ type: "case-retrain" }); if (p?.case?.phase === 4) setView("fixed"); }}>🧠 ส่งให้กล้องเรียนใหม่</button></footer>`;
  } else if (mode === "camera") {
    body = html`${head("คดีในวัง", "กล้องยังจำใครไม่ได้")}<p>${objective(c)?.text}</p><footer><button type="button" onClick=${close}>ตกลง</button></footer>`;
  } else if (mode === "clue") {
    const i = open.item.clue, clue = c.clues[i];
    const verdict = view === "answered" && c.last?.clue === i ? c.last : null;
    body = html`${head(`Explore · เบาะแส ${c.clues.filter((x) => x.resolved).length + 1}/${c.clues.length}`, "พบเบาะแส!")}
      <article class="cp-case-clue"><span aria-hidden="true">${clue.icon}</span><div><h3>${clue.title}</h3><p>${clue.text}</p></div></article>
      ${verdict ? html`<p class=${"cp-case-verdict " + (verdict.ok ? "is-ok" : "is-no")} role="status"><b>${verdict.ok ? "✓ ถูกต้อง" : "✕ ยังไม่ใช่"}</b> ${verdict.note}</p>
          <footer>${verdict.ok ? (c.phase === 2
            ? html`<button type="button" class="cp-case-go" onClick=${() => guideAndClose(objective(c)?.walk)}>ครบแล้ว! ไปที่กระดานคดี ▶</button>`
            : html`<button type="button" class="cp-case-go" onClick=${close}>สืบต่อ 🔦</button>`)
            : html`<button type="button" class="cp-case-go" onClick=${() => setView(null)}>ลองตัดสินใหม่</button>`}</footer>`
        : html`<p class="cp-case-q">เบาะแสนี้ช่วยอธิบายว่า <b>ทำไมกล้องจำนักเรียนไม่ได้</b> ไหม?</p>
          <footer><button type="button" disabled=${busy} onClick=${async () => { if (await act({ type: "case-inspect", clue: i, keep: false })) setView("answered"); }}>🗑️ ไม่เกี่ยวกับคดี</button>
            <button type="button" class="cp-case-go" disabled=${busy} onClick=${async () => { if (await act({ type: "case-inspect", clue: i, keep: true })) setView("answered"); }}>📌 เก็บเป็นหลักฐาน</button></footer>`}`;
  } else if (mode === "board" && view === "solved") {
    body = html`${head("Explain · สำเร็จ", "เข้าใจสาเหตุแล้ว!")}
      <p class="cp-case-big">กล้องไม่ได้เสีย แต่ <b>ข้อมูลที่ใช้ฝึกไม่ครอบคลุมทุกสภาพ</b> ทางแก้คือเก็บภาพสภาพที่ขาดให้ครบ แล้วฝึกกล้องใหม่</p>
      <${Bars} data=${c.data} />
      <p>ไปถ่ายภาพที่ 3 จุดในวัง ให้ภาพกลางคืน ฝน และหมอก <b>เท่ากับกลางวันพอดี</b> แล้วกลับไปฝึกกล้องที่ทางเข้าหอ</p>
      <footer><button type="button" class="cp-case-go" onClick=${() => guideAndClose(objective(c)?.target)}>ไปจุดถ่ายภาพแรก ▶</button></footer>`;
  } else if (mode === "board" && c.phase === 2) {
    const b = c.board;
    const ready = links.length === b.evidence.length && links.every((n) => n !== null) && pick !== null;
    body = html`${head("Explain · กระดานคดี", "โยงหลักฐานกับสิ่งที่มันบอก")}
      <div class="cp-case-lumi"><span aria-hidden="true">✦</span><p>ลูมิ · ${lessons[NIGHT_CASE_ID].coach}</p></div>
      <div class="cp-case-cork">
        ${b.evidence.map((ev, i) => html`<section key=${i} class="cp-case-pin">
          <h3><span aria-hidden="true">${ev.icon}</span>${ev.title}</h3><p>${ev.text}</p>
          <label>หลักฐานนี้บอกว่า…
            <select value=${links[i] ?? ""} onChange=${(e) => setLinks(links.map((n, j) => j === i ? (e.target.value === "" ? null : +e.target.value) : n))}>
              <option value="">— เลือก —</option>
              ${b.claims.map((claim, k) => html`<option key=${k} value=${k}>${claim}</option>`)}
            </select></label>
        </section>`)}
      </div>
      <p class="cp-case-q"><b>สรุปคดี:</b> สาเหตุที่แท้จริงคืออะไร?</p>
      <div class="cp-case-options">${b.conclusions.map((t, i) => html`<button type="button" key=${i} class=${pick === i ? "is-picked" : ""} onClick=${() => setPick(i)}>${t}</button>`)}</div>
      ${c.feedback && html`<p class="cp-case-feedback" role="status">✕ ${c.feedback}</p>`}
      <footer><button type="button" class="cp-case-go" disabled=${!ready || busy} onClick=${async () => { const p = await act({ type: "case-board", links, conclusion: pick }); if (p?.case?.phase === 3) setView("solved"); }}>📌 ปิดสำนวน</button></footer>`;
  } else if (mode === "photo" && c.phase === 3) {
    const g = open.item.group, d = c.data;
    const preview = d.adds.map((n, i) => i === g ? add : n);
    const scene = ["", "🌙 มุมมืด", "🌧️ ม่านน้ำพุ", "🌫️ สวนหมอก"][g];
    body = html`${head("Elaborate · จุดถ่ายภาพ", scene)}
      <p>ถ่ายภาพ<b>${d.groups[g]}</b>เพิ่มกี่ภาพ? ตอนนี้มี ${d.initial[g]} ภาพ</p>
      <${Bars} data=${d} preview=${preview} />
      <div class="cp-case-stepper">
        <button type="button" onClick=${() => setAdd(Math.max(0, add - 10))} aria-label="ลด 10 ภาพ">−10</button>
        <output>+${add} ภาพ</output>
        <button type="button" onClick=${() => setAdd(Math.min(2 * d.target, add + 10))} aria-label="เพิ่ม 10 ภาพ">+10</button>
      </div>
      <footer><button type="button" class="cp-case-go" disabled=${busy} onClick=${async () => { if (await act({ type: "case-photo", group: g, add })) close(); }}>📷 บันทึกภาพ</button></footer>`;
  } else if (mode === "gate" && c?.phase === 4) {
    const t = c.twist;
    body = html`${head("Evaluate · เหตุพลิก", "กล้องประตูใหญ่")}
      <p>กล้องตัวนี้จำนักเรียนบางกลุ่มไม่ได้ นี่คือจำนวนภาพที่ใช้ฝึกมัน:</p>
      <table class="cp-case-table"><tbody>${t.groups.map((g, i) => html`<tr key=${i}><th>${g}</th><td>${t.counts[i].toLocaleString("th-TH")} ภาพ</td></tr>`)}</tbody></table>
      <p class="cp-case-q"><b>ควรแก้อย่างไร?</b> <small>(ไม่มีตัวช่วย ตอบผิดเสียดาว)</small></p>
      <div class="cp-case-options">${t.options.map((o, i) => html`<button type="button" key=${i} class=${pick === i ? "is-picked" : ""} onClick=${() => setPick(i)}>${o}</button>`)}</div>
      ${c.feedback && html`<p class="cp-case-feedback" role="status">✕ ${c.feedback}</p>`}
      <footer><button type="button" class="cp-case-go" disabled=${pick === null || busy} onClick=${async () => { const p = await act({ type: "case-answer", choice: pick }); if (p && !p.case) caseDialog.open("result"); }}>ยืนยันคำตอบ</button></footer>`;
  } else if (mode === "result" && progress?.caseResult) {
    const r = progress.caseResult;
    const own = progress.cardShards?.[CARD] || 0, total = own + (progress.shards || 0);
    const minutes = Math.floor(r.seconds / 60), seconds = r.seconds % 60;
    body = html`${head("Evaluate · ปิดคดี", "🎉 ปิดคดีสำเร็จ!")}
      ${progress.caseResult?.crystal>0&&html`<p>💎 +${progress.caseResult.crystal} Crystal</p>`}
      <div class="cp-case-result"><${Stars} n=${r.stars} /><span>เวลา ${minutes} นาที ${seconds} วินาที · พลาด ${r.mistakes} ครั้ง</span></div>
      ${progress.lessonResults?.[NIGHT_CASE_ID] && html`<div dangerouslySetInnerHTML=${{__html:lessonView(NIGHT_CASE_ID,progress.lessonResults[NIGHT_CASE_ID])}}></div>`}
      <div class="cp-case-compare">
        <p><small>ตอนแรกคุณเดาว่า</small>${r.guess || "—"}</p>
        <p><small>ผลสอบสวน</small>ข้อมูลที่ใช้ฝึกไม่ครอบคลุมทุกสภาพ กล้องจึงจำไม่ได้ในสภาพที่ไม่เคยเห็น</p>
      </div>
      <div class=${"cp-case-shard" + (buff ? " is-open" : "")}>
        ${buff ? html`<img class="crd-art crd-mini" src=${artUrl(CARD)} alt="" /><div><small>บัฟใหม่ของ Algorithm Audit</small><h3>${buff.name}</h3><p>${buff.text}</p><em>มีผลตั้งแต่แมตช์ถัดไป</em></div>`
          : html`<img class="crd-art crd-mini" src=${artUrl(CARD)} alt="" /><div><small>ได้รับ ◆ +3 เศษ Algorithm Audit</small><h3>มีเศษใช้ได้ ${total}</h3><p>${progress.cardBuffs?.[CARD] ? "บัฟตอนนี้: " + buffOf(CARD, progress.cardBuffs[CARD])?.name + " · สุ่มใหม่จะได้แบบอื่น" : `สุ่มได้ 1 ใน ${CARD_BUFFS[CARD].length} แบบ`}</p></div>`}
      </div>
      <footer>
        <a class="cp-case-link" href="power-lab.html#CRD-03">การ์ดและภารกิจ ↗</a>
        ${!buff && html`<button type="button" class="cp-case-go" disabled=${busy || total < 3} onClick=${async () => { const p = await act({ type: "reroll", cardId: CARD }); if (p) setBuff(buffOf(CARD, p.cardBuffs[CARD])); }}>✦ เปิดบัฟเลย (◆3)</button>`}
        ${buff && html`<button type="button" class="cp-case-go" onClick=${close}>กลับไปเดินในวัง</button>`}
      </footer>`;
  } else {
    body = html`${head("คดีในวัง", "ยังไม่ถึงขั้นนี้")}<p>${objective(c)?.text || ""}</p><footer><button type="button" onClick=${close}>ตกลง</button></footer>`;
  }
  return html`<dialog id="case-dialog" ref=${ref} class="cp-case-dialog" onClose=${close} onCancel=${(e) => { if (busy) e.preventDefault(); }}>
    <div class="cp-case-sheet">${body}${error && html`<p class="cp-case-feedback" role="alert">${error}</p>`}</div>
  </dialog>`;
}

// ---------- tracker, scanner, darkness ----------
export function CaseLayer({ controller, onGuide, panelOpen }) {
  const { progress, status, busy } = useCase();
  const [hidden, setHidden] = useState(true);
  const [sound, setSound] = useState(() => localStorage.getItem(SOUND_KEY) !== "off");
  const [flash, setFlash] = useState(false);
  const dark = useRef(null), radar = useRef(null), meter = useRef(null);
  const c = progress?.case || null;
  const wasDark = useRef(lightsOut(c));

  useEffect(() => { caseStore.load(); }, []);
  useEffect(() => {
    const reveal=()=>{sessionStorage.removeItem(HIDE_KEY);setHidden(false);};
    const fold=()=>setHidden(true);
    window.addEventListener("palace-fold-case",fold);
    window.addEventListener("palace-show-case",reveal);
    return ()=>{window.removeEventListener("palace-show-case",reveal);window.removeEventListener("palace-fold-case",fold)};
  },[]);
  // Coming back to the tab: another page may have changed the case.
  useEffect(() => {
    const onShow = () => { if (document.visibilityState === "visible" && !caseDialog.get()) caseStore.load(); };
    document.addEventListener("visibilitychange", onShow);
    return () => document.removeEventListener("visibilitychange", onShow);
  }, []);
  useEffect(() => { controller.current.caseTargets = caseTargets(c); }, [c, controller]);
  useEffect(() => {
    const now = lightsOut(c);
    if (wasDark.current && !now && c) { setFlash(true); setTimeout(() => setFlash(false), 1600); }
    wasDark.current = now;
  }, [c]);

  // Per-frame: flashlight darkness and the scanner, written straight to the DOM.
  const live = useRef({ c, sound });
  live.current = { c, sound };
  useEffect(() => {
    let frame = 0, nextBeep = 0;
    const loop = (time) => {
      frame = requestAnimationFrame(loop);
      const { c: cs, sound: on } = live.current;
      const p = controller.current.player;
      const shade = lightsOut(cs) && Math.abs(p.y || 0) < 1 ? darkness(p.x, p.z) : 0;
      if (dark.current) dark.current.style.opacity = shade.toFixed(3);
      const near = nearestClue(cs, p);
      if (!near || !radar.current) return;
      const d = near.distance;
      const level = d < 4 ? 3 : d < 10 ? 2 : d < 22 ? 1 : 0;
      radar.current.dataset.level = level;
      radar.current.style.setProperty("--pulse", (level ? Math.max(.25, Math.min(1.6, d / 12)) : 2.4) + "s");
      if (meter.current) meter.current.textContent = ["สัญญาณอ่อน · เข้าไปในหอที่มืด", "มีสัญญาณ · ใกล้แล้ว", "สัญญาณแรง!", "อยู่ตรงนี้! กด E"][level] + ` · ${Math.round(d)} ม.`;
      if (on && level && time > nextBeep && !document.querySelector("dialog[open]")) {
        beep(level === 3 ? 1320 : 880);
        nextBeep = time + Math.max(140, Math.min(1500, d * 70));
      }
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [controller]);

  const start = () => {
    beep(660);
    sessionStorage.removeItem(HIDE_KEY); setHidden(false);
    caseDialog.open("preview");
  };
  const quit = async () => {
    if (!confirm("ปิดคดีนี้? ความคืบหน้าของคดีจะหายไป (เริ่มใหม่ได้ เบาะแสจะสุ่มใหม่)")) return;
    await caseStore.act({ type: "case-quit" });
  };
  const toggleSound = () => { const on = !sound; setSound(on); localStorage.setItem(SOUND_KEY, on ? "on" : "off"); if (on) beep(); };
  const goal = objective(c);
  const result = progress?.caseResult;

  let card = null;
  if (status === "ready" && !panelOpen) {
    if (hidden) {
      card = html`<button type="button" class="cp-case-chip" onClick=${() => { sessionStorage.removeItem(HIDE_KEY); setHidden(false); }}><span aria-hidden="true">⌕</span> ${c ? "ติดตามคดี · "+(c.phase+1)+"/5" : "แฟ้มสืบคดี"}</button>`;
    } else if (!c) {
      card = html`<aside class="cp-case-card is-alert" aria-label="คดีในวัง">
        <button type="button" class="cp-case-x" onClick=${() => { sessionStorage.setItem(HIDE_KEY, "1"); setHidden(true); }} aria-label="ซ่อน">−</button>
        <small>${result ? "คดีล่าสุด " + "★".repeat(result.stars) + "☆".repeat(3 - result.stars) : "🚨 คดีด่วนในวัง"}</small>
        <h2>กล้องตาบอดยามค่ำ</h2>
        <p>ไฟหอจริยธรรม AI ดับ กล้อง AI จำใครไม่ได้ สืบหาเบาะแสในหอที่มืด ปิดคดีรับ ◆3 เศษ <b><img class="crd-art crd-mini" src=${artUrl(CARD)} alt="" />Algorithm Audit</b></p>
        <button type="button" class="cp-case-go" disabled=${busy} onClick=${start}>${result ? "สืบอีกรอบ (เบาะแสสุ่มใหม่)" : "รับคดี 🔦"}</button>
        <button type="button" class="cp-case-go" disabled=${busy} onClick=${()=>openField(progress,input=>caseStore.act(input))}>${progress?.field?'สืบคดีต่อ':'แฟ้มอีก 5 คดี'} 🔎</button>
      </aside>`;
    } else {
      card = html`<aside class="cp-case-card" aria-label="คดีที่กำลังสืบ">
        <button type="button" class="cp-case-x" onClick=${()=>setHidden(true)} aria-label="ย่อคดี">−</button>
        <small>🕵️ คดี: กล้องตาบอดยามค่ำ</small>
        <ol class="cp-case-5e">${c.stages.map((s, i) => html`<li key=${i} class=${i < c.phase ? "done" : i === c.phase ? "now" : ""} title=${E5[i] + " · " + s}><b>${["E1", "E2", "E3", "E4", "E5"][i]}</b><span>${s}</span></li>`)}</ol>
        <p class="cp-case-goal" role="status">${goal?.text}</p>
        ${c.phase === 1 && html`<div class="cp-case-radar" ref=${radar} data-level="0"><span class="cp-case-radar-dot"></span><b ref=${meter}>กำลังสแกน…</b>
          <button type="button" onClick=${toggleSound} aria-pressed=${sound} aria-label="เสียงเครื่องสแกน">${sound ? "🔊" : "🔇"}</button></div>`}
        ${c.phase === 3 && html`<${Bars} data=${c.data} />`}
        <div class="cp-case-actions">
          ${(goal?.walk || goal?.target) && html`<button type="button" class="cp-case-go" onClick=${() => onGuide(goal.walk || goal.target)}>พาไป ▶</button>`}
          <button type="button" class="cp-case-quit" disabled=${busy} onClick=${quit}>ปิดคดี</button>
        </div>
      </aside>`;
    }
  }
  return html`<${React.Fragment}>
    <div class="cp-case-dark" ref=${dark} aria-hidden="true"></div>
    ${flash && html`<div class="cp-case-flash" role="status">💡 ไฟกลับมาแล้ว!</div>`}
    ${card}
    <${CaseDialog} onGuide=${onGuide} />
  </${React.Fragment}>`;
}

export const caseDialogOpen = () => Boolean(document.getElementById("case-dialog")?.open || document.querySelector(".field-sheet[open]"));
