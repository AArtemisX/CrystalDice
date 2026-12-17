// What the player can walk up to and press E on during a palace case, and the current objective.
// Pure: built from the server's public case view (board-battle/palace-case.mjs publicCase).
import { BOARD, CAMERA, CLUE_SPOTS, GATE_CAMERA, PHOTO_SPOTS } from "../config/case-spots.js";

const PHOTO_NAMES = ["", "มุมมืด · ถ่ายภาพกลางคืน", "ม่านน้ำพุ · ถ่ายภาพวันฝนตก", "สวนหมอก · ถ่ายภาพวันหมอกลง"];
const item = (id, act, title, at, radius, extra = {}) =>
  Object.freeze({ id, caseAct: act, station: true, number: "🔎", title, x: at.x, z: at.z, interactRadius: radius, ...extra });

// Lights stay out in the gallery until the camera has been retrained (phase 4).
export const lightsOut = (c) => Boolean(c && c.phase < 4);

export function caseTargets(c) {
  if (!c) return [];
  if (c.phase === 0) return [item("case-camera", "camera", "ตรวจกล้องที่จำใครไม่ได้", CAMERA, 2.8)];
  if (c.phase === 1) return c.clues.flatMap((clue, i) => clue.resolved ? [] : [item(`case-clue-${i}`, "clue", "ตรวจเบาะแส", CLUE_SPOTS[clue.spot], 2.2, { clue: i })]);
  if (c.phase === 2) return [item("case-board", "board", "กระดานคดี", BOARD, 2.8)];
  if (c.phase === 3) return [
    ...PHOTO_SPOTS.map((spot) => item(`case-photo-${spot.group}`, "photo", PHOTO_NAMES[spot.group], spot, 2.4, { group: spot.group })),
    item("case-camera", "camera", "ฝึกกล้องใหม่", CAMERA, 2.8),
  ];
  if (c.phase === 4) return [item("case-gate", "gate", "ตรวจกล้องประตูใหญ่", GATE_CAMERA, 2.8)];
  return [];
}

// The objective line for the tracker and the point the "พาไป" button walks to (null: search with the scanner).
export function objective(c) {
  if (!c) return null;
  if (c.phase === 0) return { text: "ไปตรวจกล้องที่ทางเข้าหอจริยธรรม AI (ปีกตะวันตก)", target: CAMERA };
  if (c.phase === 1) {
    const found = c.clues.filter((clue) => clue.resolved).length;
    return { text: `หาเบาะแสในหอที่มืด ${found}/${c.clues.length} · เครื่องสแกนจะดังถี่ขึ้นเมื่อเข้าใกล้`, target: null, found, total: c.clues.length };
  }
  if (c.phase === 2) return { text: "นำหลักฐานไปปักที่กระดานคดี ข้างสวน AI Lab", target: BOARD, walk: { x: BOARD.x + 1.6, z: BOARD.z } };
  if (c.phase === 3) {
    const next = PHOTO_SPOTS.find((spot) => !c.data?.adds[spot.group]);
    return next
      ? { text: `ถ่ายภาพเพิ่มให้ทุกสภาพเท่ากับกลางวัน · ไปที่${PHOTO_NAMES[next.group].split(" · ")[0]}`, target: next }
      : { text: "ถ่ายครบทุกจุดแล้ว กลับไปฝึกกล้องใหม่ที่ทางเข้าหอ", target: CAMERA };
  }
  return { text: "กล้องประตูใหญ่จำคนบางกลุ่มไม่ได้! ไปตรวจที่ทางเข้า", target: GATE_CAMERA };
}

// Nearest unresolved clue, for the scanner.
export function nearestClue(c, player) {
  if (c?.phase !== 1) return null;
  let best = null;
  for (const clue of c.clues) {
    if (clue.resolved) continue;
    const spot = CLUE_SPOTS[clue.spot];
    const distance = Math.hypot(spot.x - player.x, spot.z - player.z);
    if (!best || distance < best.distance) best = { spot, distance };
  }
  return best;
}
