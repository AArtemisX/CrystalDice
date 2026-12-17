import { useRef, useState, useEffect } from "react";
import { html } from "../../map-3d/runtime.js";

// Thumb joystick for touch screens. Writes a unit vector (screen space) into controller.joy.
export function Joystick({ controller }) {
  const base = useRef();
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const pointer = useRef(null);
  const update = (event) => {
    const rect = base.current.getBoundingClientRect();
    const radius = Math.max(1, (rect.width - base.current.firstElementChild.offsetWidth) / 2 - 3);
    let dx = event.clientX - (rect.left + rect.width / 2);
    let dy = event.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(dx, dy);
    if (length > radius) { dx = (dx / length) * radius; dy = (dy / length) * radius; }
    setKnob({ x: dx, y: dy });
    controller.current.joy = { x: dx / radius, y: dy / radius };
    controller.current.target = null;
  };
  const release = (event) => {
    if (event?.pointerId!=null && pointer.current!==event.pointerId) return;
    pointer.current = null;
    setKnob({ x: 0, y: 0 });
    controller.current.joy = { x: 0, y: 0 };
  };
  useEffect(()=>{
    const stop=()=>release();
    window.addEventListener("blur",stop);
    document.addEventListener("visibilitychange",stop);
    return ()=>{window.removeEventListener("blur",stop);document.removeEventListener("visibilitychange",stop);controller.current.joy={x:0,y:0};};
  },[controller]);
  return html`<div ref=${base} class="cp-joystick" aria-hidden="true"
    onPointerDown=${(event) => { if(pointer.current!==null)return; pointer.current = event.pointerId; event.currentTarget.setPointerCapture(event.pointerId); update(event); }}
    onPointerMove=${(event) => { if (pointer.current === event.pointerId) update(event); }}
    onPointerUp=${release} onPointerCancel=${release} onLostPointerCapture=${release}>
    <span class="cp-joystick-knob" style=${{ transform: `translate(${knob.x}px, ${knob.y}px)` }}></span>
  </div>`;
}
