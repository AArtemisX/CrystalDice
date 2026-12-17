// Walk layout for the 1859 model (models/1859, centre zone Z05), at the model's real scale in metres.
// Measured from models/1859/collision/building.glb (2026-12-08):
//   - CP_WALK_Ground: main floor y = 0; the wings end at z = ±47.55 (6.5 bays) and only the central
//     transept continues to the glazed end walls at z = ±54.86 (checked top-down against the LOD1 floor)
//   - CP_COLL_ColumnStacks: iron columns on a 24 ft (7.3152 m) grid; the central transept |x| < 18.29
//     has no columns at all, the nave runs along x between column lines z = ±8.53
//   - CP_COLL_Guard_Spiral03…06: four spiral stairs, 4 m guards centred at (±12.8, ±4.88)
// Same zone plan as the classic palace inside the central zone Z05: entrance south (road door), archive
// north (garden door), atrium in the middle of the transept, ethics west wing, impact east wing. Since
// 2026-12-13 (palace plan item 4) the rest of the building, zones Z01–Z04 and Z06–Z09 out to x = ±245, is
// open to walk as six exploration halls; the road, garden and colonnade doors stay shut.
const BAY = 7.3152;

export const PALACE = Object.freeze({
  halfLength: 40,        // Z05 spans x −40.2…40.2 (the minimap's hall view)
  openHalfLength: 40.2336, // Z05 bay limits: ethics and impact wings reach the next zones
  buildingHalfLength: 245.0592, // glazed end walls of Z01 / Z09 (manifest bay_limits_x_m)
  wallInset: .6,
  transeptHalfWidth: 2.5 * BAY, // 18.29: column-free central transept
  transeptNorth: -54.86, // glazed wall, garden side
  transeptSouth: 54.86,  // glazed wall, road side (entrance)
  wingHalfDepth: 6.5 * BAY, // 47.55: outer walls of the nave and aisles
});

export const SPAWN = Object.freeze({ x: 0, z: 50, facing: Math.PI });

const inset = PALACE.wallInset;
export const WALKABLE_RECTS = Object.freeze([
  Object.freeze({ id: "nave-and-wings", xMin: -PALACE.buildingHalfLength + inset, xMax: PALACE.buildingHalfLength - inset, zMin: -PALACE.wingHalfDepth + inset, zMax: PALACE.wingHalfDepth - inset }),
  Object.freeze({ id: "central-transept", xMin: -PALACE.transeptHalfWidth + inset, xMax: PALACE.transeptHalfWidth - inset, zMin: PALACE.transeptNorth + inset, zMax: PALACE.transeptSouth - inset }),
]);

function columnGrid() {
  const xs = [2.5, 3.5, 4.5].flatMap((n) => [-n * BAY, n * BAY]);
  const zRows = [8.5344, 1.5 * BAY, 2.5 * BAY, 4.5 * BAY, 5.5 * BAY, 6.5 * BAY];
  const points = [];
  for (const z of zRows.flatMap((v) => [-v, v])) for (const x of xs) points.push({ x, z });
  for (const z of [-3.5 * BAY, 3.5 * BAY]) for (const x of [-2.5 * BAY, 2.5 * BAY]) points.push({ x, z }); // only the transept line at ±25.6
  return points
    .filter((p) => Math.abs(p.x) <= PALACE.openHalfLength) // Z05; the other zones' columns are in columns-1859.js
    .map((p) => Object.freeze({ x: +p.x.toFixed(3), z: +p.z.toFixed(3) }));
}
export const COLUMN_RADIUS = .25;
export const INTERIOR_COLUMNS = Object.freeze(columnGrid());

// Round obstacles that are not columns: the four spiral stairs.
export const EXTRA_OBSTACLES = Object.freeze([-1, 1].flatMap((sx) => [-1, 1].map((sz) => Object.freeze({ x: sx * 12.8, z: sz * 4.88, r: 2.1, kind: "spiral" }))));

