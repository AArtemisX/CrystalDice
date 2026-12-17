import { PLAZAS, HALL_GARDENS, PLAZA_HALF, RING, CENTRE_FOUNTAIN, plazaItems, plazaToWorld, plazaFootprints } from "../../config/garden-plazas.js";
import { createShapes, createBatcher, seeded, tree, bunting, chair, campfire, lamp, contactShadows, obstacleMesh } from "./kit.js";
import * as T from "three";

// Four grass islands in the central atrium (config/garden-plazas.js): an AI Lab, a Learning Centre and
// an Exhibition Hall around new lobby stations, and a resting garden with a fountain. Pastel low-poly
// pieces in the spirit of a cosy park: autumn trees and pines, bunting fences, tulip beds, hydrangeas,
// white chairs around a campfire. Each plaza is drawn in four clusters (ground, building, north half,
// south half) so a cluster behind the player can be hidden like the court's pavilions.

const cream = "#fff1ce", gold = "#ffb444", ink = "#235567", rose = "#f26e58";
const STYLE = {
  lab:        { wall: "#f4fbff", roof: ["#4cc3cf", "#23879a"], accent: "#2f9fd0" },
  learning:   { wall: "#fff6e6", roof: ["#7d86e6", "#4a50b0"], accent: "#e0a020" },
  exhibition: { wall: "#fbf4ff", roof: ["#e391bd", "#b0568f"], accent: "#b0568f" },
};
const BW = 3.6, BD = 2.4, BH = 2.7;
const FAR = 85; // metres; the central plazas are all within this of each other

