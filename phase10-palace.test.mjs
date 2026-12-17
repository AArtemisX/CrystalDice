import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CAMERA,GATES,stickInput,strideSpeed} from './crystal-palace/systems/travel.mjs';
import {SPAWN} from './crystal-palace/config/layout-1859.js';
import {planRoute,walkObstacles,segmentHits} from './crystal-palace/config/walk-route.js';
import {PalaceSocialSpace} from './crystal-palace/social-space.mjs';
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8');
test('palace entry and back links never depend on the old menu',()=>{
 for(const f of ['friends.html','learning.html','results.html','page-navigation.js','action-cards/app.js','flow-common.js','crystal-palace.html','crystal-palace/app.js','crystal-palace/ui/HUD.js']){
  assert.doesNotMatch(read(f),/["']lobby\.html/);
 }
 assert.match(read('lobby.html'),/location.replace/);
});
test('joystick has a dead zone, proportional walking and full tilt running without diagonal gain',()=>{
 assert.deepEqual(stickInput(.01,.09),{x:0,y:0,boost:1});
 assert.ok(Math.abs(stickInput(.46,0).x-.5)<1e-6);
 assert.equal(stickInput(.8,0).boost,1);
 const d=stickInput(1,1);
 assert.equal(d.boost,1.8);
 assert.ok(Math.abs(Math.hypot(d.x,d.y)-1)<1e-6);
});
test('sprint with every shipped avatar remains accepted by the server in a shared channel',()=>{
 const roster=JSON.parse(read('prototypes/sprite-characters/registry.json')).characters;
 let now=0;
 const space=new PalaceSocialSpace({now:()=>now});
 space.join({id:'observer'},{},{palace:'1859'});
 for(const c of roster.filter(x=>x.kind==='character'&&x.manifestV2)){
  const clips=JSON.parse(read(c.manifestV2.slice(1))).tiers.sd.clips;
  const stride=Math.max(...Object.values(clips).filter(k=>k.state==='walk').map(k=>k.ground_stride_px_per_cycle*c.height/437.5));
  const user={id:c.id};
  const start=space.join(user,{},{palace:'1859'}).members.find(m=>m.id===user.id);
  assert.ok(Math.abs(strideSpeed(stride)-1.5*stride*2.2*.92)<1e-6);
  const speed=strideSpeed(stride,true);assert.ok(speed<9);
  now+=1000;
  const z=start.z-speed;
  const result=space.move(user,{x:start.x,z,heading:Math.PI});
  assert.equal(result.members.find(m=>m.id===user.id).z,z);
  assert.ok(result.members.some(m=>m.id==='observer'));
  assert.throws(()=>space.move(user,{x:start.x,z:-45,heading:Math.PI}),/INVALID_PALACE_MOVEMENT/);
 }
});
test('front is at road spawn, rear faces garden, routes clear the locked doors and furnishings',()=>{
 const [road,garden]=GATES;
 assert.equal(road.z,SPAWN.z);assert.equal(CAMERA.yaw,0);
 assert.ok(garden.z<0&&garden.z>-54.86);
 const boxes=walkObstacles();
 for(const [from,to] of [[road,garden],[garden,road]]){
  let previous=from;
  for(const step of planRoute(from,to)){
   assert.ok(!boxes.some(b=>segmentHits(previous,step,b)));
   previous=step;
  }
  assert.equal(previous.z,to.z);
 }
});
