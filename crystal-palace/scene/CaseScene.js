// 3D side of the palace case: the darkened Ethics Gallery, the blind camera on its entrance column,
// glowing clues, the case board, photo spots, the entrance camera and a light pillar over the objective.
import { html, React } from "../../map-3d/runtime.js";
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { BOARD, CAMERA, CLUE_SPOTS, DARK_ZONE, GATE_CAMERA, PHOTO_SPOTS, darkness } from "../config/case-spots.js";
import { caseTargets, lightsOut, objective } from "../case/case-targets.js";
import { useCase } from "../case/case-store.js";

const { useMemo, useRef } = React;
const RED = "#ff4d6a", GREEN = "#43e08a", GLOW = "#7ff6ff", GOLD = "#ffc64a";
const PHOTO_COLORS = ["", "#7a8cff", "#4fc3ff", "#cfd8e3"];
const stop = (fn) => (e) => { e.stopPropagation(); if (!(e.delta > 6)) fn(); };

function DarkVolume({ controller }) {
  const ref = useRef();
  const size = [DARK_ZONE.xMax - DARK_ZONE.xMin, 16, DARK_ZONE.zMax - DARK_ZONE.zMin];
  useFrame(() => {
    // Seen from the atrium the gallery reads as dark; inside it the HUD's flashlight overlay takes over.
    const p = controller.current.player;
    if (ref.current) ref.current.visible = darkness(p.x, p.z) < .35;
  });
  return html`<mesh ref=${ref} position=${[(DARK_ZONE.xMin + DARK_ZONE.xMax) / 2, size[1] / 2 - .05, (DARK_ZONE.zMin + DARK_ZONE.zMax) / 2]} raycast=${() => null} renderOrder=${2}>
    <boxGeometry args=${size} />
    <meshBasicMaterial color="#070c26" transparent opacity=${.62} depthWrite=${false} side=${THREE.FrontSide} />
  </mesh>`;
}

// A wall camera on a column: body, lens, blinking status light and a faint view cone.
function WallCamera({ mount, facing, broken, reducedMotion, onPick, label, pole = false }) {
  const light = useRef(), cone = useRef();
  useFrame(({ clock }) => {
    const on = reducedMotion || !broken || Math.sin(clock.elapsedTime * 6) > -.2;
    if (light.current) light.current.visible = on;
    if (cone.current) cone.current.material.opacity = broken ? .1 + .05 * Math.sin(clock.elapsedTime * 3) : .07;
  });
  const color = broken ? RED : GREEN;
  return html`<group position=${[mount.x, mount.y, mount.z]} rotation-y=${facing} onClick=${stop(onPick)}>
    ${pole && html`<mesh position=${[0, -mount.y / 2 - .15, 0]}><cylinderGeometry args=${[.07, .1, mount.y - .3, 10]} /><meshStandardMaterial color="#5b6a78" /></mesh>`}
    <mesh position=${[0, 0, .25]}><boxGeometry args=${[.42, .34, .62]} /><meshStandardMaterial color="#e9eef5" roughness=${.5} /></mesh>
    <mesh position=${[0, 0, .6]} rotation-x=${Math.PI / 2}><cylinderGeometry args=${[.13, .15, .16, 20]} /><meshStandardMaterial color="#1b2a3a" /></mesh>
    <mesh position=${[0, 0, .69]} rotation-x=${Math.PI / 2}><circleGeometry args=${[.1, 20]} /><meshBasicMaterial color=${color} toneMapped=${false} /></mesh>
    <mesh ref=${light} position=${[.14, .2, .32]}><sphereGeometry args=${[.05, 10, 8]} /><meshBasicMaterial color=${color} toneMapped=${false} /></mesh>
    <mesh position=${[0, -.3, 0]}><boxGeometry args=${[.08, .3, .08]} /><meshStandardMaterial color="#6a7a8a" /></mesh>
    <mesh ref=${cone} position=${[0, -.75, 2.3]} rotation-x=${-Math.PI / 2 + .38} raycast=${() => null}>
      <coneGeometry args=${[1.3, 3.6, 24, 1, true]} />
      <meshBasicMaterial color=${color} transparent opacity=${.18} depthWrite=${false} side=${THREE.DoubleSide} toneMapped=${false} />
    </mesh>
    ${label && html`<${Html} center position=${[0, .75, .2]} zIndexRange=${[4, 2]}><span className=${"cp-case-tag" + (broken ? " is-alert" : " is-ok")}>${label}</span></${Html}>`}
  </group>`;
}

