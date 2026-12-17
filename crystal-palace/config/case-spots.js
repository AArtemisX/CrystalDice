// Where the palace case "กล้องตาบอดยามค่ำ" (CRD-03 Algorithm Audit) happens. Pure data shared by the
// client scene and the server (board-battle/palace-case.mjs picks clue spots by index), so no imports.
// 1859 layout coordinates: the Ethics Gallery is x −40.2…−18.3; columns stand at x −18.29 / −25.6 / −32.9
// and z ±8.53 / ±10.97 / ±18.29 / ±32.9 / ±40.2; every spot sits midway between column lines, clear of the stands.

export const NIGHT_CASE_ID = "night-camera";

// The gallery goes dark until the camera is retrained (case phases 0–3).
export const DARK_ZONE = Object.freeze({ xMin: -41.5, xMax: -18.6, zMin: -47.5, zMax: 47.5, feather: 3 });

// The blind camera sits on the gallery's entrance column; the player stands on the atrium side of it.
export const CAMERA = Object.freeze({ x: -19.4, z: 6.3, mount: { x: -18.29, z: 8.534, y: 4.3 } });
// The case board stands at the atrium edge, south of the AI Lab garden.
export const BOARD = Object.freeze({ x: -14.6, z: 26.6 });
// The entrance camera for the twist (Evaluate).
export const GATE_CAMERA = Object.freeze({ x: -8.6, z: 47.4, mount: { x: -9.6, z: 48.4, y: 3.6 } });

// Photo spots for the retraining (Elaborate): night in the dark gallery, rain at the fountain, fog in the rest garden.
export const PHOTO_SPOTS = Object.freeze([
  Object.freeze({ group: 1, x: -36.58, z: 4.4 }),
  Object.freeze({ group: 2, x: -3.3, z: 3.1 }),
  Object.freeze({ group: 3, x: -3.4, z: -17 }),
]);

// Candidate clue spots inside the dark gallery; each case draws five of them at random.
export const CLUE_SPOTS = Object.freeze([
  [-36.58, 0], [-36.58, 14.63], [-36.58, -14.63], [-21.95, -25.6], [-29.26, -25.6],
  [-21.95, 36.58], [-29.26, -36.58], [-36.58, 25.6], [-25.6, 4.4], [-32.9, -4.4],
  [-29.26, 36.58], [-36.58, -36.58],
].map(([x, z]) => Object.freeze({ x, z })));

// 0 outside the gallery, 1 well inside it (softened over DARK_ZONE.feather metres).
export function darkness(x, z, zone = DARK_ZONE) {
  const inside = Math.min(x - zone.xMin, zone.xMax - x, z - zone.zMin, zone.zMax - z);
  return Math.max(0, Math.min(1, inside / zone.feather));
}
