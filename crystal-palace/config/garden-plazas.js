// Garden plazas in the central atrium (palace plan items 1 and 3): four grass islands with autumn trees,
// bunting fences, flower beds and seating, three of them around a new lobby station (AI Lab, Learning
// Centre, Exhibition Hall) and one a resting garden with a fountain. Kept free of three.js so the walk
// planner and the tests share the exact boxes that scene/1859/GardenPlazas.js turns into collision.
//
// Each item is placed in plaza coordinates: a points from the plaza centre toward the central aisle,
// b runs along the palace axis (+b = toward the entrance, south). World: x = cx − side·a, z = cz + b.

export const PLAZA_HALF = Object.freeze({ a: 5.8, b: 5.7 });

export const PLAZAS = Object.freeze([
  Object.freeze({ id: "lab", x: -10.6, z: 17, station: "lab" }),
  Object.freeze({ id: "learning", x: 10.6, z: 17, station: "learning" }),
  Object.freeze({ id: "exhibition", x: 10.6, z: -17, station: "exhibition" }),
  Object.freeze({ id: "rest", x: -10.6, z: -17, station: null }),
]);

// Gardens down the column-free middle of the nave (|z| < 8.53) in the six exploration halls (plan items 2
// and 4), clear of the side-transept spiral stairs at x = ±184.7 / ±195.7. No station: three layouts in turn.
export const HALL_GARDENS = Object.freeze([76, 150, 223].flatMap((x, i) => [-1, 1].map((s) =>
  Object.freeze({ id: `hall-${s < 0 ? "west" : "east"}-${i}`, x: s * x, z: 0, station: null, hall: true, variant: i + (s > 0 ? 1 : 0) }))));

// Ring of the plaza's station and the spot in front of it where the guide stops.
export const RING = Object.freeze({ a: -.3, b: 0 });
export const APPROACH = Object.freeze({ a: 1.35, b: .55 });

const TREES = [
  { kind: "autumn", a: -5.0, b: -3.9, h: 4.3, tone: 0 },
  { kind: "pine", a: -5.15, b: -1.3, h: 4.8 },
  { kind: "autumn", a: -5.0, b: 1.5, h: 4.7, tone: 1 },
  { kind: "autumn", a: -4.6, b: 4.3, h: 3.9, tone: 2 },
  { kind: "pine", a: -1.4, b: -5.0, h: 3.7 },
  { kind: "autumn", a: 1.5, b: -5.05, h: 3.6, tone: 3 },
  { kind: "round", a: -1.7, b: 5.0, h: 3.5 },
  { kind: "round", a: 4.4, b: -5.15, h: 3.2 },
];

