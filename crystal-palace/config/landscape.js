// Phase 12.2 landscape for the 1859 ground floor, as data shared by the scene (scene/1859/Landscape.js),
// the walk planner (config/walk-route.js) and the tests (palace-landscape.test.mjs).
//
// Two kinds of entry, kept apart on purpose:
//   surface  - flat stone walks and discs on the floor. Walkable; no collision and no route cost.
//   solid    - raised beds, planters and hedges. Each has a footprint box {x, z, w, d} that blocks
//              walking and becomes an invisible collision box in the scene.
// Overhead pieces (hanging baskets, column vines) have neither: they hang above head height.
//
// Metres in the 1859 model: x west (-) to east (+), z garden/lake side (-) to road side (+).
// Sizes follow the hall, not the old 4 m street trees: the Z05 transept is 36.6 m wide and its roof
// clears 46 m over the middle, so the feature trees reach 21 m, palms 11-14 m, mid trees 7-10 m.
// Only the zones in BUILT_ZONES are drawn. The road plan for the other zones is data for later rounds.

import { QUARTERS } from "./quarters.js";
import { HALL_GARDENS } from "./garden-plazas.js";
import { BUILDING_COLUMNS } from "./columns-1859.js";

export const BUILT_ZONES = Object.freeze(["Z01", "Z02", "Z03", "Z04", "Z05", "Z06", "Z07", "Z08", "Z09"]);
const BAY = 7.3152;
const r2 = (n) => Math.round(n * 100) / 100;
// Vines go on the measured iron column nearest the planned spot (columns-1859.js, from the model).
const pick = ({ x, z }) => ({ x, z });
const onColumn = (x, z) => BUILDING_COLUMNS.reduce((best, c) => Math.hypot(c.x - x, c.z - z) < Math.hypot(best.x - x, best.z - z) ? c : best);

// Measured headroom (phase 12.1 scan, artifacts/phase12-1): the floor of the side galleries is at 6.75 m.
// |x| 16.2-18.7 is the gallery along both sides of the transept; |z| 10.9-18.7 is the cross gallery;
// the outer bays of the wings (|x| > 33.5) are under the aisle roof (18 m).
// Z04/Z06 (|x| 40.3-113.4), same in both: the nave 33 m, its gallery edge 18.5 m, under the side
// galleries 6.75 m, the aisles 13 m and the bays along the outer walls 7.75 m.
export function headroomAt(x, z) {
  const ax = Math.abs(x), az = Math.abs(z);
  if (ax > 40.3 && ax <= 113.4) {
    if (az > 47.6) return 0;
    if (az < 8.4) return 32;
    if (az < 10.9) return 18.5;
    if (az <= 18.3) return 6.75;
    if (az <= 40.2) return 13;
    return 7.75;
  }
  if (ax > 113.4 && ax <= 171.9) {
    if (az > 47.6) return 0;
    if (az < 8.4) return 33;
    if (az < 10.9) return 18.5;
    if (az <= 18.3) return 6.75;
    if (ax > 164.6) return 20.75;
    if (ax > 150.6) return 14.5;
    return az <= 40.2 ? 13 : 7.75;
  }
  // Z01/Z02 and Z08/Z09 (|x| 171.9-245.06), the same at both ends (phase 12.2 raycast, .tmp/endscan2.mjs):
  // the Z02/Z08 transept (|x| 182.2-198.2) rises to 31 m, with side galleries at |x| 179.3-201.4 edges and the
  // cross gallery over |z| 10.9-18.3 (6.83 m); outside it the nave is 29 m, a girder runs at |z| ~11 (7.5 m),
  // and the aisle roof steps down towards the end wall: 20.75 m, then 17.7 / 14.6 m, then 13.1 m and 7.9 m
  // in the last bay along the outer wall.
  if (ax > 171.9 && ax <= 245.06) {
    if (az > 46.95) return 0;
    if ((ax >= 179.2 && ax <= 182.2) || (ax >= 198.2 && ax <= 201.6)) return 6.75;
    if (ax > 182.2 && ax < 198.2) {
      if (az < 9) return 31;
      if (az < 10.9) return 18.5;
      return az <= 18.3 ? 6.75 : 31;
    }
    if (az < 10.6) return 29;
    if (az < 11.5) return 7.5;
    if (az < 13.5) return 22;
    if (ax < 215.8) return 20.75;
    if (az < 18.2) return 17.7;
    if (ax < 230.3) return 14.6;
    return az < 40.2 ? 13.1 : 7.9;
  }
  if (ax > 40.3 || az > 54.9 || (ax > 16.2 && az > 47.6)) return 0;
  if (ax >= 16.2 && ax <= 18.7) return 6.75;
  if (az >= 10.9 && az <= 18.7) return 6.75;
  if (az >= 8.4 && az < 10.9) return 18;
  if (ax > 33.5 && az > 18.7) return 18;
  if (ax < 16.2) return 46;
  return 30;
}

