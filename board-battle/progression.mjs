import {skins} from './skins.js';
import {wallet,awardLesson,awardMatch,trade,booth} from './economy.mjs';
import {fields,simulate} from './field.js';
import {recordStep,saveLesson} from './lessons.js';
import {randomInt,randomUUID,createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync,renameSync} from 'node:fs';
import {join} from 'node:path';
import {routes} from './dispatch.mjs';
import {cases,level,pickupLevel} from './cases.mjs';
import {SKILLS} from './catalog.mjs';
import {PREDICTIONS,beginCase,caseAction,caseStars,publicCase} from './palace-case.mjs';
import {BUFF_ROLL_COST,CARD_BUFFS,CARD_BY_CASE,CARD_SHARD_REWARD,WILD_SHARD_REWARD,validBuffs} from './card-missions.mjs';

const check=(ok,reason)=>{if(!ok)throw Error(reason)};
// shards: wild shards (Lumi's errands), spendable on any card · cardShards: per card, from that card's mission
// cardBuffs: the one buff each card holds for this player · skills: character missions cleared
const fresh=()=>({revision:0,shards:0,cardShards:{},cardBuffs:{},skills:[],completed:0,run:null,case:null});
function next(run){
 run.board=run.rescue&&run.phase===0?pickupLevel(run.id):level(run.id,run.phase);
 run.feedback='';
 run.attempts=0;
 run.moves=[];
}
// A saved quiz retains its stage and all permanent rewards on upgrade.
function migrate(s){
 s.cardShards??={};
 s.case??=null;
 s.cardBuffs=validBuffs(s.cardBuffs);
 // The single account-wide add-on skill is retired: its roll is refunded as wild shards.
 if('power' in s){if(s.power)s.shards+=BUFF_ROLL_COST;delete s.power;}
 const r=s.run;
 if(r&&!r.board){
  s.run={id:r.id,phase:r.phase};
  next(s.run);
 }
 return s;
}
function view(saved){
 const state=migrate(structuredClone(saved));
 wallet(state);
 state.case=publicCase(state.case);
 if(!state.run)return state;
 const {board,...run}=state.run;
 const {key,...publicBoard}=board;
 // During exploration the scanner shows each field's role. Later stages
 // require transfer without the scanner. Never accept a client-side score.
 if(run.phase===1&&board.kind==='mask')publicBoard.sensitive=board.cards.map((_,i)=>key.includes(i));
 return {...state,run:{...run,title:cases[run.id].title,board:publicBoard}};
}
function evaluate(board,moves){
 check(Array.isArray(moves)&&moves.length<=9&&moves.every(Number.isInteger),'INVALID_MOVE');
 const {kind,key}=board;
 if(kind==='flight'){
  check(moves.length===board.waves.length&&moves.every((n,i)=>n>=0&&n<board.waves[i].items.length),'INVALID_MOVE');
  const missed=moves.flatMap((v,i)=>v===key[i]?[]:[i+1]);
  return missed.length?'ลองเก็บใหม่ที่จุด '+missed.join(' · '):'';
 }
 if(kind==='balance'){
  check(moves.length===board.groups.length&&moves.every(n=>n>=0&&n<=board.target)
   &&moves.reduce((s,n,i)=>s+n+board.initial[i],0)<=moves.length*board.target,'INVALID_MOVE');
  const gaps=moves.filter((n,i)=>n+board.initial[i]<board.target).length;
  const excess=moves.some((n,i)=>n+board.initial[i]>board.target);
  return gaps?'ยังขาดอีก '+gaps+' กลุ่ม'+(excess?' · คืนส่วนเกินด้วย −':''):'';
 }
 const limit=kind==='mask'?board.cards.length:board.left.length;
 check(new Set(moves).size===moves.length&&moves.every(i=>i>=0&&i<limit),'INVALID_MOVE');
 if(kind==='mask'){
  const leaks=key.filter(i=>!moves.includes(i)).length;
  const lost=moves.filter(i=>!key.includes(i)).length;
  return [leaks?'ยังหลุด '+leaks+' จุด':'',lost?'ปิดเกิน '+lost+' จุด':''].filter(Boolean).join(' · ');
 }
 check(moves.length===limit,'INVALID_MOVE');
 const misses=moves.filter((v,i)=>key[i]!==v).length;
 return misses?'ยังไม่ตรงกัน '+misses+' เส้น · แตะต้นสายแล้วเปลี่ยนปลาย':'';
}
export function progressAction(state,input){
 check(input.revision===state.revision,'STALE_REVISION');
 const s=migrate(structuredClone(state));
 const {type,id,moves}=input;
 const before=wallet(s).balance;
 if(['skin-buy','skin-wear','skin-start','skin-step','skin-quit'].includes(type)){
  const w=s.wardrobe??={owned:{},wear:{},mastered:{}};
  check(typeof id==='string'&&Object.hasOwn(skins,id),'INVALID_SKIN');
  const skin=skins[id];
  if(type==='skin-buy'){
   check(!w.owned[id],'ALREADY_OWNED');
   check(!skin.epic||s.skills.includes(skin.hero),'SKILL_LOCKED');
   check(s.wallet.balance>=skin.price,'LOW_CRYSTAL');
   s.wallet.balance-=skin.price;
   s.wallet.ledger.unshift({amount:-skin.price,label:skin.title+' · '+skin.hero,time:Date.now()});
   s.wallet.ledger.length=Math.min(s.wallet.ledger.length,20);
   w.owned[id]=true;
  }else{
   check(w.owned[id],'SKIN_LOCKED');
   if(type==='skin-wear'){
    if(w.wear[skin.hero]===id)delete w.wear[skin.hero];
    else w.wear[skin.hero]=id;
   }else if(type==='skin-start'){
    check(!w.run&&!w.mastered[id],'RUN_ACTIVE');
    w.run={skin:id,id:skin.field,phase:0,seed:randomInt(3),pair:false};
   }else{
    const r=w.run;
    check(r?.skin===id&&r.phase===input.phase,'INVALID_CASE');
    if(type==='skin-quit')delete w.run;
    else{
     const result=simulate(r.id,r.phase,r.seed,moves);
     check(result.valid,'INVALID_MOVE');
     recordStep(r,r.phase,!result.ok);
     if(result.ok&&++r.phase===5){
      w.mastered[id]={finished:Date.now(),retries:r.retries,count:1};
      delete w.run;
     }
    }
   }
  }
 }else if(type==='buy'||type==='equip')trade(s,input);
 else if(type==='booth-start'||type==='booth-step')booth(s,input);
 else if(type==='field-start'){
  check(typeof id==='string'&&Object.hasOwn(fields,id)&&!s.field,'INVALID_CASE');
  s.field={id,phase:0,seed:randomInt(3),pair:input.pair===true};
 }else if(type==='field-quit'){
  check(s.field?.id===id&&s.field,'INVALID_CASE');
  delete s.field;
 }else if(type==='field-submit'){
  const r=s.field;
  check(r&&r.id===id&&input.phase===r.phase,'INVALID_CASE');
  const result=simulate(id,r.phase,r.seed,moves);
  check(result.valid,'INVALID_MOVE');
  recordStep(r,r.phase,!result.ok);
  if(result.ok&&++r.phase===5){
   awardLesson(s,r.id,'case');
   saveLesson(s,r);
   const card=fields[id].card;
   s.cardShards[card]=(s.cardShards[card]||0)+CARD_SHARD_REWARD;
   s.completed++;
   delete s.field;
  }
 }else if(type==='reroll'){
  const {cardId}=input;
  check(typeof cardId==='string'&&Object.hasOwn(CARD_BUFFS,cardId),'INVALID_CARD');
  const own=s.cardShards[cardId]||0;
  check(own+s.shards>=BUFF_ROLL_COST,'NOT_ENOUGH_SHARDS');
  const fromCard=Math.min(own,BUFF_ROLL_COST); // the card's own shards first, then wild ones
  s.cardShards[cardId]=own-fromCard;
  s.shards-=BUFF_ROLL_COST-fromCard;
  const pool=CARD_BUFFS[cardId].filter(b=>b.id!==s.cardBuffs[cardId]);
  s.cardBuffs[cardId]=pool[randomInt(pool.length)].id;
 }else if(type==='case-begin'){
  check(!s.case,'CASE_ACTIVE');
  s.case=beginCase(id);
  s.caseResult=null;
 }else if(type==='case-quit'){
  s.case=null;
 }else if(typeof type==='string'&&type.startsWith('case-')){
  const c=s.case;
  check(c,'NO_CASE');
  const phase=c.phase, mistakes=c.mistakes;
  const solved=caseAction(c,input);
  if(type!=='case-photo')recordStep(c,phase,c.mistakes>mistakes);
  if(solved){
   awardLesson(s,c.id,'case');
   saveLesson(s,c);
   s.cardShards[c.card]=(s.cardShards[c.card]||0)+CARD_SHARD_REWARD;
   s.completed++;
   s.caseResult={id:c.id,card:c.card,stars:caseStars(c.mistakes),mistakes:c.mistakes,
    seconds:Math.max(1,Math.round((Date.now()-c.startedAt)/1000)),guess:PREDICTIONS[c.prediction]??''};
   s.case=null;
  }
 }else if(type==='rescue'){
  check(!s.run,'RUN_ACTIVE');
  const pool=Object.keys(routes).filter(k=>k!==s.lastRescue);
  s.run={id:pool[randomInt(pool.length)],phase:0,rescue:true};
  next(s.run);
 }else if(type==='begin'){
  check(typeof id==='string'&&Object.hasOwn(cases,id),'INVALID_CASE');
  check(!s.run,'RUN_ACTIVE');
  s.run={id,phase:0};next(s.run);
 }else{
  const r=s.run;
  check(r,'NO_RUN');
  if(type==='cancel')s.run=null;
  else{
   check(type==='play','INVALID_ACTION');
   r.feedback=evaluate(r.board,moves);
   if(!r.rescue)recordStep(r,r.phase,Boolean(r.feedback));
   r.moves=[...moves];
   r.attempts++;
   if(!r.feedback){
    if(r.phase<4){r.phase++;next(r);}
    else{
     awardLesson(s,r.id,r.rescue?'lumi':Object.hasOwn(SKILLS,r.id)?'hero':'card');
     if(!r.rescue)saveLesson(s,r);
     if(r.rescue)s.shards+=WILD_SHARD_REWARD;
     else if(Object.hasOwn(SKILLS,r.id)){
      if(!s.skills.includes(r.id))s.skills.push(r.id);
     }else if(CARD_BY_CASE[r.id]){
      const card=CARD_BY_CASE[r.id];
      s.cardShards[card]=(s.cardShards[card]||0)+CARD_SHARD_REWARD;
     }
     if(r.rescue){
      s.lastRescue=r.id;
      s.rescues=(s.rescues||0)+1;
     }
     s.completed++;
     s.run=null;
    }
   }
  }
 }
 s.wallet.delta=s.wallet.balance-before;
 if(type==='case-answer'&&!s.case&&s.caseResult)s.caseResult.crystal=s.wallet.delta;
 s.revision++;
 return s;
}

