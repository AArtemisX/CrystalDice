// The Three.js viewer and remote sprites share the same stride limit.
export const WALK_GAIN = 1.5;
export const RUN_GAIN = 1.8;
export const GAIT_LIMIT = 2.2 * WALK_GAIN;
export const CAMERA = Object.freeze({yaw:0,pitch:.51,distance:12.5,turnRate:2.05,drag:.005,touchDrag:.007});
export function strideSpeed(maxStride,run=false){
  return Math.min(4,Math.max(.5,maxStride)*GAIT_LIMIT*.92)*(run?RUN_GAIN:1);
}
// Short pushes allow fine alignment. The outer band smoothly accelerates to a run.
export function stickInput(x,y){
  const radius=Math.hypot(x,y);
  if(radius<=.12)return {x:0,y:0,boost:1};
  const strength=Math.min(1,(radius-.12)/.68);
  const boost=1+(RUN_GAIN-1)*Math.min(1,Math.max(0,(radius-.8)/.2));
  return {x:x/radius*strength,y:y/radius*strength,boost};
}
// Stop inside the glazing, clear of the archive stands. Facing is the view toward the door.
export const GATES = Object.freeze([
  {id:'road',title:'ประตูหน้า',detail:'ฝั่งถนน · จุดเริ่มต้น',x:0,z:50,yaw:Math.PI,gate:true},
  {id:'garden',title:'ประตูหลัง',detail:'ฝั่งสวนและทะเลสาบ',x:0,z:-46,yaw:0,gate:true}
]);