export function gardenPlazas() {
  const root = new T.Group(), walls = [], clusters = [], spots = [];
  const shapes = createShapes(), kit = createBatcher(shapes);
  const { add } = kit;

  for (const plaza of [...PLAZAS, ...HALL_GARDENS]) {
    const items = plazaItems(plaza), side = Math.sign(plaza.x), theta = -side * Math.PI / 2;
    const groups = { ground: [], building: [], north: [], south: [] };
    for (const item of items) {
      const key = ["island", "path", "tulips", "bush"].includes(item.kind) ? "ground"
        : ["booth", "gazebo"].includes(item.kind) ? "building" : item.b < 0 ? "north" : "south";
      groups[key].push(item);
    }
    for (const [key, list] of Object.entries(groups)) {
      kit.begin();
      for (const item of list) build(item, plaza, theta);
      const group = kit.finish();
      root.add(group);
      const centre = key === "north" ? plazaToWorld(plaza, 0, -2.9) : key === "south" ? plazaToWorld(plaza, 0, 2.9)
        : key === "building" ? plazaToWorld(plaza, -3.3, 0) : plaza;
      clusters.push({ group, x: centre.x, z: centre.z, reach: key === "ground" ? Infinity : key === "building" ? 1.6 : 2.4 });
    }
  }
  // The crystal fountain the atrium's exhibit describes, at the hall's centre.
  kit.begin();
  crystalFountain(CENTRE_FOUNTAIN.x, CENTRE_FOUNTAIN.z, CENTRE_FOUNTAIN.r);
  const centre = kit.finish();
  root.add(centre);
  clusters.push({ group: centre, x: CENTRE_FOUNTAIN.x, z: CENTRE_FOUNTAIN.z, reach: CENTRE_FOUNTAIN.r });
  spots.push([CENTRE_FOUNTAIN.x, CENTRE_FOUNTAIN.z, CENTRE_FOUNTAIN.r * 2.6, CENTRE_FOUNTAIN.r * 2.6]);
  for (const box of plazaFootprints()) { const mesh = obstacleMesh(box); walls.push(mesh); root.add(mesh); }
  root.add(contactShadows(spots));

  function build(item, plaza, theta) {
    const { x, z } = item;
    const f = kit.frame(x, z, theta);
    switch (item.kind) {
      case "island": return island(plaza);
      case "path": return path(plaza);
      case "autumn": case "pine": case "round":
        spots.push([x, z, item.h * .55, item.h * .55]);
        return tree(add, { ...item, tone: (item.tone || 0) + (plaza.variant || 0) });
      case "fence": return fence(plaza, item);
      case "lamp": spots.push([x, z, .8, .8]); return lamp(add, x, z, 2.7);
      case "bush": return bush(x, z);
      case "tulips": return tulips(f, item);
      case "booth": spots.push([x, z, BD + 1.4, BW + 1.4]); return booth(f, plaza.id);
      case "gazebo": spots.push([x, z, 3.4, 3.4]); return gazebo(f);
      case "fountain": spots.push([x, z, 3, 3]); return fountain(x, z);
      case "storyCircle": return storyCircle(x, z);
      case "picnic": return picnic(f);
      case "tesla": return tesla(x, z);
      case "robot": return robot(f);
      case "books": return books(f);
      case "globe": return globe(x, z);
      case "easel": return easel(f, item.b < 0 ? 0 : 1);
      case "statue": return statue(f);
    }
  }

  function island(plaza) {
    const { a, b } = PLAZA_HALF;
    add("box", "#6fb552", plaza.x, .012, plaza.z, a * 2 + .3, .024, b * 2 + .3);
    add("box", "#8fd16b", plaza.x, .026, plaza.z, a * 2, .036, b * 2);
    const rnd = seeded(Math.round(plaza.x * 13 + plaza.z * 7 + 99));
    for (let i = 0; i < 46; i++) {
      const u = (rnd() * 2 - 1) * (a - .4), v = (rnd() * 2 - 1) * (b - .4);
      const p = plazaToWorld(plaza, u, v);
      if (Math.abs(v) < 1 && u > RING.a - 1) continue; // keep the path clear
      if (i % 3) add("cone", i % 2 ? "#5ea845" : "#7cc65a", p.x, .17, p.z, .09, .22, .09, 0, rnd());
      else add("ball", ["#fff7d6", "#ffd8e6", "#fff0a0"][i % 3], p.x, .12, p.z, .06, .04, .06);
    }
  }

  function path(plaza) {
    const from = RING.a - .9, to = PLAZA_HALF.a + .15, mid = plazaToWorld(plaza, (from + to) / 2, 0);
    add("box", "#e9cf9e", mid.x, .046, mid.z, to - from, .012, 1.5);
    const ring = plazaToWorld(plaza, RING.a, RING.b);
    add("disc", "#e9cf9e", ring.x, .046, ring.z, 1.55, .012, 1.55);
    const rnd = seeded(Math.round(plaza.z * 31 + 5));
    for (let i = 0; i < 9; i++) {
      const p = plazaToWorld(plaza, from + 1.2 + i * (to - from - 1.4) / 8, (rnd() - .5) * 1.1);
      add("petal", "#d5b47f", p.x, .056, p.z, .16 + rnd() * .08, .03, .12);
    }
  }

  function fence(plaza, item) {
    const posts = 5, half = item.len / 2;
    let last = null;
    for (let i = 0; i < posts; i++) {
      const p = plazaToWorld(plaza, item.a - half + i * item.len / (posts - 1), item.b);
      add("cyl", "#fbf7ef", p.x, .55, p.z, .07, 1.1, .07);
      add("ball", i % 2 ? rose : "#3d8fd6", p.x, 1.16, p.z, .1, .1, .1);
      const here = { x: p.x, y: 1.05, z: p.z };
      if (last) bunting(add, last, here, .22);
      last = here;
    }
  }

  function bush(x, z) {
    add("leaf", "#4f9a46", x, .42, z, .55, .45, .55);
    const rnd = seeded(Math.round(x * 17 + z * 23));
    for (let i = 0; i < 16; i++) {
      const a = rnd() * Math.PI * 2, e = rnd() * 1.2;
      add("ball", ["#8f7ae0", "#6f8ff0", "#b18ef0", "#e9a6d8"][i % 4], x + Math.cos(a) * Math.cos(e) * .5, .42 + Math.sin(e) * .4, z + Math.sin(a) * Math.cos(e) * .5, .12, .12, .12);
    }
  }

  function tulips(f, item) {
    const w = item.block.d, d = item.block.w; // along u (palace axis) and v (toward the aisle)
    f.box("#8a5a3b", 0, .13, 0, w, .26, d);
    f.box("#6fb552", 0, .27, 0, w - .1, .04, d - .1);
    const colors = ["#ef3e4a", "#ff7eb0", "#ffd23f", "#a879e8", "#ff9a3c"];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
      const u = -w / 2 + .2 + i * (w - .4) / 5, v = -d / 2 + .25 + j * (d - .5) / 2 + (i % 2) * .08;
      f.at("cyl", "#3f8f3f", u, .45, v, .02, .32, .02);
      f.at("petal", colors[(i + j) % 5], u, .64, v, .085, .12, .085);
    }
  }

  // ---- buildings ------------------------------------------------------------------------------------
  function shell(f, style) {
    const { box, ball, glow, at } = f, front = BD / 2, [roof, roofDark] = style.roof;
    box(style.wall, 0, BH / 2, 0, BW, BH, BD);
    box(style.accent, 0, .12, 0, BW + .12, .24, BD + .12);
    for (const s of [-1, 1]) box(style.accent, s * (BW / 2 - .1), BH / 2 + .05, front + .04, .24, BH + .1, .26);
    box(ink, 0, 1.55, front + .02, BW - .9, 1.25, .08);
    box("#ffd59a", 0, 1.55, front + .05, BW - 1.1, 1.06, .06);
    box(style.accent, 0, .52, front + .17, BW - .14, 1, .28);
    box(style.wall, 0, 1.04, front + .2, BW, .08, .38);
    for (let i = -4; i <= 4; i++) {
      const c = i % 2 ? style.accent : cream;
      box(c, i * .4, 2.42, front + .42, .41, .12, .92, .42);
      at("ball", c, i * .4, 2.16, front + .84, .2, .2, .08);
    }
    for (let i = 0; i <= 12; i++) glow(i % 2 ? "#fff3b0" : "#ffd27a", -BW / 2 + .1 + i * (BW - .2) / 12, 2.08 - .12 * Math.sin(Math.PI * i / 12), front + .9, .055);
    for (let i = 0; i < 4; i++) box(i % 2 ? roofDark : roof, 0, BH + .12 + i * .2, 0, BW + .5 - i * .66, .26, BD + .6 - i * .44);
    ball(cream, 0, BH + .98, 0, .16);
    at("disc", style.accent, 0, BH + .58, front + .12, .46, .08, .46, Math.PI / 2);
    at("ring", gold, 0, BH + .58, front + .17, .48, .48, .9);
    // flower boxes under the side windows
    for (const s of [-1, 1]) {
      box(ink, s * (BW / 2 + .02), 1.5, 0, .06, .7, .8);
      box("#ffd59a", s * (BW / 2 + .04), 1.5, 0, .04, .58, .66);
      box("#558b65", s * (BW / 2 + .16), 1.08, 0, .2, .14, .9);
      for (let k = 0; k < 4; k++) ball([rose, cream, "#ff91ab", gold][k], s * (BW / 2 + .2), 1.2, -.33 + k * .22, .08);
    }
  }

  function booth(f, id) {
    const style = STYLE[id], { box, ball, glow, at } = f, ey = BH + .58, ev = BD / 2 + .22;
    shell(f, style);
    if (id === "lab") {
      // atom emblem, a dome observatory and a satellite dish, glowing flasks on the counter
      glow("#7ff3ff", 0, ey, ev, .08);
      for (const r of [0, Math.PI / 3, -Math.PI / 3]) at("ring", "#e8fbff", 0, ey, ev, .3, .13, .3, Math.PI / 2, 0, r);
      at("ball", "#bfe9f2", -.7, BH + .75, -.25, .8, .62, .8);
      at("ring", "#23879a", -.7, BH + .75, -.25, .8, .8, .8, Math.PI / 2);
      box(ink, -.7, BH + 1.2, -.25, .7, .14, .22, 0, 0, .5);
      at("cyl", ink, 1.05, BH + .95, -.35, .05, .9, .05);
      at("disc", "#e6eef2", 1.05, BH + 1.42, -.2, .42, .06, .42, -.9);
      glow("#7ff3ff", 1.05, BH + 1.5, -.05, .06);
      [["#7ff3ff", -1.1], ["#b6ff7a", -.55], ["#ff9ee0", .55], ["#ffe36b", 1.1]].forEach(([c, u]) => {
        at("pot", "#e8fbff", u, 1.2, BD / 2 + .22, .1, .2, .1);
        glow(c, u, 1.17, BD / 2 + .22, .085);
      });
    } else if (id === "learning") {
      // book emblem, a school bell turret and a chalkboard beside the door
      [["#e8473f", -.08], ["#3d8fd6", 0], ["#f6c33a", .08]].forEach(([c, dy], i) => box(c, 0, ey - .14 + i * .14, ev, .42 - i * .06, .12, .2));
      box("#fff4e0", BW / 2 - .65, BH + 1.05, -.2, .55, .7, .55);
      box(ink, BW / 2 - .65, BH + 1.05, -.2, .3, .4, .58);
      at("cone", style.roof[1], BW / 2 - .65, BH + 1.75, -.2, .52, .7, .52);
      ball(gold, BW / 2 - .65, BH + 1.0, .1, .12);
      ball(gold, BW / 2 - .65, BH + 2.17, -.2, .08);
      const u = -BW / 2 - .6;
      for (const s of [-1, 1]) at("cyl", "#8a5a3b", u + s * .45, .7, .5, .04, 1.4, .04, s * .12);
      box("#2f5d50", u, 1.1, .5, 1.05, .78, .06);
      box("#8a5a3b", u, 1.1, .47, 1.15, .88, .04);
      for (let k = 0; k < 3; k++) box("#f4f1e6", u - .25 + k * .22, 1.2 - k * .12, .54, .3, .03, .01);
      box("#ffd23f", u + .3, .95, .54, .2, .2, .01, 0, 0, .7);
    } else {
      // picture-frame emblem, a pediment over four columns and framed paintings in the window
      box(gold, 0, ey, ev, .5, .38, .04);
      box("#8fd3f4", 0, ey, ev + .02, .38, .26, .03);
      ball("#ffd23f", .08, ey + .04, ev + .05, .05);
      at("cone", "#6fb552", -.08, ey - .07, ev + .05, .1, .1, .02);
      for (const s of [-1, -.33, .33, 1]) {
        at("cyl", "#ffffff", s * (BW / 2 - .1), BH / 2, BD / 2 + .7, .11, BH, .11);
        box(cream, s * (BW / 2 - .1), .1, BD / 2 + .7, .32, .2, .32);
      }
      box(cream, 0, BH + .05, BD / 2 + .45, BW + .1, .18, .7);
      for (const s of [-1, 1]) box(style.roof[0], s * .95, BH + .45, BD / 2 + .55, 2.1, .14, .6, 0, 0, -s * .36);
      [["#8fd3f4", -.62], ["#ffb4c8", 0], ["#b6e3a0", .62]].forEach(([c, u]) => {
        box(gold, u, 1.55, BD / 2 + .11, .46, .56, .03);
        box(c, u, 1.55, BD / 2 + .13, .36, .46, .02);
      });
    }
  }

  function gazebo(f) {
    const { at, box, glow, ball } = f;
    at("disc", "#f3e4c8", 0, .08, 0, 1.55, .16, 1.55);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + Math.PI / 6;
      at("cyl", "#fbf7ef", Math.cos(a) * 1.3, 1.3, Math.sin(a) * 1.3, .07, 2.4, .07);
    }
    at("cone", "#f6b6c8", 0, 2.85, 0, 1.75, 1, 1.75);
    at("cone", cream, 0, 2.86, 0, 1.6, .94, 1.6, 0, Math.PI / 16);
    ball(gold, 0, 3.42, 0, .12);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      at("ball", i % 2 ? "#f6b6c8" : cream, Math.cos(a) * 1.68, 2.3, Math.sin(a) * 1.68, .16, .14, .1, 0, -a);
    }
    box("#d8945b", 0, .5, -.55, 1.5, .08, .45);
    box("#d8945b", 0, .78, -.78, 1.5, .45, .07);
    at("cyl", ink, 0, 2.05, 0, .02, .5, .02);
    glow("#ffe9a8", 0, 1.75, 0, .14);
  }

  function fountain(x, z) {
    add("cyl", "#e9eef2", x, .25, z, 1.15, .5, 1.15);
    add("disc", "#8fd8f0", x, .47, z, 1.02, .04, 1.02);
    add("ring", "#c6d2da", x, .5, z, 1.12, 1.12, 2.4, Math.PI / 2);
    add("cyl", "#e9eef2", x, .9, z, .16, .9, .16);
    add("pot", "#e9eef2", x, 1.38, z, .55, .2, .55);
    add("disc", "#8fd8f0", x, 1.48, z, .46, .03, .46);
    add("cyl", "#e9eef2", x, 1.7, z, .08, .45, .08);
    add("pot", "#e9eef2", x, 1.95, z, .28, .14, .28);
    add("glow", "#bdefff", x, 2.15, z, .12, .2, .12);
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5;
      add("glow", "#bdefff", x + Math.cos(a) * .52, 1.1 + (i % 2) * .12, z + Math.sin(a) * .52, .04, .07, .04);
      add("glow", "#d8f6ff", x + Math.cos(a) * .3, 1.85, z + Math.sin(a) * .3, .03, .05, .03);
    }
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + .3;
      add("petal", ["#ef3e4a", "#ffd23f", "#ff7eb0"][i % 3], x + Math.cos(a) * 1.3, .2, z + Math.sin(a) * 1.3, .14, .12, .14);
    }
  }

  function crystalFountain(x, z, r) {
    const glass = "#bdefff", water = "#8fd8f0", stone = "#f3ead8";
    add("disc", stone, x, .28, z, r, .56, r);
    add("disc", water, x, .54, z, r - .2, .04, r - .2);
    add("ring", gold, x, .57, z, r - .05, r - .05, 3, Math.PI / 2);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      add("box", "#ffffff", x + Math.cos(a) * (r - .02), .6, z + Math.sin(a) * (r - .02), .32, .12, .32, 0, -a);
      add("petal", ["#ef3e4a", "#ff7eb0", "#ffd23f", "#a879e8"][i % 4], x + Math.cos(a + .39) * (r + .3), .18, z + Math.sin(a + .39) * (r + .3), .2, .16, .2);
    }
    add("cyl", stone, x, 1, z, .34, 1.1, .34);
    add("pot", glass, x, 1.62, z, 1.05, .26, 1.05);
    add("disc", water, x, 1.74, z, .92, .03, .92);
    add("cyl", stone, x, 2.05, z, .18, .55, .18);
    add("pot", glass, x, 2.38, z, .58, .18, .58);
    add("disc", water, x, 2.46, z, .5, .03, .5);
    add("petal", glass, x, 2.95, z, .3, .52, .3, 0, .4);
    add("glow", "#e8fbff", x, 2.95, z, .14, .3, .14);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      add("glow", "#bdefff", x + Math.cos(a) * 1.02, 1.32 + (i % 2) * .14, z + Math.sin(a) * 1.02, .05, .12, .05);
      if (i % 2) add("glow", "#d8f6ff", x + Math.cos(a) * .56, 2.18, z + Math.sin(a) * .56, .04, .08, .04);
    }
    // four posts at the rim with bunting between them, like a fair's centrepiece
    const posts = [0, 1, 2, 3].map((i) => ({ x: x + Math.cos(i * Math.PI / 2 + Math.PI / 4) * (r - .15), y: 1.55, z: z + Math.sin(i * Math.PI / 2 + Math.PI / 4) * (r - .15) }));
    posts.forEach((p, i) => {
      add("cyl", "#fbf7ef", p.x, 1.05, p.z, .06, 1.1, .06);
      add("ball", gold, p.x, 1.64, p.z, .1, .1, .1);
      bunting(add, p, posts[(i + 1) % 4], .32, .45);
    });
  }

  function storyCircle(x, z) {
    campfire(add, x, z);
    for (const a of [0, 2.1, 4.2]) {
      const cx = x + Math.sin(a) * 1.25, cz = z + Math.cos(a) * 1.25;
      chair(add, cx, cz, Math.atan2(x - cx, z - cz));
    }
  }

  function picnic(f) {
    const { box, at, ball } = f;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) box((i + j) % 2 ? "#e8473f" : "#fff4e0", -.54 + i * .36, .1, -.54 + j * .36, .36, .02, .36);
    at("pot", "#b9874f", .25, .28, -.2, .2, .3, .16);
    at("ring", "#8a5a3b", .25, .48, -.2, .17, .17, .6);
    ball("#ef3e4a", -.25, .17, .2, .08);
    ball("#9bd36a", -.05, .17, .3, .08);
    at("cyl", "#fff4e0", -.3, .2, -.25, .06, .2, .06);
  }

  function tesla(x, z) {
    add("box", "#5b6b78", x, .2, z, .7, .4, .7);
    for (let i = 0; i < 5; i++) add("cyl", i % 2 ? "#c98a3b" : "#e0a653", x, .5 + i * .3, z, .16 - i * .015, .3, .16 - i * .015);
    add("ring", "#c6d2da", x, 2.1, z, .32, .32, 3, Math.PI / 2);
    add("glow", "#7ff3ff", x, 2.15, z, .16, .16, .16);
    for (let i = 0; i < 4; i++) add("glow", "#c8fbff", x + Math.cos(i * 1.6) * .3, 2.3 + (i % 2) * .15, z + Math.sin(i * 1.6) * .3, .03, .03, .03);
  }

  function robot(f) {
    const { box, ball, glow, at } = f;
    box(cream, 0, .2, 0, .8, .4, .8);
    box("#e7f2fb", 0, .8, 0, .52, .7, .4);
    box("#3d8fd6", 0, .85, .21, .3, .25, .02);
    box("#e7f2fb", 0, 1.35, 0, .46, .36, .38);
    for (const s of [-1, 1]) {
      glow("#7ff3ff", s * .1, 1.37, .2, .05);
      at("cyl", "#e7f2fb", s * .36, .85, .05, .06, .45, .06, 0, 0, s * .4);
      ball("#3d8fd6", s * .45, .62, .05, .08);
    }
    at("cyl", ink, 0, 1.62, 0, .02, .2, .02);
    ball(rose, 0, 1.75, 0, .06);
  }

  function books(f) {
    const { box } = f;
    [["#e8473f", .3], ["#3d8fd6", .26], ["#f6c33a", .22], ["#7fcd5e", .2]].forEach(([c, h], i) => {
      box(c, (i % 2) * .06, .1 + i * .2 + h / 2 - .1, 0, .9 - i * .08, h, .65 - i * .04, 0, i * .2);
      box("#fff4e0", (i % 2) * .06 + .02, .1 + i * .2 + h / 2 - .1, .02, .86 - i * .08, h - .06, .6 - i * .04, 0, i * .2);
    });
    for (const s of [-1, 1]) box("#fffdf6", s * .22, .95, 0, .44, .03, .55, 0, 0, s * .18);
  }

  function globe(x, z) {
    add("cyl", "#8a5a3b", x, .1, z, .3, .2, .3);
    add("cyl", "#8a5a3b", x, .55, z, .05, .9, .05);
    add("ring", gold, x, 1.25, z, .42, .42, 1.2, 0, 0, .4);
    add("ball", "#5aa9e6", x, 1.25, z, .38, .38, .38);
    const rnd = seeded(Math.round(x * 3 + z * 11));
    for (let i = 0; i < 6; i++) {
      const a = rnd() * 6.28, e = rnd() - .5;
      add("petal", "#7fcd5e", x + Math.cos(a) * Math.cos(e) * .36, 1.25 + Math.sin(e) * .36, z + Math.sin(a) * Math.cos(e) * .36, .12, .1, .12);
    }
  }

  function easel(f, which) {
    const { at, box, ball } = f;
    for (const s of [-1, 1]) at("cyl", "#b9874f", s * .3, .8, 0, .03, 1.6, .03, -.1, 0, s * .18);
    at("cyl", "#b9874f", 0, .75, -.3, .03, 1.5, .03, .35);
    box("#b9874f", 0, .75, .05, .8, .05, .08);
    box(gold, 0, 1.15, .06, .78, .62, .04);
    box(which ? "#ffe2b5" : "#cfefff", 0, 1.15, .08, .66, .5, .02);
    if (which) { ball("#ef6a3a", -.1, 1.2, .1, .1); box("#6fb552", .1, 1.04, .1, .36, .14, .01); }
    else { box("#5aa9e6", 0, 1.05, .1, .62, .16, .01); ball("#ffd23f", .2, 1.28, .1, .06); }
  }

  function statue(f) {
    const { box, ball, at } = f, stone = "#e3e8ec";
    box(cream, 0, .4, 0, .8, .8, .8);
    box(gold, 0, .82, 0, .86, .06, .86);
    box(stone, 0, 1.25, 0, .42, .6, .3);
    ball(stone, 0, 1.75, 0, .2);
    at("cyl", stone, .2, 1.5, .1, .05, .45, .05, -.6, 0, -.5);
    ball(stone, .1, 1.68, .18, .06);
    for (const s of [-1, 1]) at("cyl", stone, s * .1, .98, 0, .07, .3, .07);
  }

  // Hide a cluster that is behind the player (toward the camera), as the court does with its pavilions.
  function updateVisibility(player, yaw) {
    const s = Math.sin(yaw), c = Math.cos(yaw);
    for (const g of clusters) {
      const depth = (g.x - player.x) * s + (g.z - player.z) * c;
      const far = Math.hypot(g.x - player.x, g.z - player.z) > FAR; // gardens down the long nave: draw only nearby ones
      g.group.visible = !far && (player.y > 5 || depth < g.reach);
    }
  }
  return { root, walls, updateVisibility };
}
