import {CAMERA, GAIT_LIMIT, RUN_GAIN, strideSpeed, stickInput} from "../../systems/travel.mjs";
// Copied 2026-12-08 from Ai-District/prototypes/crystal-palace-1859-viewer/character-mode.js (the test web) so the game
// uses the viewer collision and camera model. Game changes, marked "game:": spawn and pause come
// from the controller. Phase 10 scales the gait, joystick and camera separately.
//
// Character mode for the Crystal Palace 1859 viewer: a sprite character from the nine-character pipeline walks the
// central zone (Z05) with a follow camera and the game's "diorama cutaway" (structure between camera and character
// is clipped away).
//
// Assets, registry, atlas loading/caching and direction choice come from the shared runtime, untouched:
//   prototypes/sprite-characters/runtime/sprite-character.js
// That runtime's <SpriteCharacter> is a React Three Fiber component and this viewer is plain three.js, so
// SpriteAvatar below repeats its per-frame card logic (same constants, same maths) without React.
// If the game scene (R3F) gets this mode, use <SpriteCharacter> itself instead of this class.
import * as THREE from "three";
import { SPRITE_CHARACTERS, SPRITE_DIRECTIONS, directionFor, loadSet, loadSpriteRegistry, sharedAtlasCache } from "/prototypes/sprite-characters/runtime/sprite-character.js";

const SECTOR = Math.PI / 4;
const HOLD_SECONDS = .12;
const MAX_ELEVATION_STRETCH = 1.8;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// The whole building from manifest.json (bay_limits_x_m of Z01 and Z09): all nine zones are open to walk
// (palace plan item 4). The glazed end walls and shut doors stop the character before this.
export const PLAY_ZONE = Object.freeze({ id: "Z01-Z09", xMin: -245.06, xMax: 245.06 });
const SPAWN = Object.freeze({ x: 0, z: 10, heading: Math.PI });
const STEP_UP = .6;
const BODY = .35;
const STALL_TIME = .6;      // click-to-move: give up after this long without getting 5 cm closer
// follow camera: the orbit goes down to LOW_PITCH; dragging further keeps the camera there and tilts the view up
const PITCH_MIN = -.9;
const PITCH_MAX = 1.35;
const LOW_PITCH = .12;
const TILT_GAIN = 1.4;      // view tilt (rad) per radian of pitch below LOW_PITCH
const CUTAWAY_OFF_TILT = .5; // above this tilt the cutaway is off, or it would cut away the roof over the camera

export async function playableCharacters() {
  await loadSpriteRegistry();
  return Object.entries(SPRITE_CHARACTERS)
    .filter(([, c]) => (c.status === "reference" || c.status === "ready") && c.kind !== "fixture" && c.manifestV2)
    .map(([id, c]) => ({ id, name: c.displayName || id, height: c.height }));
}

