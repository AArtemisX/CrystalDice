import {portalById,portalPose} from './config/portals.js';
import {isSelectableCharacter} from '../characters/character-roster.js';
import {WorldChat} from '../scenario-adventure/world-chat.mjs';
import {LAYOUTS,layoutFor} from './config/palace-layout.js';
import {buildCollisionWorld,isWalkable} from './systems/collision.js';
// One collision world per building: players in ?palace=1859 and in the classic palace are validated
// against their own floor plan and only see members of the same building.
const worlds=Object.fromEntries(Object.values(LAYOUTS).map(layout=>[layout.id,buildCollisionWorld({layout})]));
const layoutId=input=>input?.palace==='1859'?'1859':'classic';
// 1859 walks the real model (stairs, galleries, garden terrace) with the viewer's collision mesh, which the server
// does not load: positions are checked against the whole building (Z01–Z09) and the terraces instead of the 2D floor plan.
export const BOUNDS_1859=Object.freeze({xMin:-245.1,xMax:245.1,zMin:-90,zMax:60,yMin:-12,yMax:36});
const insideBuilding=(layout,x,z)=>layout==='1859'?x>=BOUNDS_1859.xMin&&x<=BOUNDS_1859.xMax&&z>=BOUNDS_1859.zMin&&z<=BOUNDS_1859.zMax:isWalkable(worlds[layout],x,z);

// Channels (palace plan item 7): each building runs public channels of 30 that fill in order ("auto" takes the
// first one with a free seat), and classroom channels a teacher opens by sharing a code. Players only see,
// chat with and collide into members of their own building and channel.
export const CHANNEL_CAPACITY=30;
export const CLASS_CAPACITY=45;
export const PUBLIC_CHANNELS=20;
const CLASS_CODE=/^[A-Z0-9]{4,8}$/;
export function normalizeChannel(value){
 if(value===undefined||value===null||value===''||value==='auto')return 'auto';
 const text=String(value).trim().toUpperCase();
 if(/^\d{1,2}$/.test(text)&&+text>=1&&+text<=PUBLIC_CHANNELS)return String(+text);
 const code=text.replace(/^CLASS-/,'');
 if(CLASS_CODE.test(code))return 'class-'+code;
 throw Error('INVALID_PALACE_CHANNEL');
}
const capacityOf=channel=>channel.startsWith('class-')?CLASS_CAPACITY:CHANNEL_CAPACITY;
const channelLabel=channel=>channel.startsWith('class-')?'ห้องเรียน '+channel.slice(6):'ช่อง '+channel;

