import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {ProgressStore} from './board-battle/progression.mjs';

import {BoardBattleRooms} from './board-battle/online-rooms.mjs';
import {createMatch,applyCommand} from './board-battle/engine.mjs';
import {SKILLS,CARDS} from './board-battle/catalog.mjs';
import {CARD_BUFFS,CARD_MISSIONS} from './board-battle/card-missions.mjs';
const directory=()=>mkdtempSync(join(tmpdir(),'district-5e-'));
function complete(store,uid,id){
 const send=input=>store.act(uid,{...input,revision:store.get(uid).revision});
 let state=send({type:'begin',id});
 for(let phase=0;phase<5;phase++){
  assert.equal(state.run.phase,phase);
  const g=state.run.board;
  assert.ok(!('key' in g)&&!('options' in state.run));
  const moves=g.kind==='balance'?g.initial.map(v=>g.target-v):store.read(uid).run.board.key;
  if(phase===2){
   assert.equal(g.kind,'wire');
   assert.throws(()=>send({type:'play',moves:[0,0,0]}),/INVALID_MOVE/);
  }
  if(phase===4){
   const wrong=g.kind==='wire'?[...moves.slice(1),moves[0]]:g.kind==='mask'?moves.slice(1):moves.map(()=>0);
   state=send({type:'play',moves:wrong});
   assert.equal(state.run.phase,4);
   assert.ok(state.run.feedback);
   assert.deepEqual(store.get(uid).run.moves,wrong);
  }
  state=send({type:'play',moves});
 }
 assert.equal(state.run,null);
 return state;
}
test('each card mission earns shards for its own card; a roll gives that card a buff from its own pool',()=>{
 const dir=directory(),store=new ProgressStore(dir);
 assert.throws(()=>store.act('a',{type:'reroll',cardId:'CRD-08',revision:0}),/NOT_ENOUGH/);
 assert.throws(()=>store.act('a',{type:'reroll',revision:0}),/INVALID_CARD/);
 const one=complete(store,'a','privacy');
 assert.deepEqual(one.cardShards,{'CRD-08':3});
 assert.equal(one.shards,0);
 assert.deepEqual(one.skills,[]);
 assert.throws(()=>store.act('a',{type:'answer',revision:one.revision-1,choices:[0]}),/STALE/);
 assert.throws(()=>store.act('a',{type:'reroll',cardId:'CRD-03',revision:one.revision}),/NOT_ENOUGH/,'shards of one card do not buy another card');
 let previous=null;
 for(let i=0;i<3;i++){
  const {revision,cardShards}=i?complete(store,'a','privacy'):one;
  const r=store.act('a',{type:'reroll',cardId:'CRD-08',revision});
  assert.ok(CARD_BUFFS['CRD-08'].some(b=>b.id===r.cardBuffs['CRD-08']));
  assert.notEqual(r.cardBuffs['CRD-08'],previous,'a new roll never gives back the current buff');previous=r.cardBuffs['CRD-08'];
  assert.equal(r.cardShards['CRD-08'],cardShards['CRD-08']-3);
  assert.deepEqual(Object.keys(r.cardBuffs),['CRD-08'],'other cards keep no buff');
  assert.throws(()=>store.act('a',{type:'reroll',cardId:'CRD-08',revision}),/STALE/);
  assert.deepEqual(new ProgressStore(dir).get('a'),r);
 }
 assert.equal(store.get('b').shards,0);
 assert.deepEqual(store.get('b').cardBuffs,{});
});
test('all twelve cards have a five-stage mission that pays that card only',()=>{
 const store=new ProgressStore(directory());
 for(const [card,{caseId}] of Object.entries(CARD_MISSIONS)){
  const s=complete(store,card,caseId);
  assert.deepEqual(s.cardShards,{[card]:3},card);
  assert.equal(s.shards,0);
 }
});
test("Lumi errands pay wild shards; a roll spends the card's own shards first, then wild ones",()=>{
 const store=new ProgressStore(directory());
 const send=input=>store.act('w',{...input,revision:store.get('w').revision});
 let s=send({type:'rescue'});
 while(s.run){const g=store.read('w').run.board;s=send({type:'play',moves:g.kind==='flight'?g.key:g.kind==='balance'?s.run.board.initial.map(v=>s.run.board.target-v):g.key});}
 assert.equal(s.shards,3);assert.deepEqual(s.cardShards,{});
 s=send({type:'reroll',cardId:'CRD-12'});
 assert.equal(s.shards,0);assert.ok(s.cardBuffs['CRD-12']);
});
test('all special missions require five completed activities and unlock only their own character',()=>{
 const store=new ProgressStore(directory());
 for(const id of Object.keys(SKILLS)){
  const s=complete(store,id,id);
  assert.deepEqual(s.skills,[id]);assert.equal(s.shards,0);
  assert.deepEqual(complete(store,id,id).skills,[id]);
 }
});
const hero={id:'a',faction:'Guardian',characterId:'alexander'};
const rival={id:'b',faction:'Rogue',characterId:'noah'};
test('card access is independent from the skill lock; the old account-wide power no longer changes a match',()=>{
 const random=()=>.35;
 const initial=createMatch([hero,rival],{random});
 assert.equal(CARDS.length,12);
 assert.throws(()=>applyCommand(initial,'a',{type:'skill'}),/SKILL_LOCKED/);
 const s=createMatch([{...hero,power:'reserve'},rival],{random});
 assert.equal(s.players[0].coins,50);assert.equal(s.players[0].hand.length,2);
});
test('rooms ignore self-granted buffs; character skill and card buffs freeze at match start',async()=>{
 let progress={skills:[],cardBuffs:{}};
 const rooms=new BoardBattleRooms({progress:()=>progress,random:()=>.35});
 const {code}=rooms.create(hero,{...hero,maxPlayers:2,cardBuffs:{'CRD-01':'thick'},skillUnlocked:true});
 const act=(type,extra={})=>rooms.act(hero,code,{type,revision:rooms.get(code,'a').revision,...extra});
 await act('fill-bots');await act('ready',{ready:true});
 const start=await act('start');
 assert.deepEqual(start.match.players[0].cardBuffs,{});
 progress={skills:['alexander'],cardBuffs:{'CRD-01':'thick'}};
 await assert.rejects(act('command',{commandId:'1',command:{type:'skill'}}),/SKILL_LOCKED/);
 await act('command',{commandId:'2',command:{type:'roll'}});
 const next=await act('command',{commandId:'3',command:{type:'end'}});
 assert.equal(next.match.turn,0);
 assert.equal(next.match.players[1].turns,1);
});
test('unlocked Rogue Noah can create and extend a real Jam after using CRD-05',()=>{
 const random=()=>.35;
 let s=createMatch([{...rival,skillUnlocked:true},hero],{random});
 s=applyCommand(s,'b',{type:'roll'},{random});
 const p=s.players[0],i=p.draw.indexOf('CRD-05');
 if(!p.hand.includes('CRD-05'))[p.hand[0],p.draw[i]]=[p.draw[i],p.hand[0]];
 s=applyCommand(s,'b',{type:'card',cardId:'CRD-05',targetId:'a'},{random});
 assert.equal(s.players[1].statuses.jam.source,'b');
 s=applyCommand(s,'b',{type:'skill',targetId:'a'},{random});
 assert.equal(s.players[1].statuses.jam.expires,2);
});

