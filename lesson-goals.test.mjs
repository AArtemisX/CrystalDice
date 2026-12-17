import {fields} from './board-battle/field.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {lessons,reference,goalResults,guideGoals} from './board-battle/lessons.js';
import {ProgressStore,progressAction} from './board-battle/progression.mjs';
import {SKILLS} from './board-battle/catalog.mjs';
import {CARD_BY_CASE} from './board-battle/card-missions.mjs';
import {NIGHT_CASE_ID} from './crystal-palace/config/case-spots.js';
const ids=[...Object.keys(SKILLS),...Object.keys(CARD_BY_CASE)];
const initial=()=>({revision:0,skills:[],completed:0,shards:0});
function player(){
 let s=initial();
 return {get state(){return s},act(type,data={}){s=progressAction(s,{revision:s.revision,type,...data});return s}};
}
test('each skill, card and palace investigation has a distinct lesson with guide pages',()=>{
 assert.deepEqual(Object.keys(lessons).sort(),[...ids,NIGHT_CASE_ID,...Object.keys(fields)].sort());
 assert.equal(new Set(Object.values(lessons).map(l=>l.title)).size,27);
 for(const [id,l] of Object.entries(lessons)){
  assert.equal(l.goals.length,3);
  assert([...l.goals,l.summary,l.coach,l.reflect].every(s=>s.length>8));
  assert.doesNotMatch(guideGoals(id).join(' '),/undefined|null/);
  assert.match(reference(id),/ข้อ 3\.[123].*หน้า \d+ \(PDF \d+\)/);
 }
});
test('21 five-step missions record server-graded feedback for the matching objective, not supplied results',()=>{
 for(const id of ids){
  const a=player();a.act('begin',{id});
  for(let i=0;i<5;i++){
   const g=a.state.run.board;
   const moves=g.kind==='balance'?g.initial.map(v=>g.target-v):g.key;
   if(i===2)a.act('play',{moves:[...moves.slice(1),moves[0]]});
   a.act('play',{moves,retries:[99],lessonResults:{fake:1}});
  }
  const r=a.state.lessonResults[id];
  assert.deepEqual(r.retries,[0,0,1,0,0]);
  assert.deepEqual(goalResults(id,r).map(x=>x.review),[false,true,false]);
  assert.equal(r.count,1);
  a.act('begin',{id});a.act('cancel');
  assert.deepEqual(a.state.lessonResults,{[id]:r});
 }
});
test('palace clue retries, board errors and final decisions are distinct from guesses and photo edits',()=>{
 const a=player();const send=(...args)=>a.act(...args);
 send('case-begin',{id:NIGHT_CASE_ID});send('case-predict',{choice:0});
 const c=a.state.case;
 send('case-inspect',{clue:0,keep:!c.clues[0].real});
 c.clues.forEach((x,clue)=>send('case-inspect',{clue,keep:x.real}));
 const b=a.state.case.board;
 send('case-board',{links:b.key,conclusion:(b.answer+1)%b.conclusions.length});
 send('case-board',{links:b.key,conclusion:b.answer});
 const d=a.state.case.data;
 send('case-photo',{group:1,add:0});
 for(let group=1;group<=3;group++)send('case-photo',{group,add:d.target-d.initial[group]});
 send('case-retrain');
 const t=a.state.case.twist;
 send('case-answer',{choice:(t.answer+1)%t.options.length});send('case-answer',{choice:t.answer});
 assert.deepEqual(a.state.lessonResults[NIGHT_CASE_ID].retries,[0,1,1,0,1]);
 assert.equal(a.state.cardShards['CRD-03'],3);
 assert(!a.state.lessonResults.bias);
});
test('results persist by player, legacy stages stay unknown and Lumi does not overwrite card reports',()=>{
 const dir=mkdtempSync(join(tmpdir(),'lesson-'));
 const store=new ProgressStore(dir);
 const act=(type,x={})=>store.act('me',{type,revision:store.get('me').revision,...x});
 const solve=()=>{const b=store.read('me').run.board;act('play',{moves:b.key||b.initial.map(v=>b.target-v)})};
 act('begin',{id:'bias'});solve();solve();
 const old=store.read('me');delete old.run.retries;store.write('me',old);
 solve();solve();solve();
 const report=store.get('me').lessonResults.bias;
 assert.equal(goalResults('bias',report)[0].status,'ข้อมูลเดิมไม่ครบ');
 assert.deepEqual(new ProgressStore(dir).get('me').lessonResults.bias,report);
 assert(!store.get('other').lessonResults);
 act('rescue');while(store.get('me').run)solve();
 assert.deepEqual(store.get('me').lessonResults,{bias:report});
 act('begin',{id:'bias'});while(store.get('me').run)solve();
 assert.equal(store.get('me').lessonResults.bias.count,2);
});
