import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
const read = name => readFileSync(new URL(name, import.meta.url), "utf8");
const page = read("./crystal-palace.html");

test("palace shortcuts include the old lobby destinations and resolve each dialog", () => {
  assert.match(read("./lobby.html"),/location.replace\("crystal-palace.html"/);
  for(const href of ["ai-world.html","character-selection.html","card-inventory.html","power-lab.html","learning.html","action-card-preview.html","friends.html","friends.html?action=add"])
    assert.ok(page.includes(`href="${href}"`),href);
  const ids = [...page.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,new Set(ids).size);
  for (const [,id] of page.matchAll(/data-open="([^"]+)"/g)) assert.ok(page.includes(`<dialog id="${id}"`));
});

async function summary(mission) {
  const nodes = new Map();
  const get = id => {
    if (!nodes.has(id)) nodes.set(id,{style:{},textContent:"",addEventListener(){}});
    return nodes.get(id);
  };
  const tables = {
    missions: {data:mission}, player_mission_progress:{data:{progress:8}},
    learning_lessons:{data:[{id:1},{id:2}]},
    player_learning_progress:{data:[{lesson_id:1},{lesson_id:3}]},
    friendships:{data:[]}
  };
  const source = read("./lobby.js").replace(/^import .*$/gm,"").replace("export async","async");
  await runInNewContext(`(async()=>{${source}
    await loadLobby({user:{id:'u'},profile:{xp:30}});
  })()`,{
    document:{querySelector:s=>get(s.replace(/^#/,"")),getElementById:get,querySelectorAll:()=>[]},
    onSocialPresenceChange(){},
    supabase:{from(table){
      const q={...tables[table],select:()=>q,eq:()=>q,limit:()=>q,maybeSingle:()=>q,or:()=>q};
      return q;
    }}
  });
  return get;
}

test("palace counts only active lessons and caps mission progress at target",async()=>{
  const get=await summary({id:1,title:"Test",target_count:3,reward_xp:50});
  assert.equal(get("lesson-count").textContent,"1 / 2");
  assert.equal(get("learning-progress-bar").style.width,"50%");
  assert.equal(get("mission-progress-bar").style.width,"100%");
  assert.equal(get("pl-daily-status").textContent,"3 / 3 · +50 XP");
});
test("no active daily mission leaves the progress panel usable",async()=>{
  const get=await summary(null);
  assert.equal(get("pl-daily-title").textContent,"ยังไม่มีภารกิจวันนี้");
  assert.equal(get("pl-daily-status").textContent,"");
  assert.equal(get("player-xp").textContent,30);
});