// ---- road plan for the whole building (surface only) ------------------------------------------------
// The nave spine runs the length of the building at z 0; each wing courtyard gets a spur from it to its
// viewing medallion. Z05 gets its full network below.
const ZONE_SPANS = [
  ["Z01", -245.06, -201.17], ["Z02", -201.17, -171.91], ["Z03", -171.91, -113.39], ["Z04", -113.39, -40.23],
  ["Z05", -40.23, 40.23], ["Z06", 40.23, 113.39], ["Z07", 113.39, 171.91], ["Z08", 171.91, 201.17], ["Z09", 201.17, 245.06],
];
const walk = (id, zone, x0, x1, z0, z1, layer = "walk") =>
  Object.freeze({ id, zone, type: "surface", shape: "rect", layer, x: r2((x0 + x1) / 2), z: r2((z0 + z1) / 2), w: r2(Math.abs(x1 - x0)), d: r2(Math.abs(z1 - z0)) });
const disc = (id, zone, x, z, r, layer = "stop") => Object.freeze({ id, zone, type: "surface", shape: "disc", layer, x, z, r });

// Hall gardens sit on the nave spine (config/garden-plazas.js; measured footprint 13.1 x 17.6 m).
const GARDEN_HALF = Object.freeze({ w: 6.56, d: 8.78 });
function spineSpans(a, b) {
  let spans = [[a, b]];
  for (const g of HALL_GARDENS) {
    const lo = g.x - GARDEN_HALF.w - .4, hi = g.x + GARDEN_HALF.w + .4;
    spans = spans.flatMap(([x0, x1]) => (hi <= x0 || lo >= x1) ? [[x0, x1]] : [[x0, lo], [hi, x1]].filter(([p, q]) => q - p > 1));
  }
  return spans;
}

