// The 1859 Crystal Palace as the test web shows it (Ai-District/prototypes/crystal-palace-1859-viewer, character
// mode), inside the game's R3F canvas. Ported from that viewer's viewer.js with a pastel welcome court:
//   - the full delivered set per LOD from manifest.json: 9 building zones + first_terrace + garden + park + afternoon_sun
//   - warm timber and diffuse fill, AgX tone mapping, hemisphere + sun from afternoon_sun.glb, spruit_sunrise.exr sky
//   - park / garden merged per material per 150 m cell (draw calls), glass casts no shadow
//   - collision/building.glb with three-mesh-bvh, and the viewer's CharacterMode (sprite, follow camera, cutaway)
// The game adds exhibits, HUD, minimap, chat and online players on top (PalaceScene / app.js).
import { CAMERA } from "../../systems/travel.mjs";
import { welcomeCourt } from "./WelcomeCourt.js";
import { MAX_DETOURS, blockerAhead, planRoute, replanAround } from "../../config/walk-route.js";
import { AUTO_KEY, FrameMeter, PRESETS, QUALITY_LABEL, lowerQuality, readQualityChoice, resolveQuality } from "../../config/graphics-quality.js";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import { EXRLoader } from "three/addons/loaders/EXRLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { CharacterMode, playableCharacters } from "./character-mode.js";
import { CUTAWAY } from "../PalaceStructure.js";

// Matte, slightly warmed finishes for the model's glossy materials (names from the 1859 GLBs).
export const SOFT_FINISH = Object.freeze({
  M_Iron_Girder_Rib: { roughness: .62, metalness: .04 },
  M_Iron_Exterior: { roughness: .62, metalness: .04 },
  M_Iron_Interior_Column: { roughness: .62, metalness: .04, tint: "#fff1e6", mix: .12 },
  M_Timber_Wall: { roughness: .72, metalness: 0, tint: "#ffe9d2", mix: .1 },
  "Terrace · bottle-green iron": { roughness: .6, metalness: .12 },
});
export const MODEL_BASE = new URL("../../models/1859/", import.meta.url).href;
const THREE_CDN = "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/";
const LUX_PER_WATT = 683; // glTF sun intensity is exported as Blender strength × 683
const touch = typeof matchMedia !== "undefined" && (matchMedia("(pointer: coarse)").matches || "ontouchstart" in window);
const mb = (bytes) => (bytes / 1e6).toFixed(bytes < 1e7 ? 2 : 1) + " MB";

// Game character → sprite set of the nine-character pipeline. Only these three have sprites so far; the rest
// walk as Alexander until their sets are made.
const SPRITE_ID = { alexander: "alexander", mamasan: "mama", milo: "milo" };
export const spriteFor = (characterId) => SPRITE_ID[characterId] || "alexander";

const fileKind = (path) => path.startsWith("park/") ? "park" : path.startsWith("garden/") ? "garden" : path.startsWith("lighting/") ? "light" : "building";

// ---------- loading overlay (the viewer's #loading box, as a small DOM element) ----------
function loadingBox() {
  const box = document.createElement("div");
  box.className = "cp-1859-loading";
  box.setAttribute("role", "status");
  box.innerHTML = '<b></b><span class="cp-1859-bar"><i></i></span><small></small>';
  document.body.append(box);
  return {
    show(title, fraction, text, error = false) {
      box.hidden = false;
      box.classList.toggle("error", error);
      box.querySelector("b").textContent = title;
      box.querySelector("i").style.width = `${Math.round(fraction * 100)}%`;
      box.querySelector("small").textContent = text;
    },
    hide() { box.hidden = true; },
    remove() { box.remove(); },
  };
}

