import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {ProgressStore} from './board-battle/progression.mjs';
import {pickupLevel} from './board-battle/cases.mjs';
import {routes} from './board-battle/dispatch.mjs';
import {COURIER,STATIONS,stationApproach} from './crystal-palace/config/lobby-stations.js';
import {SPAWN,EXHIBIT_POSITIONS} from './crystal-palace/config/layout-1859.js';
import {nearestExhibit} from './crystal-palace/systems/interaction.js';

test('courier can be reached without replacing the AI Core prompt or other stations',()=>{
 const points=[...STATIONS,COURIER,...Object.values(EXHIBIT_POSITIONS)];
 assert.equal(nearestExhibit(SPAWN,points).id,'core');
 for(const item of [...STATIONS,COURIER])assert.equal(nearestExhibit(stationApproach(item),points).id,item.id);
});
for(const id of Object.keys(routes))test('pickup rules — '+id,()=>{
 for(let trial=0;trial<30;trial++){
  const {waves,key}=pickupLevel(id);
  assert.equal(waves.length,3);
  waves.forEach(({items,hint},i)=>{
   const valid=items.filter(t=>id==='news'?t===hint:id==='bias'?!hint.includes(t):/คะแนน|ระดับ/.test(t));
   assert.deepEqual(valid,[items[key[i]]]);
  });
 }
});
test('server saves failed pickup, grants once after 5 stages and rotates events',()=>{
 const dir=mkdtempSync(join(tmpdir(),'palace-rescue-'));
 const store=new ProgressStore(dir);
 const act=input=>store.act('p',{revision:store.get('p').revision,...input});
 let last;
 for(let round=0;round<4;round++){
  const s=act({type:'rescue',id:'milo',phase:4});
  assert.ok(Object.hasOwn(routes,s.run.id));
  assert.notEqual(s.run.id,last);
  assert.equal(s.run.phase,0);
  assert.equal(s.run.board.key,undefined);
  assert.throws(()=>act({type:'rescue'}),/RUN_ACTIVE/);
  for(const moves of [[-1,0,0],[0,0,3],[1,2],null])assert.throws(()=>act({type:'play',moves}),/INVALID_MOVE/);
  const key=store.read('p').run.board.key;
  const fail=act({type:'play',moves:key.map(v=>(v+1)%3)});
  assert.equal(fail.run.phase,0);assert.ok(fail.run.feedback);
  assert.deepEqual(new ProgressStore(dir).get('p'),fail);
  for(let phase=0;phase<5;phase++){
   const {run,revision,shards}=store.read('p');
   assert.equal(phase,run.phase);
   assert.equal(shards,round*3);
   const b=run.board,moves=b.key||b.initial.map(v=>b.target-v);
   const next=act({type:'play',moves});
   assert.throws(()=>store.act('p',{revision,type:'play',moves}),/STALE_REVISION/);
   if(phase===4){
    assert.equal(next.shards,3*(round+1));
    assert.equal(next.rescues,round+1);
    assert.equal(next.lastRescue,s.run.id);
    assert.deepEqual(next.skills,[]);
    last=s.run.id;
   }
  }
 }
 assert.equal(store.get('other').shards,0);
 const special=act({type:'begin',id:'milo'});
 assert.throws(()=>act({type:'rescue'}),/RUN_ACTIVE/);
 assert.deepEqual(store.get('p'),special);
});
