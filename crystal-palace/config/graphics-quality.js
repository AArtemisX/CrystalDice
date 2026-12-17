// Graphics quality for the 1859 palace (palace plan item 6). Pure: the scene reads the preset, the settings
// dialog writes the choice. "auto" picks a level from the device and steps down once the frame rate stays low.
//   high   — sharp (pixel ratio up to 1.5, antialias), 4096 sun shadow, LOD2 then LOD1, sky light and park
//   medium — pixel ratio 1, 1024 shadow, LOD2 then LOD1, sky light and park
//   low    — light palace for devices that cannot keep up: pixel ratio 0.75, no shadow, LOD2 only,
//            no sky image, no park or garden outside the glass
export const QUALITY_KEY = "ai-district.palace-quality";
export const AUTO_KEY = "ai-district.palace-quality-auto"; // what "auto" settled on last time on this device
export const QUALITY_LEVELS = Object.freeze(["low", "medium", "high"]);
export const QUALITY_CHOICES = Object.freeze(["auto", ...QUALITY_LEVELS]);
export const QUALITY_LABEL = Object.freeze({ auto: "อัตโนมัติ", low: "ต่ำ", medium: "กลาง", high: "สูง" });

export const PRESETS = Object.freeze({
  low: Object.freeze({ dpr: .75, antialias: false, shadows: false, shadowSize: 512, lods: Object.freeze([2]), environment: false, outdoors: false }),
  medium: Object.freeze({ dpr: 1, antialias: false, shadows: true, shadowSize: 1024, lods: Object.freeze([2, 1]), environment: true, outdoors: true }),
  high: Object.freeze({ dpr: Object.freeze([1, 1.5]), antialias: true, shadows: true, shadowSize: 4096, lods: Object.freeze([2, 1]), environment: true, outdoors: true }),
});

const safe = (fn, fallback) => { try { return fn(); } catch { return fallback; } };

export function readQualityChoice(storage = globalThis.localStorage) {
  const value = safe(() => storage?.getItem(QUALITY_KEY), null);
  return QUALITY_CHOICES.includes(value) ? value : "auto";
}

export function saveQualityChoice(choice, storage = globalThis.localStorage) {
  if (!QUALITY_CHOICES.includes(choice)) throw new Error(`unknown quality ${choice}`);
  safe(() => storage?.setItem(QUALITY_KEY, choice));
}

// Device guess for "auto": phones and tablets start at medium, small-memory devices at low.
export function deviceQuality({ touch = false, memory, cores } = {}) {
  if (memory && memory <= 2) return "low";
  if (touch) return memory && memory <= 3 ? "low" : "medium";
  if ((memory && memory <= 4) || (cores && cores <= 2)) return "medium";
  return "high";
}

export function currentDevice() {
  const nav = globalThis.navigator || {};
  const touch = Boolean(globalThis.matchMedia?.("(pointer: coarse)").matches);
  return { touch, memory: nav.deviceMemory, cores: nav.hardwareConcurrency };
}

// The level to use now. "auto" starts from what it settled on last time, never above the device guess.
export function resolveQuality(choice = readQualityChoice(), device = currentDevice(), storage = globalThis.localStorage) {
  if (QUALITY_LEVELS.includes(choice)) return choice;
  const guess = deviceQuality(device);
  const learnt = safe(() => storage?.getItem(AUTO_KEY), null);
  return QUALITY_LEVELS.includes(learnt) && QUALITY_LEVELS.indexOf(learnt) < QUALITY_LEVELS.indexOf(guess) ? learnt : guess;
}

export function lowerQuality(level) {
  const i = QUALITY_LEVELS.indexOf(level);
  return i > 0 ? QUALITY_LEVELS[i - 1] : null;
}

// Frame-rate watch for "auto": after a warm-up, if the average over a window stays under the floor, step
// down one level (once per window, never below low). Also gives the readout for the settings dialog.
export class FrameMeter {
  constructor({ warmup = 4, window = 5, floor = 24 } = {}) {
    Object.assign(this, { warmup, window, floor });
    this.reset();
  }
  reset() { this.time = 0; this.frames = 0; this.elapsed = 0; this.fps = null; }
  // dt in seconds; returns true when the last full window was too slow
  sample(dt) {
    this.elapsed += dt;
    if (this.elapsed < this.warmup) return false;
    this.time += dt;
    this.frames += 1;
    if (this.time < this.window) return false;
    this.fps = this.frames / this.time;
    this.time = 0;
    this.frames = 0;
    return this.fps < this.floor;
  }
}
