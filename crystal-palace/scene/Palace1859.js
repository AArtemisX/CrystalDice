import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Box3, Group, Plane, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { html } from "../../map-3d/runtime.js";
import { CUTAWAY, PALACE_COLORS, plankTexture } from "./PalaceStructure.js";
import { castsShadow, styleMaterial } from "./palace-1859-style.js";
import { PALACE_1859_FILES } from "../config/palace-variant.js";
import { PALACE as HALL } from "../config/layout-1859.js";

// Basis transcoder for the model's KHR_texture_basisu textures (same three.js version as the importmap).
const BASIS_TRANSCODER = "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/basis/";

// The game's cutaway plane (moved every frame by PalaceScene) plus a "keep the floor" plane: with
// clipIntersection a fragment is cut only when it is both nearer the camera than the player AND above
// knee height, so the walls, galleries and roof between camera and player go, but the floor stays.
const FLOOR_KEEP = new Plane(new Vector3(0, -1, 0), .3);
const CLIP = [CUTAWAY[0], FLOOR_KEEP];

// Model units are metres, y up, origin at the centre transept on the main floor: it sits in the game's
// coordinates as-is (Z05 spans x −40.2…40.2 like the classic palace; its barrel-vaulted transept runs along z).
// Step 2c: restyle every material into the classic palace palette (palace-1859-style.js) and keep
// shadows to the ironwork near the floor, like the classic palace.
function prepare(root, plankMap) {
  const box = new Box3();
  root.updateMatrixWorld(true);
  root.traverse((object) => {
    if (!object.isMesh) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const m of materials) {
      styleMaterial(m, { plankMap });
      m.clippingPlanes = CLIP;
      m.clipIntersection = true;
      m.needsUpdate = true;
    }
    box.setFromObject(object);
    object.castShadow = castsShadow(materials.map((m) => m.name), box.min.y);
    object.receiveShadow = true;
    object.raycast = () => {}; // clicks go to the floor plane, never the building
  });
}

function dispose(root) {
  root.traverse((object) => {
    if (!object.isMesh) return;
    object.geometry?.dispose();
    for (const m of Array.isArray(object.material) ? object.material : [object.material]) {
      for (const value of Object.values(m)) if (value?.isTexture && !value.userData.sharedPlanks) value.dispose();
      m.dispose();
    }
  });
}

// Loads the listed LODs in order (low detail first) and shows the latest one that arrived.
// onError fires only if no LOD could be shown, so the caller can fall back to the classic palace.
export function Palace1859({ lods, onError, onLoaded }) {
  const { gl } = useThree();
  const holder = useMemo(() => new Group(), []);
  const plankMap = useMemo(() => {
    const texture = plankTexture();
    texture.userData.sharedPlanks = true; // shared by every LOD; disposed with the component
    return texture;
  }, []);
  useEffect(() => () => plankMap.dispose(), [plankMap]);

  useEffect(() => {
    let live = true;
    let current = null;
    const ktx2 = new KTX2Loader().setTranscoderPath(BASIS_TRANSCODER).detectSupport(gl);
    const loader = new GLTFLoader().setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder);
    (async () => {
      for (const lod of lods) {
        try {
          const gltf = await loader.loadAsync(new URL(PALACE_1859_FILES[lod], import.meta.url).href);
          if (!live) { dispose(gltf.scene); return; }
          prepare(gltf.scene, plankMap);
          if (current) { holder.remove(current); dispose(current); }
          current = gltf.scene;
          holder.add(current);
          onLoaded?.(lod);
        } catch (error) {
          console.warn(`[Palace1859] LOD${lod} failed to load`, error);
          if (!current && live) { onError?.(error); return; }
        }
      }
    })();
    return () => {
      live = false;
      if (current) { holder.remove(current); dispose(current); }
      ktx2.dispose();
    };
  }, [gl, holder, lods, plankMap]);

  return html`<primitive object=${holder} />`;
}

// Z05 is cut out of a longer building, so its ends (x = ±40) are open to the sky. Like the classic
// palace, timber hoardings close the nave at the Future Expansion line (x = ±32), up to gallery height.
const HOARDING = Object.freeze({ height: 6.8, depth: 2 * HALL.wingHalfDepth, thickness: .3 });

// Invisible floor that receives click-to-move in place of the classic PalaceGround, a lawn below
// the lower terrace so the building does not float over the sky colour, and the end hoardings.
export function Palace1859Ground({ onFloorClick }) {
  const events = onFloorClick ? { onClick: onFloorClick } : {};
  return html`<group>
    ${[-1, 1].map((side) => html`<mesh key=${side} position=${[side * (HALL.openHalfLength + HOARDING.thickness / 2), HOARDING.height / 2, 0]} castShadow receiveShadow raycast=${() => null}>
      <boxGeometry args=${[HOARDING.thickness, HOARDING.height, HOARDING.depth]} />
      <meshStandardMaterial color=${PALACE_COLORS.hoarding} roughness=${.9} flatShading clippingPlanes=${CLIP} clipIntersection />
    </mesh>`)}
    <mesh rotation-x=${-Math.PI / 2} position=${[0, -9, 0]} receiveShadow raycast=${() => null}>
      <planeGeometry args=${[600, 600]} />
      <meshStandardMaterial color=${PALACE_COLORS.grass} roughness=${1} envMapIntensity=${.4} />
    </mesh>
    <group ...${events}>
      <mesh rotation-x=${-Math.PI / 2} position=${[0, .01, 0]}>
        <planeGeometry args=${[160, 160]} />
        <meshBasicMaterial transparent opacity=${0} depthWrite=${false} />
      </mesh>
    </group>
  </group>`;
}
