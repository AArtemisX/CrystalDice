import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {ProgressStore} from './board-battle/progression.mjs';
import {BoardBattleRooms} from './board-battle/online-rooms.mjs';
import {buffOf} from './board-battle/card-missions.mjs';
import {applyCommand,checkVictory,createMatch,teamScore,cardCost} from './board-battle/engine.mjs';
import {CARD_BY_ID,validateDeck} from './board-battle/catalog.mjs';
const g={id:'g',characterId:'milo',faction:'Guardian'},r={id:'r',characterId:'noah',faction:'Rogue'};
const play=(s,c,random=()=>.4)=>applyCommand(s,'g',c,{random});
test('Lumi and personal training feed the next match, never the current score or Master Key',async()=>{
 const db=new ProgressStore(mkdtempSync(join(tmpdir(),'district-rules-')));
 const send=(type,data={})=>db.act('g',{revision:db.get('g').revision,type,...data});
 function complete(type){
  send(type,{id:'milo'});
  for(let i=0;i<5;i++){
   const b=db.read('g').run.board;
   send('play',{moves:b.key||b.initial.map(v=>b.target-v)});
  }
 }
 const rooms=new BoardBattleRooms({progress:id=>db.read(id)});
 const {code}=rooms.create(g,{...g,maxPlayers:2});
 rooms.join(r,{code,...r});
 complete('rescue');complete('begin');
 const buff=send('reroll',{cardId:'CRD-01'}).cardBuffs['CRD-01']; // Lumi's wild shards buy a card buff
 assert.ok(buffOf('CRD-01',buff));
 for(const user of [r,g])await rooms.act(user,code,{type:'ready',ready:true});
 const {match}=await rooms.act(g,code,{type:'start',revision:rooms.get(code,'g').revision});
 const [p,other]=match.players;
 assert.deepEqual([p.coins,p.firewall,p.hand.length,p.skillUnlocked],[50,3,2,true]);
 assert.deepEqual(p.cardBuffs,{'CRD-01':buff});
 assert.deepEqual(other.cardBuffs,{});assert.equal(other.skillUnlocked,false);
 assert.equal(other.hand,undefined);
 for(const x of rooms.rooms.get(code).match.players){
  assert.equal(validateDeck([...x.hand,...x.draw],x.faction),true);
  assert.equal(x.fragments+x.ethics,0);assert.equal(x.masterKey,false);
 }
 assert.equal(teamScore(match,'Guardian').total,p.coins+p.firewall);
 complete('rescue');assert.notEqual(send('reroll',{cardId:'CRD-01'}).cardBuffs['CRD-01'],buff);
 assert.deepEqual(rooms.get(code,'g').match,match);
});
test('master key fragments accrue even on disabled nodes and stay personal',()=>{
 const s=createMatch([r,g]);s.players[0].fragments=3;s.dataDisabledUntil=2;
 const t=applyCommand(s,'r',{type:'roll'},{random:()=>.2});
 assert.equal(t.result.reason,'MASTER_KEY');assert.equal(t.nodes[2].owner,null);
});
test('both crises resolve and pay 30 without reviving a destroyed Core',()=>{
 const s=createMatch([g,r]);s.core=5;s.phase='ACTION';s.players[0].hand=['CRD-12'];
 const stream=[0,.85,.2];
 const t=play(s,{type:'card',cardId:'CRD-12'},()=>stream.shift());
 assert.equal(t.audit.filter(e=>e.type==='CRISIS').length,2);
 assert.equal(t.players[0].coins,35);
 assert.equal(t.result.reason,'CORE_DESTROYED');assert.equal(t.core,0);
});
test('Milo cannot move back into a new Ethics Council event without landing',()=>{
 const s=createMatch([{...g,skillUnlocked:true},r]);s.players[0].items=['ITM-04','ITM-04'];
 const landed=play(s,{type:'roll'},()=>.4);
 const item={type:'item',itemId:'ITM-04'};
 const used=play(landed,item);
 assert.equal(used.players[0].ethics,1);assert.equal(used.players[0].coins,80);
 assert.throws(()=>play(used,item),/ITEM_WRONG_TILE/);
 const backed=play(play(s,{type:'roll'},()=>.55),{type:'skill'});
 assert.equal(backed.players[0].position,3);
 assert.throws(()=>play(backed,item),/ITEM_WRONG_TILE/);
});
test('defense display and actual spend account for both debuffs',()=>{
 const s=createMatch([g,r]),p=s.players[0];s.phase='ACTION';p.hand=['CRD-01'];
 p.statuses={pressure:{},jam:{}};
 assert.equal(cardCost(p,CARD_BY_ID['CRD-01']),17);
 assert.equal(play(s,{type:'card',cardId:'CRD-01'}).players[0].coins,33);
});
test('80 percent takes priority over resource points, equal totals below 80 draw',()=>{
 for(const core of [79,80]){
  const s=createMatch([g,r]);s.core=core;s.round=15;
  s.players[0].ethics=2;s.nodes[2].faction='Rogue';
  checkVictory(s,{final:true});
  assert.equal(s.result.winner,core===80?'Guardian':'DRAW');
  assert.equal(s.result.scores.Guardian,73);
 }
});
