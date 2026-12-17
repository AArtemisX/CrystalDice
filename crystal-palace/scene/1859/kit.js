import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// Shared pieces for the pastel decorations of the 1859 hall (street pavilions, garden plazas): one
// geometry per shape, parts collected per batch and drawn as one InstancedMesh per shape, plus builders
// for trees, bunting, chairs and campfires that only need the batch's add().

export function createShapes() {
  return {
    box: new RoundedBoxGeometry(1, 1, 1, 2, .09),
    ball: new T.SphereGeometry(1, 12, 8),
    leaf: new T.IcosahedronGeometry(1, 1),   // faceted canopy blobs
    petal: new T.IcosahedronGeometry(1, 0),
    pot: new T.CylinderGeometry(1, .72, 1, 16),
    cyl: new T.CylinderGeometry(1, 1, 1, 12),
    cone: new T.ConeGeometry(1, 1, 16),
    tri: new T.ConeGeometry(1, 1, 3),        // pennants
    ring: new T.TorusGeometry(1, .05, 6, 40),
    disc: new T.CylinderGeometry(1, 1, 1, 40),
    glow: new T.SphereGeometry(1, 8, 6),
    flame: new T.ConeGeometry(1, 1, 7),
  };
}
const LIT = new Set(["glow", "flame"]); // drawn unlit and without shadow

export function createBatcher(shapes) {
  const pose = new T.Object3D();
  pose.rotation.order = "YXZ"; // a part's own tilt first, then its turn
  let batches = new Map();
  function add(shape, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    pose.position.set(x, y, z);
    pose.scale.set(w, h, d);
    pose.rotation.set(rx, ry, rz);
    pose.updateMatrix();
    if (!batches.has(shape)) batches.set(shape, []);
    batches.get(shape).push([pose.matrix.clone(), new T.Color(color)]);
  }
  // Local frame: u along the front, v out of the front, y up; theta turns +v toward the viewer.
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
  function begin() { batches = new Map(); }
  function finish() {
    const group = new T.Group();
    for (const [shape, items] of batches) {
      const mat = LIT.has(shape)
        ? new T.MeshBasicMaterial({ toneMapped: false, transparent: true })
        : new T.MeshStandardMaterial({ roughness: .8, flatShading: shape === "leaf" || shape === "petal" });
      const mesh = new T.InstancedMesh(shapes[shape], mat, items.length);
      items.forEach(([matrix, color], i) => { mesh.setMatrixAt(i, matrix); mesh.setColorAt(i, color); });
      mesh.computeBoundingSphere(); // lets the renderer skip clusters that are off screen
      group.add(mesh);
    }
    batches = new Map();
    return group;
  }
  return { add, frame, begin, finish };
}

// Deterministic jitter so every visit looks the same.
export function seeded(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export const AUTUMN = [
  ["#d8432f", "#b8322a", "#ef6a3a"],
  ["#f08a2c", "#e0662a", "#f6b13a"],
  ["#f4c23a", "#e9a52a", "#f8d75a"],
  ["#c9372e", "#e8672f", "#f39a2b"],
];
const BARK = "#8a5a3b";

export function tree(add, t) {
  const { x, z, h } = t;
  if (t.kind === "pine") {
    add("cyl", BARK, x, h * .1, z, .15, h * .2, .15);
    [[.34, .3, .36, "#2f7a4a"], [.55, .24, .3, "#3a8c55"], [.74, .17, .26, "#47a061"]].forEach(([y, r, ht, c]) =>
      add("cone", c, x, h * y, z, h * r, h * ht, h * r));
    return;
  }
  const rnd = seeded(Math.round(x * 97 + z * 131));
  add("cyl", BARK, x, h * .27, z, .17, h * .54, .17);
  add("cyl", BARK, x + .25, h * .48, z, .07, h * .2, .07, 0, 0, -.7);
  const tones = t.kind === "round" ? ["#6cbf4f", "#5aa845", "#7fcd5e"] : AUTUMN[(t.tone || 0) % AUTUMN.length];
  const r = h * .24;
  add("leaf", tones[0], x, h * .74, z, r * 1.15, r, r * 1.15);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + rnd() * .5, d = r * (.75 + rnd() * .2);
    add("leaf", tones[i % 3], x + Math.cos(a) * d, h * (.6 + rnd() * .14), z + Math.sin(a) * d, r * .72, r * .62, r * .72, rnd(), rnd() * 3, 0);
  }
  if (t.kind === "round") for (let i = 0; i < 7; i++) {
    const a = i * 2.4, d = r * 1.05;
    add("ball", i % 2 ? "#ef5a4a" : "#ffd25a", x + Math.cos(a) * d, h * (.6 + .12 * Math.sin(i * 1.7)), z + Math.sin(a) * d, .1, .1, .1);
  }
}

