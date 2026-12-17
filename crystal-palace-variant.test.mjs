import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { PALACE_1859_FILES, palaceVariant } from "./crystal-palace/config/palace-variant.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("the 1859 palace is the default; ?palace=classic opts out", () => {
  assert.equal(palaceVariant("").id, "1859");
  assert.equal(palaceVariant("?view=list").id, "1859");
  assert.equal(palaceVariant("?palace=1859").id, "1859");
  assert.equal(palaceVariant("?palace=classic").id, "classic");
});

test("1859 loads LOD2 first, then LOD1 (LOD2 has no columns, galleries or stairs); palaceLod=2 keeps LOD2 only", () => {
  assert.deepEqual([...palaceVariant("").lods], [2, 1]);
  assert.deepEqual([...palaceVariant("?palaceLod=2").lods], [2]);
});

test("1859 model files referenced by the variant exist", () => {
  for (const file of Object.values(PALACE_1859_FILES)) {
    const url = new URL(file, new URL("./crystal-palace/scene/Palace1859.js", import.meta.url));
    assert.ok(existsSync(url), `missing ${url.pathname}`);
  }
});

test("page importmap exposes three/addons from the same three version", () => {
  const page = read("./crystal-palace.html");
  assert.match(page, /"three": "https:\/\/esm\.sh\/three@0\.170\.0"/);
  assert.match(page, /"three\/addons\/": "https:\/\/esm\.sh\/three@0\.170\.0\/examples\/jsm\/"/);
});

test("scene falls back to the classic palace when the model cannot load", () => {
  const scene = read("./crystal-palace/scene/PalaceScene.js");
  assert.match(scene, /onError=\$\{reloadAsClassic\}/);
  assert.match(scene, /searchParams\.set\("palace", "classic"\)/);
});

// ---- step 2c: 1859 model restyled into the classic palace look ----
import { MATERIAL_STYLE, PALACE_COLORS as STYLE_COLORS, castsShadow, styleMaterial } from "./crystal-palace/scene/palace-1859-style.js";

function glbMaterialNames(path) {
  const bytes = readFileSync(new URL(path, import.meta.url));
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString("utf8"));
  return [...new Set((json.materials || []).map((m) => m.name))];
}

test("style colours stay in sync with the classic PALACE_COLORS", () => {
  const source = read("./crystal-palace/scene/PalaceStructure.js");
  for (const [key, value] of Object.entries(STYLE_COLORS)) {
    assert.match(source, new RegExp(`${key}: "${value}"`), `${key} differs from PalaceStructure.js`);
  }
});

test("every material in the shipped 1859 LODs has a classic style", () => {
  for (const lod of [1, 2]) {
    for (const name of glbMaterialNames(`./crystal-palace/models/1859/lod${lod}/Z05.glb`)) {
      assert.ok(MATERIAL_STYLE[name], `LOD${lod} material "${name}" has no style`);
    }
  }
});

test("styleMaterial drops photo textures, flattens colour and keeps glass see-through", () => {
  const disposed = [];
  const tex = (id) => ({ id, dispose: () => disposed.push(id) });
  const color = { value: null, set(v) { this.value = v; } };
  const iron = { name: "M_Iron_Interior_Column", color, map: tex("map"), normalMap: tex("normal"), clearcoat: 1, userData: {} };
  assert.equal(styleMaterial(iron), true);
  assert.equal(iron.map, null);
  assert.equal(iron.normalMap, null);
  assert.equal(iron.clearcoat, 0);
  assert.equal(iron.flatShading, true);
  assert.equal(color.value, STYLE_COLORS.column);
  assert.deepEqual(disposed.sort(), ["map", "normal"]);

  const glass = { name: "M_Glass", color: { set() {} }, userData: {} };
  styleMaterial(glass);
  assert.equal(glass.transparent, true);
  assert.equal(glass.depthWrite, false);
  assert.ok(glass.opacity < .3);

  const planks = tex("planks");
  const floor = { name: "M_Timber_Floor", color: { set() {} }, map: tex("wood"), userData: {} };
  styleMaterial(floor, { plankMap: planks });
  assert.equal(floor.map, planks);
  const shader = { vertexShader: "a\n#include <project_vertex>\nb" };
  floor.onBeforeCompile(shader);
  assert.match(shader.vertexShader, /vMapUv = vec2\(cpWorld\.x, -cpWorld\.z\) \/ 6\.0/);
  // A second call on the same (shared) material must not dispose the shared plank texture.
  styleMaterial(floor, { plankMap: planks });
  assert.ok(!disposed.includes("planks"));

  assert.equal(styleMaterial({ name: "Unknown", userData: {} }), false);
});

test("only ironwork near the floor casts shadows; glass and roof never do", () => {
  assert.equal(castsShadow(["M_Iron_Interior_Column"], 0), true);
  assert.equal(castsShadow(["M_Iron_Girder_Rib"], 18), false);
  assert.equal(castsShadow(["M_Glass"], 0), false);
});

// ---- step 2e ----
test("1859 floor click target is a classic-style group handler (a colorWrite:false plane missed clicks)", () => {
  const src = read("./crystal-palace/scene/Palace1859.js");
  assert.match(src, /<group \.\.\.\$\{events\}>/);
  assert.doesNotMatch(src, /colorWrite=\$\{false\}/);
});

test("1859 open model ends are closed by hoardings at the Future Expansion line", () => {
  const src = read("./crystal-palace/scene/Palace1859.js");
  assert.match(src, /HALL\.openHalfLength \+ HOARDING\.thickness \/ 2/);
  assert.match(src, /PALACE_COLORS\.hoarding/);
});
