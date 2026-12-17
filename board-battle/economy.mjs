import {randomInt,randomUUID} from 'node:crypto';
import {CARDS,CARD_BY_ID} from './catalog.mjs';
import {QUARTERS} from '../crystal-palace/config/quarters.js';
import {pattern,shelf} from './crystal.js';

function requireThat(ok,message='INVALID_ITEM'){if(!ok)throw Error(message)}
export function wallet(s,now=Date.now()){
 const date=new Date(now+7*3600000).toISOString().slice(0,10);
 const w=s.wallet??={balance:0,owned:{},equipped:{},ledger:[]};
 if(w.day?.date!==date)w.day={date,counts:{}};
 return w;
}
function post(w,amount,label){
 w.balance+=amount;
 w.ledger.unshift({amount,label,time:Date.now()});
 w.ledger.length=Math.min(w.ledger.length,20);
}
function earn(s,key,limit,value,label){
 const w=wallet(s), counts=w.day.counts;
 if((counts[key]||0)>=limit)return 0;
 counts[key]=(counts[key]||0)+1;
 post(w,value,label);
 return value;
}
// Called before saving this completion, so older accounts keep their original first-clear status.
export function awardLesson(s,id,kind){
 if(kind==='lumi')return earn(s,'lumi',3,50,'ช่วยลูมิ');
 const first=!s.lessonResults?.[id]&&!s.skills.includes(id);
 if(first)post(wallet(s),{hero:150,card:100,case:200}[kind],kind==='hero'?'ปลดสกิลตัวละคร':kind==='case'?'ปิดคดีครั้งแรก':'ภารกิจการ์ดครั้งแรก');
 else if(kind!=='hero')earn(s,'repeat-'+id,2,kind==='case'?50:25,'ฝึกซ้ำ');
 earn(s,'daily',1,100,'ภารกิจ 5E ประจำวัน');
}
export function awardMatch(s,matchId,won){
 const w=wallet(s);
 w.matches??=[];
 if(w.matches.includes(matchId))return 0;
 w.matches=[matchId,...w.matches.slice(0,49)];
 return earn(s,'matches',5,won?120:80,won?'ชนะกระดาน':'จบกระดาน');
}
export function trade(s,{type,item,cardId}){
 const w=wallet(s);
 requireThat(typeof item==='string'&&Object.hasOwn(shelf,item));
 const cosmetic=item==='frame'||item==='aura';
 if(type==='equip'){
  requireThat(cosmetic&&w.owned[item]);
  w.equipped[item]=!w.equipped[item];
  return;
 }
 const [name,cost]=shelf[item];
 requireThat(!cosmetic||!w.owned[item],'ALREADY_OWNED');
 requireThat(w.balance>=cost,'LOW_CRYSTAL');
 const cards=[];
 if(item==='card'){
  requireThat(typeof cardId==='string'&&Object.hasOwn(CARD_BY_ID,cardId),'INVALID_CARD');
  cards.push(cardId);
 }else if(item==='box'){
  for(let i=0;i<3;i++)cards.push(CARDS[randomInt(CARDS.length)].id);
 }else if(item==='wild')s.shards++;
 else w.owned[item]=w.equipped[item]=true;
 for(const id of cards)s.cardShards[id]=(s.cardShards[id]||0)+1;
 post(w,-cost,name+(cards.length?' · '+cards.join(' / '):''));
}
export function booth(s,{type,id,token,stage,moves}){
 if(type==='booth-start'){
  requireThat(QUARTERS.some(q=>q.theme===id),'INVALID_BOOTH');
  s.booth={id,seed:randomInt(3),token:randomUUID(),stage:0};
  return;
 }
 const r=s.booth;
 requireThat(r&&r.token===token&&r.stage===stage&&r.id===id&&stage<5,'INVALID_BOOTH');
 const {target}=pattern(stage,r.seed);
 requireThat(Array.isArray(moves)&&moves.length===target.length&&target.every((n,i)=>moves[i]===n),'INVALID_MOVE');
 if(++r.stage===5)r.reward=earn(s,'booth-'+id,1,40,QUARTERS.find(q=>q.theme===id).title);
}