// Shared layout of every plaza, then the plaza's own centrepiece.
function itemsFor(plaza) {
  const items = [
    { kind: "island", a: 0, b: 0 },
    { kind: "path", a: 0, b: 0 },
    ...TREES.map((t) => ({ ...t, block: { w: .5, d: .5 } })),
    { kind: "fence", a: -.4, b: -5.6, len: 6.4, block: { w: 6.6, d: .22 } },
    { kind: "fence", a: -.4, b: 5.6, len: 6.4, block: { w: 6.6, d: .22 } },
    { kind: "lamp", a: 4.6, b: -4.0, block: { w: .3, d: .3 } },
    { kind: "lamp", a: 4.6, b: 4.0, block: { w: .3, d: .3 } },
    { kind: "bush", a: -1.9, b: -2.6, block: { w: 1, d: 1 } },
    { kind: "bush", a: -1.9, b: 2.6, block: { w: 1, d: 1 } },
    { kind: "tulips", a: 2.3, b: -3.0, block: { w: 1.3, d: 2.1 } },
  ];
  const booth = { kind: "booth", a: -3.35, b: 0, block: { w: 2.4, d: 3.6 } };
  switch (plaza.id) {
    case "lab":
      items.push(booth, { kind: "tulips", a: 2.3, b: 3.0, block: { w: 1.3, d: 2.1 } },
        { kind: "tesla", a: -.1, b: -3.75, block: { w: .9, d: .9 } },
        { kind: "robot", a: 3.6, b: -1.6, block: { w: .8, d: .8 } });
      break;
    case "learning":
      items.push(booth, { kind: "storyCircle", a: 2.2, b: 3.1, block: { w: 1, d: 1 } },
        { kind: "books", a: -.1, b: -3.75, block: { w: 1, d: 1 } },
        { kind: "globe", a: 3.6, b: -1.6, block: { w: .7, d: .7 } });
      break;
    case "exhibition":
      items.push(booth, { kind: "tulips", a: 2.3, b: 3.0, block: { w: 1.3, d: 2.1 } },
        { kind: "easel", a: -.1, b: -3.75, block: { w: .9, d: .7 } },
        { kind: "easel", a: -.1, b: 3.75, block: { w: .9, d: .7 } },
        { kind: "statue", a: 3.6, b: -1.6, block: { w: .9, d: .9 } });
      break;
    default:
      if (plaza.hall && plaza.variant % 3 === 1) { // campfire garden
        items.push({ kind: "gazebo", a: -3.2, b: 0, block: { w: 2.6, d: 2.6 } },
          { kind: "storyCircle", a: .6, b: 0, block: { w: 1, d: 1 } },
          { kind: "tulips", a: 2.3, b: 3.0, block: { w: 1.3, d: 2.1 } },
          { kind: "picnic", a: -.2, b: -3.8, block: { w: 1.5, d: 1.5 } });
        break;
      }
      if (plaza.hall && plaza.variant % 3 === 2) { // flower garden around a fountain
        items.push({ kind: "fountain", a: -3.0, b: 0, block: { w: 2.3, d: 2.3 } },
          { kind: "tulips", a: .3, b: 0, block: { w: 1.3, d: 2.1 } },
          { kind: "tulips", a: 2.3, b: 3.0, block: { w: 1.3, d: 2.1 } },
          { kind: "storyCircle", a: 3.4, b: .2, block: { w: 1, d: 1 } });
        break;
      }
      // resting garden: gazebo, tiered fountain, a campfire with two chairs like a picnic spot
      items.push({ kind: "gazebo", a: -3.2, b: 0, block: { w: 2.6, d: 2.6 } },
        { kind: "fountain", a: .6, b: 0, block: { w: 2.3, d: 2.3 } },
        { kind: "storyCircle", a: 2.4, b: 3.1, block: { w: 1, d: 1 } },
        { kind: "picnic", a: -.2, b: -3.8, block: { w: 1.5, d: 1.5 } });
  }
  return items;
}

// Crystal fountain at the hall's centre (the atrium exhibit "crystal-fountain" is read from its rim).
export const CENTRE_FOUNTAIN = Object.freeze({ x: 0, z: 0, r: 2 });

export function plazaToWorld(plaza, a, b) {
  const side = Math.sign(plaza.x);
  return { x: plaza.x - side * a, z: plaza.z + b };
}

// Items with world positions, for the scene builder.
export function plazaItems(plaza) {
  return itemsFor(plaza).map((item) => ({ ...item, ...plazaToWorld(plaza, item.a, item.b), side: Math.sign(plaza.x) }));
}

export function plazaStation(plazaId) {
  const plaza = PLAZAS.find((p) => p.id === plazaId);
  return { ring: plazaToWorld(plaza, RING.a, RING.b), approach: plazaToWorld(plaza, APPROACH.a, APPROACH.b) };
}

// Boxes that block walking, world axis-aligned {x, z, w, d}. Plaza a runs along world x.
export function plazaFootprints() {
  const { x, z, r } = CENTRE_FOUNTAIN;
  return [
    ...[...PLAZAS, ...HALL_GARDENS].flatMap((plaza) => plazaItems(plaza).filter((i) => i.block).map((i) => ({ x: i.x, z: i.z, w: i.block.w, d: i.block.d, kind: i.kind }))),
    { x, z, w: r * 2, d: r * 2, kind: "crystal-fountain" },
  ];
}
