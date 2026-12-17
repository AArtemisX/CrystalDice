import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CARDS} from './board-battle/catalog.mjs';
import {artUrl,art,typeLabels} from './board-battle/card-art.js';
import {rulesText} from './board-battle/rulebook.js';
test('12 live cards have distinct full and compact WebP assets within the artwork budget',()=>{
 const urls=new Set();
 for(const c of CARDS){
  assert.ok(typeLabels[c.type]);
  assert.ok(rulesText().includes(art(c.id,'badge')));
  for(const full of [true,false]){
   const src=artUrl(c.id,full),bytes=readFileSync(new URL(src,import.meta.url));
   assert.equal(bytes.toString('ascii',8,12),'WEBP');
   assert.ok(bytes.length<=(full?300000:60000));
   urls.add(src);
  }
 }
 assert.equal(urls.size,24);
 assert.equal(art(undefined),'');
});