const FLAGS = ["#e8473f", "#fff4e0", "#3d8fd6", "#f6c33a"];
// A sagging string of pennants from p to q (world points with y).
export function bunting(add, p, q, sag = .25, spacing = .42) {
  const len = Math.hypot(q.x - p.x, q.z - p.z), n = Math.max(2, Math.round(len / spacing));
  const yaw = Math.atan2(-(q.z - p.z), q.x - p.x); // turns a part's local x along the string
  let last = { x: p.x, y: p.y, z: p.z };
  for (let i = 1; i <= n; i++) {
    const t = i / n, y = p.y + (q.y - p.y) * t - sag * 4 * t * (1 - t);
    const pt = { x: p.x + (q.x - p.x) * t, y, z: p.z + (q.z - p.z) * t };
    const mx = (pt.x + last.x) / 2, my = (pt.y + last.y) / 2, mz = (pt.z + last.z) / 2;
    const seg = Math.hypot(pt.x - last.x, pt.y - last.y, pt.z - last.z);
    add("box", "#f7efe0", mx, my, mz, seg, .025, .025, 0, yaw, Math.atan2(pt.y - last.y, Math.hypot(pt.x - last.x, pt.z - last.z)));
    if (i < n) add("tri", FLAGS[i % FLAGS.length], pt.x, pt.y - .16, pt.z, .13, .3, .025, Math.PI, yaw);
    last = pt;
  }
}

// White folding chair at (x, z) facing angle `face` (radians, 0 = +z).
export function chair(add, x, z, face, color = "#fbf7ef") {
  const s = Math.sin(face), c = Math.cos(face);
  const at = (u, y, v, w, h, d, rx = 0) => add("box", color, x + u * c + v * s, y, z - u * s + v * c, w, h, d, rx, face);
  at(0, .45, 0, .46, .05, .44);
  at(0, .78, -.21, .46, .5, .05, -.12);
  for (const u of [-.2, .2]) for (const v of [-.18, .18]) at(u, .22, v, .04, .45, .04);
}

export function campfire(add, x, z) {
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    add("petal", "#9aa3ab", x + Math.cos(a) * .42, .08, z + Math.sin(a) * .42, .13, .1, .13);
  }
  for (const a of [0, Math.PI / 3, -Math.PI / 3]) add("cyl", BARK, x, .1, z, .06, .62, .06, Math.PI / 2, a);
  add("flame", "#ff8a2a", x, .34, z, .2, .48, .2);
  add("flame", "#ffd24a", x, .3, z, .12, .32, .12, 0, .5);
  add("glow", "#ffb347", x, .2, z, .1, .06, .1);
}

export function lamp(add, x, z, h = 3) {
  add("cyl", "#235567", x, h / 2, z, .07, h, .07);
  add("cyl", "#235567", x, .12, z, .2, .24, .2);
  add("cone", "#235567", x, h + .3, z, .26, .22, .26);
  add("glow", "#ffe9a8", x, h + .08, z, .17, .17, .17);
  add("ring", "#ffb444", x, h - .1, z, .16, .16, .6, Math.PI / 2);
}

// Soft round contact shadows for a list of [x, z, w, d].
export function contactShadows(spots) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d"), gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(60,24,35,.5)");
  gradient.addColorStop(1, "rgba(60,24,35,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(), new T.MeshBasicMaterial({
    map: new T.CanvasTexture(canvas), transparent: true, depthWrite: false,
  }), spots.length);
  const flat = new T.Object3D();
  spots.forEach(([x, z, w, d], i) => {
    flat.position.set(x, .06, z); // just above the plaza grass
    flat.rotation.set(-Math.PI / 2, 0, 0);
    flat.scale.set(w, d, 1);
    flat.updateMatrix();
    mesh.setMatrixAt(i, flat.matrix);
  });
  mesh.computeBoundingSphere();
  return mesh;
}

export function obstacleMesh(box, h = 3) {
  const mesh = new T.Mesh(new T.BoxGeometry(box.w, h, box.d), new T.MeshBasicMaterial({ side: T.DoubleSide }));
  mesh.position.set(box.x, h / 2, box.z);
  mesh.visible = false;
  return mesh;
}
