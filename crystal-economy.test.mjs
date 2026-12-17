import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {ProgressStore} from './board-battle/progression.mjs';
import {BoardBattleRooms} from './board-battle/online-rooms.mjs';
import {wallet,awardLesson} from './board-battle/economy.mjs';
import {pattern} from './board-battle/crystal.js';
import {QUARTERS} from './crystal-palace/config/quarters.js';

function setup(){
 const dir=mkdtempSync(join(tmpdir(),'crystal-test-')),store=new ProgressStore(dir);
 const state=()=>store.get('a');
 const send=(type,args={})=>store.act('a',{type,revision:state().revision,...args});
 function clear(id){
  send('begin',{id});
  for(let step=0;step<5;step++){
   const b=store.read('a').run.board;
   send('play',{moves:b.kind==='balance'?b.initial.map(n=>b.target-n):b.key});
  }
  return state().wallet.balance;
 }
 return {dir,store,state,send,clear};
}
test('5E first clear, daily, training limits, Bangkok reset and old skills',()=>{
 const {clear,state,send}=setup();
 assert.equal(clear('milo'),250);
 assert.equal(clear('milo'),250);
 assert.equal(clear('privacy'),350);
 assert.equal(clear('privacy'),375);
 assert.equal(clear('privacy'),400);
 assert.equal(clear('privacy'),400);
 assert.equal(state().cardShards['CRD-08'],12);
 assert.throws(()=>send('buy',{item:'frame',price:0}),/LOW_CRYSTAL/);
 const s={skills:['milo']};awardLesson(s,'milo','hero');assert.equal(s.wallet.balance,100);
 for(let i=0;i<5;i++)awardLesson(s,'x','lumi');
 assert.equal(s.wallet.balance,250);
 wallet(s,Date.parse('2026-12-14T16:59Z')).day.counts.daily=1;
 assert.equal(wallet(s,Date.parse('2026-12-14T17:00Z')).day.counts.daily,undefined);
 assert.equal(s.wallet.balance,250);
});
test('prices, duplicate submits, box count, cosmetic ownership, isolation and persistence',()=>{
 const {dir,store,state,send}=setup();
 const s=store.read('a');wallet(s).balance=2000;store.save('a',s);
 assert.throws(()=>send('buy',{item:'card',cardId:'__proto__'}));
 assert.throws(()=>send('equip',{item:'aura'}));
 assert.throws(()=>send('buy',{item:'skill'}));
 send('buy',{item:'card',cardId:'CRD-01',price:1});
 assert.equal(state().wallet.balance,1900);
 assert.throws(()=>send('buy',{item:'wild',revision:0}),/STALE/);
 send('buy',{item:'wild'});send('buy',{item:'box'});
 assert.equal(Object.values(state().cardShards).reduce((a,b)=>a+b),4);
 assert.equal(state().shards,1);
 send('buy',{item:'frame'});
 assert.throws(()=>send('buy',{item:'frame'}),/ALREADY/);
 send('equip',{item:'frame'});send('buy',{item:'aura'});
 assert.equal(state().wallet.balance,0);
 assert.deepEqual(state().wallet.equipped,{frame:false,aura:true});
 assert.deepEqual(new ProgressStore(dir).get('a'),state());
 assert.deepEqual(store.get('b').wallet.owned,{});
});
test('eight booths require all five steps on the server before one daily payment per theme',()=>{
 const {send,state}=setup();
 for(const {theme:id} of [...QUARTERS,QUARTERS[0]]){
  const {token,seed}=send('booth-start',{id}).booth;
  const play=stage=>send('booth-step',{stage,id,token,moves:pattern(stage,seed).target});
  assert.throws(()=>play(4));
  assert.throws(()=>send('booth-step',{stage:0,id,token,moves:[]}));
  for(let i=0;i<5;i++)play(i);
  assert.throws(()=>play(4));
 }
 assert.equal(state().wallet.balance,320);
});
test('server settles a bot match only once and caps daily match income',async()=>{
 const {store,state}=setup(),hero={id:'a',faction:'Guardian',characterId:'alexander'};
 const rooms=new BoardBattleRooms({random:()=>.35,settle:(...args)=>store.settle(...args)});
 const {code}=rooms.create(hero,{...hero,maxPlayers:2});
 const view=()=>rooms.get(code,'a');
 const act=(type,args={})=>rooms.act(hero,code,{type,revision:view().revision,...args});
 await act('fill-bots');await act('ready',{ready:true});await act('start');
 for(let i=0;i<80&&view().status==='PLAYING';i++){
  const {match:m}=view(),p=m.players[m.turn];
  const command=m.phase==='ROLL'?{type:'roll'}:p.hand.length>=5?{type:'discard',cardId:p.hand[0]}:{type:'end'};
  await act('command',{command,commandId:String(i)});
 }
 assert.equal(view().status,'FINISHED');
 const prize=view().match.result.winner==='Guardian'?120:80;
 assert.equal(view().crystalReward,prize);
 assert.equal(store.settle('a',rooms.rooms.get(code).matchId,true),0);
 for(let i=0;i<6;i++)store.settle('a','other'+i,false);
 assert.equal(state().wallet.balance,prize+320);
});