// ---- Z04 / Z06: the nave halls either side of the transept ----------------------------------------
// Spots chosen against the phase 12.1 scan: clear of its reserved walking lanes (the nave strip z -4..3.5,
// the lanes at |x| ~58.5 and ~105 and the diagonals to the courtyards), the columns, the hall garden at
// |x| 76 and the courtyard at (|x| 77, z -25). |X| below is the distance from the transept axis.
// Z04 is the tailor's front garden (cool flowers, sage and lavender), Z06 the market lane (warm flowers).
const MID = [43.89, 51.21, 58.52, 65.84, 73.15, 80.47, 87.78, 95.1, 102.41, 109.73]; // mid-bays between column lines
const Z04_WALL = [51.21, 65.84, 80.47, 95.1, 109.73];
const WING_SPEC = {
  Z04: {
    s: -1, palette: "cool",
    nave: [[43.89, 5.6], [65.84, 5.6], [87.78, 5.6], [43.89, -5.6], [51.21, -5.6], [87.78, -5.6], [95.1, -5.6], [109.73, -5.6]],
    islands: [[43.89, 22, 6, 3.6], [76.81, 22, 13, 3.6], [95.1, 29.4, 6, 3.6], [47.55, -29.4, 13, 3.6]],
    wall: Z04_WALL.map((X) => [X]), baskets: Z04_WALL, vines: [47.55, 62.18, 91.44, 106.07],
    // lanes between the nave and both aisles on the scan's reserved lanes; aisle promenades either side of the courtyard
    walks: [["lane-58.52", 57.32, 59.72, -40, 40], ["lane-102.41", 101.21, 103.61, -40, 40],
      ["aisle-south", 40.6, 113.39, 24.4, 26.8], ["aisle-north-a", 40.6, 62.6, -26.8, -24.4], ["aisle-north-b", 91.4, 113.39, -26.8, -24.4]],
  },
  Z06: {
    s: 1, palette: "warm",
    nave: [[43.89, 5.6], [65.84, 5.6], [95.1, 5.6], [109.73, 5.6], [43.89, -5.6], [51.21, -5.6], [87.78, -5.6], [109.73, -5.6]],
    islands: [[47.55, 22, 13, 3.6], [43.89, 29.4, 6, 3.6], [95.1, 29.4, 6, 3.6], [47.55, -29.4, 13, 3.6]],
  },
  // Z03 festival yard / Z07 friends' cafe: the courtyard sits on the road side (z +25) and the hall garden at
  // |x| 150 fills the nave middle, so the avenue runs on the garden side; the far bays (|x| > 164.6) have
  // 20.75 m of roof, so they get the tallest planting of the wing: 12 m cypress pairs.
  Z03: {
    s: -1, palette: "warm",
    nave: [[124.36, -5.6], [131.68, -5.6], [138.99, -5.6], [160.94, -5.6], [160.94, 5.6], [168.25, 5.6]],
    islands: [[117.05, -29.4, 6, 3.6], [128.02, -29.4, 13, 3.6], [138.99, -29.4, 6, 3.6], [160.94, -29.4, 6, 3.6, 10],
      [168.25, -29.4, 6, 3.6, 12, "cypress"], [120.7, 29.4, 13, 3.6], [168.25, 29.4, 6, 3.6, 12, "cypress"]],
    wall: [[117.05, "round", 5], [131.68, "round", 5], [153.62, "round", 8], [168.25, "cypress", 10]],
    baskets: [117.05, 131.68, 146.31, 160.94], vines: [120.7, 135.33, 149.96, 164.59],
    // garden -> garden-side promenade down the bay beside the courtyard spur; promenades either side of the courtyard
    walks: [["garden-north", 145.11, 147.51, -24.4, -9.18], ["aisle-north", 113.39, 171.6, -26.8, -24.4],
      ["aisle-south-a", 113.39, 127.9, 24.4, 26.8], ["aisle-south-b", 158.5, 171.6, 24.4, 26.8]],
  },
};
WING_SPEC.Z06 = { ...WING_SPEC.Z04, ...WING_SPEC.Z06 };
WING_SPEC.Z07 = { ...WING_SPEC.Z03, s: 1, palette: "cool",
  nave: [[124.36, 5.6], [124.36, -5.6], [131.68, -5.6], [138.99, -5.6], [160.94, 5.6], [168.25, 5.6], [160.94, -5.6]] };
const COLUMN_Z = { 1: 10.9, [-1]: -11.09 }; // the gallery-front column rows (measured, columns-1859.js)

