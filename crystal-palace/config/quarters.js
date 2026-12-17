// Metres in the 1859 model. Local +v points towards the main hall.
// The centre transept (Z05) uses the existing street and its station destinations.
export const QUARTERS = [
  ["Z01",-223,25,"เรือนบุปผา","garden","#488773","#91c978"],
  ["Z02",-187,-15,"สำนักงานนักสืบ","detective","#39476d","#bd6450"],
  ["Z03",-143,25,"ลานเทศกาล","festival","#ba4567","#fb9762"],
  ["Z04",-77,-25,"ห้องเสื้อตัวละคร","tailor","#72519f","#cb8cd7"],
  ["Z06",77,-25,"ตลาดไอเทม","market","#bc5035","#f59250"],
  ["Z07",143,25,"คาเฟ่เพื่อน","cafe","#207c79","#71cbbb"],
  ["Z08",187,-15,"หอสมุด AI","library","#345091","#749ce3"],
  ["Z09",223,25,"สวนสายน้ำ","water","#317a98","#78ced8"],
].map(([id,x,cz,title,theme,color,tile]) => ({
  id,x,cz,title,theme,color,tile,quarter:true, yaw:cz<0?0:Math.PI,
  z:cz-Math.sign(cz)*4.6, detail:id+" · "+(x<0?"ปีกตะวันตก":"ปีกตะวันออก")
}));

// Corner towers (detective, library, tailor). Z02 and Z08 stand wholly under the side gallery, whose
// floor is 6.83 m over the house (phase 12.2 raycast, .tmp/tower-scan.mjs); just behind them the hall
// opens to 31 m, but a tower moved there would hide behind the gallery edge seen from the front.
// So those two get a squat cupola that stops 0.6 m under the gallery. Z04 keeps the tall spire (13 m).
export const GALLERY_UNDERSIDE = 6.83;
export const TOWER_TOP = Object.freeze({ tall: 8.45, low: 6.24 });
export function towerFor(q) {
  if (!["library", "detective", "tailor"].includes(q.theme)) return null;
  return q.id === "Z02" || q.id === "Z08" ? "low" : "tall";
}

// Shared by instancing, physical collision and pathfinding.
export function fixtures(q) {
  const parts = [];
  function place(kind,u,v,w,d) {
    const sign = -Math.sign(q.cz);
    parts.push({kind,u,v,x:q.x+sign*u,z:q.cz+sign*v,w,d});
  }
  place("house",0,-1.35,10,5.1);
  place("door",0,1.55,2.4,.68); // The recessed wall stops short of the arch and knobs.
  for(const s of [-1,1]) {
    place("flowers",s*3.35,1.58,2.95,.72);
    place("lamp",s*5.6,4.4,.44,.44);
    place("tree",s*6.2,-1,1.65,1.65);
    place("tree",s*12.4,-2.9,1.7,1.7);
    place("tree",s*9,-3.55,1.7,1.7);
    place("bench",s*11.8,4,2.5,.85);
    place("island",s*10.4,.5,3.45,3.45);
  }
  return parts;
}
export const quarterFootprints = () => QUARTERS.flatMap(fixtures);