// ---------------------------------------------------------------- sprite card (vanilla port of SpriteCharacterInner)
export class SpriteAvatar {
  constructor(characterId, { tier = "sd", cache = sharedAtlasCache } = {}) {
    this.id = characterId;
    this.config = SPRITE_CHARACTERS[characterId];
    this.cache = cache;
    this.s = { set: null, dir: null, holdT: 1, clip: null, frame: 0, acc: 0, ready: false, uvOffset: new THREE.Vector2(), uvRepeat: new THREE.Vector2(1, 1) };
    this.info = {};
    this.material = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: .35, depthWrite: true, side: THREE.DoubleSide, toneMapped: false });
    this.depthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: .5 });
    this.geometry = new THREE.PlaneGeometry(1, 1).translate(.5, .5, 0);
    this.group = new THREE.Group();
    this.group.name = `sprite:${characterId}`;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(.42, 24), new THREE.MeshBasicMaterial({ color: "#24412c", transparent: true, opacity: .24, depthWrite: false }));
    this.disc = disc;
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = .02;
    disc.renderOrder = -1;
    disc.raycast = () => null;
    this.pivot = new THREE.Group();
    this.card = new THREE.Mesh(this.geometry, this.material);
    this.card.customDepthMaterial = this.depthMaterial;
    this.card.castShadow = true;
    this.card.visible = false;
    this.card.raycast = () => null;
    const apply = () => { const t = this.material.map; if (t) { t.offset.copy(this.s.uvOffset); t.repeat.copy(this.s.uvRepeat); } };
    this.card.onBeforeRender = apply;
    this.card.onBeforeShadow = apply;
    this.pivot.add(this.card);
    this.group.add(disc, this.pivot);
    this.loaded = loadSet(characterId, tier).then((set) => { this.s.set = set; this.info.tier = set.tier; this.info.format = set.format; return set; });
  }

  // fastest ground speed (m/s) at which the walk cycle can keep the feet planted, from the manifest strides
  maxStride() {
    const strides = Object.values(this.s.set?.clips || {}).filter((c) => c.state === "walk").map((c) => c.stride);
    return Math.max(...strides, .5);
  }

  update(dt, camera, renderer, motion) {
    const s = this.s;
    if (!s.set) return;
    const cache = this.cache;
    cache.tick(renderer, renderer.info.render.frame, dt * 1000);
    const kind = motion.animation === "Walk" ? "walk" : "idle";
    const pos = this.group.position;
    const camYaw = Math.atan2(camera.position.x - pos.x, camera.position.z - pos.z);
    const rel = motion.heading - camYaw;
    s.holdT += dt;
    const nd = directionFor(rel, s.dir);
    if (nd !== s.dir && (s.holdT > HOLD_SECONDS || !s.dir)) { s.dir = nd; s.holdT = 0; }
    const clips = s.set.clips;
    const k = SPRITE_DIRECTIONS.indexOf(s.dir);
    const other = kind === "walk" ? "idle" : "walk";
    let clip = clips[`${kind}_${s.dir}`];
    let entry = cache.want(clip, 0);
    cache.want(clips[`${other}_${s.dir}`], 1);
    for (const n of [k + 1, k + 7]) { cache.want(clips[`walk_${SPRITE_DIRECTIONS[n % 8]}`], 2); cache.want(clips[`idle_${SPRITE_DIRECTIONS[n % 8]}`], 3); }
    if (entry.state !== "ready") {
      // not uploaded yet: keep the right state with the nearest ready direction (never slide in idle)
      let alt = null;
      for (const n of [k + 1, k + 7, k + 2, k + 6, k + 3, k + 5, k + 4]) {
        const c = clips[`${kind}_${SPRITE_DIRECTIONS[n % 8]}`];
        const e = cache.peek(c);
        if (e) { alt = c; entry = e; break; }
      }
      if (alt) clip = alt; else if (s.clip) { clip = s.clip; entry = cache.peek(s.clip) || entry; }
    }
    if (entry.state === "ready") cache.touch(entry);
    if (entry.state === "ready" && s.clip !== clip) {
      const phase = s.clip ? s.frame / s.clip.frames : 0;
      const sameKind = s.clip && s.clip.state === clip.state;
      s.clip = clip;
      s.frame = sameKind ? Math.floor(phase * clip.frames) % clip.frames : 0;
      if (!sameKind) s.acc = 0;
      s.uvRepeat.set(1 / clip.cols, 1 / clip.rows);
      if (this.material.map !== entry.texture) {
        const first = !this.material.map;
        this.material.map = entry.texture;
        this.depthMaterial.map = entry.texture;
        if (first) { this.material.needsUpdate = true; this.depthMaterial.needsUpdate = true; }
      }
    }
    if (!s.ready && entry.state === "ready" && cache.peek(clips[`${other}_${s.dir}`])) s.ready = true;
    const c = s.clip;
    if (!c) { this.card.visible = false; return; }
    this.card.visible = true;
    let fps = c.fps;
    if (c.state === "walk") {
      const across = Math.abs(Math.sin(wrap(rel))) * (motion.speed || 0);
      const cycles = c.stride > 0 && across > .05 ? across / c.stride : (motion.speed || 0) / (this.config.height * .55);
      fps = Math.min(GAIT_LIMIT, Math.max(.6, cycles)) * c.frames;
      this.info.gaitClamped = cycles > GAIT_LIMIT;
    }
    s.acc += dt * fps;
    while (s.acc >= 1) { s.acc -= 1; s.frame = (s.frame + 1) % c.frames; }
    s.uvOffset.set((s.frame % c.cols) / c.cols, 1 - (Math.floor(s.frame / c.cols) + 1) / c.rows);
    const horiz = Math.hypot(camera.position.x - pos.x, camera.position.z - pos.z);
    const elev = Math.atan2(camera.position.y - pos.y, horiz);
    const stretch = Math.min(MAX_ELEVATION_STRETCH, 1 / Math.max(.2, Math.cos(elev)));
    this.pivot.rotation.set(0, camYaw, 0);
    this.card.scale.set(c.w, c.h * stretch, 1);
    this.card.position.set(-c.anchor[0] * c.w, -(1 - c.anchor[1]) * c.h * stretch, 0);
    Object.assign(this.info, { dir: s.dir, clip: c.name, ready: s.ready });
  }

  dispose() {
    this.group.removeFromParent();
    this.material.dispose();
    this.depthMaterial.dispose();
    this.halo?.geometry.dispose();this.halo?.material.dispose();
    this.disc.geometry.dispose();
    this.disc.material.dispose();
    this.geometry.dispose(); // atlas textures belong to the shared cache
  }
}

