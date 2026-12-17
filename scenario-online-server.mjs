import {ProgressStore} from './board-battle/progression.mjs';
import {PalaceSocialSpace} from './crystal-palace/social-space.mjs';
import {RoomInvites} from './scenario-adventure/room-invites.mjs';
import {WorldChat} from './scenario-adventure/world-chat.mjs';
import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {BoardBattleRooms} from './board-battle/online-rooms.mjs';
const root=path.dirname(fileURLToPath(import.meta.url));
const config=await readFile(path.join(root,'supabase-client.js'),'utf8');
const supabaseUrl=config.match(/const SUPABASE_URL = "([^"]+)"/)[1];
const publishable=config.match(/const SUPABASE_PUBLISHABLE_KEY = "([^"]+)"/)[1];
const worldChat=new WorldChat();
const palaceSocial=new PalaceSocialSpace();
const progression=new ProgressStore(process.env.AI_DISTRICT_PROGRESS_DIR||path.join(root,'.battle-progress'));
const boardBattleRooms=new BoardBattleRooms({settle:(...args)=>progression.settle(...args),progress:id=>progression.read(id)}),identities=new Map(),rates=new Map();
// Friend lookup and acceptance share the same membership and password checks.
const roomInvites=new RoomInvites({
 rooms:boardBattleRooms.rooms,
 get(code,id){
  const r=boardBattleRooms.rooms.get(code);
  if(!r)throw Error('ROOM_NOT_FOUND');
  boardBattleRooms.member(r,id);
  return r;
 },
 join:(user,code,setup)=>boardBattleRooms.join(user,{...setup,code})
});
async function playerSetup(user,token,input){
 const [profile]=await request(token,'/rest/v1/profiles?select=display_name,username&id=eq.'+encodeURIComponent(user.id));
 return {...input,playerName:profile?.display_name||profile?.username||'ผู้เล่น'};
}
async function requireFriend(token,userId,targetId){if(typeof targetId!=="string"||!/^[-a-zA-Z0-9]{1,100}$/.test(targetId)||targetId===userId)throw Error("NOT_FRIENDS");const filter=`(and(user_a.eq.${userId},user_b.eq.${targetId}),and(user_a.eq.${targetId},user_b.eq.${userId}))`;const rows=await request(token,"/rest/v1/friendships?select=user_a,user_b&or="+encodeURIComponent(filter));if(!rows.length)throw Error("NOT_FRIENDS");}
async function request(token,route){const response=await fetch(supabaseUrl+route,{headers:{apikey:publishable,Authorization:'Bearer '+token},signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error('AUTH_OR_INVENTORY_UNAVAILABLE');return response.json();}
async function identity(token){if(!token||token.length>8192)throw Error('AUTH_REQUIRED');const cached=identities.get(token);if(cached&&Date.now()<cached.until)return cached.user;const user=await request(token,'/auth/v1/user');if(!user.id)throw Error('AUTH_REQUIRED');if(identities.size>1000)identities.clear();identities.set(token,{user:{id:user.id},until:Date.now()+10000});return {id:user.id};}
// Same-origin requests (pages served by this server) are always allowed; AI_DISTRICT_ORIGINS adds cross-origin pages (local dev).
const origins=new Set((process.env.AI_DISTRICT_ORIGINS||'http://127.0.0.1:4174,http://localhost:4174,http://127.0.0.1:4180,http://localhost:4180').split(','));
// Same site = the page's host is this server's host, or (behind a trusted proxy such as a Vercel rewrite) the forwarded host.
function sameOrigin(origin,req){let host;try{host=new URL(origin).host;}catch{return false;}const forwarded=trustProxy?String(req.headers['x-forwarded-host']||'').split(',').map(v=>v.trim()):[];return host===req.headers.host||forwarded.includes(host);}
// Behind a hosting proxy every request shares the proxy's socket address, so rate-limit by the forwarded client IP.
const trustProxy=process.env.AI_DISTRICT_TRUST_PROXY==='1'||Boolean(process.env.RENDER);
function clientIp(req){const forwarded=trustProxy&&String(req.headers['x-forwarded-for']||'').split(',')[0].trim();return forwarded||req.socket.remoteAddress;}
function json(res,status,value){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value));}
async function body(req){let bytes=0,text='';for await(const chunk of req){bytes+=chunk.length;if(bytes>8192)throw Error('BODY_TOO_LARGE');text+=chunk;}return JSON.parse(text||'{}');}
export const server=http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/api/health')return json(res,200,{ok:true,mode:'guardian-vs-rogue',boardBattle:'authoritative-room-api',persistence:'memory'});
 if(url.pathname.startsWith('/api/')){
  const origin=req.headers.origin;if(origin&&!origins.has(origin)&&!sameOrigin(origin,req))return json(res,403,{error:'ORIGIN_NOT_ALLOWED'});if(origin)res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');res.setHeader('Access-Control-Allow-Headers','Authorization,Content-Type');res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');if(req.method==='OPTIONS'){res.writeHead(204);return res.end();}
  const token=(req.headers.authorization||'').replace(/^Bearer /,'');
  const ip=clientIp(req);
  // A classroom may share one public IP. Keep frequent position updates out of
  // the account's normal API bucket, and charge unknown sessions to the IP.
  const known=identities.get(token);
  const bucket=known&&known.until>Date.now()?known.user.id:'anonymous';
  const presence=url.pathname==='/api/palace-move';
  const key=JSON.stringify([ip,bucket,presence]);
  const rate=rates.get(key)||{count:0,until:Date.now()+60000};
  if(Date.now()>rate.until){rate.count=0;rate.until=Date.now()+60000;}
  rates.set(key,rate);
  if(++rate.count>300)return json(res,429,{error:'RATE_LIMIT'});
  const user=await identity(token);
  const input=req.method==='POST'?await body(req):{};let data;
  if(url.pathname==='/api/palace-join'&&req.method==='POST'){const profiles=await request(token,'/rest/v1/profiles?select=display_name,username,selected_character_code&id=eq.'+encodeURIComponent(user.id));data=palaceSocial.join(user,profiles[0],input);}
  else if(url.pathname==='/api/palace-move'&&req.method==='POST')data=palaceSocial.move(user,input);
  else if(url.pathname==='/api/palace-leave'&&req.method==='POST')data=palaceSocial.leave(user,input);
  else if(url.pathname==='/api/palace-channels'&&req.method==='GET')data=palaceSocial.channels(user,{palace:url.searchParams.get('palace')});
  else if(url.pathname==='/api/palace-chat'&&req.method==='GET')data=palaceSocial.list(user);
  else if(url.pathname==='/api/palace-chat'&&req.method==='POST')data=palaceSocial.send(user,input.body);
  else if(['/api/create','/api/join','/api/action','/api/rooms','/api/room'].includes(url.pathname))return json(res,410,{error:'USE_AI_WORLD'});
  else if(url.pathname==='/api/world-chat'&&req.method==='GET')data=worldChat.list();
  else if(url.pathname==='/api/world-chat'&&req.method==='POST'){const profiles=await request(token,'/rest/v1/profiles?select=display_name,username&id=eq.'+encodeURIComponent(user.id));data=worldChat.send(user,profiles[0],input.body);}
  else if(url.pathname==='/api/friend-room'&&req.method==='GET'){const friend=url.searchParams.get('friend');await requireFriend(token,user.id,friend);data=roomInvites.follow(friend);}
  else if(url.pathname==='/api/room-invites'&&req.method==='GET')data=roomInvites.list(user.id);
  else if(url.pathname==='/api/invite-friend'&&req.method==='POST'){await requireFriend(token,user.id,input.friendId);const profiles=await request(token,'/rest/v1/profiles?select=display_name,username&id=eq.'+encodeURIComponent(user.id));data=roomInvites.create(user,input.friendId,input.code,profiles[0]);}
  else if(url.pathname==='/api/decline-invite'&&req.method==='POST')data=roomInvites.decline(user.id,input.id);
  else if(url.pathname==='/api/accept-invite'&&req.method==='POST'){const invite=roomInvites.get(user.id,input.id);await requireFriend(token,user.id,invite.senderId);data=roomInvites.accept(user,input.id,await playerSetup(user,token,input));}
  else if(url.pathname==='/api/board-battle/progress'&&req.method==='GET')data=progression.get(user.id);
  else if(url.pathname==='/api/board-battle/progress'&&req.method==='POST')data=progression.act(user.id,input);
  else if(url.pathname==='/api/board-battle/rooms'&&req.method==='GET')data=boardBattleRooms.list(user.id);
  else if(req.method==='POST'&&['/api/board-battle/rooms','/api/board-battle/join'].includes(url.pathname)){
   const setup=await playerSetup(user,token,input);
   data=url.pathname.endsWith('/join')?boardBattleRooms.join(user,setup):boardBattleRooms.create(user,setup);
  }
  else if(url.pathname==='/api/board-battle/room'&&req.method==='GET')data=boardBattleRooms.get(url.searchParams.get('code'),user.id);
  else if(url.pathname==='/api/board-battle/action'&&req.method==='POST')data=await boardBattleRooms.act(user,input.code,input);
  else return json(res,404,{error:'NOT_FOUND'});
  if(data?.matchId&&data?.match)data.serverTime=Date.now();
  return json(res,200,data);
 }
 if(req.method!=='GET')return json(res,405,{error:'METHOD_NOT_ALLOWED'});
 const pathname=decodeURIComponent(url.pathname);const file=path.resolve(root,'.'+(pathname==='/'?'/login.html':pathname));const relative=path.relative(root,file);
 if(['board-battle/economy.mjs','board-battle/cases.mjs','board-battle/progression.mjs','board-battle/palace-case.mjs'].includes(relative.split(path.sep).join('/')))return json(res,404,{error:'NOT_FOUND'});
 if(relative.startsWith('..')||path.isAbsolute(relative)||relative.split(/[\\/]/).some(p=>p.startsWith('.'))||!(['.html','.js','.mjs','.css','.png','.svg','.jpg','.jpeg','.webp','.ico','.glb','.ktx2','.exr'].includes(path.extname(file))||(path.extname(file)==='.json'&&/^(prototypes|crystal-palace[\\/]models)[\\/]/.test(relative))))return json(res,404,{error:'NOT_FOUND'});
 const ext=path.extname(file);
 // Models and images: a validator lets the browser reuse the cached 1859 model after max-age instead of downloading it again.
 const cacheable=!['.html','.js','.mjs','.css'].includes(ext);
 if(cacheable){const info=await stat(file);const etag=`W/"${info.size.toString(36)}-${Math.floor(info.mtimeMs).toString(36)}"`;res.setHeader('ETag',etag);if(req.headers['if-none-match']===etag){res.writeHead(304,{'Cache-Control':'public, max-age=86400'});return res.end();}}
 const bytes=await readFile(file);res.writeHead(200,{'Content-Type':({'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon','.glb':'model/gltf-binary','.ktx2':'image/ktx2','.exr':'image/x-exr','.json':'application/json'})[ext]||'application/octet-stream','Cache-Control':['.html','.js','.mjs','.css'].includes(ext)?'no-store':'public, max-age=86400'});res.end(bytes);
 }catch(error){json(res,error.code==='ENOENT'?404:400,{error:error.message==='AUTH_OR_INVENTORY_UNAVAILABLE'?'AUTH_OR_INVENTORY_UNAVAILABLE':/^[A-Z_]+$/.test(error.message)?error.message:'REQUEST_FAILED'});}});
const cleanup=setInterval(()=>{boardBattleRooms.cleanup();for(const [key,value] of identities)if(value.until<Date.now())identities.delete(key);for(const [key,value] of rates)if(value.until<Date.now())rates.delete(key);},60000);cleanup.unref();
server.on('close',()=>clearInterval(cleanup));
// Hosts such as Render set PORT and need a public bind; local dev keeps 127.0.0.1:4180.
const port=Number(process.env.AI_DISTRICT_PORT||process.env.PORT||4180),host=process.env.AI_DISTRICT_HOST||(process.env.PORT?'0.0.0.0':'127.0.0.1');
server.listen(port,host,()=>console.log('Scenario Online server: http://'+host+':'+server.address().port));
