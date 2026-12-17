import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { STATIONS, stationApproach } from "./crystal-palace/config/lobby-stations.js";
import { EXHIBIT_POSITIONS, WALKABLE_RECTS, EXTRA_OBSTACLES, INTERIOR_COLUMNS, ZONES, CARD_GALLERY_OFFSET, OUTER_SPIRALS } from "./crystal-palace/config/layout-1859.js";
import { PLAZAS, HALL_GARDENS, PLAZA_HALF, plazaFootprints, plazaStation } from "./crystal-palace/config/garden-plazas.js";
import { BUILDING_COLUMNS } from "./crystal-palace/config/columns-1859.js";
import { boothFootprints, STREET_TREES } from "./crystal-palace/config/station-booths.js";
import { planRoute, welcomeFootprints, BODY } from "./crystal-palace/config/walk-route.js";

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
const overlaps = (a, b, gap = 0) => Math.abs(a.x - b.x) * 2 < a.w + b.w + gap * 2 && Math.abs(a.z - b.z) * 2 < a.d + b.d + gap * 2;
const transept = WALKABLE_RECTS.find((r) => r.id === "central-transept");
const atrium = ZONES.find((z) => z.id === "atrium").bounds;

test("the atrium gets an AI Lab, a Learning Centre and an Exhibition Hall, each on its own plaza", () => {
  const plazaStations = STATIONS.filter((s) => s.plaza);
  assert.deepEqual(plazaStations.map((s) => s.id), ["lab", "learning", "exhibition"]);
  assert.deepEqual(plazaStations.map((s) => s.href || s.dialog), ["power-lab.html", "learning.html", "exhibit-guide"]);
  for (const s of plazaStations) {
    const plaza = PLAZAS.find((p) => p.station === s.id);
    assert.ok(Math.abs(s.x - plaza.x) < PLAZA_HALF.a && Math.abs(s.z - plaza.z) < PLAZA_HALF.b, `${s.id} ring on its plaza`);
    assert.deepEqual(stationApproach(s), plazaStation(s.id).approach);
  }
  assert.match(read("./crystal-palace/ui/StationGuide.js"), /<dialog id="exhibit-guide"/);
  assert.match(read("./crystal-palace/app.js"), /StationGuide\} onWalk=\$\{walkToStation\} onExhibit=\$\{onStandClick\}/);
});

test("plazas sit in the open atrium, clear of stairs, columns, exhibits, the aisle and each other", () => {
  for (const p of PLAZAS) {
    const box = { x: p.x, z: p.z, w: PLAZA_HALF.a * 2, d: PLAZA_HALF.b * 2 };
    assert.ok(box.x - box.w / 2 > transept.xMin + BODY && box.x + box.w / 2 < transept.xMax - BODY, `${p.id} inside the transept`);
    assert.ok(box.z - box.d / 2 > atrium.zMin && box.z + box.d / 2 < atrium.zMax, `${p.id} inside the atrium zone`);
    assert.ok(Math.abs(box.x) - box.w / 2 > 4, `${p.id} leaves the central aisle open`);
    for (const o of EXTRA_OBSTACLES) assert.ok(!overlaps(box, { x: o.x, z: o.z, w: o.r * 2, d: o.r * 2 }, BODY * 2), `${p.id} clear of the spiral stairs`);
    for (const c of INTERIOR_COLUMNS) assert.ok(!overlaps(box, { x: c.x, z: c.z, w: .5, d: .5 }), `${p.id} clear of a column`);
    for (const e of Object.values(EXHIBIT_POSITIONS)) assert.ok(!overlaps(box, { x: e.x, z: e.z, w: 3.4, d: 3.4 }), `${p.id} clear of the exhibit at ${e.x},${e.z}`);
    assert.ok(!overlaps(box, { x: CARD_GALLERY_OFFSET.x, z: CARD_GALLERY_OFFSET.z - 20, w: 12, d: 10 }), `${p.id} clear of the card gallery`);
  }
  const garden = plazaFootprints(), all = [...garden, ...boothFootprints(), ...welcomeFootprints()];
  for (const box of garden) {
    const plaza = [...PLAZAS, ...HALL_GARDENS].find((p) => Math.abs(box.x - p.x) <= PLAZA_HALF.a && Math.abs(box.z - p.z) <= PLAZA_HALF.b);
    assert.ok(plaza || box.kind === "crystal-fountain", `${box.kind} at ${box.x},${box.z} stands on a plaza`);
    for (const s of STATIONS) {
      assert.ok(!overlaps(box, { x: s.x, z: s.z, w: 1.96, d: 1.96 }), `${box.kind} clear of the ${s.id} ring`);
      const stop = stationApproach(s);
      assert.ok(!overlaps(box, { x: stop.x, z: stop.z, w: 0, d: 0 }, BODY), `${box.kind} clear of the ${s.id} stop`);
    }
    for (const other of all) if (other !== box) assert.ok(!overlaps(box, other), `${box.kind} overlaps ${other.kind} at ${box.x},${box.z}`);
  }
  for (const t of STREET_TREES) assert.ok(t.x - .25 > -transept.xMax && t.x + .25 < transept.xMax, "street grove inside the transept");
});