// The other four spiral stairs, in the side transepts (CP_COLL_Guard_Spiral01/02/07/08).
export const OUTER_SPIRALS = Object.freeze([[-195.7, 4.9], [-184.7, -4.9], [184.7, 4.9], [195.7, -4.9]].map(([x, z]) => Object.freeze({ x, z, r: 2.1, kind: "spiral" })));

export const FOUNTAIN = Object.freeze({ x: 0, z: 0, radius: 2.3 });
export const ELMS = Object.freeze([
  Object.freeze({ x: -7, z: -13, trunk: .7, height: 9.5 }),
  Object.freeze({ x: 7, z: -13, trunk: .7, height: 8.8 }),
  Object.freeze({ x: -7, z: 13, trunk: .7, height: 8.6 }),
  Object.freeze({ x: 7, z: 13, trunk: .7, height: 9.2 }),
]);

export const SIGNPOSTS = Object.freeze([
  Object.freeze({ x: 5, z: 7.5, radius: .35, boards: Object.freeze([
    Object.freeze({ zone: "archive", heading: Math.PI }),
    Object.freeze({ zone: "ethics", heading: -Math.PI / 2 }),
    Object.freeze({ zone: "impact", heading: Math.PI / 2 }),
    Object.freeze({ zone: "entrance", heading: 0 }),
  ]) }),
]);

// Classic floor chevrons are drawn by PalaceGround, which the 1859 variant does not render; kept so
// every layout has the same fields.
export const FLOOR_PATHS = Object.freeze([
  Object.freeze({ zone: "ethics", from: [-7.5, 0], to: [-29, 0], color: "#2b7f40" }),
  Object.freeze({ zone: "impact", from: [7.5, 0], to: [29, 0], color: "#c4532c" }),
  Object.freeze({ zone: "archive", from: [0, -7.5], to: [0, -48], color: "#6a4fc0" }),
  Object.freeze({ zone: "atrium", from: [0, 48], to: [0, 7.5], color: "#b07a10" }),
]);