// Stagger simultaneous arrivals on the entrance floor.
function spawnAt(layout,members){
 const spawn=layoutFor(layout).SPAWN;
 const occupied=[...members].filter(m=>Math.abs(m.y)<1);
 for(const dz of [0,1.55,-1.55,3.1,-3.1,-4.65]){
  for(const dx of [0,1.6,-1.6,3.2,-3.2]){
   const x=spawn.x+dx,z=spawn.z+dz;
   if(insideBuilding(layout,x,z)&&occupied.every(m=>Math.hypot(m.x-x,m.z-z)>1.22))
    return {x,y:0,z,heading:spawn.facing};
  }
 }
 return {x:spawn.x,y:0,z:spawn.z,heading:spawn.facing};
}
export class PalaceSocialSpace{
 constructor({now=Date.now}={}){this.now=now;this.members=new Map();this.chats=new Map();}
 clean(){for(const [id,m] of this.members)if(this.now()-m.seen>15000)this.members.delete(id);}
 member(user){this.clean();const m=this.members.get(user.id);if(!m)throw Error('PALACE_JOIN_REQUIRED');return m;}
 inChannel(layout,channel,except){return [...this.members.values()].filter(m=>m.layout===layout&&m.channel===channel&&m.id!==except);}
 chat(m){const key=m.layout+':'+m.channel;if(!this.chats.has(key))this.chats.set(key,new WorldChat({now:this.now}));return this.chats.get(key);}
 pickChannel(layout,wanted,existing,userId){
  if(wanted==='auto'){
   if(existing?.layout===layout&&!existing.channel.startsWith('class-'))return existing.channel; // stay in your public channel; auto from a class goes back to the public ones
   for(let i=1;i<=PUBLIC_CHANNELS;i++)if(this.inChannel(layout,String(i),userId).length<CHANNEL_CAPACITY)return String(i);
   throw Error('PALACE_FULL');
  }
  if(this.inChannel(layout,wanted,userId).length>=capacityOf(wanted))throw Error('PALACE_FULL');
  return wanted;
 }
 join(user,profile,input={}){
  this.clean();
  const layout=layoutId(input),existing=this.members.get(user.id);
  const visit=input.visit;
  if(visit!==undefined&&(typeof visit!=='string'||!visit||visit.length>80))throw Error('INVALID_VISIT');
  const channel=this.pickChannel(layout,normalizeChannel(input.channel),existing,user.id);
  const selected=input.characterId??profile?.selected_character_code;
  const characterId=isSelectableCharacter(selected)?selected:'alexander';
  // Switching channel in the same building keeps the player where they stand; a new building starts at its spawn.
  // A player whose presence lapsed (no move for 15 s) rejoins where they stand (input.at), not back at the door.
  const at=input.at,back=at&&[at.x,at.z,at.heading,at.y??0].every(Number.isFinite)&&insideBuilding(layout,at.x,at.z)
   &&(layout==='1859'?(at.y??0)>=BOUNDS_1859.yMin&&(at.y??0)<=BOUNDS_1859.yMax:(at.y??0)===0)?{x:at.x,y:at.y??0,z:at.z,heading:at.heading}:null;
  const m=existing?.layout===layout?existing:{id:user.id,...(back||spawnAt(layout,this.inChannel(layout,channel,user.id))),bubble:null,layout};
  if(m.channel!==channel)m.bubble=null;
  Object.assign(m,{channel,name:String(profile?.display_name||profile?.username||m.name||'ผู้เล่น').slice(0,40),characterId,visit,seen:this.now()});
  this.members.set(user.id,m);
  return this.snapshot(layout,channel);
 }
 move(user,input){
  const m=this.member(user);
  if(m.visit!==input.visit)throw Error('PALACE_VISIT_REPLACED');
  const {x,y=0,z,heading}=input;
  const heightOK=m.layout==='1859'?y>=BOUNDS_1859.yMin&&y<=BOUNDS_1859.yMax:y===0;
  if(![x,y,z,heading].every(Number.isFinite)||!heightOK||!insideBuilding(m.layout,x,z))throw Error('INVALID_PALACE_POSITION');
  const distance=Math.hypot(x-m.x,y-m.y,z-m.z),limit=Math.max(3,(this.now()-m.seen)/1000*9+2);
  if(distance>limit)throw Error('INVALID_PALACE_MOVEMENT');
  // Check the approach as a normal move. Only the server chooses the landing coordinates.
  const portal=input.warp===undefined?null:portalById(input.warp);
  if(input.warp!==undefined&&(!portal||m.layout!=='1859'||Math.abs(y)>1))throw Error('INVALID_PALACE_POSITION');
  Object.assign(m,portal?portalPose(portal):{x,y,z,heading},{seen:this.now()});
  return this.snapshot(m.layout,m.channel);
 }
 send(user,body){const m=this.member(user);const message=this.chat(m).send(user,{display_name:m.name},body);m.bubble={id:message.id,body:message.body,expiresAt:this.now()+5000};return message;}
 list(user){return this.chat(this.member(user)).list();}
 leave(user,input={}){if(this.members.get(user.id)?.visit===input.visit)this.members.delete(user.id);return {ok:true};}
 // Public channels in use plus the next free one, and the caller's own channel (a class channel is listed
 // only to its members: the code is the invitation).
 channels(user,input={}){
  this.clean();
  const layout=layoutId(input),own=this.members.get(user.id);
  const count=channel=>this.inChannel(layout,channel).length;
  const all=Array.from({length:PUBLIC_CHANNELS},(_,i)=>String(i+1)).map(id=>({id,label:channelLabel(id),count:count(id),capacity:CHANNEL_CAPACITY}));
  const list=all.filter(c=>c.count);
  if(!list.some(c=>c.count<c.capacity)){const free=all.find(c=>c.count<c.capacity);if(free)list.push(free);}
  list.sort((a,b)=>a.id-b.id);
  if(own?.layout===layout&&own.channel.startsWith('class-'))list.push({id:own.channel,label:channelLabel(own.channel),count:count(own.channel),capacity:CLASS_CAPACITY});
  return {channel:own?.layout===layout?own.channel:null,channels:list};
 }
 snapshot(layout='classic',channel='1'){this.clean();return {capacity:capacityOf(channel),channel,label:channelLabel(channel),now:this.now(),members:this.inChannel(layout,channel).map(({seen,visit,bubble,layout:_,channel:__,...m})=>({...m,bubble:bubble&&bubble.expiresAt>this.now()?bubble:null}))};}
}
