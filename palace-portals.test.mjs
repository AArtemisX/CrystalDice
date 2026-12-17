import test from "node:test";
import assert from "node:assert/strict";
import {PalaceSocialSpace} from "./crystal-palace/social-space.mjs";
import {PORTALS,portalPose} from "./crystal-palace/config/portals.js";
import {walkObstacles,segmentHits} from "./crystal-palace/config/walk-route.js";
import {nearestExhibit} from "./crystal-palace/systems/interaction.js";
import {STATIONS,COURIER} from "./crystal-palace/config/lobby-stations.js";
import {EXHIBITS} from "./crystal-palace/config/exhibits.js";

test("all ten palace portals land on clear, interactive spots in the same channel",()=>{
  const server=new PalaceSocialSpace(),user={id:"a"};
  const start=server.join(user,{}, {palace:"1859",visit:"a",channel:"2"});
  let pos=start.members[0];
  assert.equal(new Set(PORTALS.map(p=>p.id)).size,10);
  for(const p of PORTALS){
    const snap=server.move(user,{...pos,visit:"a",warp:p.id});
    assert.equal(snap.channel,"2");
    pos=snap.members[0];
    assert.equal(pos.x,p.x);assert.equal(pos.z,p.z);
    assert.equal(pos.heading,portalPose(p).heading);
    assert(!walkObstacles().some(b=>segmentHits(pos,pos,b)),p.id);
    assert.equal(nearestExhibit(pos,[...EXHIBITS,...STATIONS,COURIER,...PORTALS]),p);
  }
});
test("invalid warp requests cannot override normal movement limits or visit checks",()=>{
  const server=new PalaceSocialSpace(),user={id:"a"};
  for(const palace of ["classic","1859"]){
    const pos=server.join(user,{}, {palace,visit:"a"}).members[0];
    const travel=patch=>server.move(user,{...pos,visit:"a",warp:"Z06",...patch});
    assert.throws(()=>travel({visit:"other"}),/VISIT_REPLACED/);
    assert.throws(()=>travel({warp:"Z99"}),/INVALID_PALACE_POSITION/);
    if(palace==="classic")assert.throws(()=>travel({}),/INVALID_PALACE_POSITION/);
    else {
      assert.throws(()=>travel({x:150}),/INVALID_PALACE_MOVEMENT/);
      assert.throws(()=>travel({y:2}),/INVALID_PALACE_POSITION/);
    }
  }
});