function wing(zone) {
  const { s, palette, nave, islands, wall, baskets: basketX, vines: vineX, walks: walkSpec } = WING_SPEC[zone], tag = zone.toLowerCase();
  const bed = (id, kind, X, z, w, d, extra) => Object.freeze({ id, zone, type: "solid", kind, x: r2(s * X), z, w, d, lod: "base", palette, ...extra });
  const solids = [
    // nave avenue: palms and big round trees in turn, 13 and 10 m under the 33 m nave roof
    ...nave.map(([X, z], i) => bed(`${tag}-nave-${X}-${z}`, "island", X, z, 3.2, 2.2, { plants: Object.freeze(i % 2
      ? [{ kind: "round", dx: 0, dz: 0, h: 10, tone: 1 }, { kind: "fern", dx: s * 1.1, dz: 0, h: .9 }]
      : [{ kind: "palm", dx: 0, dz: 0, h: 13 }, { kind: "shrub", dx: -s * 1.1, dz: 0, h: 1 }]) })),
    // aisle islands under the 13 m aisle roof: trees up to 9 m (T, taller where the scan allows)
    ...islands.map(([X, z, w, d, T = 9, tall], i) => bed(`${tag}-aisle-${X}-${z}`, "island", X, z, w, d, { plants: Object.freeze(w > 8
      ? [{ kind: "autumn", dx: -4.2, dz: 0, h: T - .5, tone: palette === "warm" ? 0 : 2 }, { kind: "round", dx: 0, dz: 0, h: T },
        { kind: palette === "warm" ? "autumn" : "round", dx: 4.2, dz: 0, h: T - 1, tone: 1 }, { kind: "fern", dx: -2.1, dz: .6, h: 1 }, { kind: "shrub", dx: 2.1, dz: -.6, h: 1.1 }]
      : tall === "cypress"
        ? [{ kind: "cypress", dx: -1.4, dz: 0, h: T }, { kind: "cypress", dx: 1.4, dz: 0, h: T - 1.5 }, { kind: "shrub", dx: 0, dz: .9, h: 1.1 }, { kind: "fern", dx: 0, dz: -.9, h: .9 }]
        : [{ kind: i % 2 ? "autumn" : "round", dx: -1.3, dz: 0, h: T - .5, tone: i }, { kind: "shrub", dx: 1.5, dz: .4, h: 1.1 }, { kind: "fern", dx: 1.6, dz: -.8, h: .9 }]) })),
    // small planters in the low bays along both outer walls (7.75 m headroom): 5 m trees and shrubs
    // (higher bays name their own plant and height)
    ...wall.flatMap(([X, kind, h]) => [-43.89, 43.89].map((z, j) => bed(`${tag}-wall-${X}-${z}`, "planter", X, z, 2.6, 2.6, {
      plants: Object.freeze([kind ? { kind, dx: 0, dz: 0, h, tone: j }
        : (X + j) % 2 < 1 ? { kind: "round", dx: 0, dz: 0, h: 5, tone: 0 } : { kind: "shrub", dx: 0, dz: 0, h: 1.4 }]) }))),
  ];
  const walks = walkSpec.map(([name, x0, x1, z0, z1]) => walk(`${tag}-${name}`, zone, s * x0, s * x1, z0, z1));
  const baskets = basketX.flatMap((X) => [-11.45, 11.45].map((z) =>
    Object.freeze({ id: `${tag}-basket-${X}-${z}`, zone, type: "overhead", kind: "basket", x: r2(s * X), z, top: GALLERY_FLOOR, y: 4.7 })));
  const vines = vineX.flatMap((X) => [-1, 1].map((t) =>
    Object.freeze({ id: `${tag}-vine-${X}-${t}`, zone, type: "overhead", kind: "vine", ...pick(onColumn(s * X, COLUMN_Z[t])), top: GALLERY_FLOOR - .2 })));
  return { solids, walks, baskets, vines };
}
export const GALLERY_FLOOR = 6.75;
const SPUR_LANE = { Z03: -146.31, Z04: -73.35, Z06: 73.35, Z07: 146.31 };
const WINGS = ["Z03", "Z04", "Z06", "Z07"].map(wing);

// ---- Z01/Z09 and Z02/Z08: the two ends of the building -----------------------------------------------
// Z01 flower house / Z09 water garden: the hall garden (|x| 223) fills the nave middle and the courtyard
// sits on the road side (z +20..+29), so the big beds go on the garden side, sized to the stepping roof
// (12 m trees under 20.75 m, 9-11 m under 13-14.6 m, 5 m planters in the 7.9 m bay along the end wall).
// Z02 detective office / Z08 AI library: the courtyard sits under the cross gallery (z -10..-19). The open
// transept court on the road side (31 m) gets a 21 m feature tree inside cypress walls, reached by a walk
// from the nave; behind the house a tall grove. A narrow strip (|x| 172-179) between the Z03/Z07 wing
// and the transept gallery takes cypress pairs. |X| below is the distance from the centre of the building.
// Islands: [X, z, w, d, T, kind]; planters: [X, z, kind, h].
const END_SPEC = {
  Z01: {
    s: -1, theme: "flower",
    nave: [[240.5, -5.6], [234.09, 5.6], [212.14, -5.6], [206, 5.6]],
    islands: [[212.14, -25.6, 6, 3.6, 12], [226.79, -25.6, 10, 3.6, 11], [240.5, -29.26, 5, 3.6, 9],
      [205.5, -36.58, 5, 3.6, 12, "cypress"], [219.47, -36.58, 6, 3.6, 10], [233.5, -36.58, 5, 3.6, 9],
      [212.14, 36.58, 6, 3.6, 12], [234.09, 36.58, 6, 3.6, 9], [205.5, 21.95, 5, 3.6, 8]],
    planters: [[212.14, -43.89], [226.79, -43.89], [241.39, -43.89], [204.83, 43.89], [219.47, 43.89], [241.39, 43.89]],
    vines: [[201.17, -25.6], [201.17, -40.23], [201.17, 25.6], [201.17, 40.23]],
    walks: [["aisle-north", 201.9, 244.4, -15.8, -13.4], ["aisle-south", 201.9, 244.4, 13.4, 15.8]],
  },
  Z02: {
    s: -1, theme: "detective",
    nave: [],
    islands: [[175.57, -29.26, 4, 3.6, 12, "cypress"], [175.57, 29.26, 4, 3.6, 12, "cypress"], [175.57, -36.58, 4, 3.6, 8], [175.57, 36.58, 4, 3.6, 8],
      [186, -31.5, 5, 4, 14, "cypress"], [194, -31.5, 5, 4, 14, "cypress"], [190, -41, 13, 3.6, 11]],
    planters: [[175.57, -43.89, "cypress", 9], [175.57, 43.89, "cypress", 9]],
    feature: [190, 33], borders: [183.6, 196.4],
    baskets: [[185, 17.9], [195, 17.9]],
    vines: [[179.22, 25.6], [179.22, 40.23], [179.22, -32.9], [179.22, -40.23]],
    walks: [["court", 188.8, 191.2, 1.6, 27.9], ["behind", 182.4, 198, -24.4, -22]],
    ring: 5.1,
  },
};
// The east end mirrors the west, with its own planting: the water garden takes palms and cypress where the
// flower house has flowering trees, the library a cypress-and-palm court.
END_SPEC.Z09 = { ...END_SPEC.Z01, s: 1, theme: "water",
  islands: END_SPEC.Z01.islands.map(([X, z, w, d, T, k], i) => [X, z, w, d, T, k ?? (w <= 8 && T >= 10 && i % 2 ? "cypress" : undefined)]) };
