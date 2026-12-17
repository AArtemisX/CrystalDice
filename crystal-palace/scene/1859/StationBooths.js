import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { W, D, H, SIDE_X, GATE_Z, GATE_HALF, LAMP_Z, STREET_TREES, THEMES, CAFE, boothPlacements, boothFootprints } from "../../config/station-booths.js";
import { createShapes, createBatcher, tree, bunting, contactShadows } from "./kit.js";

// Themed pastel pavilions behind the lobby stations (Codex palace plan, item 1): a mission cottage,
// a card shop, a character wardrobe with a tower, a friends' café and an arch over the aisle for the
// arena. They line the entrance aisle like a village street and face it; the station rings, numbers
// and click targets stay where they were. Same batching as the welcome court: one draw per shape per
// pavilion, so a pavilion can be hidden as a whole when it comes between the camera and the player.

const cream = "#fff1ce", gold = "#ffb444", ink = "#235567", rose = "#f26e58", leaf = "#558b65";

export function stationBooths() {
  const root = new T.Group(), walls = [], groups = [], spots = [];
  const shapes = {
    box: new RoundedBoxGeometry(1, 1, 1, 2, .09),
    ball: new T.SphereGeometry(1, 12, 8),
    pot: new T.CylinderGeometry(1, .72, 1, 16),
    cyl: new T.CylinderGeometry(1, 1, 1, 12),
    cone: new T.ConeGeometry(1, 1, 16),
    ring: new T.TorusGeometry(1, .05, 6, 40),
    disc: new T.CylinderGeometry(1, 1, 1, 40),
    glow: new T.SphereGeometry(1, 8, 6),
  };
  const pose = new T.Object3D();
  pose.rotation.order = "YXZ"; // a part's own tilt first, then the pavilion's turn
  let batches;

  function add(shape, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    pose.position.set(x, y, z);
    pose.scale.set(w, h, d);
    pose.rotation.set(rx, ry, rz);
    pose.updateMatrix();
    if (!batches.has(shape)) batches.set(shape, []);
    batches.get(shape).push([pose.matrix.clone(), new T.Color(color)]);
  }
  // Local frame of one pavilion: u along its front, v out of its front, y up.
  function frame(cx, cz, theta) {
    const s = Math.sin(theta), c = Math.cos(theta);
    const at = (shape, color, u, y, v, w, h, d, rx = 0, ry = 0, rz = 0) =>
      add(shape, color, cx + u * c + v * s, y, cz - u * s + v * c, w, h, d, rx, theta + ry, rz);
    return {
      at,
      box: (...a) => at("box", ...a),
      ball: (color, u, y, v, r) => at("ball", color, u, y, v, r, r, r),
      glow: (color, u, y, v, r) => at("glow", color, u, y, v, r, r, r),
    };
  }
  function obstacle(x, z, w, h, d) {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ side: T.DoubleSide }));
    mesh.position.set(x, h / 2, z);
    mesh.visible = false;
    walls.push(mesh);
    root.add(mesh);
  }
  function build(parent, parts) {
    for (const [shape, items] of parts) {
      const mat = shape === "glow"
        ? new T.MeshBasicMaterial({ toneMapped: false, transparent: true }) // bulbs: lit, no shadow
        : new T.MeshStandardMaterial({ roughness: .78 });
      const mesh = new T.InstancedMesh(shapes[shape], mat, items.length);
      items.forEach(([matrix, color], i) => { mesh.setMatrixAt(i, matrix); mesh.setColorAt(i, color); });
      parent.add(mesh);
    }
  }
  function begin() { batches = new Map(); }
  function finish(placement) {
    const group = new T.Group();
    build(group, batches);
    root.add(group);
    if (placement) groups.push({ group, ...placement });
  }

  // ---- shared shell of the four side pavilions -------------------------------------------------
  function pavilion(p, theme) {
    const f = frame(p.x, p.z, p.theta), { box, ball, glow, at } = f;
    const [roof, roofDark] = theme.roof, { wall, accent } = theme, front = D / 2;
    box(wall, 0, H / 2, 0, W, H, D);
    box(accent, 0, .12, 0, W + .12, .24, D + .12);
    for (const s of [-1, 1]) box(accent, s * (W / 2 - .1), H / 2 + .05, front + .04, .24, H + .1, .26);
    // Shop window with a warm interior and mullions.
    box(ink, 0, 1.5, front + .02, W - .8, 1.2, .08);
    box("#ffd59a", 0, 1.5, front + .05, W - 1, 1.02, .06);
    box(wall, 0, 1.5, front + .09, .07, 1.06, .05);
    box(wall, 0, 1.62, front + .09, W - 1, .06, .05);
    // Counter with a flower box on top.
    box(accent, 0, .5, front + .17, W - .14, .96, .28);
    box(wall, 0, 1.0, front + .2, W, .08, .38);
    for (let i = 0; i < 7; i++) {
      const u = -1.2 + i * .4;
      box(leaf, u, 1.12, front + .24, .4, .16, .24);
      for (let j = 0; j < 2; j++) ball([rose, cream, "#ff91ab", gold][(i + j) % 4], u + j * .14 - .07, 1.24 + .04 * Math.sin(i + j), front + .3, .085);
    }
    // Striped awning with scallops and a string of warm bulbs.
    for (let i = -4; i <= 4; i++) {
      const c = i % 2 ? accent : cream;
      box(c, i * .36, 2.32, front + .42, .37, .12, .92, .42);
      at("ball", c, i * .36, 2.06, front + .84, .18, .2, .08);
    }
    for (let i = 0; i <= 10; i++) {
      const u = -W / 2 + .1 + i * (W - .2) / 10;
      glow(i % 2 ? "#fff3b0" : "#ffd27a", u, 1.98 - .12 * Math.sin(Math.PI * i / 10), front + .9, .055);
    }
    // A second display faces the grove. Side panes extend along the deeper storefront.
    for (const side of [-1,1]) {
      const x = side * (W / 2 + .02);
      box(accent, x, 1.42, 0, .08, 1.5, D - .62);
      box("#ffda96", x * 1.02, 1.42, 0, .06, 1.27, D - .84);
      for (const v of [-.65,0,.65]) box(wall, x * 1.04, 1.42, v, .07, 1.32, .07);
      box(wall, x * 1.04, 1.65, 0, .07, .07, D - .8);
      box(accent, x * 1.04, .7, 0, .22, .14, D - .5);
    }
    box(accent, 0, 1.46, -front, W-.6, 1.6, .1);
    for (let i=-1;i<=1;i++) box("#ffdc94", i*.81, 1.46, -front-.06, .71, 1.34, .08);
    // Tiled hip roof.
    for (let i = 0; i < 4; i++) box(i % 2 ? roofDark : roof, 0, H + .12 + i * .2, 0, W + .5 - i * .62, .26, D + .6 - i * .42);
    ball(cream, 0, H + .98, 0, .16);
    // Round emblem facing the aisle, framed in gold.
    at("disc", accent, 0, H + .55, front + .12, .42, .08, .42, Math.PI / 2);
    at("ring", gold, 0, H + .55, front + .17, .44, .44, .9);
    spots.push([p.x, p.z, D + 1.6, W + 1.6, 0]);
    return f;
  }

  const emblemY = H + .55, emblemV = D / 2 + .2;
  const extras = {
    mission({ box, at, ball }, theme) {
      // Scroll emblem, a chimney and a notice board beside the door.
      box(cream, 0, emblemY, emblemV, .44, .3, .04);
      for (const y of [-.17, .17]) at("cyl", "#e9c58d", 0, emblemY + y, emblemV + .02, .06, .5, .06, 0, 0, Math.PI / 2);
      box("#b65a44", W / 2 - .55, H + .85, -.35, .36, .9, .36);
      box(ink, W / 2 - .55, H + 1.32, -.35, .44, .08, .44);
      // Notice board on the side wall that faces the arriving player (south).
      const u = -W / 2 - .05;
      box("#a8744a", u, 1.35, .1, .07, .78, 1.05);
      box(theme.accent, u, 1.81, .1, .1, .14, 1.12);
      for (const [dv, dy, c] of [[-.25, .12, cream], [.2, .16, "#fff3a6"], [-.17, -.18, "#cfefff"], [.25, -.14, cream]]) {
        box(c, u - .04, 1.35 + dy, .1 + dv, .02, .24, .3);
        ball(rose, u - .06, 1.35 + dy + .1, .1 + dv, .03);
      }
    },
    cards({ box }, theme) {
      // Two playing cards on the emblem and a fan of cards in the window.
      box(cream, -.08, emblemY, emblemV, .26, .38, .03, 0, 0, .22);
      box("#ffe7a8", .1, emblemY, emblemV + .02, .26, .38, .03, 0, 0, -.18);
      const colors = ["#8fd3f4", "#f7a1c4", "#ffd36b", "#a5e3a1", "#c7a8ff"];
      colors.forEach((c, k) => box(c, (k - 2) * .17, 1.42, D / 2 + .13, .24, .36, .03, 0, 0, (2 - k) * .16));
      box(theme.accent, 0, 1.22, D / 2 + .13, .9, .06, .06);
    },
    character({ box, at, ball }, theme) {
      // Person emblem, a mannequin in the window and a round tower with a blue cone roof.
      ball(cream, 0, emblemY + .1, emblemV, .1);
      box(cream, 0, emblemY - .1, emblemV, .3, .16, .04);
      ball("#ffe0c2", .55, 1.72, D / 2 + .12, .09);
      box(theme.accent, .55, 1.45, D / 2 + .12, .26, .36, .05);
      at("cyl", ink, .55, 1.17, D / 2 + .12, .025, .22, .025);
      const u = W / 2 - .3, v = -.35;
      at("cyl", theme.wall, u, H + .55, v, .42, 1.5, .42);
      at("cyl", theme.accent, u, H + 1.3, v, .46, .08, .46);
      at("cone", theme.roof[1], u, H + 1.82, v, .55, .95, .55);
      ball(gold, u, H + 2.36, v, .09);
      box(ink, u, H + .7, v + .4, .18, .3, .04);
      box("#ffd59a", u, H + .7, v + .42, .12, .22, .03);
    },
    social({ box, at, ball }, theme) {
      // Heart emblem and a café table under a parasol beside the counter.
      for (const s of [-1, 1]) ball(rose, s * .09, emblemY + .05, emblemV, .11);
      box(rose, 0, emblemY - .07, emblemV, .17, .17, .04, 0, 0, Math.PI / 4);
      const u = -W / 2 - .75, v = .35;
      at("cyl", ink, u, .38, v, .05, .76, .05);
      at("disc", cream, u, .78, v, .42, .05, .42);
      for (const s of [-1, 1]) {
        box(theme.accent, u, .26, v + s * .62, .36, .1, .34);
        box(theme.accent, u, .5, v + s * .79, .36, .4, .06);
      }
      at("cyl", ink, u, 1.25, v, .03, 1.9, .03);
      at("cone", cream, u, 2.18, v, .8, .3, .8);
      at("cone", theme.accent, u, 2.19, v, .82, .28, .82, 0, Math.PI / 16);
      ball(gold, u, 2.38, v, .06);
      at("pot", "#ffd59a", u + .12, .86, v + .05, .07, .1, .07);
    },
  };

  for (const p of boothPlacements()) {
    begin();
    if (p.id === "arena") {
      arenaGate(frame(p.x, p.z, p.theta));
    } else {
      const theme = THEMES[p.id];
      extras[p.id](pavilion(p, theme), theme);
    }
    finish(p);
  }

  function arenaGate({ box, at, ball, glow }) {
    const red = "#c34257", redDark = "#9d2f45";
    for (const s of [-1, 1]) {
      const u = s * GATE_HALF;
      box(cream, u, 1.9, 0, 1.1, 3.8, 1.1);
      for (const y of [.3, 2.05, 3.55]) box(s > 0 ? red : redDark, u, y, 0, 1.18, .22, 1.18);
      box(ink, u, 2.75, .56, .34, .6, .04);
      box("#ffd59a", u, 2.75, .58, .24, .5, .03);
      at("cone", red, u, 4.45, 0, .82, 1.1, .82);
      ball(gold, u, 5.08, 0, .1);
      at("cyl", ink, u, 5.45, 0, .025, .7, .025);
      box(gold, u + s * .22, 5.62, 0, .42, .26, .03);
      spots.push([u, GATE_Z, 2, 2, 0]);
    }
    box(red, 0, 4.05, 0, 2 * GATE_HALF - .2, .55, .7);
    for (const y of [3.74, 4.36]) box(gold, 0, y, 0, 2 * GATE_HALF - .2, .1, .78);
    // Pennants and bulbs under the beam.
    for (let i = -7; i <= 7; i++) {
      at("cone", i % 2 ? gold : cream, i * .56, 3.46, .32, .16, .42, .05, Math.PI);
      glow(i % 2 ? "#fff3b0" : "#ffd27a", i * .56 + .28, 3.66, .42, .05);
    }
    // Trophy emblem in the middle of the beam.
    at("disc", red, 0, 4.7, .38, .72, .1, .72, Math.PI / 2);
    at("ring", gold, 0, 4.7, .45, .74, .74, 1.4);
    at("pot", gold, 0, 4.82, .5, .2, .3, .2);
    box(gold, 0, 4.56, .5, .26, .08, .1);
    at("cyl", gold, 0, 4.64, .5, .05, .14, .05);
    for (const s of [-1, 1]) at("ring", gold, s * .22, 4.86, .5, .1, .1, .5, 0, Math.PI / 2);
  }

  // Collision: the same boxes the walk tests check.
  for (const b of boothFootprints()) obstacle(b.x, b.z, b.w, 3, b.d);

  // ---- street furniture, always visible ---------------------------------------------------------
  begin();
  for (const side of [-1, 1]) {
    const { at, box, ball, glow } = frame(side * SIDE_X, 0, 0);
    for (const z of LAMP_Z) {
      at("cyl", ink, 0, 1.5, z, .07, 3, .07);
      at("cyl", ink, 0, .12, z, .2, .24, .2);
      at("cone", ink, 0, 3.3, z, .26, .22, .26);
      glow("#ffe9a8", 0, 3.08, z, .17);
      at("ring", gold, 0, 2.9, z, .16, .16, .6, Math.PI / 2);
      spots.push([side * SIDE_X, z, .9, .9, 0]);
    }
    // Bench facing the aisle, and a round tree behind it.
    const bx = side * 5.6 - side * SIDE_X;
    box("#d8945b", bx, .46, 31.3, .5, .08, 1.6);
    box("#d8945b", bx + side * .24, .72, 31.3, .08, .42, 1.6);
    for (const dz of [-.65, .65]) box(ink, bx, .22, 31.3 + dz, .44, .44, .1);
    spots.push([side * 5.6, 31.3, 1, 2, 0]);
    const tx = side * 7.4 - side * SIDE_X;
    at("cyl", "#9a6a43", tx, .9, 31.1, .12, 1.8, .12);
    ball("#409477", tx, 2.05, 31.1, .78);
    ball("#8bc55b", tx, 2.65, 31.1, .55);
    for (let i = 0; i < 9; i++) ball([rose, cream, "#ff96ba"][i % 3], tx + .7 * Math.sin(i * 2.4), 2.1 + .3 * Math.cos(i * 1.7), 31.1 + .7 * Math.cos(i * 2.4), .08);
    spots.push([side * 7.4, 31.1, 1.8, 1.8, 0]);
  }
  finish(null);

  // Autumn groves behind the pavilions and bunting strung across the street between the lamps.
  const kit = createBatcher(createShapes());
  for (const t of STREET_TREES) tree(kit.add, t);
  for (const z of LAMP_Z) bunting(kit.add, { x: -SIDE_X, y: 3.02, z }, { x: SIDE_X, y: 3.02, z }, .55, .5);
  for (const side of [-1, 1]) bunting(kit.add, { x: side * SIDE_X, y: 3.02, z: LAMP_Z[0] }, { x: side * SIDE_X, y: 3.02, z: LAMP_Z[1] }, .3, .5);
  root.add(kit.finish(), contactShadows(STREET_TREES.map((t) => [t.x, t.z, t.h * .55, t.h * .55])));

  // Soft contact shadows, as in the welcome court.
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d"), gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(60,24,35,.55)");
  gradient.addColorStop(1, "rgba(60,24,35,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const shadow = new T.InstancedMesh(new T.PlaneGeometry(), new T.MeshBasicMaterial({
    map: new T.CanvasTexture(canvas), transparent: true, depthWrite: false,
  }), spots.length);
  const flat = new T.Object3D();
  flat.rotation.order = "YXZ";
  spots.forEach(([x, z, w, d, theta], i) => {
    flat.position.set(x, .012, z);
    flat.rotation.set(-Math.PI / 2, theta, 0);
    flat.scale.set(w, d, 1);
    flat.updateMatrix();
    shadow.setMatrixAt(i, flat.matrix);
  });
  root.add(shadow);

  // Like the welcome court: a pavilion behind the player (toward the camera) is hidden as a whole, so
  // the cutaway never shows it sliced open in the foreground. One standing beside its own ring stays.
  // Collision stays on either way.
  function updateVisibility(player, yaw) {
    const s = Math.sin(yaw), c = Math.cos(yaw);
    for (const g of groups) {
      const depth = (g.x - player.x) * s + (g.z - player.z) * c;
      g.group.visible = player.y > 5 || depth < .9;
    }
  }
  return { root, walls, updateVisibility };
}