// ---------------------------------------------------------------- controller: movement, follow camera, cutaway
export class CharacterMode {
  constructor({ scene, camera, renderer, canvas, input, cutaway, cutawayFloor, onHint, spawn = SPAWN, isPaused = () => false }) {
    Object.assign(this, { scene, camera, renderer, canvas, input, cutaway, cutawayFloor, onHint, isPaused });
    this.active = false;
    this.reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.avatar = null;
    this.ground = [];
    this.walls = [];
    this.player = { x: spawn.x, y: 0, z: spawn.z, heading: spawn.heading, speed: 0, vy: 0 }; // game: spawn from the controller
    this.cam = { yaw: Math.PI * .25, pitch: .72, distance: 11, focus: new THREE.Vector3() };
    this.target = null;
    this.ray = new THREE.Raycaster();
    this.ray.firstHitOnly = true;
    this.marker = new THREE.Mesh(new THREE.RingGeometry(.22, .36, 24), new THREE.MeshBasicMaterial({ color: "#2aa9b8", transparent: true, opacity: .85, depthWrite: false }));
    this.marker.rotation.x = -Math.PI / 2;
    this.marker.visible = false;
    this.marker.raycast = () => null;
    this.bindPointer();
  }

  setColliders(ground, walls) { this.ground = ground; this.walls = walls; }

  async setCharacter(id) {
    if (this.avatar?.id === id) return this.avatar;
    const old = this.avatar;
    const avatar = new SpriteAvatar(id);
    await avatar.loaded;
    old?.dispose();
    this.avatar = avatar;
    if (this.active) this.scene.add(avatar.group);
    return avatar;
  }

  async enter(id) {
    await this.setCharacter(id);
    this.active = true;
    this.scene.add(this.avatar.group, this.marker);
    if (!this.placed) {
      // the origin is on the main floor: of every surface under the spawn point, take the one nearest y = 0
      // (the first hit from above would be a gallery or a roof walk)
      this.ray.set(new THREE.Vector3(this.player.x, 60, this.player.z), new THREE.Vector3(0, -1, 0));
      this.ray.far = 120;
      this.ray.firstHitOnly = false;
      const hits = this.ray.intersectObjects(this.ground, false);
      this.ray.firstHitOnly = true;
      this.player.y = hits.length ? hits.reduce((a, b) => (Math.abs(b.point.y) < Math.abs(a.point.y) ? b : a)).point.y : 0;
      this.placed = true;
    }
    this.cam.focus.set(this.player.x, this.player.y + 1.1, this.player.z);
  }

  exit() {
    this.active = false;
    this.avatar?.group.removeFromParent();
    this.marker.removeFromParent();
    this.target = null;
    this.cutaway.set(new THREE.Vector3(0, 1, 0), 1e6); // keeps everything
    this.cutawayFloor.constant = 1e6;
  }

  // foot-locked walking pace of this character (m/s), and how much of it the run key adds (feet slide then)
  walkSpeed() { return strideSpeed(this.avatar?.maxStride() || .75); }

  groundAt(x, fromY, z, reach) {
    if (!this.ground.length) return null;
    this.ray.set(new THREE.Vector3(x, fromY, z), new THREE.Vector3(0, -1, 0));
    this.ray.far = reach;
    const hit = this.ray.intersectObjects(this.ground, false)[0];
    return hit ? hit.point.y : null;
  }

  blocked(x, y, z, dx, dz, distance) {
    const dir = new THREE.Vector3(dx, 0, dz).normalize();
    for (const lift of [.35, 1.2]) {
      this.ray.set(new THREE.Vector3(x, y + lift, z), dir);
      this.ray.far = distance + BODY;
      if (this.ray.intersectObjects(this.walls, false).length) return true;
    }
    return false;
  }

