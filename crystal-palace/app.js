import {openDestination} from './ui/PalaceHub.js';
import {PORTALS} from "./config/portals.js";
import {PortalDialog} from "./ui/PortalDialog.js";
import {COURIER} from './config/lobby-stations.js';
import {openQuest} from './ui/Quest.js';
import {CaseLayer} from './ui/CaseLayer.js';
import {openCase} from './case/case-store.js';
import { createRoot } from "react-dom/client";
import { html, React } from "../map-3d/runtime.js";
import { requirePlayer, supabase } from "../flow-common.js";
import { CHARACTER_BY_ID, CHARACTER_ROSTER } from "../characters/character-roster.js";
import { readScenarioCharacterSelection } from "../characters/character-session.js";
import { SPAWN, zoneAt } from "./config/palace-layout.js";
import { ACTIVE_PALACE } from "./config/palace-variant.js";
import { EXHIBIT_BY_ID, EXHIBITS } from "./config/exhibits.js";
import { validatePalaceConfig } from "./config/validate-config.js";
import { buildCollisionWorld, isWalkable } from "./systems/collision.js";
import { fetchPalaceData } from "./data/palace-data-client.js";
import { deriveArchiveCards, deriveExhibitStates, derivePassportStamps } from "./data/palace-state.js";
import { saveVisit, takeVisit } from "./data/visit-session.js";
import { directionFromJoystick, directionFromKeys, isMovementKey, smoothDirection, stepPlayer } from "./systems/movement.js";
import { createCameraRig, focusCamera, releaseCamera, stepCameraRig } from "./systems/camera-rig.js";
import { isInteractKey, nearestExhibit } from "./systems/interaction.js";
import { PalaceScene } from "./scene/PalaceScene.js";
import { STATIONS, stationApproach } from "./config/lobby-stations.js";
import { bindQualitySettings } from "./ui/quality-settings.js";
import { StationGuide } from "./ui/StationGuide.js";
import { People } from "./ui/People.js";
import { HUD } from "./ui/HUD.js";
import { ExhibitPanel } from "./ui/ExhibitPanel.js";
import { Joystick } from "./ui/Joystick.js";
import { FallbackList } from "./ui/FallbackList.js";
import { MINIMAP_SIZE, Minimap } from "./ui/Minimap.js";
import { MAP_VIEWS, mapViewFor, minimapLayout, playerMarkerTransform } from "./systems/minimap.js";

const { useCallback, useEffect, useMemo, useRef, useState } = React;

const media = (query) => Boolean(globalThis.matchMedia?.(query)?.matches);
const WORLD = buildCollisionWorld();
// 1859: the viewer's character mode (scene/1859) moves the player and the camera; onTick only mirrors its position.
const USE_1859 = ACTIVE_PALACE === "1859";
const INTERACTIONS = USE_1859 ? [...EXHIBITS, ...STATIONS, COURIER, ...PORTALS] : EXHIBITS;
function nearby(ctrl) {
  if (USE_1859 && (!ctrl.world1859?.charMode.active || Math.abs(ctrl.player.y || 0) > 1)) return null;
  return nearestExhibit(ctrl.player, ctrl.caseTargets?.length ? [...INTERACTIONS, ...ctrl.caseTargets] : INTERACTIONS);
}
const VIEWER_KEYS = new Set(["KeyQ", "KeyE", "ShiftLeft", "ShiftRight"]);
const MAP_LAYOUTS = Object.fromEntries(Object.entries(MAP_VIEWS).map(([id, bounds]) => [id, minimapLayout(MINIMAP_SIZE.width, MINIMAP_SIZE.height, 6, bounds)]));

