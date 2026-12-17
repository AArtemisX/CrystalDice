// Config validation for the palace layout and exhibits. Pure; returns a list of problems.
import { ACTIVE_LAYOUT, ROOF_TIERS, zoneIn } from "./palace-layout.js";
import { EXHIBIT_KIND, REQUIRED_LESSON_CODES, STAND_RADIUS, exhibitsFor } from "./exhibits.js";
import { buildCollisionWorld, isWalkable } from "../systems/collision.js";

const SAFE_LINK = /^[a-z0-9-]+\.html(\?[a-z0-9=&_-]*)?$/;

export function validatePalaceConfig({ layout = ACTIVE_LAYOUT, zones = layout.ZONES, exhibits = exhibitsFor(layout.id), rects = layout.WALKABLE_RECTS } = {}) {
  const { PALACE, SPAWN } = layout;
  const zoneAt = (x, z) => zoneIn(zones, x, z);
  const zoneById = Object.fromEntries(zones.map((z) => [z.id, z]));
  const errors = [];
  const ids = new Set();
  for (const zone of zones) {
    if (ids.has(zone.id)) errors.push(`duplicate zone ${zone.id}`);
    ids.add(zone.id);
    const b = zone.bounds;
    if (!(b.xMin < b.xMax && b.zMin < b.zMax)) errors.push(`zone ${zone.id} has empty bounds`);
  }
  for (const required of ["entrance", "atrium", "ethics", "impact", "archive"]) {
    if (!zones.some((zone) => zone.id === required && zone.open)) errors.push(`missing open zone ${required}`);
  }
  // The classic palace keeps its nave ends closed; the 1859 building is open end to end (plan item 4).
  if (layout.id === "classic" && zones.filter((zone) => zone.id.startsWith("future-") && !zone.open).length !== 2) errors.push("expected two closed future-expansion zones at the nave ends");
  const closed = zones.filter((zone) => !zone.open);
  for (const rect of rects) {
    if (!(rect.xMin < rect.xMax && rect.zMin < rect.zMax)) errors.push(`walkable rect ${rect.id} is empty`);
    for (const zone of closed) {
      const b = zone.bounds;
      if (rect.xMin < b.xMax && rect.xMax > b.xMin && rect.zMin < b.zMax && rect.zMax > b.zMin) errors.push(`walkable rect ${rect.id} enters closed zone ${zone.id}`);
    }
  }
  if (PALACE.openHalfLength == null) errors.push("layout needs openHalfLength");
  if (zoneAt(SPAWN.x, SPAWN.z)?.id !== "entrance") errors.push("spawn must be in the Grand Entrance");
  if (!isWalkable(buildCollisionWorld({ layout, rects, exhibits }), SPAWN.x, SPAWN.z)) errors.push("spawn must be on open floor");
  // Stands must not overlap a column, stair or other fixed obstacle of this layout.
  const fixed = [
    ...layout.INTERIOR_COLUMNS.map((p) => ({ ...p, r: layout.COLUMN_RADIUS })),
    ...layout.EXTRA_OBSTACLES,
    ...layout.ELMS.map((p) => ({ ...p, r: p.trunk })),
    ...layout.SIGNPOSTS.map((p) => ({ ...p, r: p.radius })),
  ];
  for (const item of exhibits) {
    if (item.obstacle === false) continue;
    const hit = fixed.find((c) => Math.hypot(item.x - c.x, item.z - c.z) < c.r + STAND_RADIUS);
    if (hit) errors.push(`exhibit ${item.id} overlaps a fixed obstacle at (${hit.x}, ${hit.z})`);
  }
  if (ROOF_TIERS.find((tier) => tier.id === "nave").height <= Math.max(...ROOF_TIERS.filter((tier) => tier.id !== "nave").map((tier) => tier.height))) errors.push("nave roof must be the tallest tier");

  const exhibitIds = new Set();
  const lessonCodes = new Set();
  for (const item of exhibits) {
    if (exhibitIds.has(item.id)) errors.push(`duplicate exhibit ${item.id}`);
    exhibitIds.add(item.id);
    const zone = zoneById[item.zone];
    if (!zone) { errors.push(`exhibit ${item.id} has unknown zone ${item.zone}`); continue; }
    if (!zone.open) errors.push(`exhibit ${item.id} is in closed zone ${item.zone}`);
    if (zoneAt(item.x, item.z)?.id !== item.zone) errors.push(`exhibit ${item.id} position is outside zone ${item.zone}`);
    if (!Object.values(EXHIBIT_KIND).includes(item.kind)) errors.push(`exhibit ${item.id} has unknown kind`);
    if (!item.title || !item.summary) errors.push(`exhibit ${item.id} needs title and summary`);
    if (item.kind === EXHIBIT_KIND.LESSON) {
      if (!REQUIRED_LESSON_CODES.includes(item.lessonCode)) errors.push(`exhibit ${item.id} has unknown lesson ${item.lessonCode}`);
      if (lessonCodes.has(item.lessonCode)) errors.push(`lesson ${item.lessonCode} appears twice`);
      lessonCodes.add(item.lessonCode);
    } else if (item.lessonCode) errors.push(`info exhibit ${item.id} must not carry a lesson code`);
    if (item.panel && !["archive", "passport"].includes(item.panel)) errors.push(`exhibit ${item.id} has unknown panel ${item.panel}`);
    if (item.link && !SAFE_LINK.test(item.link.href)) errors.push(`exhibit ${item.id} link must be a same-site page`);
    // Phase 2 guard: exhibits never grant anything.
    for (const key of ["reward", "rewards", "stamp", "unlock", "xp", "credits"]) if (key in item) errors.push(`exhibit ${item.id} must not define ${key}`);
  }
  for (const code of REQUIRED_LESSON_CODES) if (!lessonCodes.has(code)) errors.push(`lesson ${code} has no exhibit`);
  return errors;
}
