// Palace plan item 2: the diorama cutaway used to slice structure on a hard knife edge, so a column or sign
// beside the camera looked cut open as the view turned. Patching three's clipping chunk once (before any
// shader compiles) turns that edge into a dithered dissolve SOFT_CUT_BAND metres deep: fragments fade out
// the closer they are to the cut plane. Only the first plane of an intersection set (the cutaway, not the
// floor keep-plane) gets the band. The pattern is fixed per screen pixel, so it does not flicker.
export const SOFT_CUT_BAND = 1.4;
const HARD_UNION = "if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;";
const HARD_INTERSECT = "clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;";

export function softenClipping(chunks) {
  const source = chunks.clipping_planes_fragment;
  if (source.includes("SOFT_CUT_BAND")) return false;
  if (!source.includes(HARD_UNION) || !source.includes(HARD_INTERSECT)) {
    console.warn("soft cutaway: three's clipping chunk changed; keeping the hard cut");
    return false;
  }
  chunks.clipping_planes_fragment = [
    "#ifndef SOFT_CUT_BAND",
    `#define SOFT_CUT_BAND ${SOFT_CUT_BAND.toFixed(2)}`,
    "#define SOFT_CUT_NOISE fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) )",
    "#endif",
    source
      .replace(HARD_UNION, "if ( dot( vClipPosition, plane.xyz ) > plane.w - SOFT_CUT_BAND * SOFT_CUT_NOISE ) discard;")
      .replace(HARD_INTERSECT, "clipped = ( dot( vClipPosition, plane.xyz ) > plane.w - ( UNROLLED_LOOP_INDEX == UNION_CLIPPING_PLANES ? SOFT_CUT_BAND * SOFT_CUT_NOISE : 0.0 ) ) && clipped;"),
  ].join("\n");
  return true;
}