function webglAvailable() {
  if (new URLSearchParams(location.search).get("view") === "list") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function resolveAvatar(profile) {
  const fromSession = readScenarioCharacterSelection()?.character;
  const fromProfile = CHARACTER_BY_ID[profile?.selected_character_code];
  const character = fromSession || fromProfile || CHARACTER_ROSTER.find((item) => item.access === "FREE");
  const focusY = parseFloat(character?.portrait?.objectPosition?.split(" ")[1]) / 100;
  return {
    id: character?.id || "alexander",
    name: character?.displayName || "",
    portraitSrc: character ? character.artwork.src.replace(/^assets\//, "assets/thumbs/") : null,
    focusY: Number.isFinite(focusY) ? focusY : .39,
    accent: "#2aa9b8",
  };
}

class SceneBoundary extends React.Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { console.warn("Crystal Palace 3D scene failed; showing list view.", error); this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function createController(visit) {
  const back = visit && isWalkable(WORLD, visit.x, visit.z);
  const player = back ? { x: visit.x, z: visit.z, heading: visit.heading, moving: false } : { x: SPAWN.x, z: SPAWN.z, heading: SPAWN.facing, moving: false };
  return { player, keys: new Set(), joy: { x: 0, y: 0 }, target: null, pendingOpen: null, nearestId: null, zoneId: null, rig: createCameraRig(player) };
}

// Read-only server state: loading → ready | error. A failed load never blocks walking.
function usePalaceData(userId) {
  const [palace, setPalace] = useState({ status: "loading", data: null, error: null });
  const load = useCallback(async () => {
    setPalace((current) => ({ ...current, status: "loading" }));
    try {
      const data = await fetchPalaceData(supabase, userId);
      setPalace({ status: "ready", data, error: null });
    } catch (error) {
      console.warn("Crystal Palace: progress data unavailable", error);
      setPalace((current) => ({ status: "error", data: current.data, error }));
    }
  }, [userId]);
  useEffect(() => {
    load();
    // Coming back from a lesson via the back/forward cache: refetch instead of showing stale state.
    const onShow = (event) => { if (event.persisted) load(); };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, [load]);
  return { ...palace, retry: load };
}

function CrystalPalaceApp({ avatar:initialAvatar, userId, visit }) {
  const [avatar,setAvatar]=useState(initialAvatar);
  useEffect(()=>{
    const change=()=>setAvatar(resolveAvatar({}));
    window.addEventListener("palace-selection",change);
    return ()=>window.removeEventListener("palace-selection",change);
  },[]);
  const controller = useRef(null);
  if (!controller.current) controller.current = createController(visit);
  const [reducedMotion] = useState(() => media("(prefers-reduced-motion: reduce)"));
  const [touch] = useState(() => media("(pointer: coarse)") || "ontouchstart" in window);
  const [threeD, setThreeD] = useState(webglAvailable);
  const [fontsReady, setFontsReady] = useState(false);
  const [zone, setZone] = useState(() => zoneAt(controller.current.player.x, controller.current.player.z));
  const [walkNotice, setWalkNotice] = useState("");
  const [destination, setDestination] = useState(null);
  const [portal,setPortal]=useState(null);
  const [nearest, setNearest] = useState(null);
  const [open, setOpen] = useState(null);
  const openRef = useRef(null);
  const markerRef = useRef(null);
  const [mapView, setMapView] = useState("hall");
  const markerKey = useRef("");
  const palace = usePalaceData(userId);
  const derived = useMemo(() => palace.data ? {
    states: deriveExhibitStates(EXHIBITS, palace.data),
    archive: deriveArchiveCards(palace.data),
    passport: derivePassportStamps(palace.data),
  } : null, [palace.data]);

  useEffect(() => { document.fonts?.ready.then(() => setFontsReady(true)); }, []);

  useEffect(() => {
    if (!walkNotice) return;
    const timer = setTimeout(() => setWalkNotice(""), 4000);
    return () => clearTimeout(timer);
  }, [walkNotice]);

  const openExhibit = useCallback((item) => {
    const ctrl = controller.current;
    ctrl.keys.clear();
    ctrl.joy = { x: 0, y: 0 };
    ctrl.target = null;
    ctrl.pendingOpen = null;
    if (ctrl.world1859) ctrl.world1859.charMode.target = null;
    if (PORTALS.includes(item)) { setPortal(item); return; }
    if (item.caseAct) { openCase(item); return; }
    if (item.station) {
      if (item===COURIER) openQuest();
      else if(item.id==="character")openDestination("character-selection.html");
      else if (item.dialog) document.getElementById(item.dialog)?.showModal();
      else if(!openDestination(item.href))location.assign(item.href);
      return;
    }
    ctrl.rig = focusCamera(ctrl.rig, item, ctrl.player, media("(max-width: 760px)") ? "bottom" : "side");
    openRef.current = item;
    setOpen(item);
  }, []);

  const closeExhibit = useCallback(() => {
    const ctrl = controller.current;
    ctrl.rig = releaseCamera(ctrl.rig);
    openRef.current = null;
    setOpen(null);
  }, []);

  // Re-open the exhibit the player left from, so they land back where they were.
  useEffect(() => {
    const item = visit?.exhibitId && EXHIBIT_BY_ID[visit.exhibitId];
    if (item) openExhibit(item);
  }, [visit, openExhibit]);

  const leaveForLesson = useCallback((item, href) => {
    const { x, z, heading } = controller.current.player;
    saveVisit(window.sessionStorage, { x, z, heading, exhibitId: item.id });
    location.assign(href);
  }, []);

  const backToEntrance = useCallback(() => {
    const ctrl = controller.current;
    if (openRef.current) closeExhibit();
    Object.assign(ctrl.player, { x: SPAWN.x, z: SPAWN.z, heading: SPAWN.facing, moving: false });
    ctrl.target = null;
    ctrl.pendingOpen = null;
    ctrl.rig = createCameraRig(ctrl.player);
    ctrl.world1859?.teleport({ x: SPAWN.x, z: SPAWN.z, heading: SPAWN.facing });
  }, [closeExhibit]);

  const onTick = useCallback((dt) => {
    const ctrl = controller.current;
    if (USE_1859) {
      const char = ctrl.world1859?.charMode;
      if (char?.active) {
        Object.assign(ctrl.player, { x: char.player.x, y: char.player.y, z: char.player.z, heading: char.player.heading, moving: char.player.speed > 0 });
        ctrl.target = ctrl.world1859.goal(); // final point, past any aisle waypoint
      }
    } else if (!openRef.current && !document.querySelector("dialog[open]")) {
      const keyDir = directionFromKeys(ctrl.keys);
      const desired = keyDir.x || keyDir.z ? keyDir : directionFromJoystick(ctrl.joy.x, ctrl.joy.y);
      if (desired.x || desired.z) { ctrl.pendingOpen = null; ctrl.target = null; }
      // Ease keys / joystick (instant under reduced motion); a tap target steers on its own.
      ctrl.velocity = reducedMotion || ctrl.target ? desired : smoothDirection(ctrl.velocity || { x: 0, z: 0 }, desired, dt);
      const direction = ctrl.velocity;
      const next = stepPlayer(WORLD, ctrl.player, { direction, target: ctrl.target, dt });
      Object.assign(ctrl.player, { x: next.x, z: next.z, heading: next.heading, moving: next.moving });
      ctrl.target = next.target;
    } else {
      ctrl.player.moving = false;
    }
    if(ctrl.photoMode&&ctrl.destination){ctrl.destination=null;setDestination(null)}
    const near = nearby(ctrl);
    if ((near?.id || null) !== ctrl.nearestId) {
      ctrl.nearestId = near?.id || null;
      setNearest(near);
    }
    if (ctrl.destination) {
      const target = ctrl.target;
      const end = stationApproach(ctrl.destination);
      if (!target || Math.hypot(target.x-end.x,target.z-end.z)>.01) {
        if (!target && (ctrl.destination.gate || ctrl.destination.quarter) && Math.hypot(ctrl.player.x-end.x,ctrl.player.z-end.z)<.65) {
          ctrl.world1859?.resetCamera(ctrl.destination.yaw);
          setWalkNotice(ctrl.destination.title+" · "+ctrl.destination.detail);
        } else if (!target && near?.id !== ctrl.destination.id && !ctrl.keys.size && !ctrl.joy.x && !ctrl.joy.y && !document.querySelector("dialog[open]")) {
          setWalkNotice("เส้นทางติดขัด ลองเดินไปทางเดินกลางแล้วเลือกอีกครั้ง");
        }
        ctrl.destination = null;
        setDestination(null);
      }
    }
    const here = zoneAt(ctrl.player.x, ctrl.player.z);
    if ((here?.id || null) !== ctrl.zoneId) {
      ctrl.zoneId = here?.id || null;
      setZone(here);
    }
    if (ctrl.pendingOpen && !ctrl.target && near?.id === ctrl.pendingOpen) openExhibit(near);
    else if (ctrl.pendingOpen && !ctrl.target) ctrl.pendingOpen = null;
    if (!USE_1859) ctrl.rig = stepCameraRig(ctrl.rig, { player: ctrl.player, dt, reducedMotion });
    const marker = markerRef.current;
    if (marker) {
      const view = mapViewFor(ctrl.player);
      if (view !== ctrl.mapView) { ctrl.mapView = view; setMapView(view); } // the hall map, or the whole building once outside it
      const transform = playerMarkerTransform(MAP_LAYOUTS[view], ctrl.player);
      if (transform !== markerKey.current) { marker.setAttribute("transform", transform); markerKey.current = transform; }
    }
  }, [openExhibit, reducedMotion]);

  useEffect(() => {
    const ctrl = controller.current;
    const typing = (target) => target instanceof Element && target.closest("input, textarea, select");
    const onControl = (target) => target instanceof Element && target.closest("button, a");
    const down = (event) => {
      if (document.querySelector("dialog[open]")||document.body.classList.contains("taking-photo")) return;
      if (event.key === "Escape" && openRef.current) { closeExhibit(); return; }
      if (openRef.current || typing(event.target) || document.querySelector('.dc-panel')?.hidden===false) {ctrl.keys.clear();ctrl.joy={x:0,y:0};return;}
      if (isInteractKey(event.code) && !(event.code === "Enter" && onControl(event.target))) {
        const near = nearby(ctrl);
        if (near && !ctrl.keys.has(event.code)) {
          event.preventDefault();
          if (!event.repeat) openExhibit(near);
          return;
        }
      }
      if (isMovementKey(event.code) || (USE_1859 && VIEWER_KEYS.has(event.code))) {
        event.preventDefault();
        ctrl.keys.add(event.code);
        ctrl.target = null;
      }
    };
    const up = (event) => ctrl.keys.delete(event.code);
    const clear = () => { ctrl.keys.clear(); ctrl.joy = { x: 0, y: 0 }; };
    const pauseForMenu = event => {
      if (!event.target.closest?.("dialog")) return;
      clear();
      ctrl.velocity = { x: 0, z: 0 };
      ctrl.target = ctrl.pendingOpen = null;
      if (ctrl.world1859) ctrl.world1859.charMode.target = null;
    };
    const resetCamera = () => ctrl.world1859?.resetCamera();
    window.addEventListener("palace-centre-camera",resetCamera);
    document.addEventListener("focusin", pauseForMenu);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => { window.removeEventListener("palace-centre-camera",resetCamera); document.removeEventListener("focusin", pauseForMenu); window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", clear); };
  }, [openExhibit, closeExhibit]);

  const onFloorClick = useCallback((event) => {
    if (event.delta > 8 || openRef.current) return;
    controller.current.target = { x: event.point.x, z: event.point.z };
    controller.current.pendingOpen = null;
  }, []);

  const warpTo = async item => {
    const ctrl=controller.current;
    if(!ctrl.world1859?.charMode.active || Math.abs(ctrl.player.y||0)>1)return false;
    ctrl.keys.clear();
    ctrl.joy={x:0,y:0};
    ctrl.target=ctrl.pendingOpen=ctrl.destination=null;
    ctrl.world1859.charMode.target=null;
    setDestination(null);
    if(!await ctrl.warp?.(item.id))return false;
    ctrl.world1859.resetCamera(item.yaw);
    setWalkNotice("ถึง"+item.title+" แล้ว");
    return true;
  };

  const walkToStation = useCallback(item => {
    const ctrl = controller.current;
    if (openRef.current) return;
    if (!ctrl.world1859?.charMode.active) {
      setWalkNotice("กำลังเตรียมตัวละคร กรุณาเลือกอีกครั้งเมื่อโหลดเสร็จ");
      return;
    }
    if (Math.abs(ctrl.player.y || 0) > 1) {
      setWalkNotice("กรุณากลับมาที่ชั้นล่างก่อนเริ่มนำทาง");
      return;
    }
    setWalkNotice("");
    ctrl.pendingOpen = null;
    if((item.gate || item.quarter) && Math.hypot(ctrl.player.x-item.x,ctrl.player.z-item.z)<.65){
      ctrl.world1859.resetCamera(item.yaw);
      setWalkNotice(item.title+" · "+item.detail);
      return;
    }
    ctrl.destination = item;
    setDestination(item);
    ctrl.world1859.walkTo(stationApproach(item));
  }, []);

  const onStandClick = useCallback((item) => {
    if (controller.current.photoMode || openRef.current || !item) return;
    const ctrl = controller.current;
    if (PORTALS.includes(item)) { setPortal(item); return; }
    if (item.caseAct) {
      if (nearby(ctrl)?.id === item.id) { openExhibit(item); return; }
      ctrl.target = { x: item.x, z: item.z };
      ctrl.world1859?.walkTo(ctrl.target);
      ctrl.pendingOpen = item.id;
      return;
    }
    if (item.station) {
      if (item===COURIER || nearby(ctrl)?.id === item.id) openExhibit(item);
      else walkToStation(item);
      return;
    }
    if (ctrl.nearestId === item.id) { openExhibit(item); return; }
    const dx = ctrl.player.x - item.x;
    const dz = ctrl.player.z - item.z;
    const length = Math.hypot(dx, dz) || 1;
    ctrl.target = { x: item.x + (dx / length) * 1.7, z: item.z + (dz / length) * 1.7 };
    ctrl.world1859?.walkTo(ctrl.target);
    ctrl.pendingOpen = item.id;
  }, [openExhibit, walkToStation]);

  const walkToMapPoint = useCallback((point) => {
    if (openRef.current) return;
    controller.current.target = point;
    controller.current.world1859?.walkTo(point);
    controller.current.pendingOpen = null;
  }, []);

  const isPaused = useCallback(() => Boolean(openRef.current || document.querySelector("dialog[open]")), []);

  const explore = useCallback(() => { if (nearest) openExhibit(nearest); }, [nearest, openExhibit]);

  const panelProps = {
    palace,
    lessonState: open && derived ? derived.states[open.id] || null : null,
    archive: derived?.archive || null,
    passport: derived?.passport || null,
    onLeave: leaveForLesson,
  };

  if (!threeD) {
    return html`<main class="cp-shell cp-shell-list">
      <header class="cp-hud cp-hud-static"><div class="cp-hud-title"><span class="cp-hud-icon" aria-hidden="true">🏛️</span><span><b>Crystal Palace</b><small>AI DISTRICT · LOBBY</small></span></div>
        <nav class="cp-hud-actions"><button type="button" class="cp-btn cp-btn-gold" data-palace-menu="">☰ เมนูวัง</button></nav></header>
      <${FallbackList} exhibits=${EXHIBITS} states=${derived?.states} reason="เลือกชมนิทรรศการจากรายการ หรือใช้เมนูวังเพื่อเข้าเกมและกิจกรรมอื่น" onOpen=${(item) => setOpen(item)} />
      <${ExhibitPanel} exhibit=${open} onClose=${() => setOpen(null)} ...${panelProps} />
    </main>`;
  }

  return html`<main class="cp-shell">
    <div class="cp-canvas" aria-label="ฉาก 3D ของ Crystal Palace" role="img">
      <${SceneBoundary} onFail=${() => setThreeD(false)}>
        <${PalaceScene} controller=${controller} exhibits=${EXHIBITS} exhibitStates=${derived?.states} archive=${derived?.archive} avatar=${avatar} fontsReady=${fontsReady} reducedMotion=${reducedMotion} isPaused=${isPaused}
          onTick=${onTick} onFloorClick=${onFloorClick} onStandClick=${onStandClick} onContextLost=${() => setThreeD(false)} />
      </${SceneBoundary}>
    </div>
    ${USE_1859 && !open && html`<${StationGuide} onWalk=${walkToStation} onExhibit=${onStandClick} onPortal=${()=>setPortal("guide")}/>`}
    ${portal && html`<${PortalDialog} current=${portal} onWarp=${warpTo} onClose=${()=>setPortal(null)} onAction=${openExhibit}/>`}
    ${walkNotice && html`<p class="cp-walk-notice" role="status">${walkNotice}</p>`}
    <${HUD} zone=${zone} destination=${destination} nearest=${nearest} panelOpen=${Boolean(open)} onExplore=${explore} onBackToEntrance=${backToEntrance} showTouchHint=${touch} palace=${palace} passport=${derived?.passport} />
    <${People}/>
    ${USE_1859 && html`<${CaseLayer} controller=${controller} onGuide=${walkToMapPoint} panelOpen=${Boolean(open)} />`}
    <${Minimap} exhibits=${EXHIBITS} states=${derived?.states} markerRef=${markerRef} view=${mapView} onPick=${walkToMapPoint} />
    ${touch && !open && html`<${Joystick} controller=${controller} />`}
    <${ExhibitPanel} exhibit=${open} onClose=${closeExhibit} ...${panelProps} />
  </main>`;
}

async function boot() {
  const root = createRoot(document.querySelector("#palace-root"));
  const problems = validatePalaceConfig();
  if (problems.length) console.warn("Crystal Palace config problems:", problems);
  let profile = null;
  let user = null;
  try {
    ({ user, profile } = await requirePlayer());
  } catch (error) {
    if (error?.message === "AUTH_REQUIRED" || error?.message === "TUTORIAL_REQUIRED") return;
    document.querySelector("#palace-loading")?.remove();
    root.render(html`<main class="cp-shell cp-shell-list"><section class="cp-fallback"><h1>Crystal Palace</h1><p class="cp-fallback-note">โหลดข้อมูลผู้เล่นไม่สำเร็จ ลองรีเฟรชอีกครั้ง</p><button type="button" class="cp-btn cp-btn-gold" data-palace-menu="">เปิดเมนูวัง</button></section></main>`);
    return;
  }
  document.querySelector("#palace-loading")?.remove();
  void import("./ui/Lobby.js").then(({ mountLobby }) => mountLobby({ user, profile }))
    .catch(error => console.error("Lobby HUD", error));
  bindQualitySettings();
  const visit = takeVisit(window.sessionStorage);
  root.render(html`<${CrystalPalaceApp} avatar=${resolveAvatar(profile)} userId=${user.id} visit=${visit} />`);
}

boot();
