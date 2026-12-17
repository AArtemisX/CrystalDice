import {Courier} from './Courier.js';
import {SocialVisitors} from './SocialVisitors.js';
import {CaseScene} from './CaseScene.js';
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { html } from "../../map-3d/runtime.js";
import { CUTAWAY, PalaceGround, PalaceStructure } from "./PalaceStructure.js";
import { TranseptVault } from "./TranseptVault.js";
import { AtriumLandmarks, ParkTrees } from "./AtriumLandmarks.js";
import { ExhibitStands } from "./ExhibitStand.js";
import { StationMarkers } from "./StationMarkers.js";
import { ZoneSign } from "./ZoneSign.js";
import { PlayerAvatar } from "./PlayerAvatar.js";
import { CardGallery } from "./CardGallery.js";
import { LightShafts, SoftEnvironment } from "./Atmosphere.js";
import { Signposts } from "./Signpost.js";
import { ZONES } from "../config/palace-layout.js";
import { palaceVariant } from "../config/palace-variant.js";
import { PRESETS, resolveQuality } from "../config/graphics-quality.js";
import { Palace1859Viewer } from "./1859/Palace1859Viewer.js";

// Read once per page load so the model is not reloaded on re-render.
const VARIANT = palaceVariant(typeof location === "undefined" ? "" : location.search);

function reloadAsClassic() {
  const url = new URL(location.href);
  url.searchParams.set("palace", "classic");
  url.searchParams.delete("palaceLod");
  location.replace(url.href);
}

// Keep the full walkable interior on mobile. Limit fill rate instead.
const compact = globalThis.matchMedia?.("(pointer: coarse), (max-width: 760px)").matches;
const dpr = compact ? 1 : [1, 1.5];
// 1859: graphics quality chosen in the settings dialog (config/graphics-quality.js), read once per page load;
// the viewer applies later changes live. ?palaceLod=2 still forces the light model.
const QUALITY = resolveQuality();
const PRESET = PRESETS[QUALITY];
const LODS_1859 = VARIANT.lods.length === 1 ? VARIANT.lods : PRESET.lods;
const SKY = "#bfe9f7";
const CUT_MARGIN = 1.8;

// Per-frame driver: advances movement / interaction / camera in the controller and copies the
// camera pose onto the three.js camera. Also keeps the single shadow light centred on the player.
function FrameLoop({ controller, onTick }) {
  const { camera } = useThree();
  const light = useRef();
  useFrame((_, delta) => {
    const ctrl = controller.current;
    onTick(Math.min(delta, .1));
    const { position, target } = ctrl.rig.pose;
    // Portrait phones get a wider lens so the halls don't feel cramped.
    const fov = camera.aspect < .75 ? 64 : camera.aspect < 1 ? 56 : 46;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.position.set(position.x, position.y, position.z);
    camera.lookAt(target.x, target.y, target.z);
    // Diorama cutaway: clip structure nearer to the camera than (look-at point − margin), measured
    // along the view direction, so columns and roofs never cover the avatar or a focused exhibit.
    let nx = target.x - position.x;
    let ny = target.y - position.y;
    let nz = target.z - position.z;
    const length = Math.hypot(nx, ny, nz) || 1;
    nx /= length; ny /= length; nz /= length;
    const plane = CUTAWAY[0];
    plane.normal.set(nx, ny, nz);
    plane.constant = -(nx * target.x + ny * target.y + nz * target.z) + CUT_MARGIN;
    const sun = light.current;
    if (sun) {
      sun.position.set(ctrl.player.x + 14, 26, ctrl.player.z + 10);
      sun.target.position.set(ctrl.player.x, 0, ctrl.player.z);
      sun.target.updateMatrixWorld();
    }
  });
  return html`<directionalLight ref=${light} intensity=${2.15} color="#ffe2b5" castShadow
    shadow-mapSize-width=${1024} shadow-mapSize-height=${1024} shadow-bias=${-.0006} shadow-radius=${3}
    shadow-camera-near=${1} shadow-camera-far=${70} shadow-camera-left=${-20} shadow-camera-right=${20} shadow-camera-top=${20} shadow-camera-bottom=${-20} />`;
}

function TargetMarker({ controller }) {
  const ref = useRef();
  useFrame(() => {
    const target = controller.current.target;
    if (!ref.current) return;
    ref.current.visible = Boolean(target);
    if (target) ref.current.position.set(target.x, .05, target.z);
  });
  return html`<mesh ref=${ref} rotation-x=${-Math.PI / 2} visible=${false} raycast=${() => null}>
    <ringGeometry args=${[.22, .36, 24]} />
    <meshBasicMaterial color="#2aa9b8" transparent opacity=${.85} depthWrite=${false} />
  </mesh>`;
}

