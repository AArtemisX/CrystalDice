import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {worldTiles,frameChanges,pawnColor} from './board-battle/world-state.mjs';
import {TILES} from './board-battle/catalog.mjs';
import {createMatch,applyCommand} from './board-battle/engine.mjs';
const create=()=>createMatch(['Guardian','Guardian','Rogue','Rogue'].map((faction,i)=>({id:String(i),characterId:'milo',faction})));
test('the old entry pages forward room codes to one canonical board',()=>{
 for(const page of ['game','board-battle','map-3d','online-room','practice-room','room']){
  const source=readFileSync(new URL('./'+page+'.html',import.meta.url),'utf8');
  assert.match(source,/location.replace\('ai-world.html/);assert.match(source,/params.get\('code'/);
  assert.doesNotMatch(source,/scenario-adventure|ai-game|map-3d-entry/);
 }
});
test('all 32 AI World meshes use the active board types, owner and global lock',()=>{
 const s=create(),tiles=worldTiles(s);
 assert.deepEqual(tiles.map(t=>t.type),TILES.map(t=>t.type));
 assert.equal(new Set(tiles.map(t=>t.position.join(','))).size,32);
 assert.equal(new Set(s.players.map((p,i)=>pawnColor(s.players,i))).size,4);
 s.nodes[2].faction='Rogue';assert.equal(worldTiles(s)[2].visual.shortLabel,'ROGUE');
 s.dataDisabledUntil=2;assert.equal(worldTiles(s)[2].visual.shortLabel,'LOCK');
});
test('movement displays only verified roll paths, including crossing start and two dice',()=>{
 const s=create();s.players[0].position=30;s.players[0].quantum=1;
 const next=applyCommand(s,'0',{type:'roll'},{random:()=>.2});
 const changes=frameChanges(s,next);
 assert.deepEqual(changes.moves['0'].path,[31,0,1,2]);
 assert.deepEqual(changes.dice.map(d=>d.value),[2,2]);
 assert.deepEqual(frameChanges(null,next).moves,{});
 next.players[0].position=16;
 assert.deepEqual(frameChanges(s,next).moves,{});
});