test("each exploration hall has a garden down the open middle of the nave, clear of columns and stairs", () => {
  const halls = ZONES.filter((zone) => zone.explore);
  assert.equal(HALL_GARDENS.length, halls.length);
  for (const g of HALL_GARDENS) {
    const box = { x: g.x, z: g.z, w: PLAZA_HALF.a * 2, d: PLAZA_HALF.b * 2 };
    const hall = halls.find((zone) => g.x - PLAZA_HALF.a > zone.bounds.xMin && g.x + PLAZA_HALF.a < zone.bounds.xMax);
    assert.ok(hall, `${g.id} inside one hall`);
    assert.ok(PLAZA_HALF.b + BODY * 2 < 8.53, "room to walk between the garden and the column rows");
    for (const c of BUILDING_COLUMNS) assert.ok(!overlaps(box, { x: c.x, z: c.z, w: .5, d: .5 }, BODY * 2), `${g.id} clear of column ${c.x},${c.z}`);
    for (const o of OUTER_SPIRALS) assert.ok(!overlaps(box, { x: o.x, z: o.z, w: o.r * 2, d: o.r * 2 }, BODY * 2), `${g.id} clear of the spiral stairs`);
  }
  assert.equal(new Set(HALL_GARDENS.map((g) => g.variant % 3)).size, 3, "three garden layouts in turn");
});

test("each plaza station can be walked to from the entrance and from the other plazas", () => {
  const stops = STATIONS.filter((s) => s.plaza).map((s) => ({ id: s.id, ...stationApproach(s) }));
  for (const a of [{ id: "spawn", x: 0, z: 50 }, ...stops]) for (const b of stops) {
    const route = planRoute(a, b);
    const end = route[route.length - 1];
    assert.ok(Math.hypot(end.x - b.x, end.z - b.z) < .01, `${a.id} → ${b.id} reaches the stop`);
    assert.ok(route.length <= 6, `${a.id} → ${b.id} in ${route.length} legs`);
  }
});

test("the 1859 court builds the garden plazas with collision and hides clusters behind the player", () => {
  const court = read("./crystal-palace/scene/1859/WelcomeCourt.js");
  assert.match(court, /gardenPlazas\(\)/);
  assert.match(court, /walls\.push\(\.\.\.gardens\.walls\)/);
  assert.match(court, /gardens\.updateVisibility/);
  const gardens = read("./crystal-palace/scene/1859/GardenPlazas.js");
  assert.match(gardens, /for \(const box of plazaFootprints\(\)\)/);
  assert.match(gardens, /crystalFountain\(CENTRE_FOUNTAIN\.x, CENTRE_FOUNTAIN\.z, CENTRE_FOUNTAIN\.r\)/);
  assert.match(gardens, /g\.group\.visible = !far && \(player\.y > 5 \|\| depth < g\.reach\)/);
  assert.match(read("./crystal-palace/scene/1859/StationBooths.js"), /for \(const t of STREET_TREES\) tree/);
});