// Stop the render loop while the hub covers the canvas. The visitor feed uses its own timer.
function HubRenderGuard(){
  const setFrameloop=useThree(s=>s.setFrameloop);
  const invalidate=useThree(s=>s.invalidate);
  useEffect(()=>{
    const hub=document.getElementById('palace-hub');
    if(!hub)return;
    let paused=false;
    const sync=()=>{
      if(paused===hub.open)return;
      paused=hub.open;
      setFrameloop(paused?'never':'always');
      if(!paused)invalidate();
    };
    const observer=new MutationObserver(sync);
    observer.observe(hub,{attributes:true,attributeFilter:['open']});
    sync();
    return ()=>{observer.disconnect();if(paused)setFrameloop('always')};
  },[setFrameloop,invalidate]);
  return null;
}

export function PalaceScene({ controller, exhibits, exhibitStates, archive, avatar, fontsReady, reducedMotion, isPaused, onTick, onFloorClick, onStandClick, onContextLost }) {
  const glRef = useRef();
  useEffect(() => {
    const canvas = glRef.current?.domElement;
    if (!canvas) return undefined;
    const lost = (event) => { event.preventDefault(); onContextLost?.(); };
    canvas.addEventListener("webglcontextlost", lost);
    return () => canvas.removeEventListener("webglcontextlost", lost);
  });
  const pose = controller.current.rig.pose.position;
  // 1859 model is the default (?palace=classic opts out). Walk layout, exhibits and server room follow
  // the URL at load, so if the model cannot load at all the page reloads as the classic palace.
  const use1859 = VARIANT.id === "1859";
  if (use1859) {
    // 1859: the test web's world and character mode (scene/1859/Palace1859Viewer.js) with the game's exhibits,
    // zone signs, card gallery and online visitors on top. Lights, sky, camera and avatar all come from the viewer.
    return html`<${Canvas} shadows dpr=${PRESET.dpr} gl=${{ antialias: PRESET.antialias, powerPreference: "high-performance" }}
      camera=${{ position: [pose.x, pose.y, pose.z], fov: 50, near: .2, far: 4000 }}
      onCreated=${(state) => { state.gl.localClippingEnabled = true; glRef.current = state.gl; }}>
      <${HubRenderGuard}/>
      <${Palace1859Viewer} controller=${controller} lods=${LODS_1859} quality=${QUALITY} forcedLod=${VARIANT.lods.length === 1} characterId=${avatar.id} isPaused=${isPaused} onTick=${onTick} onError=${reloadAsClassic} />
      <${Courier} controller=${controller} reducedMotion=${reducedMotion} onPick=${onStandClick}/>
      <${CaseScene} controller=${controller} reducedMotion=${reducedMotion} onPick=${onStandClick}/>
      <${StationMarkers} controller=${controller} fontsReady=${fontsReady} reducedMotion=${reducedMotion} pavilions onPick=${onStandClick}/>
      <${ExhibitStands} exhibits=${exhibits} controller=${controller} reducedMotion=${reducedMotion} onStandClick=${onStandClick} exhibitStates=${exhibitStates} />
      <${CardGallery} archive=${archive} />
      ${ZONES.map((zone) => html`<${ZoneSign} key=${zone.id} zone=${zone} fontsReady=${fontsReady} controller=${controller} />`)}
      <${SocialVisitors} controller=${controller} characterId=${avatar.id} reducedMotion=${reducedMotion}/>
    </${Canvas}>`;
  }
  return html`<${Canvas} shadows dpr=${dpr} gl=${{ antialias: !compact, powerPreference: "high-performance" }}
    camera=${{ position: [pose.x, pose.y, pose.z], fov: 46, near: .1, far: 260 }}
    onCreated=${(state) => { state.gl.localClippingEnabled = true; glRef.current = state.gl; }}>
    <color attach="background" args=${[SKY]} />
    <fog attach="fog" args=${[SKY, 70, 170]} />
    <${SoftEnvironment} intensity=${.32} />
    <hemisphereLight args=${["#fff3dd", "#a9d88a", .55]} />
    <ambientLight intensity=${.12} color="#ffe9c7" />
    <${FrameLoop} controller=${controller} onTick=${onTick} />
    <${PalaceGround} onFloorClick=${onFloorClick} />
    <${PalaceStructure} />
    <${TranseptVault} />
    <${LightShafts} reducedMotion=${reducedMotion} />
    <${ParkTrees} reducedMotion=${reducedMotion} />
    <${AtriumLandmarks} reducedMotion=${reducedMotion} />
    <${ExhibitStands} exhibits=${exhibits} controller=${controller} reducedMotion=${reducedMotion} onStandClick=${onStandClick} exhibitStates=${exhibitStates} />
    <${CardGallery} archive=${archive} />
    <${Signposts} fontsReady=${fontsReady} />
    ${ZONES.map((zone) => html`<${ZoneSign} key=${zone.id} zone=${zone} fontsReady=${fontsReady} controller=${controller} />`)}
    <${SocialVisitors} controller=${controller} characterId=${avatar.id} reducedMotion=${reducedMotion}/>
    <${HubRenderGuard}/>
    <${PlayerAvatar} controller=${controller} portraitSrc=${avatar.portraitSrc} focusY=${avatar.focusY} accent=${avatar.accent} reducedMotion=${reducedMotion} />
    <${TargetMarker} controller=${controller} />
  </${Canvas}>`;
}
