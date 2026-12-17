import test from 'node:test';
import assert from 'node:assert/strict';
import {fields,simulate,tileField} from './board-battle/field.js';
import {progressAction} from './board-battle/progression.mjs';
import {TILES,CARD_BY_ID} from './board-battle/catalog.mjs';

function solve(id,phase,seed){
 const {controls}=simulate(id,phase,seed,[]);
 function search(a){
  if(a.length===controls.length)return simulate(id,phase,seed,a).ok?a:null;
  for(let i=0;i<=controls[a.length].max;i++){
   const result=search([...a,i]);if(result)return result;
  }
 }
 return search([]);
}
test('all 32 spaces map to playable field simulations',()=>{
 assert.equal(Object.keys(fields).length,5);
 for(const t of TILES)assert.ok(fields[tileField[t.type]]);
 for(const id of Object.keys(fields)){
  assert.ok(CARD_BY_ID[fields[id].card]);
  for(let seed=0;seed<3;seed++)for(let phase=0;phase<5;phase++){
   const a=solve(id,phase,seed);
   assert.ok(a,id+' '+phase);
   assert.ok(!simulate(id,phase,seed,a.map(()=>0)).ok);
   assert.ok(!simulate(id,phase,seed,[...a,0]).valid);
  }
 }
});
test('field submissions require current phase, record retries and award once',()=>{
 let s={revision:0,skills:[],completed:0,shards:0};
 for(const [id,f] of Object.entries(fields)){
  const act=(type,data={})=>s=progressAction(s,{type,id,revision:s.revision,...data});
  act('field-start',{pair:true});
  assert.throws(()=>act('field-submit',{phase:4,moves:[]}));
  assert.throws(()=>act('field-submit',{phase:0,moves:[2]}));
  for(let phase=0;phase<5;phase++){
   const moves=solve(id,phase,s.field.seed);
   if(phase===1)act('field-submit',{phase,moves:moves.map(()=>0)});
   act('field-submit',{phase,moves});
   assert.throws(()=>act('field-submit',{phase,moves}));
  }
  assert.deepEqual(s.lessonResults[id].retries,[0,1,0,0,0]);
  assert.equal(s.cardShards[f.card],3);
 }
 assert.equal(s.completed,5);
});
