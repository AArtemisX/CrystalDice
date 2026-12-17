import * as T from "three";
import { createShapes, createBatcher, seeded, AUTUMN, contactShadows, obstacleMesh } from "./kit.js";
import { ROAD_PLAN, SOLIDS, OVERHEAD, BUILT_ZONES, ZONE_SPAN } from "../../config/landscape.js";

// Phase 12.2 landscape of the built zones (Z05, then Z04 and Z06): stone walks on the floor, feature trees, palm
// islands, cypress borders, bay planters, hedges, hanging baskets and column vines, all from
// config/landscape.js. Three batches, one InstancedMesh per shape in each:
//   ground - flat walks and discs: receive shadow, cast none
//   base   - beds, trunks and canopies: cast shadow
//   detail - flowers, blossom, lanterns, paving joints: no shadow, hidden on the Low quality preset
// Each built zone is its own group of these batches, drawn only while the player is within reach of it.
// No lights and no new material per plant.

const STONE = "#f0e6d6", JOINT = "#dccdb6", MINT = "#36c9bb", GOLD = "#ffb444";
const CREAM = "#f6ead2", GRASS = "#8ccf72", BARK = "#8a5a3b", PALM_BARK = ["#b98a5e", "#a87a50"];
const GREENS = ["#6cbf4f", "#5aa845", "#7fcd5e"], SAGE = ["#7fc38f", "#96d39c", "#6bb07f"];
const PALM = ["#5db479", "#4fa26b", "#73c48a"], DEEP = ["#3f8a5a", "#4c9a66"];
const BLOOM = ["#ffb3c7", "#fff0f5", "#ffd27a", "#f26e58", "#ac8cfa"];
const ZONE_BLOOM = {
  Z04: ["#b9a7f5", "#f4f1ff", "#8fb7f0", "#d6b8f2", "#f7c9da"], // tailor's garden: lavender, white, sky blue
  Z06: ["#ffb347", "#ffd27a", "#f26e58", "#ffe7b0", "#f59fa0"], // market lane: marigold, apricot, coral
  Z03: ["#ff5f8f", "#ffb03b", "#ffe066", "#c86bfa", "#ff8a5c"], // festival yard: raspberry, saffron, lemon, violet
  Z07: ["#7fd6c2", "#fff4e0", "#f7b7a3", "#ffe59a", "#a8d8f0"], // friends' cafe: mint, cream, peach, butter, sky
  Z01: ["#ff9ec4", "#fff0f5", "#ffc2a8", "#f7d9ff", "#ffd27a"], // flower house: rose, blush, peach, lilac, honey
  Z02: ["#c8455a", "#f3e6c8", "#6d7bb8", "#e8a33d", "#9d6bc4"], // detective office: claret, parchment, ink blue, brass
  Z08: ["#7fa8f0", "#f4f1ff", "#b9a7f5", "#ffe59a", "#8fd3e8"], // AI library: periwinkle, paper white, lavender, lamp gold
  Z09: ["#78ced8", "#e8fbff", "#a8d8f0", "#c6f0dc", "#ffe7b0"], // water garden: lagoon, foam, sky, sea glass, sand
};
const LAYER_Y = { spine: .012, spur: .012, walk: .012, main: .016, ring: .02, stop: .028 };
const CROSSING = .005; // north-south walks sit this much above east-west ones, so crossings never flicker
const REACH = 60;      // draw a zone while the player is within this many metres of it

