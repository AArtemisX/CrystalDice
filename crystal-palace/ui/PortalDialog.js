import {pattern} from '../../board-battle/crystal.js';
import {api,explain} from '../../board-battle/ui.js';
import {html,React} from "../../map-3d/runtime.js";
import {PORTALS} from "../config/portals.js";
import {STATIONS,COURIER} from "../config/lobby-stations.js";

const activities={
  garden:["จัดแปลงดอกไม้","🌷🌻🌹","learning"],
  detective:["ต่อรอยหลักฐาน","🔎🔑👣","case"],
  festival:["ร้อยธงงานวัง","🔴🔵🟡","arena"],
  tailor:["เรียงผ้าตามแบบ","👕👗🧥","character"],
  market:["จัดชั้นคริสตัล","💎🟣⭐","cards"],
  cafe:["จัดถาดขนม","🍰🍩🍪","social"],
  library:["จัดหนังสือเข้าชั้น","📕📗📘","lab"],
  water:["ต่อสายธาร","💧🐟🪷","lumi"]
};

// Learn a repeating unit, rebuild it, then transfer the rule to different symbols.
function Pattern({activity,theme}){
  const [state,setState]=React.useState(null);
  const [chosen,setChosen]=React.useState([]);
  const [busy,setBusy]=React.useState(false);
  const [error,setError]=React.useState('');
  const icons=Array.from(activity[1]);
  const r=state?.booth;
  const stage=r?.stage||0;
  const {sample,target}=stage<5?pattern(stage,r?.seed||0):{};
  async function submit(moves){
    if(busy)return;
    setBusy(true);setError('');
    try{
      const revision=moves?state.revision:(await api('progress')).revision;
      const next=await api('progress',{type:moves?'booth-step':'booth-start',id:theme,revision,token:r?.token,stage,moves});
      setState(next);setChosen([]);
    }catch(e){setState(null);setChosen([]);setError(explain(e));}
    finally{setBusy(false)}
  }
  function pick(value){
    if(busy)return;
    if(value!==target[chosen.length]){setError('ลองเทียบกับชุดแรกอีกครั้ง');return;}
    setError('');
    const next=[...chosen,value];
    if(next.length===target.length)submit(next);
    else setChosen(next);
  }
  return html`<div class="cp-pattern">
    <strong>${activity[0]} · ${Math.min(stage+1,5)}/5</strong>
    ${!r?html`<p>${error||'ผ่านครบ 5 ขั้น รับ 40 Crystal วันละครั้งต่อซุ้ม'}</p>
      <button disabled=${busy} onClick=${()=>submit()}>เริ่มเล่น</button>`:stage===5?html`<p role="status">✦ ต่อแบบรูปสำเร็จครบ 5 ขั้น · ${r.reward?'💎 +40 Crystal':'วันนี้รับรางวัลซุ้มนี้แล้ว'}</p>
      <button disabled=${busy} onClick=${()=>submit()}>เล่นอีกครั้ง</button>`:html`
      <p>${["เติมภาพที่หายไป","ลองหาจังหวะที่ซ้ำ","สร้างชุดที่ซ้ำให้ดู","ลองกับลำดับใหม่","เติมภาพที่เหลือให้ครบชุด"][stage]}</p>
      <div class="cp-strip">${sample.map(i=>icons[i]).join("")}</div>
      <div class="cp-strip">${chosen.map(i=>icons[i]).join("")}${"□".repeat(target.length-chosen.length)}</div>
      <div class="cp-picks">${icons.map((icon,i)=>html`<button key=${icon} disabled=${busy} onClick=${()=>pick(i)}>${icon}</button>`)}</div>
      <p role="status">${error||"แตะภาพเพื่อเติมช่องว่าง"}</p>`}
  </div>`;
}

export function PortalDialog({current,onWarp,onClose,onAction}){
  const ref=React.useRef();
  const [busy,setBusy]=React.useState(false);
  const [error,setError]=React.useState("");
  const activity=activities[current.theme];
  const [travel,setTravel]=React.useState(!activity);
  const action=[...STATIONS,COURIER].find(s=>s.id===activity?.[2]);
  React.useEffect(()=>{ref.current.showModal();},[]);
  async function go(p){
    setBusy(true);setError("");
    if(await onWarp(p)){ref.current.close();return;}
    setBusy(false);setError("วาร์ปไม่สำเร็จ ตรวจการเชื่อมต่อและลองอีกครั้งที่ชั้นล่าง");
  }
  function service(){
    ref.current.close();
    if(action)onAction(action);
    else window.dispatchEvent(new Event("palace-show-case"));
  }
  return html`<dialog ref=${ref} class="pl-dialog cp-portal" onClose=${onClose}
    onCancel=${e=>{if(busy)e.preventDefault();}} aria-labelledby="cp-portal-title">
    <header><h2 id="cp-portal-title">${travel?"✦ ประตูวาร์ป":current.title}</h2>
      <button disabled=${busy} aria-label="ปิด" onClick=${()=>ref.current.close()}>×</button></header>
    ${activity&&html`<div hidden=${travel}>
      ${current.theme==='market'&&html`<button class="cp-warp-button" data-crystal-shop>💎 เปิดร้าน Crystal</button>`}
      <${Pattern} activity=${activity} theme=${current.theme}/>
      <button class="cp-warp-button" onClick=${service}>${action?.title||"เปิดแผงคดีในวัง"} ›</button>
      <button class="cp-warp-button" onClick=${()=>setTravel(true)}>✦ ไปประตูวาร์ป</button>
    </div>`}
    ${travel&&html`<p role="status">${busy?"กำลังเดินทาง…":error||"เลือกจุดหมายเพื่อเดินทางทันที"}</p>
      <div class="cp-portal-grid">${PORTALS.map(p=>html`<button key=${p.id} data-warp=${p.id}
        disabled=${busy||p===current} style=${{"--tint":p.color||"#167d77"}} onClick=${()=>go(p)}>
        <small>${p===current?"อยู่ที่นี่":p.detail}</small>${p.title}</button>`)}</div>
      ${activity&&html`<button class="cp-warp-button" disabled=${busy} onClick=${()=>setTravel(false)}>กลับไปทำกิจกรรม</button>`}`}
  </dialog>`;
}