END_SPEC.Z08 = { ...END_SPEC.Z02, s: 1, theme: "library" };

function endZone(zone) {
  const { s, theme, nave, islands, planters, feature, borders, baskets = [], vines: vineAt, walks: walkSpec, ring } = END_SPEC[zone], tag = zone.toLowerCase();
  const bed = (id, kind, X, z, w, d, extra) => Object.freeze({ id, zone, type: "solid", kind, x: r2(s * X), z, w, d, lod: "base", theme, ...extra });
  const water = theme === "water" || theme === "library";
  const solids = [
    ...nave.map(([X, z], i) => bed(`${tag}-nave-${X}-${z}`, "island", X, z, 3.2, 2.2, { plants: Object.freeze(i % 2
      ? [{ kind: "round", dx: 0, dz: 0, h: 10, tone: 1 }, { kind: "fern", dx: s * 1.1, dz: 0, h: .9 }]
      : [{ kind: "palm", dx: 0, dz: 0, h: 13 }, { kind: "shrub", dx: -s * 1.1, dz: 0, h: 1 }]) })),
    ...islands.map(([X, z, w, d, T, tall], i) => bed(`${tag}-bed-${X}-${z}`, "island", X, z, w, d, { plants: Object.freeze(w > 8
      ? [{ kind: water ? "round" : "autumn", dx: -4.2, dz: 0, h: T - .5, tone: i }, { kind: water ? "palm" : "round", dx: 0, dz: 0, h: T },
        { kind: water ? "cypress" : "autumn", dx: 4.2, dz: 0, h: T - 1, tone: i + 1 }, { kind: "fern", dx: -2.1, dz: .6, h: 1 }, { kind: "shrub", dx: 2.1, dz: -.6, h: 1.1 }]
      : tall === "cypress"
        ? [{ kind: "cypress", dx: -1.4 * Math.min(1, w / 5), dz: 0, h: T }, { kind: "cypress", dx: 1.4 * Math.min(1, w / 5), dz: 0, h: T - 1.5 }, { kind: "shrub", dx: 0, dz: .9, h: 1.1 }, { kind: "fern", dx: 0, dz: -.9, h: .9 }]
        : [{ kind: water ? (i % 2 ? "palm" : "round") : (i % 2 ? "autumn" : "round"), dx: -1.3 * Math.min(1, w / 5), dz: 0, h: T - .5, tone: i },
          { kind: "shrub", dx: 1.5 * Math.min(1, w / 5), dz: .4, h: 1.1 }, { kind: "fern", dx: 1.6 * Math.min(1, w / 5), dz: -.8, h: .9 }]) })),
    ...planters.map(([X, z, kind, h], j) => bed(`${tag}-planter-${X}-${z}`, "planter", X, z, 2.6, 2.6, {
      plants: Object.freeze([kind ? { kind, dx: 0, dz: 0, h } : j % 2 ? { kind: "shrub", dx: 0, dz: 0, h: 1.4 } : { kind: "round", dx: 0, dz: 0, h: 5, tone: j }]) })),
  ];
  if (feature) {
    const [X, z] = feature;
    solids.push(Object.freeze({ id: `${tag}-feature`, zone, type: "solid", kind: "feature-tree", x: r2(s * X), z, w: 4.4, d: 4.4, lod: "base", h: 21, canopy: 4.8 }));
    for (const B of borders) solids.push(bed(`${tag}-border-${B}`, "border", B, z, 2, 14.6, { plants: Object.freeze([
      { kind: "cypress", dx: 0, dz: -6, h: 9.5 }, { kind: "cypress", dx: 0, dz: 0, h: 10.5 }, { kind: "cypress", dx: 0, dz: 6, h: 9.5 },
      ...[-3, 3].map((dz) => ({ kind: water ? "fern" : "shrub", dx: 0, dz, h: 1.1 }))]) }));
  }
  const walks = walkSpec.map(([name, x0, x1, z0, z1]) => walk(`${tag}-${name}`, zone, s * x0, s * x1, z0, z1));
  if (feature && ring) walks.push(disc(`${tag}-tree-ring`, zone, r2(s * feature[0]), feature[1], ring, "ring"));
  const hanging = baskets.map(([X, z]) =>
    Object.freeze({ id: `${tag}-basket-${X}-${z}`, zone, type: "overhead", kind: "basket", x: r2(s * X), z, top: GALLERY_FLOOR, y: 4.7 }));
  const vines = vineAt.map(([X, z]) =>
    Object.freeze({ id: `${tag}-vine-${X}-${z}`, zone, type: "overhead", kind: "vine", ...pick(onColumn(s * X, z)), top: GALLERY_FLOOR - .2 }));
  return { solids, walks, baskets: hanging, vines };
}
const ENDS = ["Z01", "Z02", "Z08", "Z09"].map(endZone);
WINGS.push(...ENDS);