export function landscape() {
  const root = new T.Group(), walls = [], zones = [];
  root.name = "landscape-12.2";
  const shapes = createShapes();
  let b, g, f, spots, bloom = BLOOM; // the current zone's batches, set per zone below

  // ---- walks ------------------------------------------------------------------------------------------
  function walkway(p) {
    const y = (LAYER_Y[p.layer] ?? .012) + (p.shape !== "disc" && p.d > p.w ? CROSSING : 0);
    if (p.shape === "disc") {
      g("disc", STONE, p.x, y, p.z, p.r, .008, p.r);
      g("ring", p.layer === "ring" ? GOLD : MINT, p.x, y + .004, p.z, p.r - .06, p.r - .06, .5, Math.PI / 2);
      return;
    }
    g("box", STONE, p.x, y, p.z, p.w, .008, p.d);
    const along = p.d > p.w; // long axis
    const len = along ? p.d : p.w, half = (along ? p.w : p.d) / 2;
    for (const s of [-1, 1]) {
      const tint = p.layer === "main" ? GOLD : MINT;
      if (along) g("box", tint, p.x + s * (half - .06), y + .003, p.z, .1, .006, p.d);
      else g("box", tint, p.x, y + .003, p.z + s * (half - .06), p.w, .006, .1);
    }
    for (let t = -len / 2 + 1.8; t < len / 2 - .5; t += 1.8) { // paving joints
      if (along) f("box", JOINT, p.x, y + .003, p.z + t, p.w - .3, .006, .04);
      else f("box", JOINT, p.x + t, y + .003, p.z, .04, .006, p.d - .3);
    }
  }

  // ---- plants ------------------------------------------------------------------------------------------
  function trunk(x, z, h, r, color = BARK) {
    b("cyl", color, x, h / 2, z, r, h, r);
    b("cone", color, x, .35, z, r * 1.9, .7, r * 1.9); // root flare
  }

  function roundTree(x, z, h, tones, rnd) {
    trunk(x, z, h * .58, h * .035);
    const main = h * .2, side = h * .13, ring = h * .17;
    b("leaf", tones[0], x, h - main, z, main * 1.1, main, main * 1.1);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + rnd() * .4;
      b("leaf", tones[(i + 1) % 3], x + Math.cos(a) * ring, h * (.62 + rnd() * .08), z + Math.sin(a) * ring, side, side * .9, side, rnd(), rnd() * 3, 0);
    }
    for (let i = 0; i < 9; i++) { // fruit or blossom dots
      const a = i * 2.4, d = ring + side * .8;
      f("ball", bloom[(i + (tones === GREENS ? 2 : 0)) % BLOOM.length], x + Math.cos(a) * d, h * (.6 + .1 * Math.sin(i * 1.7)), z + Math.sin(a) * d, h * .014, h * .014, h * .014);
    }
  }
  function palm(x, z, h, rnd) {
    const lean = (rnd() - .5) * .5, dir = rnd() * Math.PI * 2;
    const segments = 7, seg = h / segments;
    for (let i = 0; i < segments; i++) {
      const t = (i + .5) / segments, off = lean * t * t * h * .12;
      const r = .34 - .14 * t;
      b("cyl", PALM_BARK[i % 2], x + Math.cos(dir) * off, (i + .5) * seg, z + Math.sin(dir) * off, r, seg * 1.02, r);
    }
    const top = lean * h * .12, cx = x + Math.cos(dir) * top, cz = z + Math.sin(dir) * top;
    const reach = h * .3;
    for (let i = 0; i < 10; i++) {
      const yaw = i * .628 + rnd() * .2, pitch = .35 + (i % 2) * .3, len = reach / Math.cos(pitch) * .95;
      b("leaf", PALM[i % 3], cx + Math.sin(yaw) * Math.cos(pitch) * len / 2, h - Math.sin(pitch) * len / 2 + .3, cz + Math.cos(yaw) * Math.cos(pitch) * len / 2,
        .55, .07, len / 2, pitch, yaw, 0);
    }
    for (let i = 0; i < 4; i++) { // young fronds standing up
      const yaw = i * 1.57 + .4, len = h * .14;
      b("leaf", PALM[2], cx + Math.sin(yaw) * len * .3, h + .3, cz + Math.cos(yaw) * len * .3, .35, .06, len / 2, -.7, yaw, 0);
    }
    for (let i = 0; i < 4; i++) b("ball", "#c98a4a", cx + Math.cos(i * 1.6) * .35, h - .35, cz + Math.sin(i * 1.6) * .35, .2, .2, .2);
  }
  function cypress(x, z, h) {
    trunk(x, z, h * .2, .16);
    b("leaf", DEEP[0], x, h * .45, z, 1.1, h * .37, 1.1);
    b("leaf", DEEP[1], x, h * .78, z, .78, h * .22, .78);
  }
  function shrub(x, z, h, rnd, flowers = true) {
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + rnd(), d = h * .3;
      b("leaf", GREENS[i], x + Math.cos(a) * d, h * .45, z + Math.sin(a) * d, h * .45, h * .42, h * .45, rnd(), rnd() * 3, 0);
    }
    if (flowers) for (let i = 0; i < 8; i++) {
      const a = i * .8 + rnd(), d = h * .45;
      f("petal", bloom[i % BLOOM.length], x + Math.cos(a) * d, h * (.55 + rnd() * .3), z + Math.sin(a) * d, .09, .09, .09);
    }
  }
  function fern(x, z, h, rnd) {
    for (let i = 0; i < 8; i++) {
      const yaw = i * .785 + rnd() * .3, len = h * 1.1, pitch = -.75;
      b("leaf", i % 2 ? "#4f9f62" : "#64b373", x + Math.sin(yaw) * Math.cos(pitch) * len / 2, -Math.sin(pitch) * len / 2 + .45, z + Math.cos(yaw) * Math.cos(pitch) * len / 2,
        .2, .05, len / 2, pitch, yaw, 0);
    }
  }
  function plant(p, x, z, rnd) {
    if (p.kind === "palm") palm(x, z, p.h, rnd);
    else if (p.kind === "cypress") cypress(x, z, p.h);
    else if (p.kind === "shrub") shrub(x, z, p.h, rnd);
    else if (p.kind === "fern") fern(x, z, p.h, rnd);
    else roundTree(x, z, p.h, p.kind === "autumn" ? AUTUMN[(p.tone || 0) % AUTUMN.length] : GREENS, rnd);
  }
  function flowerBed(item, rnd, count) {
    const plants = item.plants || [];
    for (let n = 0, tries = 0; n < count && tries < count * 6; tries++) {
      const u = (rnd() - .5) * (item.w - .6), v = (rnd() - .5) * (item.d - .6);
      if (plants.some((p) => Math.hypot(u - p.dx, v - p.dz) < .7)) continue;
      const c = bloom[n % BLOOM.length];
      f("petal", c, item.x + u, .55, item.z + v, .1, .1, .1);
      f("ball", GOLD, item.x + u, .58, item.z + v, .045, .045, .045);
      n++;
    }
  }

  // ---- solids -----------------------------------------------------------------------------------------
  function featureTree(t) {
    const { x, z, h } = t, rnd = seeded(Math.round(x * 31 + z * 7));
    // round raised bed with a brass trim, flowers all the way round
    b("disc", CREAM, x, .225, z, 2.2, .45, 2.2);
    b("disc", GRASS, x, .47, z, 2.02, .05, 2.02);
    b("ring", GOLD, x, .45, z, 2.2, 2.2, .7, Math.PI / 2);
    for (let i = 0; i < 28; i++) {
      const a = i * Math.PI * 2 / 28, d = 1.75;
      f("petal", bloom[i % BLOOM.length], x + Math.cos(a) * d, .58, z + Math.sin(a) * d, .11, .11, .11);
    }
    // trunk and five limbs
    b("cone", BARK, x, .9, z, 1.25, 1.8, 1.25);
    b("cyl", BARK, x, 5, z, .62, 10, .62);
    b("cyl", BARK, x, 11.2, z, .46, 3, .46);
    for (let i = 0; i < 5; i++) {
      const yaw = i * 1.257 + .3, tilt = .72, len = 5.2, y0 = 9;
      b("cyl", BARK, x + Math.sin(yaw) * Math.sin(tilt) * len / 2, y0 + Math.cos(tilt) * len / 2, z + Math.cos(yaw) * Math.sin(tilt) * len / 2, .26, len, .26, tilt, yaw, 0);
    }
    // canopy: three layers of blobs, 4.8 m reach, top at h
    const layers = [[12.6, 2.8, 2.0, 7], [15.6, 2.0, 2.1, 6]];
    for (const [y, ring, r, n] of layers) for (let i = 0; i < n; i++) {
      const a = i * Math.PI * 2 / n + y;
      b("leaf", SAGE[i % 3], x + Math.cos(a) * ring, y + (rnd() - .5) * .6, z + Math.sin(a) * ring, r, r * .82, r, rnd(), rnd() * 3, 0);
    }
    b("leaf", SAGE[1], x, h - 2.2, z, 2.2, 2.2 * .95, 2.2);
    for (let i = 0; i < 70; i++) { // blossom on the canopy
      const a = rnd() * Math.PI * 2, y = 11.4 + rnd() * 8.6, ring = Math.min(4.6, 2.2 + (1 - Math.abs(y - 14) / 7) * 2.6);
      f("petal", bloom[i % 3], x + Math.cos(a) * ring, y, z + Math.sin(a) * ring, .28, .28, .28);
    }
    for (let i = 0; i < 8; i++) { // lanterns on strings under the canopy
      const a = i * .785 + .2, d = 3.2;
      f("cyl", "#235567", x + Math.cos(a) * d, 10.4, z + Math.sin(a) * d, .015, 1.4, .015);
      f("glow", i % 2 ? "#ffe9a8" : "#ffc7a8", x + Math.cos(a) * d, 9.6, z + Math.sin(a) * d, .24, .3, .24);
    }
    spots.push([x, z, 6.5, 6.5]);
  }
  function raisedBed(item, rnd) {
    const planter = item.kind === "planter";
    const height = planter ? .7 : .42;
    b("box", CREAM, item.x, height / 2, item.z, item.w, height, item.d);
    if (planter) b("box", GOLD, item.x, height - .08, item.z, item.w + .06, .08, item.d + .06);
    else b("box", MINT, item.x, height - .02, item.z, item.w + .04, .04, item.d + .04);
    b("box", GRASS, item.x, height + .02, item.z, item.w - .26, .06, item.d - .26);
    for (const p of item.plants || []) plant(p, item.x + p.dx, item.z + p.dz, rnd);
    flowerBed(item, rnd, Math.round(item.w * item.d * (planter ? 1.6 : 1.1)));
    spots.push([item.x, item.z, item.w + 1.4, item.d + 1.4]);
  }
  function hedge(item, rnd) {
    b("box", "#4e9a62", item.x, item.h / 2, item.z, item.w, item.h, item.d);
    b("box", "#63b174", item.x, item.h, item.z, item.w * .9, .08, item.d * .96);
    const along = item.d > item.w, len = along ? item.d : item.w;
    for (let t = -len / 2 + .3; t < len / 2; t += .45) {
      const c = bloom[Math.floor(rnd() * 3)];
      f("petal", c, item.x + (along ? (rnd() - .5) * .3 : t), item.h + .06, item.z + (along ? t : (rnd() - .5) * .3), .08, .08, .08);
    }
    spots.push([item.x, item.z, item.w + .8, item.d + .8]);
  }
  function solids(list) {
    for (const item of list) {
      const rnd = seeded(Math.round(item.x * 53 + item.z * 17) + 7);
      if (item.kind === "feature-tree") featureTree(item);
      else if (item.kind === "hedge") hedge(item, rnd);
      else raisedBed(item, rnd);
      const wall = obstacleMesh(item, 1.4);
      walls.push(wall);
      root.add(wall);
    }
  }

  // ---- overhead -------------------------------------------------------------------------------------
  function overhead(list) {
    for (const k of list.filter((o) => o.kind === "basket")) {
      const rnd = seeded(Math.round(k.x * 11 + k.z * 13));
      b("box", "#235567", k.x, k.top - .06, k.z, .34, .12, .34);           // bracket under the gallery floor
      b("cyl", "#235567", k.x, (k.top + k.y) / 2, k.z, .02, k.top - k.y, .02); // chain
      b("pot", "#d9a86c", k.x, k.y - .18, k.z, .46, .36, .46);
      b("leaf", GREENS[0], k.x, k.y, k.z, .52, .26, .52);
      for (let i = 0; i < 7; i++) { // trailing strands of flat leaves, shorter toward the back
        const a = i * .9 + rnd() * .3, n = 4 + (i % 3);
        for (let j = 0; j < n; j++) {
          const s = .2 - j * .018, out = .44 + j * .02;
          b("petal", GREENS[(i + j) % 3], k.x + Math.cos(a) * out, k.y - .2 - j * .24, k.z + Math.sin(a) * out, s, s * .35, s * .8, .4 + rnd() * .6, a + rnd(), 0);
        }
        f("petal", bloom[i % BLOOM.length], k.x + Math.cos(a) * .35, k.y + .12, k.z + Math.sin(a) * .35, .1, .1, .1);
      }
    }
    for (const v of list.filter((o) => o.kind === "vine")) {
      const rnd = seeded(Math.round(v.x * 19 + v.z * 23));
      for (let y = .35, t = rnd() * 6; y < v.top; y += .2, t += .62) {
        for (const k of [0, 2.3]) b("petal", GREENS[Math.floor(t + k) % 3], v.x + Math.cos(t + k) * .33, y + k * .04, v.z + Math.sin(t + k) * .33, .2, .07, .15, .5 + rnd() * .5, -(t + k), 0);
        if (Math.round(y / .24) % 4 === 0) f("petal", bloom[Math.floor(t) % BLOOM.length], v.x + Math.cos(t) * .42, y, v.z + Math.sin(t) * .42, .09, .09, .09);
      }
    }
  }

  for (const zone of BUILT_ZONES) {
    const ground = createBatcher(shapes), base = createBatcher(shapes), detail = createBatcher(shapes);
    b = base.add; g = ground.add; f = detail.add; spots = [];
    bloom = BLOOM;
    for (const p of ROAD_PLAN.filter((p) => p.zone === zone)) walkway(p);
    bloom = ZONE_BLOOM[zone] || BLOOM;
    solids(SOLIDS.filter((s) => s.zone === zone));
    overhead(OVERHEAD.filter((o) => o.zone === zone));
    const group = new T.Group(), groundGroup = ground.finish(), baseGroup = base.finish(), detailGroup = detail.finish();
    const shadows = contactShadows(spots);
    for (const mesh of [...groundGroup.children, ...detailGroup.children, shadows]) mesh.userData.noShadow = true;
    for (const mesh of groundGroup.children) mesh.receiveShadow = true;
    group.name = `landscape-${zone}`;
    group.add(groundGroup, shadows, baseGroup, detailGroup);
    root.add(group);
    zones.push({ zone, group, detailGroup, span: ZONE_SPAN[zone] });
  }

  function setQuality(level) {
    for (const z of zones) z.detailGroup.visible = level !== "low";
  }
  // Draw a zone only while the player is near it along the nave.
  function updateVisibility(player) {
    for (const { group, span: [a, c] } of zones) group.visible = player.x > a - REACH && player.x < c + REACH;
  }
  return { root, walls, setQuality, updateVisibility };
}
