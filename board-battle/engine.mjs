import {skins,needsTarget} from './skins.js';
import {buffDiscount,buffOf,cardParam,validBuffs} from './card-missions.mjs';
import {RULES,TILES,CARDS,CARD_BY_ID,ITEMS,SKILLS,deckCardPool,validateDeck} from './catalog.mjs';
const assert=(ok,error)=>{if(!ok)throw Error(error);};
const clamp=(n,max)=>Math.max(0,Math.min(max,n));
function sample(random){const n=random();assert(Number.isFinite(n)&&n>=0&&n<1,'INVALID_RANDOM');return n;}
const die=random=>1+Math.floor(sample(random)*6);
function shuffled(values,random){const a=[...values];for(let i=a.length-1;i>0;i--){const j=Math.floor(sample(random)*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const log=(s,type,actor,details={})=>s.audit.push({sequence:s.audit.length+1,round:s.round,type,actor,...details});
function changeCoreIntegrity(s,amount,actor,reason){
 const before=s.core;
 // CRD-12 resolves both crises, but a destroyed Core cannot be revived.
 const after=before===0?0:Math.max(0,Math.min(RULES.core,before+amount));
 s.core=after;
 if(after!==before)log(s,'CORE_INTEGRITY_CHANGED',actor,{before,after,delta:after-before,reason});
 return after-before;
}
const active=s=>s.players[s.turn];
const opponents=(s,p)=>s.players.filter(x=>x.faction!==p.faction);
function coins(p,amount){p.coins=clamp(p.coins+amount,RULES.coinCap);}
function firewall(p,amount){
 const old=p.firewall;
 p.firewall=clamp(old+amount,RULES.firewallCap);
 if(p.firewall!==old)p.lastShieldGain=Math.max(0,p.firewall-old);
}
function draw(p,random){if(!p.draw.length&&p.discard.length){p.draw=shuffled(p.discard,random);p.discard=[];}if(p.draw.length)p.hand.push(p.draw.shift());}
function status(p,key,source,turns=1){p.statuses[key]={source,expires:p.turns+turns,extended:false};}
function blocks(p,kind){
 if((kind==='hack'||kind==='transfer')&&p.keyCharges>0){p.keyCharges--;return true;}
 if(kind==='transfer'&&p.statuses.safe){delete p.statuses.safe;return true;}
 return kind==='hack'&&Boolean(p.statuses.protected);
}
function loss(p,amount,kind='coin'){
 let n=amount;
 if(p.statuses.record){n=Math.max(0,n-1);delete p.statuses.record;}
 if(kind==='coin'&&p.statuses.shield){n=Math.max(0,n-1);delete p.statuses.shield;}
 const before=kind==='coin'?p.coins:p.firewall;
 if(kind==='coin')coins(p,-n);else firewall(p,-n);
 return before-(kind==='coin'?p.coins:p.firewall);
}
function transfer(from,to,amount){if(blocks(from,'transfer'))return 0;const n=loss(from,Math.min(amount,from.coins));coins(to,n);return n;}
function tileIncome(p,amount){if(p.statuses.restricted){amount=Math.max(0,amount-1);delete p.statuses.restricted;}coins(p,amount);}
export function teamScore(s,faction){
 const team=s.players.filter(p=>p.faction===faction);
 const sum=key=>team.reduce((v,p)=>v+p[key],0);
 const coins=sum('coins'),firewall=sum('firewall'),ethics=sum('ethics')*10;
 const nodes=Object.values(s.nodes).filter(n=>n.faction===faction).length*20;
 return {coins,firewall,ethics,nodes,total:coins+firewall+ethics+nodes};
}
const score=(s,faction)=>teamScore(s,faction).total;
function finish(s,faction,reason){s.status='FINISHED';s.phase='FINISHED';s.result={winner:faction,reason,coreIntegrity:s.core,scores:{Guardian:score(s,'Guardian'),Rogue:score(s,'Rogue')}};log(s,'RESULT',null,s.result);}
export function checkVictory(s,{final=false}={}){
 if(s.status!=='PLAYING')return;
 if(s.core<=0){finish(s,'Rogue','CORE_DESTROYED');return;}
 if(s.players.some(p=>p.faction==='Rogue'&&p.masterKey)){finish(s,'Rogue','MASTER_KEY');return;}
 if(Object.values(s.nodes).filter(n=>n.faction==='Rogue').length>=RULES.requiredNodes){finish(s,'Rogue','FOUR_DATA_NODES');return;}
 const rogues=s.players.filter(p=>p.faction==='Rogue');
 if(rogues.length&&rogues.every(p=>p.firewall===0||p.coins===0)){finish(s,'Guardian','ROGUE_CAPTURED');return;}
 if(final){if(s.core>=RULES.coreDefense)finish(s,'Guardian','CORE_DEFENDED');else {const g=score(s,'Guardian'),r=score(s,'Rogue');finish(s,g===r?'DRAW':g>r?'Guardian':'Rogue','RESOURCE_SCORE');}}
}
// Deal all eight faction/neutral cards plus four distinct random repeats.
export function battleDrawPile(faction,random=Math.random){
 const pool=deckCardPool(faction);
 const extra=shuffled(pool,random).slice(0,RULES.deckSize-pool.length);
 return shuffled([...pool,...extra],random);
}
export function createMatch(setups,{random=Math.random}={}){
 assert(Array.isArray(setups)&&[2,4].includes(setups.length),'INVALID_PLAYER_COUNT');
 assert(new Set(setups.map(p=>p.id)).size===setups.length&&setups.every(p=>typeof p.id==='string'&&p.id.length>0),'INVALID_PLAYER_ID');
 for(const faction of ['Guardian','Rogue'])assert(setups.filter(p=>p.faction===faction).length===setups.length/2,'UNBALANCED_FACTIONS');
 const players=setups.map(p=>{assert(Object.hasOwn(SKILLS,p.characterId),'INVALID_CHARACTER');const deck=p.cardIds===undefined?battleDrawPile(p.faction,random):shuffled(Array.isArray(p.cardIds)?p.cardIds:[],random);assert(validateDeck(deck,p.faction),'INVALID_DECK');return {id:p.id,name:String(p.name||p.id).slice(0,60),characterId:p.characterId,faction:p.faction,isBot:Boolean(p.isBot),coins:RULES.coins,firewall:RULES.firewall,position:0,hand:deck.slice(0,RULES.initialHand),draw:deck.slice(RULES.initialHand),discard:[],items:[],keyCharges:0,turns:0,skillReadyAt:0,statuses:{},ethics:0,fragments:0,masterKey:false,quantum:0,quarantine:0};});
 players.forEach((p,i)=>{
  const setup=setups[i];
  p.skillUnlocked=setup.skillUnlocked===true;
  if(!p.isBot&&typeof setup.skinId==='string'&&skins[setup.skinId]?.hero===p.characterId){
   p.skinId=setup.skinId;p.mastered=setup.mastered===true;p.ultimateUsed=false;
  }
  // each card's buff from that card's own mission (card-missions.mjs); only buffs from the card's pool count
  p.cardBuffs=validBuffs(setup.cardBuffs);
 });
 const s={version:RULES.version,status:'PLAYING',round:1,turn:0,phase:'ROLL',core:RULES.core,players,nodes:Object.fromEntries(TILES.filter(t=>t.type==='DATA_NODE').map(t=>[t.index,{owner:null,faction:null,lockedUntil:0}])),traps:{},dataDisabledUntil:0,marketUsed:false,patchUsed:false,rolled:false,dice:[],lastEvent:null,result:null,audit:[],privateReports:{}};
 log(s,'MATCH_START',null,{players:players.map(p=>({id:p.id,faction:p.faction,characterId:p.characterId}))});return s;
}
function crisis(s,random){
 const kind=1+Math.floor(sample(random)*4);let roll=null;
 if(kind===1){for(const p of s.players)if(p.hand.length)p.discard.push(p.hand.pop());changeCoreIntegrity(s,-5,active(s)?.id,'CRISIS_DISCARD');}
 if(kind===2)for(const p of s.players)if(p.coins>50)loss(p,Math.floor(p.coins*.2));
 if(kind===3)s.dataDisabledUntil=s.round+1;
 if(kind===4){roll=die(random);changeCoreIntegrity(s,roll%2?-10:5,active(s)?.id,'CRISIS_CORE_FLUCTUATION');}
 log(s,'CRISIS',active(s).id,{kind,roll,core:s.core});return kind;
}
function landing(s,p,random){
 const tile=TILES[p.position],trap=s.traps[p.position];
 if(trap&&trap.faction!==p.faction){const owner=s.players.find(x=>x.id===trap.owner);const amount=transfer(p,owner,trap.amount??25);delete s.traps[p.position];log(s,'TRAP',p.id,{amount,owner:owner.id});}
 s.lastEvent={tile:tile.number,type:tile.type};
 if(tile.type==='MAINFRAME'){} // Passing movement already granted the bonus, including landing.
 if(tile.type==='DATA_NODE'){
  const node=s.nodes[p.position];
   if(p.faction==='Rogue'){p.fragments++;if(p.fragments>=RULES.requiredFragments)p.masterKey=true;log(s,'FRAGMENT_EARNED',p.id,{tile:tile.number,fragments:p.fragments});}
  if(s.round<node.lockedUntil||s.round<s.dataDisabledUntil)log(s,'NODE_LOCKED',p.id,{tile:tile.number});
   else if(p.faction==='Guardian'){
    if(!node.faction||node.faction===p.faction)captureNode(s,p,node,p.position,'LANDING');
    else log(s,'NODE_DEFENDED',p.id,{tile:tile.number,owner:node.owner,faction:node.faction,attempt:'LANDING'});
    tileIncome(p,15);
   }else if(!blocks(p,'hack'))captureNode(s,p,node,p.position,'LANDING');
 }
 if(tile.type==='SECURITY_CHECK'&&p.faction==='Rogue'&&!p.statuses.stealth){const roll=die(random);s.lastEvent.stealthRoll=roll;if(roll<4){if(p.coins>=15)loss(p,15);else p.quarantine=1;}}
 if(tile.type==='ETHICS_COUNCIL')s.lastEvent.deferred=true; // No lesson/quiz content in this delivery.
 if(tile.type==='CRISIS_ZONE')s.lastEvent.crisis=crisis(s,random);
 if(tile.type==='CORE_CHAMBER')changeCoreIntegrity(s,p.faction==='Guardian'?10:-15,p.id,p.faction==='Guardian'?'CORE_CHAMBER_REPAIR':'CORE_CHAMBER_ATTACK');
 log(s,'LAND',p.id,{...s.lastEvent,core:s.core});
}
function move(s,p,steps,random,{resolve=true,reward=true}={}){
 for(let i=0;i<steps;i++){p.position=(p.position+1)%32;if(reward&&TILES[p.position].type==='MAINFRAME'){tileIncome(p,20);firewall(p,1);p.statuses={};log(s,'MAINFRAME',p.id,{tile:p.position+1});}}
 if(resolve)landing(s,p,random);
}
function target(s,p,id,{ally=false}={}){const t=s.players.find(x=>x.id===id);assert(t&&(ally?t.faction===p.faction:t.faction!==p.faction),'INVALID_TARGET');return t;}
function nodeIndex(s,index){assert(Number.isInteger(index)&&s.nodes[index],'INVALID_NODE');return index;}
function marketUnavailableReason(s,p,item){
 if(s.status!=='PLAYING')return 'MATCH_FINISHED';
 if(active(s).id!==p.id)return 'NOT_YOUR_TURN';
 if(s.phase!=='ACTION')return 'INVALID_PHASE';
 if(TILES[p.position].type!=='BLACK_MARKET')return 'NOT_AT_MARKET';
 if(s.marketUsed)return 'MARKET_LIMIT';
 if(p.items.length>=8)return 'INVENTORY_FULL';
 if(p.coins<item.cost)return 'INSUFFICIENT_COINS';
 return null;
}
export function marketOptions(s,viewerId){
 const p=s.players.find(player=>player.id===viewerId);
 assert(p,'NOT_A_MEMBER');
 return ITEMS.map(item=>{
  const unavailableReason=marketUnavailableReason(s,p,item);
  return {...item,available:unavailableReason===null,unavailableReason};
 });
}
function captureNode(s,p,node,index,source,{allowTakeover=false}={}){
 if(node.faction&&node.faction!==p.faction&&!allowTakeover){
  log(s,'NODE_DEFENDED',p.id,{tile:index+1,owner:node.owner,faction:node.faction,attempt:source});
  return false;
 }
 if(node.faction===p.faction)return false;
 const previousOwner=node.owner,previousFaction=node.faction;
 node.owner=p.id;node.faction=p.faction;
 log(s,'NODE_CAPTURED',p.id,{tile:index+1,previousOwner,previousFaction,faction:p.faction,source});
 return true;
}
export function cardCost(p,card){
 return Math.max(0,card.cost-buffDiscount(p.cardBuffs,card.id))+(card.type==='DEFENSE'?Number(Boolean(p.statuses.pressure))+Number(Boolean(p.statuses.jam)):0);
}
function card(s,p,c,random){
 const card=CARD_BY_ID[c.cardId];assert(card&&p.hand.includes(card.id),'CARD_NOT_IN_HAND');
 assert(card.faction==='Neutral'||card.faction===p.faction,'WRONG_FACTION');
 const price=cardCost(p,card),extra=price-Math.max(0,card.cost-buffDiscount(p.cardBuffs,card.id));
 const v=key=>cardParam(p.cardBuffs,card.id,key);
 assert(p.coins>=price,'INSUFFICIENT_COINS');
 let t=null,index=null;
 if(card.id==='CRD-03'||(card.id==='CRD-05'&&c.targetId))t=target(s,p,c.targetId);
 if(card.id==='CRD-02')index=nodeIndex(s,c.tileIndex);
 if(card.id==='CRD-06'){assert(Number.isInteger(c.tileIndex)&&c.tileIndex>=0&&c.tileIndex<32,'INVALID_TILE');assert(!s.traps[c.tileIndex],'TRAP_EXISTS');index=c.tileIndex;}
 coins(p,-price);if(extra){delete p.statuses.pressure;delete p.statuses.jam;}
 p.hand.splice(p.hand.indexOf(card.id),1);p.discard.push(card.id);
 switch(card.id){
 case 'CRD-01':firewall(p,v('firewall'));status(p,'protected',p.id,2);coins(p,v('coins'));break;
 case 'CRD-02':s.nodes[index].lockedUntil=s.round+v('lock');firewall(p,v('firewall'));break;
 case 'CRD-03':{const seen=shuffled(t.hand,random).slice(0,v('look'));s.privateReports[p.id]={type:'AUDIT',target:t.id,cards:seen};if(seen.some(id=>CARD_BY_ID[id].type==='ATTACK'))transfer(t,p,v('seize'));break;}
 case 'CRD-04':changeCoreIntegrity(s,v('core'),p.id,'CARD_CRD_04_REPAIR');s.dataDisabledUntil=0;firewall(p,v('firewall'));break;
 case 'CRD-05':if(t){if(!blocks(t,'hack')){
  loss(t,v('hack'),'firewall');
  if(v('steal'))transfer(t,p,v('steal'));
  // Chrono Archive only extends an effect created by Noah himself.
  if(p.characterId==='noah'&&p.skillUnlocked)status(t,'jam',p.id);
 }}else changeCoreIntegrity(s,-v('core'),p.id,'CARD_CRD_05_ATTACK');break;
 case 'CRD-06':s.traps[index]={owner:p.id,faction:p.faction,amount:v('trap')};coins(p,v('coins'));break;
 case 'CRD-07':changeCoreIntegrity(s,-v('core'),p.id,'CARD_CRD_07_ATTACK');firewall(p,v('firewall'));break;
 case 'CRD-08':status(p,'stealth',p.id,2);coins(p,v('coins'));move(s,p,v('steps'),random);break;
 case 'CRD-09':for(const x of s.players){const a=Math.min(x.position,32-x.position),b=Math.abs(x.position-16);x.position=a<=b?0:16;}firewall(p,v('firewall'));coins(p,v('coins'));break;
 case 'CRD-10':p.quantum=v('turns');for(let i=0;i<v('draw');i++)draw(p,random);break;
 case 'CRD-11':if(sample(random)<.5)coins(p,v('prize'));else if(p.hand.length&&!v('keep'))p.discard.push(p.hand.pop());break;
 case 'CRD-12':
  crisis(s,random);crisis(s,random);coins(p,v('coins'));firewall(p,v('firewall'));break;
 }
 for(const x of opponents(s,p)){if(x.statuses.predict?.target===p.id){if(x.statuses.predict.kind===card.type)coins(x,1);delete x.statuses.predict;}}
 if(card.type==='ATTACK'&&p.statuses.filter){const top=p.draw.shift();if(top){if(c.bottom)p.draw.push(top);else p.draw.unshift(top);}delete p.statuses.filter;}
 log(s,'CARD',p.id,{cardId:card.id,targetId:t?.id||null,tileIndex:index,cost:price,buff:buffOf(card.id,p.cardBuffs[card.id])?.id||null});
}
function skill(s,p,c,random){
 assert(p.skillUnlocked,'SKILL_LOCKED');
 assert(p.turns>=p.skillReadyAt,'SKILL_COOLDOWN');assert(p.coins>=1,'INSUFFICIENT_COINS');
 const guardian=p.faction==='Guardian';let t;
 if(['alexander','nicolas','nancy'].includes(p.characterId)&&guardian)t=c.targetId?target(s,p,c.targetId,{ally:true}):p;
 else if(!guardian||p.characterId==='alice')t=target(s,p,c.targetId);
 if(p.characterId==='albert'&&guardian)assert(s.phase==='ROLL','SKILL_BEFORE_ROLL');
 if(p.characterId==='milo'&&guardian)assert(s.rolled&&s.lastEvent?.type!=='QUARANTINE','SKILL_AFTER_MOVE');
 if(p.characterId==='dylan'&&guardian)assert(p.hand.includes(c.cardId),'CARD_NOT_IN_HAND');
 if(p.characterId==='alice'&&!guardian)assert(['ATTACK','DEFENSE'].includes(c.prediction),'INVALID_PREDICTION');
 let extend;
 if(p.characterId==='noah'&&!guardian){extend=['jam','pressure','restricted'].find(k=>t.statuses[k]?.source===p.id&&!t.statuses[k].extended);assert(extend,'NO_EXTENDABLE_STATUS');}
 coins(p,-1);p.skillReadyAt=p.turns+2;
 switch(p.characterId){
 case 'alexander':status(t,guardian?'shield':'pressure',p.id,t===p?2:1);break;
 case 'mamasan':{const kind=Math.floor(sample(random)*3);if(guardian){if(kind===0)coins(p,1);if(kind===1){if(p.firewall===5)coins(p,1);else firewall(p,1);}if(kind===2){if(p.statuses.shield)coins(p,1);else status(p,'shield',p.id,2);}}else{if(kind===0){if(t.coins===0)coins(p,1);else transfer(t,p,1);}else status(t,kind===1?'pressure':'jam',p.id);}log(s,'JACKPOT',p.id,{kind});break;}
 case 'milo':if(guardian)p.position=(p.position+31)%32;else status(t,'overstep',p.id);break;
 case 'albert':status(guardian?p:t,guardian?'shortStep':'overstep',p.id);break;
 case 'nicolas':status(t,guardian?'safe':'restricted',p.id,t===p?2:1);break;
 case 'nancy':if(guardian){const allies=s.players.filter(x=>x.faction===p.faction&&x.id!==p.id);firewall(p,allies.length?1:2);if(allies.length)firewall(t===p?allies[0]:t,1);}else status(t,'restricted',p.id);break;
 case 'dylan':if(guardian){p.hand.splice(p.hand.indexOf(c.cardId),1);p.draw=shuffled([...p.draw,c.cardId],random);draw(p,random);}else status(p,'filter',p.id);break;
 case 'alice':if(guardian)s.privateReports[p.id]={type:'DEFENSE_SCAN',target:t.id,hasDefense:t.hand.some(id=>CARD_BY_ID[id].type==='DEFENSE')};else {status(p,'predict',p.id,2);p.statuses.predict.kind=c.prediction;p.statuses.predict.target=t.id;}break;
 case 'noah':if(guardian)status(p,'record',p.id,2);else {t.statuses[extend].expires++;t.statuses[extend].extended=true;}break;
 }
 log(s,'SKILL',p.id,{characterId:p.characterId,targetId:t?.id||null});
}
function useItem(s,p,c,random){
 assert(p.items.includes(c.itemId),'ITEM_NOT_OWNED');const tile=TILES[p.position];
 if(c.itemId==='ITM-01'){assert(p.keyCharges===0,'EQUIPMENT_ACTIVE');p.keyCharges=3;}
 else if(c.itemId==='ITM-02'){assert(tile.type==='SECURITY_CHECK','ITEM_WRONG_TILE');p.quarantine=0;move(s,p,1,random);}
 else if(c.itemId==='ITM-03'){const index=nodeIndex(s,p.position),n=s.nodes[index];assert(s.round>=n.lockedUntil&&s.round>=s.dataDisabledUntil,'NODE_LOCKED');captureNode(s,p,n,index,'ITM-03',{allowTakeover:true});tileIncome(p,15);}
 else if(c.itemId==='ITM-04'){assert(tile.type==='ETHICS_COUNCIL'&&s.lastEvent?.tile===tile.number&&s.lastEvent.type===tile.type&&!s.lastEvent.handbookUsed,'ITEM_WRONG_TILE');tileIncome(p,30);p.ethics++;s.lastEvent.handbookUsed=true;}
 else throw Error('INVALID_ITEM');
 p.items.splice(p.items.indexOf(c.itemId),1);log(s,'ITEM',p.id,{itemId:c.itemId});
}
function activateUltimate(s,p,c,random){
 const skin=skins[p.skinId];
 assert(skin&&skin.hero===p.characterId&&p.mastered,'MASTERY_REQUIRED');
 assert(!p.ultimateUsed,'ULTIMATE_USED');
 assert(s.round>=4&&s.phase==='ACTION','ULTIMATE_PHASE');
 const effect=skin[p.faction];
 const t=needsTarget(effect)?opponents(s,p).find(x=>x.id===c.targetId):null;
 assert(!needsTarget(effect)||t,'INVALID_TARGET');
 const origin=p.position,target=t?.position??origin;
 const before=s.players.map(x=>[x.coins,x.firewall,x.position]),core=s.core;
 let count=0;
 if(effect.rewind){
  const last=s.audit.findLast(x=>x.type==='CORE_INTEGRITY_CHANGED'&&x.delta<0);
  assert(last&&s.core<last.before,'NO_REVERSAL');
  changeCoreIntegrity(s,Math.min(10,last.before-s.core,-last.delta),p.id,skin.id);
 }
 if(effect.undo){assert(t.lastShieldGain>0,'NO_REVERSAL');firewall(t,-Math.min(2,t.lastShieldGain))}
 if(effect.core)changeCoreIntegrity(s,effect.core,p.id,skin.id);
 if(effect.shield)firewall(p,effect.shield);
 if(effect.team)for(const x of s.players)if(x.faction===p.faction)firewall(x,1);
 if(effect.pierce)firewall(t,-effect.pierce);
 if(effect.coins)coins(p,effect.coins);
 if(effect.steal){
  const n=Math.min(t.coins,effect.steal,RULES.coinCap-p.coins);
  coins(t,-n);coins(p,n);
 }
 if(effect.stealth)status(p,'stealth',p.id,2);
 if(effect.swap)[p.position,t.position]=[t.position,p.position];
 if(effect.cycle){
  count=Math.min(effect.cycle,p.hand.length,p.draw.length+p.discard.length);
  const old=p.hand.splice(0,count);
  for(let i=0;i<count;i++)draw(p,random);
  p.discard.push(...old);
 }
 const delta=s.players.map((x,i)=>({id:x.id,coins:x.coins-before[i][0],shield:x.firewall-before[i][1],move:x.position-before[i][2]})).filter(d=>d.coins||d.shield||d.move);
 assert(delta.length||count||effect.stealth||s.core!==core,'NO_ULTIMATE_EFFECT');
 p.ultimateUsed=true;
 log(s,'SKIN_ULTIMATE',p.id,{skinId:skin.id,origin,target,targetId:t?.id,delta,core:s.core-core,count});
}
export function applyCommand(state,actorId,c,{random=Math.random}={}){
 assert(state.status==='PLAYING','MATCH_FINISHED');assert(c&&typeof c.type==='string','INVALID_COMMAND');
 assert(active(state).id===actorId,'NOT_YOUR_TURN');
 const s=structuredClone(state),p=active(s);
 if(c.type==='ultimate')activateUltimate(s,p,c,random);
 else if(c.type==='roll'){
  assert(s.phase==='ROLL','INVALID_PHASE');s.dice=[die(random)];if(p.quantum){s.dice.push(die(random));p.quantum--;}
  const steps=Math.max(1,s.dice.reduce((a,b)=>a+b,0)+Number(Boolean(p.statuses.overstep))-Number(Boolean(p.statuses.shortStep)));
  delete p.statuses.overstep;delete p.statuses.shortStep;s.phase='ACTION';s.rolled=true;
  if(p.quarantine){p.quarantine--;s.lastEvent={type:'QUARANTINE'};}else move(s,p,steps,random);
  log(s,'ROLL',p.id,{dice:s.dice,steps:s.lastEvent?.type==='QUARANTINE'?0:steps,position:p.position});
 }else if(c.type==='skill'){skill(s,p,c,random);}
 else {
  assert(s.phase==='ACTION','INVALID_PHASE');
   if(c.type==='card')card(s,p,c,random);
   else if(c.type==='buy'){const item=ITEMS.find(i=>i.id===c.itemId);assert(item,'INVALID_ITEM');const unavailableReason=marketUnavailableReason(s,p,item);assert(!unavailableReason,unavailableReason);coins(p,-item.cost);p.items.push(item.id);s.marketUsed=true;log(s,'BUY',p.id,{itemId:item.id,cost:item.cost});}
  else if(c.type==='item')useItem(s,p,c,random);
  else if(c.type==='patch'){assert(!s.patchUsed,'PATCH_COOLDOWN');changeCoreIntegrity(s,p.faction==='Guardian'?5:-5,p.id,p.faction==='Guardian'?'PATCH_REPAIR':'PATCH_SABOTAGE');s.patchUsed=true;log(s,'PATCH',p.id,{core:s.core});}
  else if(c.type==='discard'){assert(p.hand.includes(c.cardId),'CARD_NOT_IN_HAND');p.hand.splice(p.hand.indexOf(c.cardId),1);p.discard.push(c.cardId);log(s,'DISCARD',p.id,{cardId:c.cardId});}
  else if(c.type==='end'){
   assert(p.hand.length+Number(Boolean(p.draw.length||p.discard.length))<=RULES.handLimit,'DISCARD_REQUIRED');
   coins(p,RULES.endCoins);draw(p,random);p.turns++;
   for(const [key,value] of Object.entries(p.statuses))if(value.expires<=p.turns)delete p.statuses[key];
   for(const x of s.players)if(x.statuses.predict?.target===p.id)delete x.statuses.predict;
   log(s,'END_TURN',p.id);checkVictory(s,{final:s.turn===s.players.length-1&&s.round>=RULES.rounds});
   if(s.status==='PLAYING'){s.turn=(s.turn+1)%s.players.length;if(s.turn===0)s.round++;s.phase='ROLL';s.rolled=false;s.patchUsed=false;s.marketUsed=false;s.dice=[];s.lastEvent=null;}
  }else throw Error('INVALID_COMMAND');
 }
 if(s.status==='PLAYING')checkVictory(s);return s;
}
export function matchView(s,viewerId){
 assert(s.players.some(p=>p.id===viewerId),'NOT_A_MEMBER');
 const view=structuredClone(s);view.privateReports=s.privateReports[viewerId]||null;
 view.players=view.players.map(p=>{const own=p.id===viewerId;return {...p,hand:own?p.hand:undefined,handCount:p.hand.length,draw:undefined,drawCount:p.draw.length,discard:p.discard,items:own?p.items:undefined,itemCount:p.items.length};});
 // Untriggered traps and guesses are private to their owner.
 view.traps=Object.fromEntries(Object.entries(view.traps).filter(([,t])=>t.owner===viewerId));
 for(const p of view.players)if(p.id!==viewerId&&p.statuses.predict)delete p.statuses.predict.kind;
 return view;
}
export function botCommand(s,id){
 const p=active(s);assert(s.status==='PLAYING','MATCH_FINISHED');assert(p.id===id,'NOT_YOUR_TURN');assert(p.isBot,'NOT_A_BOT_TURN');assert(['ROLL','ACTION'].includes(s.phase),'INVALID_PHASE');if(s.phase==='ROLL')return {type:'roll'};
 if(p.hand.length>=RULES.handLimit)return {type:'discard',cardId:p.hand[0]};
 const enemy=opponents(s,p)[0];
 for(const cardId of p.hand){const card=CARD_BY_ID[cardId];if(cardCost(p,card)>p.coins||!['Neutral',p.faction].includes(card.faction))continue;if(['CRD-02','CRD-06','CRD-09','CRD-10','CRD-11','CRD-12'].includes(cardId))continue;if(cardId==='CRD-01'&&p.firewall>=4)continue;if(cardId==='CRD-04'&&s.core>=93)continue;return {type:'card',cardId,...(cardId==='CRD-03'?{targetId:enemy.id}:{})};}
 if(!s.patchUsed&&(p.faction==='Rogue'||s.core<100))return {type:'patch'};
 return {type:'end'};
}
export function runBotTurn(state,{random=Math.random,maxCommands=512}={}){
 assert(state.status==='PLAYING','MATCH_FINISHED');
 assert(Number.isInteger(maxCommands)&&maxCommands>0,'INVALID_BOT_COMMAND_LIMIT');
 assert(active(state).isBot,'NOT_A_BOT_TURN');
 let next=state,commands=0;
 while(next.status==='PLAYING'&&active(next).isBot){
  assert(commands<maxCommands,'BOT_COMMAND_LIMIT');
  const actorId=active(next).id;
  next=applyCommand(next,actorId,botCommand(next,actorId),{random});
  commands++;
 }
 return next;
}