export const ROAD_PLAN = Object.freeze([
  // the nave spine, per zone, stopping at the hall gardens (Z05 has its own cross walk)
  ...ZONE_SPANS.filter(([id]) => id !== "Z05").flatMap(([id, a, b]) => spineSpans(a + .3, b - .3).map(([x0, x1], i) => walk(`spine-${id}-${i}`, id, x0, x1, -1.6, 1.6, "spine"))),
  // spur from the hall garden to each courtyard medallion. Built wings run it down the bay beside the column
  // line (Z04/Z06 |x| 73.35, Z03/Z07 |x| 146.31) and turn in to the medallion; the end zones run straight
  // (Z01/Z09 from their hall garden, Z02/Z08 a short step from the nave to the medallion under the gallery).
  ...QUARTERS.flatMap((q) => {
    const s = Math.sign(q.x), dir = Math.sign(q.z), start = dir * (GARDEN_HALF.d + .4);
    const lane = SPUR_LANE[q.id];
    if (lane === undefined) return [walk(`spur-${q.id}`, q.id, q.x - 1.2, q.x + 1.2, start, q.z, "spur")];
    return [walk(`spur-${q.id}`, q.id, lane - 1.2, lane + 1.2, start, q.z + dir * .1, "spur"),
      walk(`spur-${q.id}-turn`, q.id, q.x, lane + Math.sign(lane - q.x) * 1.2, q.z - 1.2 * dir, q.z + 1.2 * dir, "spur")];
  }),
  ...WINGS.flatMap((w) => w.walks),
  // Z05: entrance -> arena arch -> fountain -> collection archive, and the cross walk to both wings
  walk("z05-arena-walk", "Z05", -2, 2, 4.8, 26.4, "main"),
  disc("z05-fountain-ring", "Z05", 0, 0, 4.8, "ring"),
  walk("z05-archive-walk", "Z05", -2, 2, -43, -4.8, "main"),
  walk("z05-cross-west", "Z05", -40, -4.8, -1.6, 1.6),
  walk("z05-cross-east", "Z05", 4.8, 40, -1.6, 1.6),
  // wing walks: one along the inner bays, one across each gallery row of exhibits
  ...[-1, 1].flatMap((s) => [
    walk(`z05-wing-${s < 0 ? "west" : "east"}-north`, "Z05", s * 20.75, s * 23.15, -41, -1.6),
    walk(`z05-wing-${s < 0 ? "west" : "east"}-south`, "Z05", s * 20.75, s * 23.15, 1.6, 41),
    ...[-1, 1].map((t) => walk(`z05-row-${s < 0 ? "west" : "east"}-${t < 0 ? "north" : "south"}`, "Z05", s * 18.7, s * 37.5, t * 13.43, t * 15.83)),
  ]),
  // round stops under the ten wing exhibits
  ...[-1, 1].flatMap((s) => [0, -14.63, 14.63].flatMap((z) => [21.95, 29.26].map((x) => disc(`z05-stop-${s * x}-${z}`, "Z05", s * x, z, 2.1)))),
]);

