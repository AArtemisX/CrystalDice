// Click-to-walk route planner for the 1859 ground floor (palace plan item 5). The character mode walks in
// straight legs, so a walk to a station, an exhibit or a minimap point is planned here around everything
// the game itself adds to the hall: the welcome court, the street pavilions, the garden plazas and
// the centre fountain, the spiral stairs and the iron columns. A 0.5 m grid A* finds a way; the path is then pulled tight with
// line-of-sight checks against the real boxes, so the character walks few, long, straight legs.
import { WALKABLE_RECTS, COLUMN_RADIUS, EXTRA_OBSTACLES, OUTER_SPIRALS } from "./layout-1859.js";
import { BUILDING_COLUMNS } from "./columns-1859.js";
import { quarterFootprints } from "./quarters.js";
import { boothFootprints } from "./station-booths.js";
import { plazaFootprints } from "./garden-plazas.js";
import { landscapeFootprints } from "./landscape.js";

export const BODY = .35;     // character-mode.js collision reach
const CLEAR = BODY + .12;     // keep legs a little away from corners
const CELL = .5;

// The welcome court boxes (scene/1859/WelcomeCourt.js): passport/info booths and their planters.
export function welcomeFootprints() {
  const boxes = [];
  for (const side of [-1, 1]) {
    boxes.push({ x: side * 5, z: 43, w: 4.8, d: 2.25 });
    for (const s of [-1, 1]) boxes.push({ x: side * 5 + s * 2.36, z: 44.92, w: .91, d: .91 });
    for (const z of [48.2, 50.4]) boxes.push({ x: side * 4.35, z, w: .91, d: .91 });
    for (const z of [38, 33, 28]) boxes.push({ x: side * 3.5, z, w: .91, d: .91 });
  }
  return boxes;
}

let cached = null;
export function walkObstacles() {
  cached ??= [
    ...welcomeFootprints(),
    ...boothFootprints(),
    ...plazaFootprints(),
    ...quarterFootprints(),
    ...landscapeFootprints(), // phase 12.2 beds, planters and hedges (config/landscape.js)
    ...[...EXTRA_OBSTACLES, ...OUTER_SPIRALS].map((o) => ({ x: o.x, z: o.z, w: o.r * 2, d: o.r * 2 })),
    ...BUILDING_COLUMNS.map((c) => ({ x: c.x, z: c.z, w: COLUMN_RADIUS * 2, d: COLUMN_RADIUS * 2 })), // all nine zones
  ];
  return cached;
}

const walkable = (x, z, m = 0) => WALKABLE_RECTS.some((r) => x >= r.xMin + m && x <= r.xMax - m && z >= r.zMin + m && z <= r.zMax - m);
const inside = (x, z, b, grow) => Math.abs(x - b.x) <= b.w / 2 + grow && Math.abs(z - b.z) <= b.d / 2 + grow;

// Segment against a box grown by r (slab test).
export function segmentHits(a, b, box, r = BODY) {
  let t0 = 0, t1 = 1;
  const o = [a.x, a.z], d = [b.x - a.x, b.z - a.z];
  const lo = [box.x - box.w / 2 - r, box.z - box.d / 2 - r], hi = [box.x + box.w / 2 + r, box.z + box.d / 2 + r];
  for (let i = 0; i < 2; i++) {
    if (Math.abs(d[i]) < 1e-9) { if (o[i] < lo[i] || o[i] > hi[i]) return false; continue; }
    let u = (lo[i] - o[i]) / d[i], v = (hi[i] - o[i]) / d[i];
    if (u > v) [u, v] = [v, u];
    t0 = Math.max(t0, u); t1 = Math.min(t1, v);
    if (t0 > t1) return false;
  }
  return true;
}

function clearLine(a, b, obstacles, r) {
  const xMin = Math.min(a.x, b.x) - r, xMax = Math.max(a.x, b.x) + r, zMin = Math.min(a.z, b.z) - r, zMax = Math.max(a.z, b.z) + r;
  for (const box of obstacles) {
    if (box.x + box.w / 2 < xMin || box.x - box.w / 2 > xMax || box.z + box.d / 2 < zMin || box.z - box.d / 2 > zMax) continue; // quick reject
    if (segmentHits(a, b, box, r)) return false;
  }
  // stay on the floor plan: sample the segment against the walkable rectangles
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / CELL);
  for (let i = 1; i < n; i++) if (!walkable(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)) return false;
  return true;
}

function grid(obstacles) {
  const xs = WALKABLE_RECTS.flatMap((r) => [r.xMin, r.xMax]), zs = WALKABLE_RECTS.flatMap((r) => [r.zMin, r.zMax]);
  const x0 = Math.min(...xs), z0 = Math.min(...zs);
  const nx = Math.ceil((Math.max(...xs) - x0) / CELL) + 1, nz = Math.ceil((Math.max(...zs) - z0) / CELL) + 1;
  const free = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) free[j * nx + i] = walkable(x0 + i * CELL, z0 + j * CELL, BODY) ? 1 : 0;
  // stamp each grown box onto the grid (the whole building is ~200k cells, so no per-cell box loop)
  for (const b of obstacles) {
    const i0 = Math.max(0, Math.ceil((b.x - b.w / 2 - CLEAR - x0) / CELL)), i1 = Math.min(nx - 1, Math.floor((b.x + b.w / 2 + CLEAR - x0) / CELL));
    const j0 = Math.max(0, Math.ceil((b.z - b.d / 2 - CLEAR - z0) / CELL)), j1 = Math.min(nz - 1, Math.floor((b.z + b.d / 2 + CLEAR - z0) / CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) free[j * nx + i] = 0;
  }
  return { x0, z0, nx, nz, free };
}

