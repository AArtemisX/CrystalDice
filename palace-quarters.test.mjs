import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { QUARTERS, quarterFootprints } from "./crystal-palace/config/quarters.js";
import { BODY, walkObstacles, planRoute, segmentHits } from "./crystal-palace/config/walk-route.js";
import { stationApproach } from "./crystal-palace/config/lobby-stations.js";
import { SPAWN, WALKABLE_RECTS } from "./crystal-palace/config/layout-1859.js";
import { SIDE_X, D } from "./crystal-palace/config/station-booths.js";

test("all eight wing courtyards fit between the original structures",()=>{
  assert.deepEqual(QUARTERS.map(q=>q.id),["Z01","Z02","Z03","Z04","Z06","Z07","Z08","Z09"]);
  const parts=quarterFootprints();
  assert.deepEqual(walkObstacles().filter(p=>p.u !== undefined),parts);
  const original=walkObstacles().filter(p=>p.u === undefined);
  for(const [i,p] of parts.entries()){
    assert(WALKABLE_RECTS.some(r=>p.x-p.w/2>r.xMin && p.x+p.w/2<r.xMax && p.z-p.d/2>r.zMin && p.z+p.d/2<r.zMax));
    for(const b of [...original,...parts.slice(0,i)]){
      assert(Math.abs(p.x-b.x)*2>=p.w+b.w || Math.abs(p.z-b.z)*2>=p.d+b.d, JSON.stringify([p,b]));
    }
  }
  assert(Math.abs(SIDE_X-D/2-5.35)<1e-6);
});

test("each guided walk reaches the viewing medallion without clipping a fixture",()=>{
  for(const q of QUARTERS){
    const end=stationApproach(q);
    assert.deepEqual(end,{x:q.x,z:q.z});
    let start=SPAWN;
    for(const step of planRoute(start,end)){
      assert(!walkObstacles().some(b=>segmentHits(start,step,b,BODY)),q.id);
      start=step;
    }
    assert(Math.hypot(start.x-end.x,start.z-end.z)<.3,q.id);
    assert((q.z-q.cz)*Math.cos(q.yaw)>0);
  }
});

test("corner towers clear the side gallery over Z02 and Z08; Z04 keeps its tall spire", async () => {
  const { QUARTERS: all, towerFor, TOWER_TOP, GALLERY_UNDERSIDE } = await import("./crystal-palace/config/quarters.js");
  const kind = Object.fromEntries(all.map((q) => [q.id, towerFor(q)]));
  assert.deepEqual(kind, { Z01: null, Z02: "low", Z03: null, Z04: "tall", Z06: null, Z07: null, Z08: "low", Z09: null });
  assert.ok(TOWER_TOP.low <= GALLERY_UNDERSIDE - .5, "the cupola stays at least 0.5 m under the gallery");
  assert.equal(TOWER_TOP.tall, 8.45);
  // the scene draws the same heights the config states
  const src = readFileSync("crystal-palace/scene/1859/Quarters.js", "utf8");
  assert.match(src, /const tower=towerFor\(q\)/);
  assert.match(src, /ball:\[6\.1,\.14\]/);   // 6.1 + 0.14 = 6.24
  assert.match(src, /ball:\[8\.28,\.17\]/);  // 8.28 + 0.17 = 8.45
});
