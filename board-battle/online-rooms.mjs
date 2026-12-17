import {equipped} from './skins.js';
import {randomUUID,randomInt,randomBytes,scryptSync,timingSafeEqual} from 'node:crypto';
import {createMatch, applyCommand, matchView, runBotTurn} from './engine.mjs';
import {SKILLS, validateDeck} from './catalog.mjs';

const TTL=24*60*60*1000;
const fail=(code)=>{throw Object.assign(new Error(code),{code});};
const validSetup=(input)=>input&&['Guardian','Rogue'].includes(input.faction)&&Object.hasOwn(SKILLS,input.characterId)&&(input.cardIds===undefined||validateDeck(input.cardIds,input.faction));

/** Authoritative in-memory rooms dedicated to Core Integrity / Data Node Board Battle. */
export class BoardBattleRooms{
 constructor({settle=()=>0,now=Date.now,random=()=>randomInt(0,1000000)/1000000,progress=()=>({skills:[],cardBuffs:{}})}={}){this.settle=settle;this.progress=progress;this.now=now;this.random=random;this.rooms=new Map();this.queues=new Map();}
 cleanup(){for(const [code,r] of this.rooms)if(this.now()-r.updatedAt>TTL)this.rooms.delete(code);}
 touch(r){r.revision++;r.updatedAt=this.now();}
 member(r,userId){const m=r.members.find(x=>x.userId===userId);if(!m)fail('ROOM_NOT_FOUND');return m;}
 code(){let c;do{c=String(randomInt(0,100000000)).padStart(8,'0');}while(this.rooms.has(c));return c;}
 create(user,input){this.cleanup();if(this.rooms.size>=200)fail('SERVER_ROOM_LIMIT');if(!validSetup(input))fail('INVALID_SETUP');const maxPlayers=input.maxPlayers===4?4:input.maxPlayers===2?2:0;if(!maxPlayers)fail('INVALID_PLAYER_COUNT');const name=String(input.name||'AI World').trim();if(!name||name.length>60)fail('INVALID_ROOM_NAME');const password=input.password??'';
  if(typeof password!=='string'||password.length>64)fail('INVALID_PASSWORD');
  if((input.isPrivate||password)&&!password.trim())fail('PASSWORD_REQUIRED');
  const salt=password?randomBytes(16):null;
  const m={skinId:equipped(this.progress(user.id),input.characterId)?.id,userId:user.id,name:String(input.playerName||user.id).slice(0,60),faction:input.faction,characterId:input.characterId,ready:false};const room={code:this.code(),salt,passwordHash:salt?scryptSync(password,salt,32):null,ownerId:user.id,name,maxPlayers,status:'WAITING',revision:0,updatedAt:this.now(),members:[m],match:null,results:null,commands:new Map()};this.rooms.set(room.code,room);return this.view(room,user.id);}
 join(user,input){const r=this.rooms.get(String(input.code||'').trim().toUpperCase());if(!r||r.status!=='WAITING')fail('ROOM_NOT_FOUND');if(r.members.some(m=>m.userId===user.id))return this.view(r,user.id);if(r.members.length>=r.maxPlayers)fail('ROOM_FULL_OR_STARTED');if(!validSetup(input))fail('INVALID_SETUP');
  if(r.passwordHash&&(typeof input.password!=='string'||input.password.length>64||!timingSafeEqual(r.passwordHash,scryptSync(input.password,r.salt,32))))fail('INCORRECT_PASSWORD');
  if(r.members.filter(m=>m.faction===input.faction).length>=r.maxPlayers/2)fail('FACTION_FULL');r.members.push({skinId:equipped(this.progress(user.id),input.characterId)?.id,userId:user.id,name:String(input.playerName||user.id).slice(0,60),faction:input.faction,characterId:input.characterId,ready:false});this.touch(r);return this.view(r,user.id);}
 list(userId){this.cleanup();return [...this.rooms.values()].filter(r=>r.status==='WAITING'||r.members.some(m=>m.userId===userId)).map(r=>({code:r.code,name:r.name,requiresPassword:Boolean(r.passwordHash),status:r.status,maxPlayers:r.maxPlayers,memberCount:r.members.length,revision:r.revision,isMember:r.members.some(m=>m.userId===userId)}));}
 get(code,userId){const r=this.rooms.get(String(code||'').trim().toUpperCase());if(!r)fail('ROOM_NOT_FOUND');this.member(r,userId);return this.view(r,userId);}
 view(r,userId){const self=this.member(r,userId);const now=this.now();self.seen=now;return {code:r.code,name:r.name,ownerId:r.ownerId,maxPlayers:r.maxPlayers,status:r.status,revision:r.revision,members:r.members.map(m=>({skinId:m.skinId,id:m.userId,name:m.name,faction:m.faction,characterId:m.characterId,ready:m.ready,connected:Boolean(m.isBot)||now-m.seen<=15000,isBot:Boolean(m.isBot),isSelf:m.userId===userId})),match:r.match?matchView(r.match,userId):null,matchId:r.matchId,results:r.results,crystalReward:r.rewards?.get(userId)};}
 async act(user,code,input){const key=String(code||'').trim().toUpperCase(),prior=this.queues.get(key)||Promise.resolve();const next=prior.catch(()=>{}).then(()=>this.apply(user,key,input));this.queues.set(key,next);try{return await next;}finally{if(this.queues.get(key)===next)this.queues.delete(key);}}
 apply(user,code,input){const r=this.rooms.get(code);if(!r)fail('ROOM_NOT_FOUND');const m=this.member(r,user.id);if(!input||typeof input.type!=='string')fail('INVALID_COMMAND');
  if(['kick','remove-bot','transfer'].includes(input.type)){
   if(user.id!==r.ownerId)fail('OWNER_ONLY');
   if(r.status!=='WAITING')fail('INVALID_PHASE');
   if(r.revision!==input.revision)fail('STALE_REVISION');
   const target=r.members.find(x=>x.userId===input.targetId);
   if(!target||target===m||Boolean(target.isBot)!==(input.type==='remove-bot'))fail('INVALID_TARGET');
   if(input.type==='transfer')r.ownerId=target.userId;
   else {
    r.members=r.members.filter(x=>x!==target);
    for(const member of r.members)member.ready=Boolean(member.isBot);
   }
   this.touch(r);return this.view(r,user.id);
  }
  if(input.type==='fill-bots'){
   if(user.id!==r.ownerId||r.status!=='WAITING')fail('OWNER_ONLY');
   for(const faction of ['Guardian','Rogue']){
    while(r.members.filter(x=>x.faction===faction).length<r.maxPlayers/2){
     const i=r.members.length;
     r.members.push({userId:'bot-'+randomUUID(),name:'Bot '+i,faction,characterId:['alexander','mamasan','milo'][i%3],ready:true,isBot:true});
    }
   }
   this.touch(r);return this.view(r,user.id);
  }
  if(input.type==='ready'){if(r.status!=='WAITING'&&r.status!=='FINISHED')fail('INVALID_PHASE');if(typeof input.ready!=='boolean')fail('INVALID_READY_STATE');m.ready=input.ready;this.touch(r);return this.view(r,user.id);}
  if(input.type==='start'){if(user.id!==r.ownerId)fail('OWNER_ONLY');if(input.revision!==r.revision)fail('STALE_REVISION');if(!['WAITING','FINISHED'].includes(r.status)||r.members.length!==r.maxPlayers||!r.members.every(x=>x.ready))fail('PLAYERS_NOT_READY');if(r.members.filter(x=>x.faction==='Guardian').length!==r.maxPlayers/2)fail('UNBALANCED_FACTIONS');r.match=createMatch(r.members.map(x=>{
    const earned=x.isBot?{skills:[],cardBuffs:{}}:this.progress(x.userId); // bots play cards without buffs
    x.skinId=equipped(earned,x.characterId)?.id;
    return {skinId:x.skinId,mastered:!!earned.wardrobe?.mastered?.[x.skinId],id:x.userId,name:x.name,faction:x.faction,characterId:x.characterId,isBot:x.isBot,cardBuffs:earned.cardBuffs,skillUnlocked:earned.skills.includes(x.characterId)};
  }),{random:this.random});r.status='PLAYING';r.matchId=randomUUID();r.rewards=new Map();r.results=null;r.commands.clear();this.touch(r);return this.view(r,user.id);}
  if(input.type==='leave'){if(r.status==='PLAYING'){r.status='ABANDONED';r.match={...r.match,status:'FINISHED',result:{winner:null,reason:'PLAYER_LEFT'}};}else if(user.id===r.ownerId)this.rooms.delete(code);else r.members=r.members.filter(x=>x.userId!==user.id);if(this.rooms.has(code))this.touch(r);return {left:true,code};}
  if(input.type==='command'){if(r.status!=='PLAYING')fail('INVALID_PHASE');const id=typeof input.commandId==='string'?input.commandId:'';if(!id||id.length>100)fail('INVALID_COMMAND_ID');const prior=r.commands.get(id);if(prior){if(prior.actorId!==user.id)fail('INVALID_COMMAND_ID');return this.view(r,user.id);}if(input.revision!==r.revision)fail('STALE_REVISION');if(r.match.players[r.match.turn].id!==user.id)fail('NOT_YOUR_TURN');const command=input.command;if(!command||typeof command.type!=='string')fail('INVALID_COMMAND');let next=applyCommand(r.match,user.id,command,{random:this.random});
   if(command.type==='ultimate'){
    const event=next.audit.findLast(a=>a.type==='SKIN_ULTIMATE');
    event.at=this.now()+550;
   }
   if(next.status==='PLAYING'&&next.players[next.turn].isBot)next=runBotTurn(next,{random:this.random});
   if(next.status==='FINISHED'){
    for(const member of r.members){
     if(member.isBot||r.rewards.has(member.userId))continue;
     const amount=this.settle(member.userId,r.matchId,member.faction===next.result.winner);
     r.rewards.set(member.userId,amount);
    }
   }
   r.match=next;if(r.match.status==='FINISHED'){r.status='FINISHED';for(const player of r.members)player.ready=Boolean(player.isBot);}this.touch(r);r.commands.set(id,{actorId:user.id,revision:r.revision});while(r.commands.size>256)r.commands.delete(r.commands.keys().next().value);return this.view(r,user.id);}
  fail('INVALID_COMMAND');
 }
}
