// Step 2d: walk layout for the 1859 model (crystal-palace/config/layout-1859.js).
import test from "node:test";
import assert from "node:assert/strict";
import { INTERACT_RADIUS, LAYOUTS, SPAWN as ACTIVE_SPAWN, zoneIn } from "./crystal-palace/config/palace-layout.js";
import { EXHIBITS, exhibitInteractRadius, exhibitsFor } from "./crystal-palace/config/exhibits.js";
import { validatePalaceConfig } from "./crystal-palace/config/validate-config.js";
import { buildCollisionWorld, isWalkable, moveWithCollision } from "./crystal-palace/systems/collision.js";
import { PalaceSocialSpace } from "./crystal-palace/social-space.mjs";

const L = LAYOUTS["1859"];
const world = buildCollisionWorld({ layout: L });
const exhibits = exhibitsFor("1859");

test("node (and the server) default to the classic layout and exhibit positions", () => {
  assert.deepEqual(ACTIVE_SPAWN, LAYOUTS.classic.SPAWN);
  assert.deepEqual(EXHIBITS, exhibitsFor("classic"));
});

test("1859 layout validates: zones, spawn on open floor, no stand on a column or stair", () => {
  assert.deepEqual(validatePalaceConfig({ layout: L }), []);
  assert.deepEqual(validatePalaceConfig({ layout: LAYOUTS.classic }), []);
});

test("1859 layout matches the measured model: wings end at ±47.55, only the transept reaches ±54.86", () => {
  for (const r of L.WALKABLE_RECTS) {
    assert.ok(r.zMin > -54.86 && r.zMax < 54.86);
    assert.ok(r.xMin >= -L.PALACE.buildingHalfLength && r.xMax <= L.PALACE.buildingHalfLength, "inside the glazed end walls");
  }
  // plan item 4: the whole building is open, as six exploration halls beyond the central zone
  assert.equal(L.ZONES.filter((zone) => !zone.open).length, 0);
  assert.equal(L.ZONES.filter((zone) => zone.explore).length, 6);
  assert.equal(isWalkable(world, -200, 20), true, "west of the central zone");
  assert.equal(isWalkable(world, 240, -40), true, "east end");
  assert.equal(isWalkable(world, 250, 0), false, "beyond the end wall");
  assert.equal(isWalkable(world, 25, 50), false, "beyond the wing wall");
  assert.equal(isWalkable(world, 25, 46), true, "inside the wing");
  assert.equal(isWalkable(world, 0, 53.5), true, "transept by the road door");
  assert.ok(L.INTERIOR_COLUMNS.length > 40);
  for (const c of L.INTERIOR_COLUMNS) assert.ok(Math.abs(c.x) >= 18.28, `column (${c.x}, ${c.z}) in the column-free transept`);
  assert.equal(L.EXTRA_OBSTACLES.filter((o) => o.kind === "spiral").length, 4);
});

test("every exhibit keeps its content and only moves", () => {
  const classic = exhibitsFor("classic");
  assert.equal(exhibits.length, classic.length);
  exhibits.forEach((item, i) => {
    const { x, z, ...rest } = item;
    const { x: cx, z: cz, ...classicRest } = classic[i];
    assert.deepEqual(rest, classicRest);
    assert.ok(L.EXHIBIT_POSITIONS[item.id], `${item.id} has a 1859 position`);
  });
});

test("every 1859 exhibit is reachable from spawn and every open zone can be entered", () => {
  const h = .5;
  const key = (x, z) => `${Math.round(x / h)},${Math.round(z / h)}`;
  const start = { x: L.SPAWN.x, z: L.SPAWN.z };
  assert.ok(isWalkable(world, start.x, start.z));
  const seen = new Map([[key(start.x, start.z), start]]);
  const queue = [start];
  while (queue.length) {
    const p = queue.pop();
    for (const [dx, dz] of [[h, 0], [-h, 0], [0, h], [0, -h]]) {
      const next = moveWithCollision(world, p, dx, dz);
      if (Math.hypot(next.x - p.x - dx, next.z - p.z - dz) > 1e-3) continue;
      const k = key(next.x, next.z);
      if (seen.has(k)) continue;
      seen.set(k, next);
      queue.push(next);
    }
  }
  const cells = [...seen.values()];
  for (const item of exhibits) {
    const reach = exhibitInteractRadius(item, INTERACT_RADIUS);
    assert.ok(cells.some((p) => Math.hypot(p.x - item.x, p.z - item.z) <= reach - .1), `${item.id} reachable`);
  }
  for (const zone of L.ZONES) {
    const entered = cells.some((p) => zoneIn(L.ZONES, p.x, p.z)?.id === zone.id);
    assert.equal(entered, zone.open, `${zone.id} entered=${entered}`);
  }
});

test("server keeps each building's players apart and validates against their own floor", () => {
  const space = new PalaceSocialSpace();
  const a = { id: "a" };
  const b = { id: "b" };
  const joinedA = space.join(a, { display_name: "A" }, { palace: "1859" });
  assert.deepEqual([joinedA.members[0].x, joinedA.members[0].z], [L.SPAWN.x, L.SPAWN.z]);
  space.join(b, { display_name: "B" }, {});
  assert.equal(space.move(a, { x: 0, z: 48.5, heading: 0 }).members.length, 1, "1859 sees only 1859 members");
  assert.equal(space.move(b, { x: LAYOUTS.classic.SPAWN.x, z: LAYOUTS.classic.SPAWN.z, heading: 0 }).members.length, 1);
  // z = 48.5 is open floor in 1859 but outside the classic palace.
  assert.throws(() => space.move(b, { x: 0, z: 48.5, heading: 0 }), /INVALID_PALACE_POSITION/);
  // Re-joining in the other building moves the member to that building's spawn.
  const switched = space.join(a, {}, {});
  assert.equal(switched.members.length, 2);
  assert.ok(switched.members.some((m) => m.id === "a" && m.z === LAYOUTS.classic.SPAWN.z));
  assert.ok(switched.members.every((m) => !("layout" in m)));
});