test('resume a partially investigated mission after restarting the store, then cancel with no award',()=>{
 const dir=directory(),store=new ProgressStore(dir);
 store.act('u',{type:'begin',id:'milo',revision:0});
 assert.throws(()=>store.act('u',{type:'answer',choices:[0],revision:1}),/INVALID_ACTION/);
 store.act('u',{type:'play',moves:store.read('u').run.board.key,revision:1});
 const step=store.act('u',{type:'play',moves:[0,1,2],revision:2});
 const restored=new ProgressStore(dir);
 assert.deepEqual(restored.get('u'),step);
 assert.deepEqual(step.run.moves,[0,1,2]);
 const result=restored.act('u',{type:'cancel',revision:3});
 assert.equal(result.shards,0);
 assert.deepEqual(result.skills,[]);
});

test('2v2 bot match reaches a result, reconnects and refreshes card buffs only on rematch',async()=>{
 const progress={cardBuffs:{},skills:[]};
 const rooms=new BoardBattleRooms({progress:()=>progress,random:()=>.35});
 const {code}=rooms.create(hero,{...hero,maxPlayers:4});
 const snapshot=()=>rooms.get(code,'a');
 const act=(type,params={})=>rooms.act(hero,code,{type,revision:snapshot().revision,...params});
 await act('fill-bots');await act('ready',{ready:true});
 const first=await act('start');
 assert.equal(first.members.length,4);
 assert.equal(first.match.players[0].skillUnlocked,false);
 let counter=0;
 while(snapshot().status==='PLAYING'&&counter<70){
  const {match}=snapshot();
  const p=match.players[match.turn];assert.equal(p.id,'a');
  const command=match.phase==='ROLL'?{type:'roll'}:p.hand.length>=5?{type:'discard',cardId:p.hand[0]}:{type:'end'};
  const input={command,commandId:String(++counter)};
  const view=await act('command',input);
  if(view.status==='PLAYING')assert.equal((await act('command',input)).revision,view.revision);
 }
 assert.equal(snapshot().status,'FINISHED');
 assert.ok(snapshot().match.result.reason);
 progress.cardBuffs={'CRD-01':'thick','CRD-99':'x','CRD-02':'thick'};progress.skills.push('alexander');
 await act('ready',{ready:true});
 const rematch=await act('start');
 assert.equal(rematch.match.round,1);
 assert.deepEqual(rematch.match.players[0].cardBuffs,{'CRD-01':'thick'},"only buffs from each card's own pool");
 assert.deepEqual(rematch.match.players[1].cardBuffs,{},'bots have no buffs');
 assert.equal(rematch.match.players[0].skillUnlocked,true);
});