function Clue({ spot, reducedMotion, onPick }) {
  const gem = useRef();
  useFrame(({ clock }) => {
    if (!gem.current) return;
    const t = reducedMotion ? 0 : clock.elapsedTime;
    gem.current.position.y = 1.05 + Math.sin(t * 2.2 + spot.x) * .12;
    gem.current.rotation.y = t * 1.4;
  });
  return html`<group position=${[spot.x, 0, spot.z]} onClick=${stop(onPick)}>
    <mesh rotation-x=${-Math.PI / 2} position-y=${.04}><ringGeometry args=${[.42, .55, 32]} /><meshBasicMaterial color=${GLOW} transparent opacity=${.75} toneMapped=${false} /></mesh>
    <mesh ref=${gem}><octahedronGeometry args=${[.26]} /><meshBasicMaterial color=${GLOW} toneMapped=${false} /></mesh>
    <mesh position-y=${1.05} raycast=${() => null}><sphereGeometry args=${[.62, 16, 12]} /><meshBasicMaterial color=${GLOW} transparent opacity=${.16} depthWrite=${false} toneMapped=${false} blending=${THREE.AdditiveBlending} /></mesh>
  </group>`;
}

function CaseBoard({ active, onPick }) {
  const strings = [[-.55, .35, .45, -.1], [.45, -.1, -.2, -.4], [-.55, .35, -.2, -.4]];
  return html`<group position=${[BOARD.x, 0, BOARD.z]} rotation-y=${Math.PI / 2} onClick=${stop(onPick)}>
    ${[-.75, .75].map((x) => html`<mesh key=${x} position=${[x, .9, 0]}><boxGeometry args=${[.09, 1.8, .09]} /><meshStandardMaterial color="#8a5a32" /></mesh>`)}
    <mesh position=${[0, 1.45, 0]}><boxGeometry args=${[1.8, 1.15, .08]} /><meshStandardMaterial color="#c8925a" roughness=${.9} /></mesh>
    <mesh position=${[0, 1.45, .045]}><boxGeometry args=${[1.66, 1.01, .02]} /><meshStandardMaterial color="#d9a86e" roughness=${1} /></mesh>
    ${[[-.55, .35], [.45, -.1], [-.2, -.4], [.5, .32]].map(([x, y], i) => html`<group key=${i} position=${[x, 1.45 + y, .07]}>
      <mesh><boxGeometry args=${[.34, .26, .01]} /><meshStandardMaterial color=${i === 3 ? "#fff3a8" : "#ffffff"} /></mesh>
      <mesh position=${[0, .1, .02]}><sphereGeometry args=${[.03, 8, 6]} /><meshBasicMaterial color=${RED} /></mesh>
    </group>`)}
    ${strings.map(([x1, y1, x2, y2], i) => {
      const len = Math.hypot(x2 - x1, y2 - y1);
      return html`<mesh key=${"s" + i} position=${[(x1 + x2) / 2, 1.45 + (y1 + y2) / 2 + .1, .09]} rotation-z=${Math.atan2(y2 - y1, x2 - x1)}>
        <boxGeometry args=${[len, .015, .005]} /><meshBasicMaterial color=${RED} /></mesh>`;
    })}
    <${Html} center position=${[0, 2.35, 0]} zIndexRange=${[4, 2]}><span className=${"cp-case-tag" + (active ? " is-goal" : "")}>📌 กระดานคดี</span></${Html}>
  </group>`;
}

