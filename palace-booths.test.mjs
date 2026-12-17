import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { STATIONS, stationApproach, COURIER } from "./crystal-palace/config/lobby-stations.js";
import { EXHIBIT_POSITIONS, SPAWN, WALKABLE_RECTS } from "./crystal-palace/config/layout-1859.js";
import { boothPlacements, boothFootprints, AISLE_EXIT } from "./crystal-palace/config/station-booths.js";
import { planRoute, walkObstacles } from "./crystal-palace/config/walk-route.js";

const BODY = .35; // character-mode.js collision reach
const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");

// Segment against a box grown by the body radius (slab test).
function blocks(a, b, box) {
  let t0 = 0, t1 = 1;
  const o = [a.x, a.z], d = [b.x - a.x, b.z - a.z];
  const lo = [box.x - box.w / 2 - BODY, box.z - box.d / 2 - BODY], hi = [box.x + box.w / 2 + BODY, box.z + box.d / 2 + BODY];
  for (let i = 0; i < 2; i++) {
    if (Math.abs(d[i]) < 1e-9) { if (o[i] < lo[i] || o[i] > hi[i]) return false; continue; }
    let u = (lo[i] - o[i]) / d[i], v = (hi[i] - o[i]) / d[i];
    if (u > v) [u, v] = [v, u];
    t0 = Math.max(t0, u); t1 = Math.min(t1, v);
    if (t0 > t1) return false;
  }
  return true;
}
const overlaps = (a, b) => Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.z - b.z) * 2 < a.d + b.d;

test("every street station except AI Core has a themed pavilion", () => {
  const ids = boothPlacements().map((p) => p.id).sort();
  assert.deepEqual(ids, STATIONS.filter((s) => !s.plaza).map((s) => s.id).filter((id) => id !== "core").sort());
  for (const p of boothPlacements()) {
    const station = STATIONS.find((s) => s.id === p.id);
    if (p.id === "arena") continue;
    assert.equal(Math.sign(p.x), Math.sign(station.x), `${p.id} stands on its station's side`);
    assert.ok(Math.abs(p.z - station.z) < 1, `${p.id} stands next to its ring`);
  }
});

test("pavilions stay out of the aisle, the rings, the entrance court and the walls", () => {
  const entrance = [-1, 1].flatMap((s) => [
    { x: s * 5, z: 43, w: 4.8, d: 2.25 },                                   // passport / info booths
    { x: s * 7.36, z: 44.92, w: .91, d: .91 }, { x: s * 2.64, z: 44.92, w: .91, d: .91 },
    ...[38, 33, 28].map((z) => ({ x: s * 3.5, z, w: .91, d: .91 })),         // aisle planters
  ]);
  const transept = WALKABLE_RECTS.find((r) => r.id === "central-transept");
  for (const box of boothFootprints()) {
    assert.ok(Math.abs(box.x) - box.w / 2 > 2.3 + BODY, `aisle clear at ${box.x},${box.z}`);
    for (const s of STATIONS) {
      const ring = { x: s.x, z: s.z, w: 1.96, d: 1.96 };
      assert.ok(!overlaps(box, ring), `${s.id} ring clear`);
      const stop = stationApproach(s);
      assert.ok(!blocks(stop, stop, box), `${s.id} approach clear`);
    }
    for (const other of entrance) assert.ok(!overlaps(box, other), `clear of the welcome court at ${other.x},${other.z}`);
    assert.ok(box.x - box.w / 2 > transept.xMin && box.x + box.w / 2 < transept.xMax);
    assert.ok(box.z - box.d / 2 > AISLE_EXIT.z + BODY && box.z + box.d / 2 < transept.zMax);
  }
});

test("planned walks reach stations, Lumi and exhibits without running into anything the game adds", () => {
  const targets = [
    ...STATIONS.map((s) => ({ id: s.id, ...stationApproach(s) })),
    { id: "lumi", x: COURIER.x, z: COURIER.z },
    ...Object.entries(EXHIBIT_POSITIONS).map(([id, p]) => ({ id, ...p })),
  ];
  const starts = [{ id: "spawn", ...SPAWN }, ...STATIONS.map((s) => ({ id: "@" + s.id, ...stationApproach(s) })), { id: "fountain", x: 0, z: 5 }];
  const inside = (p) => walkObstacles().some((o) => Math.abs(p.x - o.x) < o.w / 2 + BODY && Math.abs(p.z - o.z) < o.d / 2 + BODY);
  for (const a of starts) for (const b of targets) {
    if (inside(a)) continue; // the fountain exhibit stands in the fountain itself
    let from = a;
    const route = planRoute(a, b);
    assert.ok(route.length <= 9, `${a.id} → ${b.id} walks in few legs`);
    for (const leg of route) {
      for (const box of walkObstacles()) assert.ok(!blocks(from, leg, box), `${a.id} → ${b.id} hits ${box.x},${box.z}`);
      from = leg;
    }
    const end = route[route.length - 1];
    const reach = b.id === "crystal-fountain" ? 4.2 : 2.6; // the fountain is read from its rim (interactRadius 4.2)
    assert.ok(Math.hypot(end.x - b.x, end.z - b.z) < reach, `${a.id} → ${b.id} ends at its target`);
  }
  // Clear walks stay one straight leg; leaving the street goes around the pavilions.
  assert.equal(planRoute(SPAWN, stationApproach(STATIONS[1])).length, 1);
  assert.ok(planRoute(SPAWN, EXHIBIT_POSITIONS["ethics-privacy"]).length > 1);
  assert.equal(planRoute({ x: 0, y: 6, z: 40 }, { x: -20, z: 10 }).length, 1, "upper floors walk direct");
});

test("the 1859 court builds the pavilions with shared collision and the crystals give way to them", () => {
  const court = read("./crystal-palace/scene/1859/WelcomeCourt.js");
  assert.match(court, /stationBooths\(\)/);
  assert.match(court, /walls\.push\(\.\.\.street\.walls\)/);
  assert.match(court, /street\.updateVisibility/);
  const booths = read("./crystal-palace/scene/1859/StationBooths.js");
  assert.match(booths, /for \(const b of boothFootprints\(\)\) obstacle/);
  const markers = read("./crystal-palace/scene/StationMarkers.js");
  assert.match(markers, /!pavilions \|\| item\.id==="core"/);
  assert.match(read("./crystal-palace/scene/PalaceScene.js"), /StationMarkers\} [^>]*pavilions/);
  const viewer = read("./crystal-palace/scene/1859/Palace1859Viewer.js");
  assert.match(viewer, /planRoute\(this\.charMode\.player, point\)/);
  assert.match(viewer, /leg\.planned !== true\) \{ this\.walkTo\(leg\)/, "floor clicks are planned too");
  assert.match(read("./crystal-palace/app.js"), /ctrl\.world1859\.goal\(\)/);
});
