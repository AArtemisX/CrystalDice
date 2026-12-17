import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const read = file => readFileSync(new URL(file, import.meta.url), "utf8");
const login = read("./login.js");
const route = login.slice(login.indexOf("async function continueToGame"), login.indexOf("loginForm.addEventListener"));

async function destination(completed, search="", saved=null) {
  let page;
  const sessionStorage = {
    getItem: () => saved,
    removeItem: () => { saved=null; },
    setItem: (_,value) => { saved=value; }
  };
  const query = {
    select(){return this;}, update(){return this;}, eq(){return this;},
    maybeSingle(){return {data:{completed_at:completed}};}
  };
  await runInNewContext(route + "\ncontinueToGame({id:'test'})", {
    URLSearchParams, ensureProfile:async()=>{}, supabase:{from:()=>query},
    window:{sessionStorage,location:{search,assign:value=>{page=value;}}}
  });
  return [page,saved];
}

test("completed players enter the palace by default", async()=>{
  assert.deepEqual(await destination(true),["crystal-palace.html",null]);
  assert.deepEqual(await destination(true,"?next=https://example.org"),["crystal-palace.html",null]);
});
test("explicit destinations survive onboarding and are consumed after login",async()=>{
  assert.deepEqual(await destination(false,"?next=friends.html"),["tutorial.html","friends.html"]);
  assert.deepEqual(await destination(true,"","friends.html"),["friends.html",null]);
});
test("new players retain the tutorial and palace links never reopen the retired lobby",async()=>{
  assert.deepEqual(await destination(false),["tutorial.html",null]);
  assert.match(read("./tutorial.js"),/safeNext \|\| "crystal-palace.html\?welcome=1"/);
  for(const file of ["./crystal-palace.html","./crystal-palace/ui/HUD.js","./crystal-palace/app.js"])
    assert.doesNotMatch(read(file),/href="lobby.html"/);
  assert.match(read("./crystal-palace.html"),/id="palace-menu"/);
  assert.deepEqual(await destination(true,"?next=lobby.html"),["crystal-palace.html",null]);
  assert.deepEqual(await destination(false,"","lobby.html?view=list"),["tutorial.html","crystal-palace.html?view=list"]);
});
