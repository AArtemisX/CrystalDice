// Restyles the 1859 model's realistic PBR materials into the classic palace's look: flat colours from
// PALACE_COLORS, matte surfaces, faceted (flatShading) ironwork, no photo textures. Matched by the
// material names in models/1859/lod{1,2}/Z05.glb. No imports (three.js/React), so node tests can run it.

// Same values as PALACE_COLORS in PalaceStructure.js (copied so this module stays import-free;
// crystal-palace-variant.test.mjs checks they stay in sync).
export const PALACE_COLORS = Object.freeze({
  column: "#6b9fd8",
  girder: "#fff4dc",
  gallery: "#d9775f",
  glass: "#d4f1ff",
  floor: "#ead7ad",
  path: "#efe1bf",
});

const IRON = { roughness: .45, metalness: .15 };
const MATTE = { roughness: .8, metalness: 0 };

export const MATERIAL_STYLE = Object.freeze({
  M_Iron_Interior_Column: { color: PALACE_COLORS.column, ...IRON },
  M_Iron_Girder_Rib: { color: PALACE_COLORS.girder, roughness: .6, metalness: 0 },
  M_Iron_Exterior: { color: PALACE_COLORS.girder, roughness: .6, metalness: 0 },
  M_Timber_Floor: { color: "#ffffff", roughness: .62, metalness: 0, worldPlanks: true },
  M_Timber_Wall: { color: PALACE_COLORS.gallery, ...MATTE },
  M_Masonry: { color: PALACE_COLORS.path, ...MATTE },
  M_Glass: { color: PALACE_COLORS.glass, roughness: .05, metalness: .1, glass: true },
  "Terrace · bottle-green iron": { color: "#2aa9b8", ...IRON },
  "Terrace · coursed ashlar": { color: "#efdeb9", ...MATTE },
  "Terrace · honed limestone": { color: PALACE_COLORS.path, ...MATTE },
});

const DROP_MAPS = ["normalMap", "roughnessMap", "metalnessMap", "clearcoatMap", "clearcoatNormalMap", "clearcoatRoughnessMap", "emissiveMap"];

// The model's floor UVs differ per piece and most floor tiles are instanced, so the classic plank
// texture is laid in world space instead: one tile every 6 m, the same scale as the classic FloorPlane.
export const PLANK_TILE_METRES = 6;
const WORLD_UV_VERTEX = `#include <project_vertex>
  vec4 cpWorld = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    cpWorld = instanceMatrix * cpWorld;
  #endif
  cpWorld = modelMatrix * cpWorld;
  vMapUv = vec2(cpWorld.x, -cpWorld.z) / ${PLANK_TILE_METRES.toFixed(1)};`;

function useWorldPlanks(material, plankMap) {
  material.map = plankMap;
  material.aoMap = null;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <project_vertex>", WORLD_UV_VERTEX);
  };
  material.customProgramCacheKey = () => "cp1859-world-planks";
}

// Returns true if the material was restyled (unknown names are left as they are).
// plankMap: the classic palace plank CanvasTexture (RepeatWrapping), used for the timber floor.
export function styleMaterial(material, { plankMap } = {}) {
  const style = MATERIAL_STYLE[material.name];
  if (!style) return false;
  if (material.userData?.cp1859Styled) return true; // one material is shared by many meshes
  for (const key of DROP_MAPS) if (material[key]) { material[key].dispose?.(); material[key] = null; }
  if (material.map) { material.map.dispose?.(); material.map = null; }
  if (style.worldPlanks && plankMap) useWorldPlanks(material, plankMap);
  material.color?.set(style.color);
  material.roughness = style.roughness;
  material.metalness = style.metalness;
  material.envMapIntensity = .6;
  if ("clearcoat" in material) material.clearcoat = 0;
  if (style.glass) {
    material.transparent = true;
    material.opacity = .18;
    material.depthWrite = false;
  } else {
    material.flatShading = true;
  }
  if (material.userData) material.userData.cp1859Styled = true;
  material.needsUpdate = true;
  return true;
}

// Like the classic palace, only the ironwork near the floor throws shadows: the glazed roof and its
// ribs stay shadow-free so the interior is bright instead of sitting in one big roof shadow.
export const SHADOW_MAX_BOTTOM = 6;
export function castsShadow(materialNames, bottomY) {
  if (materialNames.some((name) => MATERIAL_STYLE[name]?.glass)) return false;
  return bottomY < SHADOW_MAX_BOTTOM;
}