// A single Node process owns both rooms and progress. Synchronous read/replace
// ensures a stale double submission cannot spend or award the same shards twice.
export class ProgressStore {
 constructor(directory){this.directory=directory;}
 file(id){return join(this.directory,createHash('sha256').update(id).digest('hex')+'.json');}
 read(id){
  let raw;
  try{raw=JSON.parse(readFileSync(this.file(id),'utf8'));}
  catch(e){if(e.code==='ENOENT')return fresh();throw e;}
  const legacyRound=raw.run&&!raw.run.board;
  const state=migrate(raw); // rooms read buffs from here
  if(legacyRound)this.write(id,state); // a regenerated board is kept, not re-rolled on every read
  return state;
 }
 settle(id,matchId,won){
  const state=this.read(id);
  const amount=awardMatch(state,matchId,won);
  if(amount){state.wallet.delta=amount;state.revision++;this.write(id,state);}
  return amount;
 }
 get(id){return view(this.read(id));}
 act(id,input){
  const state=progressAction(this.read(id),input);
  return this.save(id,state);
 }
 save(id,state){this.write(id,state);return view(state);}
 write(id,state){
  mkdirSync(this.directory,{recursive:true,mode:0o700});
  const file=this.file(id),tmp=file+'.'+randomUUID()+'.tmp';
  writeFileSync(tmp,JSON.stringify(state),{mode:0o600});
  renameSync(tmp,file);
 }
}
