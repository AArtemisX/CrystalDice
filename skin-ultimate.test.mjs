import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {skins,equipped,describe} from './board-battle/skins.js';
import {progressAction} from './board-battle/progression.mjs';
import {createMatch,applyCommand} from './board-battle/engine.mjs';
import {wallet} from './board-battle/economy.mjs';
import {BoardBattleRooms} from './board-battle/online-rooms.mjs';
import {fields,simulate} from './board-battle/field.js';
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
test('17 mapped skins and icons, owned mastery is separate from normal case rewards',()=>{
 assert.equal(Object.keys(skins).length,17);
 assert.equal(new Set(Object.values(skins).map(s=>s.hero)).size,9);
 let s={revision:0,shards:0,completed:0,skills:[]};wallet(s).balance=20000;
 const send=(type,id,x={})=>s=progressAction(s,{revision:s.revision,type,id,...x});
 assert.throws(()=>send('skin-buy','starfall-judgment'),/SKILL_LOCKED/);
 for(const skin of Object.values(skins)){
  const {id,hero}=skin;
  for(const path of [skin.art,skin.thumb,skin.icon])assert.equal(readFileSync(new URL(path,import.meta.url)).toString('ascii',8,12),'WEBP');
  s.skills=[hero];
  assert.throws(()=>send('skin-start',id));
  send('skin-buy',id,{price:0});
  assert.throws(()=>send('skin-buy',id),/ALREADY_OWNED/);
  send('skin-wear',id);assert.equal(equipped(s,hero),skin);
  send('skin-start',id);
  assert.throws(()=>send('skin-step',id,{phase:4,moves:[]}));
  for(let phase=0;phase<5;phase++){
   const moves=solve(skin.field,phase,s.wardrobe.run.seed);
   send('skin-step',id,{phase,moves});
  }
  assert.ok(s.wardrobe.mastered[id]);assert.throws(()=>send('skin-start',id));
 }
 assert.equal(s.wallet.balance,7500);
 assert.equal(s.completed,0);assert.deepEqual(s.cardShards,{});
});
test('all 34 effects are turn gated, apply once and cannot use a forged skin id',()=>{
 for(const k of Object.values(skins))for(const faction of ['Guardian','Rogue']){
  const s=createMatch([{id:'a',faction,characterId:k.hero,skinId:k.id,mastered:true},{id:'b',faction:faction==='Guardian'?'Rogue':'Guardian',characterId:'nancy'}]);
  const cmd={type:'ultimate',targetId:'b',skinId:'invented'};
  assert.throws(()=>applyCommand(s,'a',cmd),/ULTIMATE_PHASE/);
  s.round=4;s.phase='ACTION';s.core=78;s.audit.push({type:'CORE_INTEGRITY_CHANGED',before:91,after:78,delta:-13});
  s.players[1].position=5;s.players[1].lastShieldGain=2;
  assert.throws(()=>applyCommand(s,'b',cmd),/NOT_YOUR_TURN/);
  s.players[0].mastered=false;assert.throws(()=>applyCommand(s,'a',cmd),/MASTERY_REQUIRED/);
  s.players[0].mastered=true;
  const r=applyCommand(s,'a',cmd);
  assert.equal(r.audit.at(-1).skinId,k.id);
  assert.equal(r.players[0].ultimateUsed,true);
  assert.throws(()=>applyCommand(r,'a',cmd),/ULTIMATE_USED/);
  assert.equal(r.players[0].hand.length+r.players[0].draw.length+r.players[0].discard.length,12);
 }
});
test('two clients see the same cast, match snapshot ignores later changes',async()=>{
 const skin='ocean-dominion',state={skills:[],wardrobe:{wear:{alexander:skin},owned:{[skin]:true},mastered:{[skin]:true}}};
 const rooms=new BoardBattleRooms({progress:()=>state});
 const {code}=rooms.create({id:'a'},{characterId:'alexander',faction:'Guardian',maxPlayers:2});
 rooms.join({id:'b'},{code,characterId:'nancy',faction:'Rogue'});
 const act=(id,type,extra)=>rooms.act({id},code,{type,ready:true,revision:rooms.get(code,id).revision,...extra});
 await act('a','ready');await act('b','ready');await act('a','start');
 delete state.wardrobe.wear.alexander;
 const m=rooms.rooms.get(code).match;m.round=4;m.phase='ACTION';
 const cast=await act('a','command',{commandId:'x',command:{type:'ultimate'}});
 const event=cast.match.audit.at(-1);
 assert.equal(event.skinId,skin);assert.ok(event.at);
 assert.deepEqual(rooms.get(code,'b').match.audit.at(-1),event);
 assert.equal(rooms.get(code,'b').match.players[0].hand,undefined);
});

test('every skin card states its skill for both sides and offers a sample of the effect', () => {
 for (const s of Object.values(skins)) for (const side of ['Guardian', 'Rogue']) {
  const text = describe(s[side]);
  assert.ok(text && !text.includes('undefined'), s.id + ' ' + side);
 }
 const wardrobe = readFileSync('board-battle/wardrobe.js', 'utf8');
 assert.match(wardrobe, /class="sk-plate"[^`]*describe\(s\.Guardian\)[^`]*describe\(s\.Rogue\)/);
 assert.match(wardrobe, /data-demo/);
 assert.match(wardrobe, /<em>✦ \$\{k\.skill\}<\/em>/);
 // the sample never reaches the server: only buy, wear and train buttons send requests
 assert.match(wardrobe, /if\(!\('buy'in d\|\|'wear'in d\|\|'train'in d\)\)return;/);
 const preview = readFileSync('board-battle/skin-preview.js', 'utf8');
 assert.doesNotMatch(preview, /api\(|progress/);
 // the board and the sample play the same burst
 for (const f of ['board-battle/skin-fx.js', 'board-battle/skin-preview.js']) assert.match(readFileSync(f, 'utf8'), /skin-burst\.js/);
});