// ---- Z05 solids ---------------------------------------------------------------------------------------
// plants: { kind, dx, dz, h } in metres from the bed centre. kinds: palm, round, autumn, cypress, shrub, fern.
const solid = (id, kind, x, z, w, d, extra = {}) => Object.freeze({ id, zone: "Z05", type: "solid", kind, x, z, w, d, lod: "base", ...extra });

const featureTree = (s) => solid(`z05-feature-${s < 0 ? "west" : "east"}`, "feature-tree", s * 10, -35, 4.4, 4.4, { h: 21, canopy: 4.8 });

const island = (id, x, z, w, d, plants) => solid(id, "island", x, z, w, d, { plants: Object.freeze(plants) });

const cypressBorder = (s) => solid(`z05-cypress-${s < 0 ? "west" : "east"}`, "border", s * 14.2, 38.5, 2, 14.6, {
  plants: Object.freeze([
    { kind: "cypress", dx: 0, dz: -6, h: 9.5 }, { kind: "cypress", dx: 0, dz: 0, h: 10.5 }, { kind: "cypress", dx: 0, dz: 6, h: 9.5 },
    ...[-3, 3].map((dz) => ({ kind: "shrub", dx: 0, dz, h: 1.1 })),
  ]),
});

const archiveGrove = (s) => island(`z05-grove-${s < 0 ? "west" : "east"}`, s * 12, -46, 6, 6, [
  { kind: "palm", dx: 0, dz: -.6, h: 13 }, { kind: "round", dx: s * 1.6, dz: 1.6, h: 7.5 }, { kind: "autumn", dx: -s * 1.7, dz: 1.5, h: 7, tone: 1 },
  { kind: "fern", dx: -s * 1.9, dz: -1.9, h: 1 }, { kind: "shrub", dx: s * 2, dz: -2, h: 1.1 },
]);

const eastIsland = (t) => island(`z05-palms-east-${t < 0 ? "north" : "south"}`, 29.3, t * 25.7, 8.6, 8, [
  { kind: "palm", dx: -1.6, dz: -t * 1.2, h: 14 }, { kind: "palm", dx: 2.1, dz: t * 1.6, h: 11.5 },
  { kind: "round", dx: 2.2, dz: -t * 2.2, h: 8.5 }, { kind: "autumn", dx: -2.4, dz: t * 2.2, h: 7, tone: t < 0 ? 0 : 2 },
  { kind: "fern", dx: 0, dz: 0, h: 1.1 }, { kind: "fern", dx: -3.2, dz: -t * 3, h: .9 }, { kind: "shrub", dx: 3.3, dz: t * 3.1, h: 1.2 },
]);

// The west wing is the dark gallery of the night-camera case: its beds stay small and keep clear of
// every clue spot, the photo spots, the m6 exhibit and the walks between them.
const westBeds = [
  island("z05-fern-west-south", -30.6, 29.1, 5.4, 5, [
    { kind: "palm", dx: -.8, dz: .4, h: 12 }, { kind: "round", dx: 1.6, dz: -1, h: 6.5 },
    { kind: "fern", dx: 1.8, dz: 1.4, h: 1 }, { kind: "fern", dx: -2, dz: -1.4, h: .9 },
  ]),
  island("z05-fern-west-north", -34.5, -22, 4, 3.6, [
    { kind: "round", dx: 0, dz: 0, h: 7 }, { kind: "fern", dx: -1.2, dz: 1, h: .9 }, { kind: "shrub", dx: 1.2, dz: -.9, h: 1 },
  ]),
  island("z05-fern-west-inner", -25.6, -29.8, 3.2, 3, [
    { kind: "palm", dx: 0, dz: 0, h: 11 }, { kind: "fern", dx: .9, dz: .8, h: .9 },
  ]),
];