let gridCache = null;
function nearestFree(g, x, z) {
  const ci = Math.round((x - g.x0) / CELL), cj = Math.round((z - g.z0) / CELL);
  for (let ring = 0; ring < 12; ring++) {
    let best = null;
    for (let j = cj - ring; j <= cj + ring; j++) for (let i = ci - ring; i <= ci + ring; i++) {
      if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== ring || i < 0 || j < 0 || i >= g.nx || j >= g.nz || !g.free[j * g.nx + i]) continue;
      const d = Math.hypot(g.x0 + i * CELL - x, g.z0 + j * CELL - z);
      if (!best || d < best.d) best = { i, j, d };
    }
    if (best) return best;
  }
  return null;
}

// The model's own walls, doors and stair bases are only in the collision mesh, which the planner does not
// read. When a planned leg stalls against one, the viewer marks a blocker just ahead of the character and
// plans the rest of the walk again around it (at most MAX_DETOURS times per walk, ground floor only).
export const MAX_DETOURS = 4;
export function blockerAhead(from, toward, size = 1.6) {
  const dx = toward.x - from.x, dz = toward.z - from.z, len = Math.hypot(dx, dz) || 1;
  const reach = BODY + size / 2;
  return { x: from.x + dx / len * reach, z: from.z + dz / len * reach, w: size, d: size, learned: true };
}
export function replanAround(from, goal, learned) {
  return planRoute(from, goal, [...walkObstacles(), ...learned]);
}

// Route from `from` to `to` as a list of points to walk through, ending at `to`.
export function planRoute(from, to, obstacles = walkObstacles()) {
  if (Math.abs(from.y || 0) > 1 || clearLine(from, to, obstacles, BODY)) return [to];
  const g = obstacles === walkObstacles() ? (gridCache ??= grid(obstacles)) : grid(obstacles);
  const s = nearestFree(g, from.x, from.z), t = nearestFree(g, to.x, to.z);
  if (!s || !t) return [to];
  const id = (i, j) => j * g.nx + i, goal = id(t.i, t.j);
  const cost = new Float64Array(g.nx * g.nz).fill(Infinity), prev = new Int32Array(g.nx * g.nz).fill(-1);
  const open = [[0, id(s.i, s.j)]];
  cost[id(s.i, s.j)] = 0;
  const h = (k) => Math.hypot((k % g.nx) - t.i, Math.floor(k / g.nx) - t.j);
  const steps = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
  while (open.length) {
    // small binary heap on [priority, cell]
    const [, k] = open[0];
    const last = open.pop();
    if (open.length) { open[0] = last; for (let p = 0; ;) { const l = 2 * p + 1, r = l + 1; let m = p; if (l < open.length && open[l][0] < open[m][0]) m = l; if (r < open.length && open[r][0] < open[m][0]) m = r; if (m === p) break; [open[p], open[m]] = [open[m], open[p]]; p = m; } }
    if (k === goal) break;
    const i = k % g.nx, j = Math.floor(k / g.nx);
    for (const [di, dj, c] of steps) {
      const ni = i + di, nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= g.nx || nj >= g.nz) continue;
      const n = id(ni, nj);
      if (!g.free[n] || (di && dj && (!g.free[id(i + di, j)] || !g.free[id(i, j + dj)]))) continue;
      const next = cost[k] + c;
      if (next < cost[n]) {
        cost[n] = next; prev[n] = k;
        open.push([next + h(n), n]);
        for (let q = open.length - 1; q > 0;) { const p = (q - 1) >> 1; if (open[p][0] <= open[q][0]) break; [open[p], open[q]] = [open[q], open[p]]; q = p; }
      }
    }
  }
  if (prev[goal] === -1 && goal !== id(s.i, s.j)) return [to];
  const cells = [];
  for (let k = goal; k !== -1; k = prev[k]) cells.unshift({ x: g.x0 + (k % g.nx) * CELL, z: g.z0 + Math.floor(k / g.nx) * CELL });
  const end = obstacles.some((b) => inside(to.x, to.z, b, BODY)) ? cells[cells.length - 1] : to;
  const points = [...cells, end];
  // string-pull: from each anchor jump to the farthest point still in a clear straight line
  const route = [];
  let anchor = from, at = 0;
  while (at < points.length - 1) {
    let far = at + 1;
    for (let q = points.length - 1; q > at + 1; q--) if (clearLine(anchor, points[q], obstacles, BODY)) { far = q; break; }
    route.push(points[far]);
    anchor = points[far];
    at = far;
  }
  return route.length ? route : [end];
}
