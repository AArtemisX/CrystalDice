import {QUARTERS} from './quarters.js';
import {GATES} from '../systems/travel.mjs';

export const PORTALS = [
  {...GATES[0],title:'โถงต้อนรับ',z:45.6,yaw:0},
  ...QUARTERS,
  {...GATES[1],yaw:Math.PI}
].map(p=>({...p,station:true,interactRadius:2.65}));
export const portalById = id=>PORTALS.find(p=>p.id===id);
export const portalPose = p=>({x:p.x,y:0,z:p.z,heading:p.yaw+Math.PI});
