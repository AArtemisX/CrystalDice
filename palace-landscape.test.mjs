import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  BUILT_ZONES, ROAD_PLAN, Z05_SOLIDS, SOLIDS, OVERHEAD, LANDSCAPE, ZONE_SPAN, landscapeFootprints, canopies, headroomAt, isBuilt, GALLERY_FLOOR,
} from "./crystal-palace/config/landscape.js";
import { BUILDING_COLUMNS } from "./crystal-palace/config/columns-1859.js";
import { BODY, walkObstacles, planRoute, segmentHits } from "./crystal-palace/config/walk-route.js";
import { SPAWN, WALKABLE_RECTS, EXHIBIT_POSITIONS } from "./crystal-palace/config/layout-1859.js";
import { STATIONS, COURIER, stationApproach } from "./crystal-palace/config/lobby-stations.js";
import { CLUE_SPOTS, PHOTO_SPOTS, CAMERA, BOARD, GATE_CAMERA } from "./crystal-palace/config/case-spots.js";
import { PORTALS } from "./crystal-palace/config/portals.js";
import { GATES } from "./crystal-palace/systems/travel.mjs";

const gap = (b, p) => Math.hypot(Math.max(0, Math.abs(p.x - b.x) - b.w / 2), Math.max(0, Math.abs(p.z - b.z) - b.d / 2));
const KEEP = [
  ...CLUE_SPOTS.map((p, i) => [`clue ${i}`, p, 2]), ...PHOTO_SPOTS.map((p, i) => [`photo ${i}`, p, 2]),
  ["case camera", CAMERA, 2], ["case board", BOARD, 2], ["gate camera", GATE_CAMERA, 2],
  ...Object.entries(EXHIBIT_POSITIONS).map(([id, p]) => [id, p, 2]),
  ...[...STATIONS, COURIER].map((s) => [s.id, stationApproach(s), 1.5]),
  ...PORTALS.map((p) => [`portal ${p.id}`, p, 2]), ["spawn", SPAWN, 3],
];

test("all nine zones are built; the road plan covers all nine zones", () => {
  assert.deepEqual(BUILT_ZONES, ["Z01", "Z02", "Z03", "Z04", "Z05", "Z06", "Z07", "Z08", "Z09"]);
  assert.deepEqual([...new Set(ROAD_PLAN.map((p) => p.zone))].sort(), ["Z01", "Z02", "Z03", "Z04", "Z05", "Z06", "Z07", "Z08", "Z09"]);
  for (const item of LANDSCAPE) assert.ok(item.id && item.zone && item.type, JSON.stringify(item));
  assert.equal(new Set(LANDSCAPE.map((i) => i.id)).size, LANDSCAPE.length, "ids are unique");
  for (const item of LANDSCAPE.filter(isBuilt)) {
    const half = item.shape === "disc" ? { w: item.r, d: item.r } : { w: (item.w || 0) / 2, d: (item.d || 0) / 2 };
    const [a, b] = ZONE_SPAN[item.zone];
    assert.ok(item.x - half.w >= a - .01 && item.x + half.w <= b + .01 && Math.abs(item.z) + half.d <= 54.86, item.id);
  }
  // walkable surfaces never collide; only solids become footprints
  assert.ok(ROAD_PLAN.every((p) => p.type === "surface"));
  assert.deepEqual(landscapeFootprints().map((f) => f.id), SOLIDS.map((s) => s.id));
  for (const zone of BUILT_ZONES) assert.ok(SOLIDS.some((s) => s.zone === zone) && OVERHEAD.some((o) => o.zone === zone), zone);
  for (const f of landscapeFootprints()) assert.ok(walkObstacles().includes(walkObstacles().find((o) => o.id === f.id)));
});

test("twin feature trees at (±10, -35): 18-24 m tall, canopy no wider than 10 m", () => {
  const trees = Z05_SOLIDS.filter((s) => s.kind === "feature-tree");
  assert.deepEqual(trees.map((t) => [t.x, t.z]), [[-10, -35], [10, -35]]);
  for (const t of trees) {
    assert.ok(t.h >= 18 && t.h <= 24);
    assert.ok(t.canopy * 2 <= 10);
    // the walk to the archive (x -2..2) stays open under them
    assert.ok(Math.abs(t.x) - t.canopy > 2);
  }
});

test("every crown stays under the roof and clear of the side galleries", () => {
  for (const s of SOLIDS) for (const c of canopies(s)) {
    for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]) {
      const room = headroomAt(c.x + dx * c.r, c.z + dz * c.r);
      assert.ok(c.top + 1 <= room, `${s.id} top ${c.top} at ${(c.x + dx * c.r).toFixed(1)},${(c.z + dz * c.r).toFixed(1)} under ${room}`);
    }
  }
  for (const k of OVERHEAD.filter((o) => o.kind === "basket")) assert.ok(headroomAt(k.x, k.z) === GALLERY_FLOOR && k.y > 4 && k.top === GALLERY_FLOOR, k.id);
  const vines = OVERHEAD.filter((o) => o.kind === "vine");
  for (const v of vines) assert.ok(BUILDING_COLUMNS.some((c) => Math.hypot(c.x - v.x, c.z - v.z) < .05), `${v.id} is on a column`);
  assert.ok(!vines.some((v) => Math.hypot(v.x - CAMERA.mount.x, v.z - CAMERA.mount.z) < 1), "the case camera's column stays bare");
});

