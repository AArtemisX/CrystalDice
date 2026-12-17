// Which Crystal Palace building to show. Since 2026-12-08 the 1859 model (crystal-palace/models/1859, the full
// delivered set: 9 zones + terrace + garden + park, shown like the test web crystal-palace-1859-viewer) is the
// default; the procedural palace stays available:
//   crystal-palace.html                 → 1859, LOD2 first (14.7 MB, quick start), then LOD1 (32.8 MB). LOD2 has no
//                                         columns, galleries or stairs inside, so walking needs LOD1
//   crystal-palace.html?palaceLod=2     → 1859, LOD2 only (slow devices)
//   crystal-palace.html?palace=classic  → the procedural "classic" palace
export const PALACE_1859_FILES = Object.freeze({
  2: "../models/1859/lod2/Z05.glb",
  1: "../models/1859/lod1/Z05.glb",
});

export function palaceVariant(search = "") {
  const params = new URLSearchParams(search);
  if (params.get("palace") === "classic") return Object.freeze({ id: "classic", lods: [] });
  const lods = params.get("palaceLod") === "2" ? [2] : [2, 1];
  return Object.freeze({ id: "1859", lods: Object.freeze(lods) });
}

// The building chosen for this page load. Without a page (node tests, the server, which handles both
// buildings explicitly) the module-level layout stays "classic" so existing data tests keep their meaning.
export const ACTIVE_PALACE = globalThis.location ? palaceVariant(globalThis.location.search).id : "classic";
