import { STATIONS } from "./lobby-stations.js";

// Where the themed pavilions behind the lobby stations stand (scene/1859/StationBooths.js draws them).
// Kept free of three.js so the walk tests can check that nothing blocks the aisle or an approach.
export const W = 3.2, D = 3.2, H = 2.5;          // pavilion width along the aisle, depth, wall height (m)
export const SIDE_X = 6.95;                     // pavilion centre; the front faces the aisle at |x| = 5.35
export const GATE_Z = 29, GATE_HALF = 4.6;      // arena arch: towers outside the aisle planters
export const LAMP_Z = [32, 37.6];               // street lamps in the gaps between pavilions
// Autumn grove behind each row of pavilions, filling the hall beside the street (tree trunks).
export const STREET_TREES = Object.freeze([
  { x: 9.3, z: 32.4, kind: "autumn", h: 4.4, tone: 0 }, { x: 9.8, z: 35.2, kind: "pine", h: 5 },
  { x: 9.2, z: 37.9, kind: "autumn", h: 4.8, tone: 2 }, { x: 9.7, z: 40.6, kind: "autumn", h: 4.2, tone: 1 },
  { x: 11.6, z: 33.8, kind: "round", h: 3.8 }, { x: 11.8, z: 39.2, kind: "pine", h: 4.4 },
].flatMap((t) => [-1, 1].map((s) => Object.freeze({ ...t, x: s * t.x, tone: (t.tone ?? 0) + (s > 0 ? 1 : 0) }))));

// Visual theme per station id. z is the pavilion centre along the aisle: the mission and card
// pavilions sit a little south of their rings so they clear the entrance booths (z ≥ 41.9).
export const THEMES = {
  mission:   { z: 39.7, roof: ["#e8764e", "#c35848"], wall: "#fff1ce", accent: "#ce662b" },
  cards:     { z: 39.7, roof: ["#a487e6", "#7d5bc4"], wall: "#fff4f8", accent: "#8353c2" },
  character: { z: 35.5, roof: ["#6aa2e8", "#3667b5"], wall: "#f4fbff", accent: "#237cc0" },
  social:    { z: 35.5, roof: ["#5fc49c", "#2d8f6f"], wall: "#f6fff2", accent: "#21865f" },
};

// Café table beside the friends' pavilion (east side, south end), in world coordinates.
export const CAFE = Object.freeze({ x: SIDE_X - .35, z: THEMES.social.z - W / 2 - .75 });

export function boothPlacements() {
  return STATIONS.filter((s) => THEMES[s.id] || s.id === "arena").map((s) => {
    if (s.id === "arena") return { id: s.id, x: 0, z: GATE_Z, theta: 0 };
    const side = Math.sign(s.x);
    // theta turns the pavilion's front (+v) toward the aisle: +x for the west side, −x for the east.
    return { id: s.id, x: side * SIDE_X, z: THEMES[s.id].z, theta: -side * Math.PI / 2 };
  });
}

// Footprints that block walking, as world axis-aligned boxes {x, z, w, d}.
export function boothFootprints() {
  const boxes = [];
  for (const p of boothPlacements()) {
    if (p.id === "arena") {
      for (const s of [-1, 1]) boxes.push({ x: s * GATE_HALF, z: GATE_Z, w: 1.1, d: 1.1 });
    } else {
      boxes.push({ x: p.x, z: p.z, w: D, d: W });
      if (p.id === "social") boxes.push({ ...CAFE, w: 1.7, d: .9 });
    }
  }
  for (const s of [-1, 1]) {
    for (const z of LAMP_Z) boxes.push({ x: s * SIDE_X, z, w: .3, d: .3 });   // lamps
    boxes.push({ x: s * 5.6, z: 31.3, w: .55, d: 1.6 });                               // benches
  }
  for (const t of STREET_TREES) boxes.push({ x: t.x, z: t.z, w: .5, d: .5 });
  return boxes;
}

// The pavilions keep south of the arena arch's mouth (z 26.6), so the atrium in front of it stays open.
// Walks around them are planned by config/walk-route.js.
export const AISLE_EXIT = Object.freeze({ z: 26.6, xHalf: 2 });