// ---------- the world (vanilla three.js, same code paths as viewer.js) ----------
export class Palace1859World {
  constructor({ scene, camera, renderer, controller, characterId, isPaused, onError, quality = "high" }) {
    Object.assign(this, { scene, camera, renderer, onError });
    this.quality = quality;
    this.preset = PRESETS[quality];
    this.files = new Map();
    this.ground = [];
    this.walls = [];
    this.disposed = false;
    this.loading = loadingBox();

    // renderer / scene, as viewer.js sets them up
    renderer.toneMapping = THREE.AgXToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.localClippingEnabled = true;
    this.cutaway = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e6);
    this.cutawayFloor = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e6);
    this.oldBackground = scene.background;
    scene.background = new THREE.Color("#bfe0ee");
    camera.fov = 50;
    camera.near = .2; // character mode
    camera.far = 4000;
    camera.updateProjectionMatrix();

    this.hemi = new THREE.HemisphereLight("#fff6e9", "#f9bba9", .8);
    this.sun = new THREE.DirectionalLight("#ffd9a8", 3);
    // Soft light from the entrance keeps the awnings readable under the glass roof.
    this.entranceLight = new THREE.DirectionalLight("#fff3df", 2.1);
    this.entranceLight.position.set(-6, 6, 5);
    scene.add(this.entranceLight);
    this.sun.castShadow = this.preset.shadows;
    const shadowSize = this.preset.shadowSize;
    this.sun.shadow.mapSize.set(shadowSize, shadowSize);
    this.sun.shadow.bias = -.0004;
    this.sun.shadow.normalBias = .04;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 1200;
    this.sunTravel = new THREE.Vector3(-.4, -.6, -.7).normalize(); // replaced by afternoon_sun.glb
    this.envAzimuth = null;
    scene.add(this.hemi, this.sun, this.sun.target);

    this.ktx2 = new KTX2Loader().setTranscoderPath(THREE_CDN + "libs/basis/").detectSupport(renderer);
    this.gltfLoader = new GLTFLoader().setKTX2Loader(this.ktx2).setMeshoptDecoder(MeshoptDecoder);

    // character mode, driven by the game's key set and joystick
    const ctrl = controller.current;
    const input = { keys: ctrl.keys, get move() { return ctrl.joy; }, look: { x: 0, y: 0 } };
    this.charMode = new CharacterMode({ scene, camera, renderer, canvas: renderer.domElement, input, cutaway: this.cutaway, cutawayFloor: this.cutawayFloor,
      onHint: (text) => this.loading.show(text, 0, "", false) || setTimeout(() => this.loading.hide(), 1800),
      spawn: { x: ctrl.player.x, z: ctrl.player.z, heading: ctrl.player.heading }, isPaused });
    this.resetCamera();
    this.court = welcomeCourt();
    this.prepareVisual(this.court.root, true);
    this.court.root.traverse(mesh => {
      if (mesh.material?.transparent || mesh.userData.noShadow) mesh.castShadow = false;
    });
    this.court.setQuality(this.quality);
    scene.add(this.court.root);
    this.characterId = spriteFor(characterId);
  }

  loadGLB(path, onBytes) {
    return new Promise((resolve, reject) => {
      this.gltfLoader.load(MODEL_BASE + path, resolve, (event) => onBytes(event.loaded), (error) => reject(new Error(`${path}: ${error?.message || error}`)));
    });
  }

  prepareVisual(root, clip = false) {
    root.traverse((object) => {
      if (!object.isMesh) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const m of materials) {
        if (m.name === "M_Timber_Floor") {
          m.color.set("#ffe2bf");
          m.roughness = .86;
        }
        // plan item 2: a softer, matte pastel finish (the model's iron and wall timber are glossy at .34)
        const soft = SOFT_FINISH[m.name];
        if (soft) {
          m.roughness = Math.max(m.roughness, soft.roughness);
          m.metalness = Math.min(m.metalness, soft.metalness);
          if (soft.tint) m.color.lerp(new THREE.Color(soft.tint), soft.mix);
        }
      }
      const glass = materials.some((m) => /glass/i.test(m.name) || m.transmission > 0 || (m.transparent && m.opacity < .9));
      object.castShadow = !glass;
      object.receiveShadow = true;
      if (clip) for (const m of materials) { m.clippingPlanes = [this.cutaway, this.cutawayFloor]; m.clipIntersection = true; m.clipShadows = false; }
    });
  }

  async boot(lods) {
    try {
      this.loading.show("กำลังเปิดประตู Crystal Palace…", 0, "");
      const response = await fetch(MODEL_BASE + "manifest.json");
      if (!response.ok) throw new Error(`manifest.json: HTTP ${response.status}`);
      this.manifest = await response.json();
      if (this.preset.environment) this.loadSky();
      await Promise.all([this.queueLod(lods[0]), this.loadCollision()]);
      if (this.disposed) return;
      this.loading.show("กำลังโหลดตัวละคร…", .5, this.characterId);
      this.charMode.setColliders(this.ground, this.walls);
      await this.enterCharacter();
      this.loading.hide();
      for (const lod of lods.slice(1)) await this.queueLod(lod);
    } catch (error) {
      console.error(error);
      if (this.disposed) return;
      this.loading.show("โหลดวัง 1859 ไม่สำเร็จ", 0, String(error?.message || error), true);
      this.onError?.(error);
    }
  }

  // The viewer reads the sprite registry first (setupCharacters); a character that cannot load walks as Alexander
  // rather than sending the player to the classic palace.
  async enterCharacter() {
    const ready = await playableCharacters().catch((error) => { console.warn("sprite registry unavailable", error); return []; });
    let id = ready.some((c) => c.id === this.characterId) ? this.characterId : "alexander";
    try { await this.charMode.enter(id); } catch (error) {
      if (id === "alexander") throw error;
      console.warn(`sprite ${id} failed; using Alexander`, error);
      id = "alexander";
      await this.charMode.enter(id);
    }
    this.characterId = id;
  }

  levelFiles(lod) { return this.manifest.assembled_visual_levels.find((level) => level.detail === lod); }

  sizeTable() {
    const m = this.manifest;
    const rows = [];
    for (const zone of m.zones) for (const entry of Object.values(zone.lod)) rows.push([entry.file, entry.bytes]);
    rows.push([m.shared_site.file, m.shared_site.bytes]);
    for (const entry of Object.values(m.shared_garden.lod)) rows.push([entry.file, entry.bytes]);
    for (const entry of Object.values(m.landscape_park.lod)) rows.push([entry.file, entry.bytes]);
    return Object.fromEntries(rows);
  }

  // LOD swaps run one after another (boot upgrade, quality changes)
  queueLod(lod) {
    const task = (this.lodTask || Promise.resolve()).then(() => this.setLod(lod));
    this.lodTask = task.catch((error) => console.warn("LOD change failed", error));
    return task; // boot still sees a failed first load
  }

  loadSky() {
    this.skyTask ??= this.loadEnvironment().catch((error) => console.warn("Environment EXR failed; using flat sky.", error));
  }

  // Apply a quality level while playing: shadow, sky, park/garden and model detail. The pixel ratio is set
  // by the R3F wrapper; antialias needs a new page.
  applyQuality(quality) {
    if (!PRESETS[quality] || quality === this.quality) return;
    const before = this.preset;
    this.quality = quality;
    this.preset = PRESETS[quality];
    this.sun.castShadow = this.preset.shadows;
    this.court?.setQuality(quality); // landscape flowers and lanterns are off on Low
    if (this.preset.shadowSize !== before.shadowSize) {
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
      this.sun.shadow.mapSize.set(this.preset.shadowSize, this.preset.shadowSize);
    }
    if (this.preset.environment && this.manifest) this.loadSky();
    if (this.manifest && !this.forcedLod) this.queueLod(this.preset.lods[this.preset.lods.length - 1]);
    else if (this.manifest && before.outdoors !== this.preset.outdoors) this.queueLod(this.lod);
  }

  hint(text) {
    this.loading.show(text, 0, "", false);
    clearTimeout(this.hintTimer);
    this.hintTimer = setTimeout(() => this.loading.hide(), 2600);
  }

  async setLod(lod) {
    const all = this.levelFiles(lod);
    if (!all || this.disposed) return;
    // the light palace leaves out the park and garden outside the glass
    const level = { ...all, files: all.files.filter((path) => this.preset.outdoors || !["park", "garden"].includes(fileKind(path))) };
    const sizes = this.sizeTable();
    const missing = level.files.filter((path) => !this.files.has(path));
    const totalBytes = missing.reduce((sum, path) => sum + (sizes[path] || 0), 0) || 1;
    const progress = new Map();
    const background = this.lod != null; // upgrading: keep walking, show only a quiet bar
    const report = () => {
      const done = [...progress.values()].reduce((a, b) => a + b, 0);
      this.loading.show(background ? `กำลังเพิ่มรายละเอียดวัง…` : `กำลังเตรียมฉาก…`, Math.min(done / totalBytes, 1), `${mb(done)} / ${mb(totalBytes)} · ${missing.length} ไฟล์`);
    };
    if (missing.length) report();
    const queue = [...missing];
    const worker = async () => {
      for (let path = queue.shift(); path; path = queue.shift()) {
        const gltf = await this.loadGLB(path, (bytes) => { progress.set(path, bytes); report(); });
        if (this.disposed) return;
        const root = gltf.scene;
        root.name = path;
        const kind = fileKind(path);
        if (kind === "light") this.readSun(root);
        else this.prepareVisual(root, kind === "building");
        if (kind === "park" || kind === "garden") mergeStatic(root);
        if (kind === "park") root.traverse((object) => { if (object.isInstancedMesh) object.castShadow = false; }); // viewer applyShadows
        this.files.set(path, { root, kind });
      }
    };
    await Promise.all(Array.from({ length: touch ? 2 : 3 }, worker));
    if (this.disposed) return;
    // swap: show the new level, drop files it no longer needs
    const keep = new Set(level.files);
    for (const [path, entry] of this.files) {
      if (entry.kind === "light") continue;
      if (keep.has(path)) { if (!entry.root.parent) this.scene.add(entry.root); }
      else { dispose(entry.root); this.files.delete(path); }
    }
    this.lod = lod;
    this.rebuildWalkTargets();
    this.loading.hide();
  }

  readSun(root) {
    let found = null;
    root.updateMatrixWorld(true);
    root.traverse((object) => { if (object.isDirectionalLight && !found) found = object; });
    if (!found) return;
    const q = new THREE.Quaternion();
    found.getWorldQuaternion(q);
    this.sunTravel.set(0, 0, -1).applyQuaternion(q).normalize();
    this.sun.color.copy(found.color);
    this.sun.intensity = found.intensity / LUX_PER_WATT;
    this.alignEnvironment();
  }

  async loadEnvironment() {
    const m = this.manifest.lighting;
    const texture = await new EXRLoader().setDataType(THREE.FloatType).loadAsync(MODEL_BASE + m.environment);
    if (this.disposed) { texture.dispose(); return; }
    texture.mapping = THREE.EquirectangularReflectionMapping;
    const { data, width, height } = texture.image;
    let best = -1;
    let bestX = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const lum = data[i] * .2126 + data[i + 1] * .7152 + data[i + 2] * .0722;
        if (lum > best) { best = lum; bestX = x; }
      }
    }
    this.envAzimuth = ((bestX + .5) / width - .5) * Math.PI * 2;
    this.envTexture = texture;
    this.scene.background = texture;
    this.scene.environment = texture;
    this.scene.environmentIntensity = m.environment_strength;
    this.scene.backgroundIntensity = 1;
    this.alignEnvironment();
  }

  alignEnvironment() {
    if (this.envAzimuth == null) return;
    const toSun = this.sunTravel.clone().negate();
    const sunAzimuth = Math.atan2(toSun.z, toSun.x);
    const rotation = THREE.MathUtils.euclideanModulo(this.envAzimuth - sunAzimuth + Math.PI, Math.PI * 2) - Math.PI;
    this.scene.environmentRotation.set(0, rotation, 0);
    this.scene.backgroundRotation.set(0, rotation, 0);
  }

  placeSun(focus, radius) {
    const r = THREE.MathUtils.clamp(radius, 30, 420);
    this.sun.target.position.copy(focus);
    this.sun.position.copy(focus).addScaledVector(this.sunTravel, -600);
    const cam = this.sun.shadow.camera;
    if (cam.right !== r) {
      cam.left = -r; cam.right = r; cam.top = r; cam.bottom = -r;
      cam.updateProjectionMatrix();
    }
  }

  async loadCollision() {
    const bvh = await enableBVH();
    this.loading.show("กำลังเตรียมทางเดิน…", 0, "");
    const gltf = await this.loadGLB(this.manifest.collision.file, (bytes) => this.loading.show("กำลังเตรียมทางเดิน…", bytes / 6.83e6, `${mb(bytes)}`));
    if (this.disposed) return;
    const root = gltf.scene;
    root.updateMatrixWorld(true);
    // DoubleSide matters: raycasts honour material.side, and from inside the hall every wall shows its back face.
    const hidden = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    const meshes = [];
    root.traverse((object) => {
      if (!object.isMesh) return;
      if (bvh && !object.isInstancedMesh) object.geometry.computeBoundsTree();
      object.material = hidden;
      object.visible = false;
      meshes.push(object);
    });
    this.scene.add(root);
    this.collision = { root, meshes };
    this.rebuildWalkTargets();
  }

  rebuildWalkTargets() {
    const meshes = this.collision?.meshes || [];
    const terrace = this.files.get(this.manifest.shared_site.file)?.root;
    const terraceMeshes = [];
    terrace?.traverse((object) => { if (object.isMesh) terraceMeshes.push(object); });
    terraceMeshes.forEach((mesh) => { if (!mesh.isInstancedMesh && !mesh.geometry.boundsTree && mesh.geometry.computeBoundsTree) mesh.geometry.computeBoundsTree(); });
    const walk = meshes.filter((m) => /^CP_WALK_/i.test(m.name));
    const solid = meshes.filter((m) => !/^CP_WALK_/i.test(m.name));
    // arrays are refilled in place: CharacterMode keeps the references it was given
    this.ground.splice(0, Infinity, ...(walk.length ? walk : meshes), ...terraceMeshes);
    this.walls.splice(0, Infinity, ...solid, ...this.court.walls);
  }

  update(dt) {
    let leg = this.charMode.target;
    if (leg !== this.leg) {
      this.route = []; // a new click or a cancel replaces the planned legs
      this.learned = [];
      // a floor click (character-mode.js sets the target itself): plan it around the plazas and pavilions
      if (leg && leg.planned !== true) { this.walkTo(leg); leg = this.charMode.target; }
    }
    this.charMode.update(dt);
    const p0 = this.charMode.player;
    if (leg && !this.charMode.target && leg.planned === true) {
      const goal = this.route?.length ? this.route[this.route.length - 1] : leg;
      // next leg only when this one ended at its point; keys or a menu end the walk
      if (Math.hypot(p0.x - leg.x, p0.z - leg.z) < .6) { if (this.route?.length) this.setLeg(this.route.shift()); }
      else if (leg.stalled && Math.abs(p0.y) < 1 && (this.learned ??= []).length < MAX_DETOURS && Math.hypot(p0.x - goal.x, p0.z - goal.z) > .8) {
        // a wall from the model, not in the planner: block the spot ahead and plan the rest around it
        this.learned.push(blockerAhead(p0, leg));
        const [first, ...rest] = replanAround(p0, goal, this.learned);
        this.setLeg(first);
        this.route = rest;
      } else this.route = [];
    }
    this.leg = this.charMode.target;
    const end = this.route?.[this.route.length - 1];
    if (end && this.charMode.marker) this.charMode.marker.position.set(end.x, this.charMode.player.y + .05, end.z); // mark the goal, not the waypoint
    CUTAWAY[0].copy(this.cutaway); // game: exhibit stands, zone signs and the card gallery clip with the same plane
    const p = this.charMode.player;
    this.court.updateVisibility(p, this.charMode.cam.yaw);
    this.placeSun(new THREE.Vector3(p.x, p.y, p.z), 30);
  }

  // game: walk to a point (exhibit stand, minimap) the same way a floor click does
  walkTo(point) {
    this.learned = []; // blockers learned on the last walk
    const [first, ...rest] = planRoute(this.charMode.player, point);
    this.setLeg(first);
    this.route = rest;
  }

  setLeg(point) {
    this.charMode.target = { x: point.x, y: point.y ?? this.charMode.player.y, z: point.z, best: Infinity, stall: 0, planned: true };
    this.leg = this.charMode.target;
  }

  // where the current walk ends, after any aisle waypoint
  goal() {
    const end = this.route?.length ? this.route[this.route.length - 1] : this.charMode.target;
    return end ? { x: end.x, z: end.z } : null;
  }

  resetCamera(yaw=CAMERA.yaw) {
    Object.assign(this.charMode.cam,{yaw,pitch:CAMERA.pitch,distance:CAMERA.distance});
  }

  teleport({ x, y = 0, z, heading }) {
    Object.assign(this.charMode.player, { x, z, heading, y, vy: 0, speed: 0 });
    this.charMode.target = this.leg = null;
    this.route = [];
    this.learned = [];
    this.charMode.cam.focus.set(x,y+1.1,z);
  }

  dispose() {
    this.disposed = true;
    this.charMode.exit();
    this.charMode.avatar?.dispose();
    for (const { root } of this.files.values()) dispose(root);
    this.files.clear();
    if (this.collision) dispose(this.collision.root);
    dispose(this.court.root);
    this.entranceLight.removeFromParent();
    this.hemi.removeFromParent();
    this.sun.removeFromParent();
    this.sun.target.removeFromParent();
    this.envTexture?.dispose();
    this.scene.environment = null;
    this.scene.background = this.oldBackground;
    this.ktx2.dispose();
    this.loading.remove();
  }
}