// One planter in the middle of a column bay along the far walls of the wings.
const bayPlanter = (x, z, i) => solid(`z05-bay-${x}-${z}`, "planter", x, z, 2.6, 2.6, {
  plants: Object.freeze([i % 3 === 0 ? { kind: "palm", dx: 0, dz: 0, h: 9.5 } : { kind: i % 3 === 1 ? "round" : "autumn", dx: 0, dz: 0, h: 7, tone: i % 4 }]),
});
const BAY_SPOTS = [
  ...[-1, 1].flatMap((t) => [21.95, 29.26, 36.58].map((x) => [x, t * 43.89])),
  ...[-1, 1].map((t) => [36.58, t * 36.58]), ...[-1, 1].map((t) => [29.26, t * 36.58]),
  ...[-1, 1].flatMap((t) => [-29.26, -36.58].map((x) => [x, t * 43.89])),
];

// Low hedges along the walk to the archive, with a gap opposite the feature trees.
const hedges = [-1, 1].flatMap((s) => [
  solid(`z05-hedge-${s < 0 ? "west" : "east"}-a`, "hedge", s * 3.3, -28.9, .6, 5.8, { h: .75 }),
  solid(`z05-hedge-${s < 0 ? "west" : "east"}-b`, "hedge", s * 3.3, -40.3, .6, 4.2, { h: .75 }),
]);

export const Z05_SOLIDS = Object.freeze([
  featureTree(-1), featureTree(1),
  cypressBorder(-1), cypressBorder(1),
  archiveGrove(-1), archiveGrove(1),
  eastIsland(-1), eastIsland(1),
  ...westBeds,
  ...BAY_SPOTS.map(([x, z], i) => bayPlanter(x, z, i)),
  ...hedges,
]);

// ---- overhead: on structure that is really there ----------------------------------------------------
// Baskets hang on chains from the edge of the side gallery floor (6.75 m in the scan); vines climb the
// iron columns of the gallery line up to just under that floor. Z04/Z06 add theirs from wing().
export const BASKETS = Object.freeze([-1, 1].flatMap((s) => [-43.89, -36.58, -29.26, 29.26, 36.58, 43.89].map((z) =>
  Object.freeze({ id: `z05-basket-${s * 16.9}-${z}`, zone: "Z05", type: "overhead", kind: "basket", x: s * 16.9, z, top: GALLERY_FLOOR, y: 4.7 }))));
// Not the column that carries the case camera (-18.29, 8.53).
export const VINES = Object.freeze([-1, 1].flatMap((s) => [-40.23, -32.92, -25.6, 25.6, 32.92, 40.23].map((z) =>
  Object.freeze({ id: `z05-vine-${s * 18.29}-${z}`, zone: "Z05", type: "overhead", kind: "vine", ...pick(onColumn(s * 2.5 * BAY, z)), top: GALLERY_FLOOR - .2 }))));

export const SOLIDS = Object.freeze([...Z05_SOLIDS, ...WINGS.flatMap((w) => w.solids)]);
export const OVERHEAD = Object.freeze([...BASKETS, ...VINES, ...WINGS.flatMap((w) => [...w.baskets, ...w.vines])]);
export const LANDSCAPE = Object.freeze([...ROAD_PLAN, ...SOLIDS, ...OVERHEAD]);
export const ZONE_SPAN = Object.freeze(Object.fromEntries(ZONE_SPANS.map(([id, a, b]) => [id, Object.freeze([a, b])])));
export const isBuilt = (item) => BUILT_ZONES.includes(item.zone);

// Footprints for the walk planner and the collision boxes. Only built zones.
export function landscapeFootprints() {
  return SOLIDS.filter(isBuilt).map(({ id, x, z, w, d }) => ({ id, x, z, w, d, landscape: true }));
}

// The canopy of each plant on a solid, in world metres: centre, reach and top. Used to keep every crown
// under the roof or gallery above it (headroomAt) and clear of the side galleries.
export const PLANT_REACH = Object.freeze({ palm: .3, round: .3, autumn: .3 }); // times the plant's height
export function canopies(item) {
  if (item.kind === "feature-tree") return [{ x: item.x, z: item.z, r: item.canopy, top: item.h }];
  if (item.kind === "hedge") return [{ x: item.x, z: item.z, r: Math.max(item.w, item.d) / 2, top: item.h }];
  return (item.plants || []).map((p) => ({
    x: item.x + p.dx, z: item.z + p.dz,
    r: PLANT_REACH[p.kind] ? p.h * PLANT_REACH[p.kind] : p.kind === "cypress" ? 1.15 : .8,
    top: p.h + (p.kind === "palm" ? .6 : 0),
  }));
}
