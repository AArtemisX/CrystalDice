import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SOFT_CUT_BAND, softenClipping } from "./crystal-palace/scene/soft-cutaway-chunk.js";

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
// the two hard tests from three r170's clipping_planes_fragment (non alpha-to-coverage branch)
const CHUNK = `#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
	#else
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			if ( clipped ) discard;
		#endif
	#endif
#endif`;

test("plan item 2: the cutaway dissolves over a band instead of slicing on a hard edge", () => {
  const chunks = { clipping_planes_fragment: CHUNK };
  assert.equal(softenClipping(chunks), true);
  const soft = chunks.clipping_planes_fragment;
  assert.match(soft, /> plane\.w - SOFT_CUT_BAND \* SOFT_CUT_NOISE \) discard;/);
  // only the cutaway (first plane of the intersection set) dissolves; the floor keep-plane stays sharp
  assert.match(soft, /UNROLLED_LOOP_INDEX == UNION_CLIPPING_PLANES \? SOFT_CUT_BAND \* SOFT_CUT_NOISE : 0\.0/);
  assert.match(soft, /gl_FragCoord\.xy/, "a fixed screen-space pattern, no time term, so it does not flicker");
  assert.ok(SOFT_CUT_BAND >= 1 && SOFT_CUT_BAND <= 2);
  assert.equal(softenClipping(chunks), false, "patching twice is a no-op");
  assert.equal(softenClipping({ clipping_planes_fragment: "unknown" }), false, "an unknown chunk keeps the hard cut");
  assert.match(read("./crystal-palace/scene/PalaceStructure.js"), /import "\.\/soft-cutaway\.js";/);
});

test("plan item 2: the model's glossy iron and wall timber get a matte finish", () => {
  const viewer = read("./crystal-palace/scene/1859/Palace1859Viewer.js");
  for (const name of ["M_Iron_Girder_Rib", "M_Iron_Exterior", "M_Iron_Interior_Column", "M_Timber_Wall"]) assert.match(viewer, new RegExp(`${name}: \\{ roughness: \\.[6-9]`));
  assert.match(viewer, /m\.roughness = Math\.max\(m\.roughness, soft\.roughness\)/);
});

test("plan item 5: a walk that stalls on a wall the planner does not know detours around it", async () => {
  const { BODY, MAX_DETOURS, blockerAhead, planRoute, replanAround } = await import("./crystal-palace/config/walk-route.js");
  const hidden = { x: 110, z: 0, w: .4, d: 3 }; // a wall only the collision mesh has, across the nave's middle
  const hits = (x, z) => Math.abs(x - hidden.x) < hidden.w / 2 + BODY && Math.abs(z - hidden.z) < hidden.d / 2 + BODY;
  const from = { x: 95, z: 0 }, goal = { x: 125, z: 0 };
  let p = { ...from }, route = planRoute(p, goal), learned = [], detours = 0;
  assert.equal(route.length, 1, "the planner walks straight: it cannot see the wall");
  while (route.length) {
    const leg = route.shift();
    let stalled = false;
    for (let guard = 0; guard < 4000 && Math.hypot(leg.x - p.x, leg.z - p.z) > .05; guard++) {
      const d = Math.hypot(leg.x - p.x, leg.z - p.z), step = Math.min(.05, d);
      const next = { x: p.x + (leg.x - p.x) / d * step, z: p.z + (leg.z - p.z) / d * step };
      if (hits(next.x, next.z)) { stalled = true; break; }
      p = next;
    }
    if (!stalled) continue;
    assert.ok(++detours <= MAX_DETOURS, "reaches the goal within the detour budget");
    learned.push(blockerAhead(p, leg));
    route = replanAround(p, goal, learned);
  }
  assert.ok(Math.hypot(p.x - goal.x, p.z - goal.z) < .1, `ended at ${p.x.toFixed(2)},${p.z.toFixed(2)}`);
  assert.ok(detours >= 1);
  const viewer = read("./crystal-palace/scene/1859/Palace1859Viewer.js");
  assert.match(viewer, /leg\.stalled && Math\.abs\(p0\.y\) < 1 && \(this\.learned \?\?= \[\]\)\.length < MAX_DETOURS/);
  assert.match(read("./crystal-palace/scene/1859/character-mode.js"), /t\.stalled = true/);
});