let bvhReady = null;
function enableBVH() {
  bvhReady ??= import("three-mesh-bvh").then(({ computeBoundsTree, acceleratedRaycast }) => {
    THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
    THREE.Mesh.prototype.raycast = acceleratedRaycast;
    return true;
  }).catch((error) => { console.warn("three-mesh-bvh unavailable; walking uses plain raycasts.", error); return false; });
  return bvhReady;
}

// The park ships as thousands of separate meshes (5,639 at LOD2), one draw call each. Merge them into
// one mesh per material per 150 m ground cell — same triangles, same materials, same positions.
function toFloatGeometry(source, matrix) {
  const geometry = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(source.attributes)) {
    const { count, itemSize } = attribute;
    const array = new Float32Array(count * itemSize);
    for (let i = 0; i < count; i++) for (let c = 0; c < itemSize; c++) array[i * itemSize + c] = attribute.getComponent(i, c);
    geometry.setAttribute(name, new THREE.BufferAttribute(array, itemSize));
  }
  if (source.index) geometry.setIndex(new THREE.BufferAttribute(Uint32Array.from(source.index.array), 1));
  geometry.applyMatrix4(matrix);
  return geometry;
}

export function mergeStatic(root, cell = 150) {
  root.updateMatrixWorld(true);
  const buckets = new Map();
  const center = new THREE.Vector3();
  const box = new THREE.Box3();
  root.traverse((object) => {
    if (!object.isMesh || object.isInstancedMesh || object.isSkinnedMesh || Array.isArray(object.material)) return;
    const geometry = object.geometry;
    if (Object.keys(geometry.morphAttributes).length) return;
    box.setFromObject(object).getCenter(center);
    const attrs = Object.entries(geometry.attributes).map(([name, a]) => name + a.itemSize).sort().join(",");
    const key = `${object.material.uuid}|${attrs}|${geometry.index ? "i" : "n"}|${Math.floor(center.x / cell)},${Math.floor(center.z / cell)}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(object);
  });
  for (const meshes of buckets.values()) {
    if (meshes.length < 2) continue;
    const merged = mergeGeometries(meshes.map((mesh) => toFloatGeometry(mesh.geometry, mesh.matrixWorld)), false);
    if (!merged) continue;
    merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, meshes[0].material);
    mesh.name = `merged:${meshes[0].material.name}`;
    mesh.castShadow = meshes.some((m) => m.castShadow);
    mesh.receiveShadow = true;
    root.add(mesh);
    for (const old of meshes) old.removeFromParent();
  }
}

function dispose(root) {
  root.traverse((object) => {
    if (!object.isMesh) return;
    object.geometry.dispose();
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      for (const value of Object.values(material)) if (value?.isTexture) value.dispose();
      material.dispose();
    }
    object.dispose?.();
  });
  root.removeFromParent();
}

// ---------- R3F wrapper ----------
// Creates the world once, then each frame: character mode (movement + follow camera + cutaway), sun, then the
// game's onTick (exhibits nearby, zone, minimap, online position).
export function Palace1859Viewer({ controller, lods, quality = "high", forcedLod = false, characterId, isPaused, onTick, onError }) {
  const { scene, camera, gl, setDpr } = useThree();
  const world = useRef(null);
  const meter = useRef(new FrameMeter());
  useEffect(()=>{
    const instance=world.current;
    if(instance?.charMode.active&&instance.characterId!==characterId){
      instance.charMode.setCharacter(characterId).then(()=>{instance.characterId=characterId})
       .catch(()=>instance.hint("โหลดภาพตัวละครไม่ได้ ลองเลือกอีกครั้ง"));
    }
  },[characterId]);
  useEffect(() => {
    const instance = new Palace1859World({ scene, camera, renderer: gl, controller, characterId, isPaused, onError, quality });
    instance.forcedLod = forcedLod;
    world.current = instance;
    controller.current.world1859 = instance;
    const photo=event=>{
      const {action,done}=event.detail;
      const mode=instance.charMode;
      if(!mode?.active)return done?.(null);
      if(action==="enter") {
        instance.photoPose={yaw:mode.cam.yaw,pitch:mode.cam.pitch,distance:mode.cam.distance};
        mode.target=instance.leg=instance.route=null;
        controller.current.photoMode=true;
        controller.current.pendingOpen=null;
        controller.current.target=null;
        controller.current.keys.clear();
        controller.current.joy={x:0,y:0};
        done(true);
      }else if(action==="exit"&&instance.photoPose){
        controller.current.photoMode=false;
        Object.assign(mode.cam,instance.photoPose);
      }
      else if(action==="reset")instance.resetCamera();
      else if(action==="in"||action==="out")mode.cam.distance=Math.max(4,Math.min(28,mode.cam.distance*(action==="in" ? .8 : 1.25)));
      else if(action==="snap"){
        try{gl.render(scene,camera);gl.domElement.toBlob(done,"image/png");}catch{done(null)}
      }
    };
    window.addEventListener("palace-photo",photo);
    instance.boot(lods);
    // settings dialog (ui/quality-settings.js)
    const change = (event) => {
      const level = resolveQuality(event.detail);
      instance.applyQuality(level);
      setDpr(PRESETS[level].dpr);
      meter.current.reset();
    };
    addEventListener("palace-quality", change);
    return () => {
      removeEventListener("palace-quality", change);
      window.removeEventListener("palace-photo",photo);
      instance.dispose(); if (controller.current.world1859 === instance) controller.current.world1859 = null; world.current = null;
    };
  }, []);
  useFrame((_, delta) => {
    const dt = Math.min(delta, .1);
    const w = world.current;
    w?.update(dt);
    onTick(dt);
    // frame-rate readout, and "auto" stepping down once it stays slow after the palace has loaded
    if (!w || w.lod == null) return;
    const slow = meter.current.sample(delta);
    if (meter.current.fps == null) return;
    const out = document.getElementById("palace-fps");
    if (out && out.dataset.at !== String(meter.current.elapsed | 0)) { out.dataset.at = String(meter.current.elapsed | 0); out.value = Math.round(meter.current.fps); }
    if (!slow || readQualityChoice() !== "auto") return;
    const next = lowerQuality(w.quality);
    if (!next) return;
    try { localStorage.setItem(AUTO_KEY, next); } catch {}
    w.applyQuality(next);
    setDpr(PRESETS[next].dpr);
    w.hint(`ปรับกราฟิกเป็นระดับ${QUALITY_LABEL[next]}อัตโนมัติ เพื่อให้เดินลื่นขึ้น`);
    dispatchEvent(new CustomEvent("palace-quality-changed", { detail: next }));
  });
  return null;
}