const T = PALACE.transeptHalfWidth;
// Exploration halls beyond Z05, by the manifest's zone limits: Z04/Z06 nave, Z02–Z03 / Z07–Z08 with the
// side transepts and their spiral stairs, Z01/Z09 the glazed ends.
const HALLS = [
  { id: "nave", xIn: 40.2336, xOut: 113.3856, west: ["West Nave", "โถงปีกตะวันตก"], east: ["East Nave", "โถงปีกตะวันออก"], colors: ["#7fb6d9", "#e7a86f"] },
  { id: "transept", xIn: 113.3856, xOut: 201.168, west: ["South Transept", "ทรานเซปต์ใต้"], east: ["North Transept", "ทรานเซปต์เหนือ"], colors: ["#9ccf86", "#d99ac5"] },
  { id: "end", xIn: 201.168, xOut: 245.0592, west: ["West End", "ปลายอาคารตะวันตก"], east: ["East End", "ปลายอาคารตะวันออก"], colors: ["#c7b58f", "#a9a3dc"] },
];
const EXPLORE_HALLS = HALLS.flatMap((h) => [-1, 1].map((side) => {
  const [name, nameTh] = side < 0 ? h.west : h.east;
  const bounds = side < 0 ? { xMin: -h.xOut, xMax: -h.xIn } : { xMin: h.xIn, xMax: h.xOut };
  return Object.freeze({ id: `${side < 0 ? "west" : "east"}-${h.id}`, name, nameTh, color: h.colors[side < 0 ? 0 : 1], open: true, explore: true,
    bounds: { ...bounds, zMin: -PALACE.wingHalfDepth, zMax: PALACE.wingHalfDepth }, sign: { x: side * (h.xIn + 2.4), z: 0, y: 6.4 } });
}));
// The whole building, for the minimap's building view.
export const BUILDING_BOUNDS = Object.freeze({ xMin: -PALACE.buildingHalfLength, xMax: PALACE.buildingHalfLength, zMin: PALACE.transeptNorth, zMax: PALACE.transeptSouth });
const N = PALACE.transeptNorth;
const S = PALACE.transeptSouth;
export const ZONES = Object.freeze([
  Object.freeze({ id: "entrance", name: "Grand Entrance", nameTh: "ประตูหน้า · ฝั่งถนน", color: "#ffc93c", open: true, bounds: { xMin: -T, xMax: T, zMin: 30, zMax: S }, sign: { x: 0, z: 30.6, y: 4 } }),
  Object.freeze({ id: "archive", name: "Collection Archive", nameTh: "ประตูหลัง · ฝั่งสวนและทะเลสาบ", color: "#9d7bea", open: true, bounds: { xMin: -T, xMax: T, zMin: N, zMax: -30 }, sign: { x: 0, z: -31.2, y: 4.6 } }),
  Object.freeze({ id: "atrium", name: "Central Atrium", nameTh: "โถงกลาง", color: "#2aa9b8", open: true, bounds: { xMin: -T, xMax: T, zMin: -30, zMax: 30 }, sign: { x: 0, z: -6, y: 6.4 } }),
  Object.freeze({ id: "ethics", name: "Ethics Gallery", nameTh: "หอจริยธรรม AI", color: "#3fae5a", open: true, bounds: { xMin: -PALACE.openHalfLength, xMax: -T, zMin: N, zMax: S }, sign: { x: -19.6, z: 0, y: 6.4 } }),
  Object.freeze({ id: "impact", name: "Impact Pavilion", nameTh: "ศาลาผลกระทบของ AI", color: "#ff8f5a", open: true, bounds: { xMin: T, xMax: PALACE.openHalfLength, zMin: N, zMax: S }, sign: { x: 19.6, z: 0, y: 6.4 } }),
  ...EXPLORE_HALLS,
]);

// Exhibit positions for this hall (content stays in exhibits.js). Wing stands sit midway between
// column lines (x = −21.95 / −29.26, z = 0 / ±14.63) so none touches a column.
const MID_IN = -(2.5 + 3.5) / 2 * BAY;  // −21.95
const MID_OUT = -(3.5 + 4.5) / 2 * BAY; // −29.26
const ROW = 2 * BAY;                     // 14.63, midway between the z = ±10.97 and ±18.29 rows
export const EXHIBIT_POSITIONS = Object.freeze({
  "entrance-welcome": { x: 5, z: 46 },
  "passport-desk": { x: -5, z: 46 },
  "crystal-fountain": { x: 0, z: 0 },
  "ethics-safety": { x: MID_IN, z: -ROW },
  "ethics-reliability": { x: MID_IN, z: 0 },
  "ethics-privacy": { x: MID_IN, z: ROW },
  "ethics-transparency": { x: MID_OUT, z: -ROW },
  "ethics-accountability": { x: MID_OUT, z: 0 },
  "ethics-fairness": { x: MID_OUT, z: ROW },
  "ethics-mission-m6": { x: -3.5 * BAY, z: 3.5 * BAY },
  "impact-individual": { x: -MID_IN, z: -ROW },
  "impact-society": { x: -MID_IN, z: 0 },
  "impact-environment": { x: -MID_IN, z: ROW },
  "impact-analysis": { x: -MID_OUT, z: -ROW },
  "impact-guidance": { x: -MID_OUT, z: 0 },
  "archive-cards": { x: -3, z: -48 },
  "archive-characters": { x: 3, z: -48 },
  "archive-1851": { x: 0, z: -51.2 },
});

// Card gallery frames keep their classic arrangement, moved to the 1859 archive end wall.
export const CARD_GALLERY_OFFSET = Object.freeze({ x: 0, z: -29 });
