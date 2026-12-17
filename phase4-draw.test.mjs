import test from "node:test";
import assert from "node:assert/strict";
import { OnlineRooms } from "./scenario-adventure/online-rooms.mjs";
import { dealMatchCards } from "./scenario-adventure/match-pool.mjs";
import { prepareCharacterPractice,readPracticeSetup,createPracticeRoom,startPracticeRoom } from "./scenario-adventure/practice-room.mjs";
import { BoardBattleRooms } from "./board-battle/online-rooms.mjs";
import { createMatch,applyCommand,battleDrawPile } from "./board-battle/engine.mjs";
import { SKILLS,validateDeck } from "./board-battle/catalog.mjs";
import { CHARACTER_ROSTER } from "./characters/character-roster.js";

const inventory={allowedIds:["patch-update","energy-boost","firewall-guard","privacy-shield","threat-shutdown","data-audit"],loadoutPolicy:"FIVE_UNIQUE_STARTERS"};
const random=()=>.35;
test("automatic draws use distinct eligible cards first and never fill with locked cards",()=>{
  const ids=dealMatchCards(inventory,random);
  assert.equal(new Set(ids).size,5);
  assert.ok(ids.every(id=>inventory.allowedIds.includes(id)));
  assert.throws(()=>dealMatchCards({...inventory,allowedIds:["a","b","c"]}),/SETUP_NOT_ELIGIBLE/);
  const legacy=dealMatchCards({allowedIds:["a","b","c"]},random);
  assert.equal(legacy.length,5);
  assert.equal(new Set(legacy).size,3);
});
test("practice stores identity and room metadata only",()=>{
  const data=new Map(),store={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  assert.equal(prepareCharacterPractice("a","alice",inventory,store),null);
  prepareCharacterPractice("a","milo",inventory,store);
  assert.ok(createPracticeRoom("a","Test",inventory,store).ok);
  assert.ok(startPracticeRoom("a",inventory,store));
  const setup=readPracticeSetup("a",inventory,store);
  assert.equal(setup.status,"STARTED");
  assert.equal(setup.cardIds,undefined);
  assert.equal(readPracticeSetup("b",inventory,store),null);
});
test("online Scenario creates, joins, starts and replaces a played card without saved decks",async()=>{
  const rooms=new OnlineRooms({random,eventType:()=>"ACTION"});
  const a={id:"a"},b={id:"b"};
  const {code}=rooms.create(a,{characterId:"milo"},inventory);
  rooms.join(b,code,{characterId:"alexander"},inventory);
  const room=rooms.get(code,a.id);
  const act=(user,type,extra={})=>rooms.act(user,code,{type,revision:room.revision,...extra});
  await act(a,"ready");await act(b,"ready");
  const start=await act(a,"start");
  assert.equal(start.deck.hand.length,3);
  assert.deepEqual(start.deck.drawPile,[null,null]);
  assert.equal(start.members[1].cardIds,undefined);
  const top=room.decks.player.drawPile[0];
  await act(a,"roll");
  const result=await act(a,"respond",{responseType:"CARD",instanceId:start.deck.hand[0].instanceId});
  assert.ok(result.deck.hand.some(c=>c.instanceId===top.instanceId));
  assert.equal(result.deck.hand.length,3);
  assert.equal(result.deck.drawPile.length,1);
});
test("Board Battle creates faction pools and deals on start, then draws on end",async()=>{
  for (const faction of ["Guardian","Rogue"]) assert.ok(validateDeck(battleDrawPile(faction,random),faction));
  const rooms=new BoardBattleRooms({random});
  const a={id:"a"},b={id:"b"};
  const {code}=rooms.create(a,{maxPlayers:2,characterId:"milo",faction:"Guardian"});
  rooms.join(b,{code,characterId:"alexander",faction:"Rogue"});
  const act=(user,type,extra={})=>rooms.act(user,code,{type,revision:rooms.get(code,user.id).revision,...extra});
  await act(a,"ready",{ready:true});await act(b,"ready",{ready:true});
  const {match}=await act(a,"start");
  assert.equal(match.players[0].hand.length,2);
  assert.equal(match.players[0].drawCount,10);
  assert.equal(match.players[1].hand,undefined);
  await act(a,"command",{commandId:"1",command:{type:"roll"}});
  const result=await act(a,"command",{commandId:"2",command:{type:"end"}});
  assert.equal(result.match.players[0].hand.length,3);
});
for(const {id:characterId} of CHARACTER_ROSTER)for(const faction of ["Guardian","Rogue"]){
  test(`Board Battle skill command · ${characterId} / ${faction}`,()=>{
    assert.ok(SKILLS[characterId][faction]);
    const rogue=faction==="Rogue";
    let s=createMatch([{id:"a",characterId,faction,skillUnlocked:true},{id:"b",characterId:"milo",faction:rogue?"Guardian":"Rogue"}],{random});
    if(!rogue&&characterId==="milo")s=applyCommand(s,"a",{type:"roll"},{random});
    const command={type:"skill",targetId:rogue||characterId==="alice"?"b":undefined,cardId:s.players[0].hand[0],prediction:"ATTACK"};
    if(rogue&&characterId==="noah"){
      assert.throws(()=>applyCommand(s,"a",command),/NO_EXTENDABLE_STATUS/);
      // Artificial prerequisite only. Noah cannot currently apply this status himself.
      s.players[1].statuses.jam={source:"a",expires:1,extended:false};
    }
    const result=applyCommand(s,"a",command,{random});
    assert.equal(result.audit.at(-1).type,"SKILL");
    assert.equal(result.players[0].skillReadyAt,2);
    if(rogue&&characterId==="noah")assert.equal(result.players[1].statuses.jam.expires,2);
    assert.throws(()=>applyCommand(result,"a",command),/SKILL_COOLDOWN/);
  });
}

test("private room invitation accepts a character alone after password verification",async()=>{
  const {RoomInvites}=await import("./scenario-adventure/room-invites.mjs");
  const rooms=new OnlineRooms(), invites=new RoomInvites(rooms);
  const host={id:"host"},guest={id:"guest"};
  const room=rooms.create(host,{characterId:"alexander",isPrivate:true,password:"room-test"},inventory);
  const invite=invites.create(host,guest.id,room.code,{display_name:"Host"});
  assert.throws(()=>invites.accept(guest,invite.id,{characterId:"milo"},inventory),/INCORRECT_PASSWORD/);
  const joined=invites.accept(guest,invite.id,{characterId:"milo",password:"room-test"},inventory);
  assert.equal(joined.members[1].characterId,"milo");
  assert.equal(invites.list(guest.id).length,0);
});

test("all mapped inventory IDs have playable response metadata and labels",async()=>{
  const {PROTOTYPE_TO_INVENTORY_CARD_ID}=await import("./action-cards/card-catalog.js");
  const {evaluateCardCompatibility}=await import("./scenario-adventure/response-engine.js");
  const {ACTION_CARD_BY_ID}=await import("./scenario-adventure/card-display.js");
  const scenario={scenarioId:"adventure-student-data-upload",cardTags:["PRIVACY"]};
  for (const id of Object.values(PROTOTYPE_TO_INVENTORY_CARD_ID)) {
    assert.ok(ACTION_CARD_BY_ID[id]?.name,id);
    assert.ok(evaluateCardCompatibility(scenario,id).usable,id);
  }
  assert.equal(evaluateCardCompatibility(scenario,"privacy-shield").compatibility,"EFFECTIVE");
  assert.equal(evaluateCardCompatibility(scenario,"prototype-privacy-shield").usable,false);
});
