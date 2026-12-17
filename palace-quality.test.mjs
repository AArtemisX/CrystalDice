import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AUTO_KEY, FrameMeter, PRESETS, QUALITY_KEY, QUALITY_LEVELS, deviceQuality, lowerQuality, readQualityChoice, resolveQuality, saveQualityChoice } from "./crystal-palace/config/graphics-quality.js";

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
const store = (init = {}) => {
  const data = new Map(Object.entries(init));
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), data };
};

test("three quality levels go from the light palace to full detail", () => {
  assert.deepEqual(QUALITY_LEVELS, ["low", "medium", "high"]);
  assert.deepEqual(PRESETS.low.lods, [2], "low loads only the light model");
  assert.equal(PRESETS.low.shadows, false);
  assert.equal(PRESETS.low.outdoors, false);
  assert.equal(PRESETS.low.environment, false);
  assert.ok(PRESETS.low.dpr < 1);
  assert.deepEqual(PRESETS.medium.lods, [2, 1]);
  assert.ok(PRESETS.medium.shadowSize < PRESETS.high.shadowSize);
  assert.equal(PRESETS.high.antialias, true);
  assert.equal(lowerQuality("high"), "medium");
  assert.equal(lowerQuality("medium"), "low");
  assert.equal(lowerQuality("low"), null);
});

test("the choice is stored per device and auto follows the device and what it learnt", () => {
  const s = store();
  assert.equal(readQualityChoice(s), "auto");
  saveQualityChoice("low", s);
  assert.equal(readQualityChoice(s), "low");
  assert.throws(() => saveQualityChoice("ultra", s));
  assert.equal(readQualityChoice(store({ [QUALITY_KEY]: "ultra" })), "auto", "unknown values fall back to auto");
  assert.equal(deviceQuality({ touch: false, memory: 8, cores: 8 }), "high");
  assert.equal(deviceQuality({ touch: true, memory: 6 }), "medium");
  assert.equal(deviceQuality({ touch: true, memory: 3 }), "low");
  assert.equal(deviceQuality({ memory: 2 }), "low");
  assert.equal(deviceQuality({ memory: 4, cores: 8 }), "medium");
  const desktop = { touch: false, memory: 8, cores: 8 };
  assert.equal(resolveQuality("auto", desktop, store()), "high");
  assert.equal(resolveQuality("auto", desktop, store({ [AUTO_KEY]: "medium" })), "medium", "auto remembers stepping down");
  assert.equal(resolveQuality("auto", { touch: true, memory: 6 }, store({ [AUTO_KEY]: "high" })), "medium", "never above the device guess");
  assert.equal(resolveQuality("high", { touch: true, memory: 2 }, store()), "high", "a manual choice wins");
});

test("the frame meter waits for warm-up and flags a slow window", () => {
  const meter = new FrameMeter({ warmup: 1, window: 2, floor: 24 });
  let slow = false;
  for (let i = 0; i < 60; i++) slow = meter.sample(1 / 60) || slow; // warm-up only
  assert.equal(slow, false);
  assert.equal(meter.fps, null);
  for (let i = 0; i < 40; i++) slow = meter.sample(1 / 15) || slow; // 15 fps for 2.7 s
  assert.equal(slow, true);
  assert.ok(Math.abs(meter.fps - 15) < .5);
  meter.reset();
  slow = false;
  for (let i = 0; i < 300; i++) slow = meter.sample(1 / 60) || slow;
  assert.equal(slow, false);
  assert.ok(Math.abs(meter.fps - 60) < 1);
});

test("settings, scene and viewer apply the quality", () => {
  const page = read("./crystal-palace.html");
  assert.match(page, /<select id="palace-quality">/);
  for (const value of ["auto", "high", "medium", "low"]) assert.match(page, new RegExp(`<option value="${value}"`));
  assert.match(page, /<output id="palace-fps">/);
  assert.match(read("./crystal-palace/app.js"), /bindQualitySettings\(\);/);
  const scene = read("./crystal-palace/scene/PalaceScene.js");
  assert.match(scene, /dpr=\$\{PRESET\.dpr\} gl=\$\{\{ antialias: PRESET\.antialias/);
  assert.match(scene, /lods=\$\{LODS_1859\} quality=\$\{QUALITY\}/);
  const viewer = read("./crystal-palace/scene/1859/Palace1859Viewer.js");
  assert.match(viewer, /addEventListener\("palace-quality", change\)/);
  assert.match(viewer, /applyQuality\(quality\) \{/);
  assert.match(viewer, /this\.preset\.outdoors \|\| !\["park", "garden"\]\.includes\(fileKind\(path\)\)/);
  assert.match(viewer, /readQualityChoice\(\) !== "auto"/);
  assert.match(read("./crystal-palace/ui/quality-settings.js"), /dispatchEvent\(new CustomEvent\("palace-quality"/);
});
