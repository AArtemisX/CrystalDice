// Minimap projection: world (x, z) ↔ map (u, v). North (−z) is up, east (+x) is right. Pure.
import { BUILDING_BOUNDS, PALACE, WALKABLE_RECTS, ZONES } from "../config/palace-layout.js";

export const WORLD_BOUNDS = Object.freeze({ xMin: -PALACE.halfLength, xMax: PALACE.halfLength, zMin: PALACE.transeptNorth, zMax: PALACE.transeptSouth });
// Two views: the central hall (exhibits, stations) and, in the 1859 building, the whole length once the
// player walks out past the hall (|x| > halfLength).
export const MAP_VIEWS = Object.freeze({ hall: WORLD_BOUNDS, building: BUILDING_BOUNDS || WORLD_BOUNDS });
export function mapViewFor(player) {
  return BUILDING_BOUNDS && Math.abs(player.x) > PALACE.halfLength + 1 ? "building" : "hall";
}

// Uniform scale that fits the palace into (width × height) with padding, centred.
export function minimapLayout(width, height, pad = 6, bounds = WORLD_BOUNDS) {
  const spanX = bounds.xMax - bounds.xMin;
  const spanZ = bounds.zMax - bounds.zMin;
  const scale = Math.min((width - 2 * pad) / spanX, (height - 2 * pad) / spanZ);
  return { width, height, scale, offsetU: (width - spanX * scale) / 2 - bounds.xMin * scale, offsetV: (height - spanZ * scale) / 2 - bounds.zMin * scale };
}

export function worldToMinimap(layout, x, z) {
  return { u: layout.offsetU + x * layout.scale, v: layout.offsetV + z * layout.scale };
}

export function minimapToWorld(layout, u, v) {
  return { x: (u - layout.offsetU) / layout.scale, z: (v - layout.offsetV) / layout.scale };
}

export function rectToMinimap(layout, b) {
  const a = worldToMinimap(layout, b.xMin, b.zMin);
  const c = worldToMinimap(layout, b.xMax, b.zMax);
  return { x: a.u, y: a.v, width: c.u - a.u, height: c.v - a.v };
}

// SVG transform for the player arrow (drawn pointing "down" = +v = south at rotation 0).
// Player heading h points along (sin h, cos h) in (x, z); in SVG that needs rotate(−h).
export function playerMarkerTransform(layout, player) {
  const { u, v } = worldToMinimap(layout, player.x, player.z);
  const degrees = (-player.heading * 180) / Math.PI;
  return `translate(${u.toFixed(2)} ${v.toFixed(2)}) rotate(${degrees.toFixed(1)})`;
}

// Static shapes: zone tiles, walkable floor outline.
export function minimapShapes(layout, bounds = WORLD_BOUNDS) {
  const clip = (b) => ({ xMin: Math.max(b.xMin, bounds.xMin), xMax: Math.min(b.xMax, bounds.xMax), zMin: Math.max(b.zMin, bounds.zMin), zMax: Math.min(b.zMax, bounds.zMax) });
  const inside = (b) => b.xMin < b.xMax && b.zMin < b.zMax;
  return {
    zones: ZONES.map((zone) => ({ zone, b: clip(zone.bounds) })).filter(({ b }) => inside(b)).map(({ zone, b }) => ({ id: zone.id, color: zone.color, open: zone.open, ...rectToMinimap(layout, b) })),
    floor: WALKABLE_RECTS.map((rect) => ({ rect, b: clip(rect) })).filter(({ b }) => inside(b)).map(({ rect, b }) => ({ id: rect.id, ...rectToMinimap(layout, b) })),
  };
}