function PhotoSpot({ spot, done, onPick }) {
  const color = PHOTO_COLORS[spot.group];
  return html`<group position=${[spot.x, 0, spot.z]} onClick=${stop(onPick)}>
    <mesh rotation-x=${-Math.PI / 2} position-y=${.04}><ringGeometry args=${[.5, .66, 32]} /><meshBasicMaterial color=${done ? GREEN : color} toneMapped=${false} /></mesh>
    ${[0, 2.1, 4.2].map((a) => html`<mesh key=${a} position=${[Math.sin(a) * .18, .55, Math.cos(a) * .18]} rotation=${[Math.cos(a) * .2, 0, -Math.sin(a) * .2]}>
      <cylinderGeometry args=${[.025, .025, 1.1, 6]} /><meshStandardMaterial color="#384656" /></mesh>`)}
    <mesh position=${[0, 1.15, 0]}><boxGeometry args=${[.36, .24, .2]} /><meshStandardMaterial color="#26313c" /></mesh>
    <mesh position=${[0, 1.15, .14]} rotation-x=${Math.PI / 2}><cylinderGeometry args=${[.08, .09, .1, 16]} /><meshBasicMaterial color=${color} toneMapped=${false} /></mesh>
    <${Html} center position=${[0, 1.75, 0]} zIndexRange=${[4, 2]}><span className=${"cp-case-tag" + (done ? " is-ok" : "")}>${done ? "✓ " : "📷 "}${["", "มุมมืด", "ม่านน้ำพุ", "สวนหมอก"][spot.group]}</span></${Html}>
  </group>`;
}

// Tall light pillar over the current objective, visible from the far end of the hall.
function Beacon({ target, reducedMotion }) {
  const ref = useRef();
  useFrame(({ clock }) => {
    if (ref.current) ref.current.material.opacity = reducedMotion ? .22 : .16 + .08 * Math.sin(clock.elapsedTime * 2.4);
  });
  if (!target) return null;
  return html`<mesh ref=${ref} position=${[target.x, 9, target.z]} raycast=${() => null}>
    <cylinderGeometry args=${[.45, .45, 18, 20, 1, true]} />
    <meshBasicMaterial color=${GOLD} transparent opacity=${.2} depthWrite=${false} side=${THREE.DoubleSide} toneMapped=${false} blending=${THREE.AdditiveBlending} />
  </mesh>`;
}

export function CaseScene({ controller, reducedMotion, onPick }) {
  const { progress } = useCase();
  const c = progress?.case || null;
  const targets = useMemo(() => caseTargets(c), [c]);
  const byAct = (act, extra = () => true) => targets.find((t) => t.caseAct === act && extra(t));
  if (!c) return null;
  const goal = objective(c);
  const pick = (target) => () => target && onPick(target);
  const dark = lightsOut(c);
  return html`<group>
    ${dark && html`<${DarkVolume} controller=${controller} />`}
    <${WallCamera} mount=${CAMERA.mount} facing=${-Math.PI / 2} broken=${dark} reducedMotion=${reducedMotion}
      label=${c.phase === 0 ? "⚠ จำใครไม่ได้" : c.phase === 3 ? "🧠 ฝึกใหม่ที่นี่" : !dark ? "✓ จำได้แล้ว" : ""}
      onPick=${pick(byAct("camera"))} />
    ${c.phase === 1 && c.clues.map((clue, i) => clue.resolved ? null : html`<${Clue} key=${i} spot=${CLUE_SPOTS[clue.spot]} reducedMotion=${reducedMotion} onPick=${pick(byAct("clue", (t) => t.clue === i))} />`)}
    <${CaseBoard} active=${c.phase === 2} onPick=${pick(byAct("board"))} />
    ${c.phase === 3 && PHOTO_SPOTS.map((spot) => html`<${PhotoSpot} key=${spot.group} spot=${spot} done=${Boolean(c.data?.adds[spot.group])} onPick=${pick(byAct("photo", (t) => t.group === spot.group))} />`)}
    ${c.phase === 4 && html`<${WallCamera} mount=${GATE_CAMERA.mount} facing=${0} pole broken=${true} reducedMotion=${reducedMotion} label="⚠ กล้องประตูใหญ่" onPick=${pick(byAct("gate"))} />`}
    <${Beacon} target=${goal?.target} reducedMotion=${reducedMotion} />
  </group>`;
}
