import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LAYOUTS } from "./crystal-palace/config/palace-layout.js";
import { BUILDING_BOUNDS, OUTER_SPIRALS, PALACE, ZONES } from "./crystal-palace/config/layout-1859.js";
import { BUILDING_COLUMNS } from "./crystal-palace/config/columns-1859.js";
import { planRoute, walkObstacles, segmentHits, BODY } from "./crystal-palace/config/walk-route.js";
import { BOUNDS_1859 } from "./crystal-palace/social-space.mjs";
import { parseVisit } from "./crystal-palace/data/visit-session.js";

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");

test("the 1859 building is open end to end as the central hall plus six exploration halls", () => {
  const halls = ZONES.filter((zone) => zone.explore);
  assert.deepEqual(halls.map((zone) => zone.id).sort(), ["east-end", "east-nave", "east-transept", "west-end", "west-nave", "west-transept"]);
  // the halls tile the building beyond the central zone without gaps
  for (const side of [-1, 1]) {
    const spans = halls.filter((zone) => Math.sign(zone.bounds.xMin + zone.bounds.xMax) === side).map((zone) => [Math.abs(zone.bounds.xMin), Math.abs(zone.bounds.xMax)].sort((a, b) => a - b)).sort((a, b) => a[0] - b[0]);
    assert.equal(spans[0][0], PALACE.openHalfLength);
    for (let i = 1; i < spans.length; i++) assert.equal(spans[i][0], spans[i - 1][1]);
    assert.equal(spans[spans.length - 1][1], PALACE.buildingHalfLength);
  }
  assert.equal(BUILDING_BOUNDS.xMax, PALACE.buildingHalfLength);
  assert.ok(BOUNDS_1859.xMin <= -PALACE.buildingHalfLength && BOUNDS_1859.xMax >= PALACE.buildingHalfLength, "server accepts the whole building");
  assert.equal(LAYOUTS.classic.ZONES.filter((zone) => !zone.open).length, 2, "the classic palace keeps its closed ends");
});

test("measured columns cover all nine zones and none stands in an exploration walkway down the nave", () => {
  assert.ok(BUILDING_COLUMNS.length > 500);
  assert.ok(BUILDING_COLUMNS.some((c) => c.x < -240) && BUILDING_COLUMNS.some((c) => c.x > 240));
  for (const c of BUILDING_COLUMNS) assert.ok(Math.abs(c.z) < 47 && Math.abs(c.x) <= 245.1);
  assert.equal(OUTER_SPIRALS.length, 4);
});

test("planned walks cross the whole building without touching a column, stair or decoration", () => {
  const points = [{ x: 0, z: 50 }, { x: -240, z: 30 }, { x: 234, z: -44 }, { x: -190, z: 0 }, { x: 190, z: 10 }, { x: -100, z: -44 }, { x: 70, z: 20 }];
  for (const a of points) for (const b of points) {
    if (a === b) continue;
    const route = planRoute(a, b);
    let from = a;
    for (const leg of route) {
      for (const box of walkObstacles()) assert.ok(!segmentHits(from, leg, box, BODY - .01), `${a.x},${a.z} → ${b.x},${b.z} hits ${box.x},${box.z}`);
      from = leg;
    }
    assert.ok(Math.hypot(from.x - b.x, from.z - b.z) < .01);
  }
});

test("hall map and building map: the minimap switches once the player leaves the central hall", () => {
  const map = read("./crystal-palace/systems/minimap.js");
  assert.match(map, /export const MAP_VIEWS = Object\.freeze\(\{ hall: WORLD_BOUNDS, building: BUILDING_BOUNDS \|\| WORLD_BOUNDS \}\)/);
  assert.match(map, /Math\.abs\(player\.x\) > PALACE\.halfLength \+ 1 \? "building" : "hall"/);
  const app = read("./crystal-palace/app.js");
  assert.match(app, /playerMarkerTransform\(MAP_LAYOUTS\[view\], ctrl\.player\)/);
  assert.match(app, /view=\$\{mapView\}/);
  assert.match(read("./crystal-palace/ui/Minimap.js"), /MAP_VIEWS\[view\]/);
  assert.ok(parseVisit({ schemaVersion: 1, x: 30, z: 0, heading: 0, savedAt: Date.now() }), "a visit inside the hall still restores");
});
