import { plazaStation } from "./garden-plazas.js";

// Walk-through projections on the ground floor, between the entrance planters, and three garden
// plazas in the central atrium (config/garden-plazas.js: AI Lab, Learning Centre, Exhibition Hall).
const lab = plazaStation("lab").ring, learning = plazaStation("learning").ring, hall = plazaStation("exhibition").ring;
export const STATIONS = Object.freeze([
  { id:"core", title:"AI Core", detail:"แผนผังและเส้นทาง", x:-1.95, z:48.5, color:"#008d93", dialog:"station-guide" },
  { id:"mission", title:"ศูนย์ภารกิจ", detail:"ภารกิจและความก้าวหน้า", x:-3.65, z:40.5, color:"#ce662b", dialog:"pl-progress" },
  { id:"cards", title:"คลังการ์ด", detail:"ดูการ์ด 12 ใบและค่าใช้", x:3.65, z:40.5, color:"#8353c2", href:"card-inventory.html" },
  { id:"character", title:"ศูนย์ตัวละคร", detail:"เลือกตัวละครและดูสกิล", x:-3.65, z:35.5, color:"#237cc0", dialog:"pl-squad" },
  { id:"social", title:"จุดพบเพื่อน", detail:"รายชื่อและเพิ่มเพื่อน", x:3.65, z:35.5, color:"#21865f", dialog:"pl-friends" },
  { id:"arena", title:"สนามแข่งขัน", detail:"เลือกฝ่ายและเข้า AI World", x:0, z:30.5, color:"#c34257", href:"ai-world.html" },
  { id:"lab", title:"AI Lab", detail:"ภารกิจการ์ด · สุ่มบัฟการ์ด", x:lab.x, z:lab.z, color:"#23879a", href:"power-lab.html", plaza:"lab" },
  { id:"learning", title:"ศูนย์การเรียนรู้", detail:"บทเรียนโลกของ AI", x:learning.x, z:learning.z, color:"#4a50b0", href:"learning.html", plaza:"learning" },
  { id:"exhibition", title:"หอนิทรรศการ", detail:"รายชื่อนิทรรศการและพาเดินไป", x:hall.x, z:hall.z, color:"#b0568f", dialog:"exhibit-guide", plaza:"exhibition" },
].map((item,i) => Object.freeze({...item, number:i+1, station:true, interactRadius:2.6})));

export function stationApproach(station) {
  if(station.gate || station.quarter)return {x:station.x,z:station.z};
  if (station.plaza) return plazaStation(station.plaza).approach; // on the plaza's path, in front of its ring
  // Stay within the clear central aisle (planters start at |x| = 3).
  if (station.id === "arena") return { x: -1.65, z: station.z + 1.55 };
  return { x: Math.sign(station.x) * (Math.abs(station.x) - 1.45), z: station.z + .55 };
}

export const COURIER=Object.freeze({id:'lumi',station:true,number:'✦',title:'ช่วยลูมิ',detail:'เหตุการณ์สุ่ม · รับเศษกลาง',color:'#bc5a2a',x:1.8,z:48.2,interactRadius:2.15,dialog:'lumi-quest'});