test('legacy rounds migrate once without losing earned rewards or skipping stages',()=>{
 const store=new ProgressStore(directory());
 complete(store,'old','privacy');
 const old=store.read('old');
 old.run={id:'news',phase:3,options:['legacy']};
 writeFileSync(store.file('old'),JSON.stringify(old));
 const saved=store.get('old');
 assert.equal(saved.run.phase,3);
 assert.deepEqual(saved.cardShards,{'CRD-08':3});
 assert.equal(saved.run.board.kind,'wire');
 assert.deepEqual(store.get('old'),saved);
});
test('no free progress on malformed actions, overspending or replaying a reward',()=>{
 const store=new ProgressStore(directory());
 const play=(moves,revision=1)=>store.act('a',{revision,type:'play',moves});
 store.act('a',{type:'begin',id:'bias',revision:0});
 for(const moves of [[4,4],[-1,1],[1.1,1],['0',1],[],null])assert.throws(()=>play(moves),/INVALID_MOVE/);
 store.act('a',{type:'cancel',revision:1});
 const done=complete(store,'a','privacy');
 assert.throws(()=>play([],done.revision-1),/STALE/);
 assert.throws(()=>play([],done.revision),/NO_RUN/);
 assert.deepEqual(store.get('a').cardShards,{'CRD-08':3});
});
test('a saved account-wide power is retired and its roll refunded as wild shards',()=>{
 const store=new ProgressStore(directory());
 writeFileSync(store.file('legacy'),JSON.stringify({revision:4,shards:2,power:'reserve',skills:['milo'],completed:3,run:null}));
 const s=store.get('legacy');
 assert.equal(s.shards,5);assert.equal('power' in s,false);assert.deepEqual(s.cardBuffs,{});assert.deepEqual(s.skills,['milo']);
 const after=store.act('legacy',{type:'reroll',cardId:'CRD-01',revision:4});
 assert.equal(after.shards,2,'refund is applied once and saved with the next action');
});

test('exploration scanner is temporary, transfer changes context and the final has no hints',()=>{
 const store=new ProgressStore(directory());
 let state=store.act('x',{type:'begin',id:'privacy',revision:0});
 const play=()=>store.act('x',{type:'play',moves:store.read('x').run.board.key,revision:state.revision});
 assert.equal(state.run.board.sensitive,undefined);
 state=play();
 assert.equal(state.run.board.sensitive.filter(Boolean).length,3);
 state=play();
 assert.equal(state.run.board.kind,'wire');
 state=play();
 assert.match(state.run.board.goal,/กีฬา/);
 state=play();
 assert.equal(state.run.board.cards.length,9);
 assert.equal(state.run.board.sensitive,undefined);
 assert.equal(state.shards,0);
});
