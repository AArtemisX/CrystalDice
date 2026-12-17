import {test} from 'node:test';
import assert from 'node:assert/strict';
import {googleLoginOptions,startGoogleLogin} from './google-login.mjs';
test('Google callback stays on current site and preserves safe destination',()=>{
 const o=googleLoginOptions('http://127.0.0.1:4174/dist/login.html?next=character-selection.html');
 assert.equal(o.provider,'google');const u=new URL(o.options.redirectTo);
 assert.equal(u.pathname,'/dist/login.html');assert.equal(u.searchParams.get('oauth'),'google');assert.equal(u.searchParams.get('next'),'character-selection.html');
 assert.equal(new URL(googleLoginOptions('https://game.example/login.html?next=https://evil.example').options.redirectTo).searchParams.has('next'),false);
});
test('Google OAuth delegates to Supabase and surfaces provider errors',async()=>{
 let options;await startGoogleLogin({auth:{signInWithOAuth:async o=>(options=o,{error:null})}},'https://game.example/login.html');assert.equal(options.provider,'google');
 await assert.rejects(startGoogleLogin({auth:{signInWithOAuth:async()=>({error:new Error('provider disabled')})}},'https://game.example/login.html'),/provider disabled/);
});