test("solids sit on the floor, apart from each other and from every column, stand and stair", () => {
  const mine = landscapeFootprints();
  const others = walkObstacles().filter((o) => !o.landscape);
  for (const [i, f] of mine.entries()) {
    assert.ok(WALKABLE_RECTS.some((r) => f.x - f.w / 2 > r.xMin && f.x + f.w / 2 < r.xMax && f.z - f.d / 2 > r.zMin && f.z + f.d / 2 < r.zMax), f.id);
    for (const o of [...others, ...mine.slice(0, i)]) {
      const apart = Math.max(Math.abs(f.x - o.x) - (f.w + o.w) / 2, Math.abs(f.z - o.z) - (f.d + o.d) / 2);
      assert.ok(apart >= .5, `${f.id} touches ${o.id || `${o.x},${o.z}`}`);
    }
  }
});

test("case spots, stations, exhibits, portals and the spawn keep their room", () => {
  for (const f of landscapeFootprints()) for (const [name, p, room] of KEEP) assert.ok(gap(f, p) >= room, `${f.id} is ${gap(f, p).toFixed(2)} m from ${name}`);
});

test("walks from the door reach every station, case spot, exhibit and portal without touching a bed", () => {
  const targets = [
    ...[...STATIONS, COURIER].map((s) => [s.id, stationApproach(s)]), ...CLUE_SPOTS.map((p, i) => [`clue ${i}`, p]),
    ...PHOTO_SPOTS.map((p, i) => [`photo ${i}`, p]), ["case camera", CAMERA], ["case board", BOARD], ["gate camera", GATE_CAMERA],
    ...Object.entries(EXHIBIT_POSITIONS).filter(([id]) => !id.startsWith("archive") && id !== "crystal-fountain").map(([id, p]) => [id, { x: p.x + 1.4, z: p.z }]),
    ...PORTALS.map((p) => [p.id, p]), ["garden gate", GATES[1]],
    // the far ends of the Z03, Z04, Z06 and Z07 halls and their aisles
    ...[-1, 1].flatMap((s) => [[110, 0], [110, 30], [105, -44], [45, -36], [100, 44], [170, 0], [170, -36], [165, 36], [120, 36], [140, -44], [146.3, -20], [150, 44],
      // the end zones: both ends of the hall, the transept court and the grove behind the Z02/Z08 house
      [243, 0], [243, -39], [243, 39], [205, -44], [226, -32], [219.5, 30], [190, 26], [190, 45], [190, -23], [190, -45], [175.6, -33], [175.6, 40]].map(([x, z]) => [`hall ${s * x},${z}`, { x: s * x, z }])),
  ];
  const boxes = walkObstacles();
  for (const [name, to] of targets) {
    let from = SPAWN;
    for (const leg of planRoute(SPAWN, to)) {
      assert.ok(!boxes.some((b) => segmentHits(from, leg, b, BODY - .01)), `${name}: leg ${from.x.toFixed(1)},${from.z.toFixed(1)} → ${leg.x.toFixed(1)},${leg.z.toFixed(1)}`);
      from = leg;
    }
    assert.ok(Math.hypot(from.x - to.x, from.z - to.z) < .5, `${name} reached`);
  }
});

test("scene: one batch per shape in three layers, no lights, detail off on Low, collision for every solid", () => {
  const src = readFileSync("./crystal-palace/scene/1859/Landscape.js", "utf8");
  assert.ok(!/PointLight|SpotLight|new T\.\w*Light/.test(src), "no lights");
  assert.ok(/detailGroup\.visible = level !== "low"/.test(src));
  assert.ok(/obstacleMesh\(item/.test(src));
  const court = readFileSync("./crystal-palace/scene/1859/WelcomeCourt.js", "utf8");
  assert.ok(court.includes("walls.push(...land.walls)") && court.includes("setQuality:land.setQuality"));
  const viewer = readFileSync("./crystal-palace/scene/1859/Palace1859Viewer.js", "utf8");
  assert.ok(viewer.includes("this.court?.setQuality(quality)") && viewer.includes("mesh.userData.noShadow"));
});

test("end zones: measured headroom, a feature tree in each transept court, both ends mirror", () => {
  // the scan (phase 12.2, .tmp/endscan2.mjs): galleries 6.83 m, transept 31 m, the aisle roof stepping down
  for (const s of [-1, 1]) {
    assert.equal(headroomAt(s * 190, 30), 31);
    assert.equal(headroomAt(s * 190, -15), GALLERY_FLOOR);
    assert.equal(headroomAt(s * 180.5, 0), GALLERY_FLOOR);
    assert.equal(headroomAt(s * 200, 30), GALLERY_FLOOR);
    assert.equal(headroomAt(s * 210, -30), 20.75);
    assert.equal(headroomAt(s * 225, -30), 14.6);
    assert.equal(headroomAt(s * 240, -30), 13.1);
    assert.equal(headroomAt(s * 240, -44), 7.9);
  }
  for (const zone of ["Z02", "Z08"]) {
    const tree = SOLIDS.find((t) => t.zone === zone && t.kind === "feature-tree");
    assert.ok(tree && tree.h >= 18 && tree.canopy * 2 <= 10, zone);
    assert.ok(ROAD_PLAN.some((p) => p.zone === zone && p.shape === "disc" && p.x === tree.x && p.z === tree.z), `${zone} ring walk`);
  }
  const shape = (zone) => SOLIDS.filter((t) => t.zone === zone).map((t) => [Math.abs(t.x), t.z, t.w, t.d].join()).sort();
  assert.deepEqual(shape("Z01"), shape("Z09"));
  assert.deepEqual(shape("Z02"), shape("Z08"));
  for (const zone of ["Z01", "Z02", "Z08", "Z09"]) assert.ok(SOLIDS.filter((t) => t.zone === zone).length >= 10, zone);
});