  tryMove(dx, dz) {
    const p = this.player;
    const nx = p.x + dx;
    const nz = p.z + dz;
    if (nx < PLAY_ZONE.xMin || nx > PLAY_ZONE.xMax) { this.onHint?.("สุดผนังกระจกของอาคารแล้ว"); return false; }
    if (this.blocked(p.x, p.y, p.z, dx, dz, Math.hypot(dx, dz))) return false;
    const g = this.groundAt(nx, p.y + STEP_UP, nz, STEP_UP + 3);
    if (g == null) return false; // no floor there: edge of a terrace or a gallery
    p.x = nx;
    p.z = nz;
    if (g >= p.y) { p.y = g; p.vy = 0; }
    return true;
  }

  update(dt) {
    if (!this.active || !this.avatar) return;
    const p = this.player;
    const input = this.input;
    const k = input.keys;
    const paused=this.isPaused(); // game: cancel held controls and auto-walk while dialogs have focus
    const stick=stickInput(input.move.x,input.move.y);
    if(paused){k.clear();this.target=null;}
    const fwd = (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) - (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0) - (paused?0:stick.y);
    const side = (k.has("KeyD") || k.has("ArrowRight") ? 1 : 0) - (k.has("KeyA") || k.has("ArrowLeft") ? 1 : 0) + (paused?0:stick.x);
    const turn = (k.has("KeyE") ? 1 : 0) - (k.has("KeyQ") ? 1 : 0) + input.look.x;
    this.cam.yaw -= turn * dt * CAMERA.turnRate;
    const run = k.has("ShiftLeft") || k.has("ShiftRight");
    let speed = this.walkSpeed() * (run ? RUN_GAIN : stick.boost);
    let dirX = 0;
    let dirZ = 0;
    if (Math.hypot(fwd, side) > .05) {
      this.target = null;
      // screen-relative: forward = away from the camera
      const sin = Math.sin(this.cam.yaw);
      const cos = Math.cos(this.cam.yaw);
      dirX = -sin * fwd + cos * side;
      dirZ = -cos * fwd - sin * side;
      const len = Math.hypot(dirX, dirZ);
      speed *= Math.min(len, 1);
      dirX /= len; dirZ /= len;
    } else if (this.target) {
      const dx = this.target.x - p.x;
      const dz = this.target.z - p.z;
      const dist = Math.hypot(dx, dz);
      const t = this.target;
      // sliding along a wall still "moves", so give up when the distance stops shrinking (5 cm within 0.6 s)
      if (dist < t.best - .05) { t.best = dist; t.stall = 0; } else t.stall += dt;
      if (t.stall > STALL_TIME) t.stalled = true; // a wall the route did not know stopped it (Palace1859Viewer replans)
      if (dist < .15 || t.stall > STALL_TIME) this.target = null;
      else {
        dirX = dx / dist; dirZ = dz / dist;
        speed = Math.min(speed * Math.min(1, dist / .8 + .25), dist / Math.max(dt, 1e-3)); // never step past the target
      }
    }
    let moved = false;
    if (dirX || dirZ) {
      const step = speed * dt;
      // each axis on its own so the character slides along walls
      const mx = this.tryMove(dirX * step, 0);
      const mz = this.tryMove(0, dirZ * step);
      moved = mx || mz;
      if (!moved && this.target) { this.target.stalled = true; this.target = null; }
      p.heading = Math.atan2(dirX, dirZ);
    }
    // gravity down stairs / off a step
    const g = this.groundAt(p.x, p.y + STEP_UP, p.z, STEP_UP + 6);
    if (g != null && g < p.y) { p.vy = Math.min(p.vy + 20 * dt, 30); p.y = Math.max(g, p.y - p.vy * dt); if (p.y === g) p.vy = 0; }
    p.speed = moved ? speed : 0;
    this.avatar.group.position.set(p.x, p.y, p.z);
    const lit=document.body.classList.contains("crystal-aura");
    if(lit&&!this.avatar.halo){
      const halo=new THREE.Mesh(new THREE.RingGeometry(.52,.63,48),new THREE.MeshBasicMaterial({color:0x53fff2,transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));
      halo.rotation.x=-Math.PI/2;halo.position.y=.055;halo.raycast=()=>null;
      this.avatar.group.add(halo);this.avatar.halo=halo;
    }
    if(this.avatar.halo){
      this.avatar.halo.visible=lit;
      this.avatar.halo.scale.setScalar(this.reducedMotion?1:1+.07*Math.sin(performance.now()*.003));
    }
    this.marker.visible = Boolean(this.target);
    if (this.target) this.marker.position.set(this.target.x, (this.target.y ?? p.y) + .05, this.target.z);

    // follow camera
    const c = this.cam;
    const ease = 1 - Math.exp(-dt * 11);
    c.focus.lerp(new THREE.Vector3(p.x, p.y + 1.1, p.z), ease);
    const orbitPitch = Math.max(c.pitch, LOW_PITCH);
    const tilt = (orbitPitch - c.pitch) * TILT_GAIN; // > 0 only when dragged below LOW_PITCH: look up instead of sinking
    const horiz = Math.cos(orbitPitch) * c.distance;
    this.camera.position.set(c.focus.x + Math.sin(c.yaw) * horiz, c.focus.y + Math.sin(orbitPitch) * c.distance, c.focus.z + Math.cos(c.yaw) * horiz);
    const toFocus = new THREE.Vector3().subVectors(c.focus, this.camera.position).normalize();
    if (tilt > 0) {
      const elevation = Math.asin(toFocus.y) + tilt;
      const look = new THREE.Vector3(-Math.sin(c.yaw) * Math.cos(elevation), Math.sin(elevation), -Math.cos(c.yaw) * Math.cos(elevation));
      this.camera.lookAt(look.add(this.camera.position));
    } else this.camera.lookAt(c.focus);
    this.camera.updateMatrixWorld();
    // cutaway: clip structure nearer to the camera than the look-at point (minus a margin), as the game does.
    // The plane keeps the camera→character direction even when the view tilts up; it backs off towards the camera
    // as the view tilts and switches off past CUTAWAY_OFF_TILT, so the roof above stays in place.
    if (tilt >= CUTAWAY_OFF_TILT) {
      this.cutaway.set(new THREE.Vector3(0, 1, 0), 1e6);
      this.cutawayFloor.constant = 1e6;
    } else {
      const margin = THREE.MathUtils.lerp(1.8, c.distance, tilt / CUTAWAY_OFF_TILT);
      this.cutaway.normal.copy(toFocus);
      this.cutaway.constant = -toFocus.dot(c.focus) + margin;
      this.cutawayFloor.constant = p.y + .25; // cut only what is above the floor the character stands on
    }

    this.avatar.update(dt, this.camera, this.renderer, { animation: moved ? "Walk" : "Idle", heading: p.heading, speed: p.speed });
  }

  bindPointer() {
    let down = null;
    this.canvas.addEventListener("pointerdown", (e) => {
      if (!this.active || this.isPaused()) return; // game: no walking or orbiting while an exhibit panel is open
      down = { x: e.clientX, y: e.clientY, yaw: this.cam.yaw, pitch: this.cam.pitch, moved: false, id: e.pointerId };
      this.canvas.setPointerCapture(e.pointerId);
    });
    this.canvas.addEventListener("pointermove", (e) => {
      if (!this.active || !down || e.pointerId !== down.id) return;
      const dx = e.clientX - down.x;
      const dy = e.clientY - down.y;
      if (Math.hypot(dx, dy) > 6) down.moved = true;
      if (down.moved) {
        this.cam.yaw = down.yaw - dx * (e.pointerType==="touch"?CAMERA.touchDrag:CAMERA.drag);
        this.cam.pitch = THREE.MathUtils.clamp(down.pitch + dy * (e.pointerType==="touch" ? .0045 : .0035), PITCH_MIN, PITCH_MAX);
      }
    });
    this.canvas.addEventListener("pointercancel",()=>{down=null;});
    this.canvas.addEventListener("pointerup", (e) => {
      if (!this.active || !down || down.id!==e.pointerId) return;
      if(this.isPaused()){down=null;return;}
      const click = !down.moved;
      down = null;
      if (!click||document.body.classList.contains("taking-photo")) return;
      // click / tap on the floor: walk there
      const rect = this.canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      this.ray.setFromCamera(ndc, this.camera);
      this.ray.far = 400;
      const hit = this.ray.intersectObjects(this.ground, false)[0];
      if (hit && hit.point.x >= PLAY_ZONE.xMin && hit.point.x <= PLAY_ZONE.xMax) this.target = { x: hit.point.x, y: hit.point.y, z: hit.point.z, best: Infinity, stall: 0 };
    });
    this.canvas.addEventListener("wheel", (e) => {
      if (!this.active) return;
      e.preventDefault();
      this.cam.distance = THREE.MathUtils.clamp(this.cam.distance * Math.exp(e.deltaY * .0012), 4, 28);
    }, { passive: false });
  }
}
