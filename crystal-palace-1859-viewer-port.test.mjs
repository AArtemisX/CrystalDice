// 1859 palace shown like the test web (Ai-District/prototypes/crystal-palace-1859-viewer, character mode).
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { PalaceSocialSpace, BOUNDS_1859 } from "./crystal-palace/social-space.mjs";
import { LAYOUTS } from "./crystal-palace/config/palace-layout.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const MODEL = "./crystal-palace/models/1859/";

test("every file of the LOD1 and LOD2 sets in manifest.json ships with the game", () => {
  const manifest = JSON.parse(read(MODEL + "manifest.json"));
  for (const detail of [1, 2]) {
    const level = manifest.assembled_visual_levels.find((l) => l.detail === detail);
    assert.equal(level.files.length, 13);
    for (const file of level.files) assert.ok(existsSync(new URL(MODEL + file, import.meta.url)), `missing ${file}`);
  }
  for (const file of [manifest.lighting.environment, manifest.collision.file]) assert.ok(existsSync(new URL(MODEL + file, import.meta.url)), `missing ${file}`);
});

test("sprite runtime, registry and the three sd atlas sets ship with the game", () => {
  const registry = JSON.parse(read("./prototypes/sprite-characters/registry.json"));
  const list = registry.characters || registry;
  for (const id of ["alexander", "mama", "milo"]) {
    const entry = list.find((c) => c.id === id);
    const manifest = new URL("." + entry.manifestV2, import.meta.url);
    assert.ok(existsSync(manifest), `${id} manifest`);
    assert.ok(existsSync(new URL("sd/", manifest)), `${id} sd atlases`);
  }
  assert.ok(existsSync(new URL("./prototypes/sprite-characters/runtime/sprite-character.js", import.meta.url)));
});

test("1859 lobby adds a lit welcome court and keeps the viewer renderer and collision system", () => {
  const src = read("./crystal-palace/scene/1859/Palace1859Viewer.js");
  assert.match(src, /AgXToneMapping/);
  assert.match(src, /welcomeCourt\(\)/);
  assert.match(src, /\.\.\.this.court.walls/);
  assert.match(src, /dispose\(this.court.root\)/);
  assert.match(src, /this.entranceLight/);
  assert.match(src, /DirectionalLight\("#ffd9a8", 3\)/);
  assert.match(src, /EXRLoader/);
  assert.match(src, /mergeStatic/);
  assert.doesNotMatch(src, /palace-1859-style|styleMaterial/);
  const scene = read("./crystal-palace/scene/PalaceScene.js");
  assert.match(scene, /<\$\{Palace1859Viewer\}/);
  assert.match(scene, /onError=\$\{reloadAsClassic\}/);
});

test("character mode is the viewer's file with only marked game hooks", () => {
  const ours = read("./crystal-palace/scene/1859/character-mode.js");
  assert.match(ours, /\/prototypes\/sprite-characters\/runtime\/sprite-character\.js/);
  assert.match(ours, /PLAY_ZONE = Object\.freeze\(\{ id: "Z01-Z09", xMin: -245\.06, xMax: 245\.06 \}\)/, "all nine zones (plan item 4)");
  assert.equal((ours.match(/game:/g) || []).length, 4);
});

test("page importmap provides three-mesh-bvh for the collision mesh", () => {
  assert.match(read("./crystal-palace.html"), /"three-mesh-bvh": "https:\/\/cdn\.jsdelivr\.net\/npm\/three-mesh-bvh@0\.8\.3\/build\/index\.module\.js"/);
});

test("server accepts 1859 positions on stairs, galleries, the garden terrace and the whole building, but not beyond it", () => {
  const space = new PalaceSocialSpace();
  const a = { id: "a" };
  space.join(a, { display_name: "A" }, { palace: "1859" });
  const S = LAYOUTS["1859"].SPAWN;
  // walk in small steps from the spawn to the garden terrace (outside the 2D floor plan)
  let z = S.z;
  let t = 0;
  space.now = () => t;
  while (z > -80) { z -= 2; t += 1000; space.move(a, { x: 0, z, heading: 0 }); }
  assert.throws(() => { t += 1000; space.move(a, { x: BOUNDS_1859.xMax + 1, z, heading: 0 }); }, /INVALID_PALACE_POSITION/);
  // walk along the nave to the far west end
  let x = 0;
  z = 0;
  t += 9500; space.move(a, { x, z, heading: 0 }); // back from the terrace (within the move limit, before the 15 s timeout)
  while (x > -240) { x -= 3; t += 1000; space.move(a, { x, z, heading: 0 }); }
  assert.ok(BOUNDS_1859.xMin < -245 && BOUNDS_1859.xMax > 245);
});

test("static server serves models/sprite json, ktx2 and exr but not other json", () => {
  const src = read("./scenario-online-server.mjs");
  assert.match(src, /'\.ktx2','\.exr'\]/);
  assert.match(src, /\(prototypes\|crystal-palace\[\\\\\/\]models\)/);
});
