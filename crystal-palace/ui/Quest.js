import {api,explain,escape as esc} from '../../board-battle/ui.js';
import {lessonView} from '../../board-battle/lesson-view.js';
import {CARD_BY_CASE,CARD_SHARD_REWARD,WILD_SHARD_REWARD} from '../../board-battle/card-missions.mjs';
import {SKILLS} from '../../board-battle/catalog.mjs';
import {routes} from '../../board-battle/dispatch.mjs';
import {sky} from '../../board-battle/flight.js';
import {mountWorkshop} from '../../board-battle/workshop.js';

let dialog,app,status,state,busy=false,boardMode=false;
function setup(){
 dialog=document.createElement('dialog');
 dialog.id='lumi-quest';
 dialog.setAttribute('aria-label','ภารกิจของลูมิ');
 const host=document.createElement('div');
 dialog.append(host);
 document.body.append(dialog);
 // Isolate the workshop rules from the 3D controls and chat.
 const shadow=host.attachShadow({mode:'open'});
 shadow.innerHTML=`<link rel="stylesheet" href="board-battle/style.css">
 <link rel="stylesheet" href="board-battle/workshop.css">
<link rel="stylesheet" href="board-battle/lesson.css"><link rel="stylesheet" href="board-battle/card-art.css">
 <style>
 :host{display:block;font:16px Kanit,sans-serif;--teal:#157673;--muted:#516e78}
 .panel{margin:0;box-shadow:none;border:none}.intro{text-align:center}
 .intro .sky{margin:12px 0}.intro h1{font-size:clamp(23px,4vw,32px)}
 .intro .actions{justify-content:center;flex-wrap:wrap;margin-top:18px}
 .intro .actions a{padding:12px;color:#146d70;text-decoration:underline}
 .intro .line{text-align:left}.intro strong{display:block;font-size:19px}
 .problem{color:#9c3920;text-align:center;background:#ffeed2}
 .problem:not(:empty){padding:12px}
 </style><div class="problem" role="status"></div><div id="game"></div>`;
 app=shadow.querySelector('#game');
 status=shadow.querySelector('.problem');
 app.onclick=e=>{
  const button=e.target.closest('button');
  if(!button||busy)return;
  const d=button.dataset;
  if('close' in d||'cancel' in d)return dialog.close();
  if(d.lesson)return sync({type:'begin',id:d.lesson});
  if('retry' in d)return sync();
  if('rescue' in d)return sync({type:'rescue'});
 };
 dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
}
function panel(title,body,actions,id,step){
 app.innerHTML=`<section class="panel intro">
 <div class="line"><small>✦ ลูมิ · ช่วยสำเร็จ ${state?.rescues||0} ครั้ง</small><button class="soft" data-close>${boardMode?'กลับกระดาน':'กลับวัง'}</button></div>
 ${sky(id,step)}<h1>${title}</h1><strong>${body}</strong><div class="actions">${actions}</div></section>`;
}
const start='<button class="gold" data-rescue>ออกช่วยลูมิ ▶</button>';
async function sync(input){
 if(busy)return;
 busy=true;app.inert=true;status.textContent='';
 const prev=state?.run;
 const revision=state?.revision;
 try{
  state=await api('progress',input?{...input,revision:state.revision}:undefined);
  if(state.run){
   // Closing the dialog pauses even unsubmitted gestures on this page.
   // Discard that draft if another tab advanced the same account.
   if(!input && revision===state.revision && prev?.id===state.run.id &&
      app.querySelector('.workshop') && JSON.stringify(prev.board)===JSON.stringify(state.run.board))return;
   mountWorkshop(app,state.run,sync);
   app.querySelector('[data-cancel]').textContent=boardMode?'พักภารกิจ':'พักในวัง';
  }else if(input?.type==='play'){
   const crystal=state.wallet?.delta?' · 💎 +'+state.wallet.delta+' Crystal':'';
   const route=prev.rescue?routes[prev.id]:null;
   if(!prev.rescue){
    const earned=SKILLS[prev.id]?'ปลดสกิล '+SKILLS[prev.id].name:'◆ +'+CARD_SHARD_REWARD+' เศษ '+CARD_BY_CASE[prev.id];
    app.innerHTML='<section class="panel"><p>'+esc(earned+crystal)+'</p>'+lessonView(prev.id,state.lessonResults?.[prev.id])+'<button data-close>เสร็จสิ้น</button></section>';
    dialog.scrollTop=0;
    return;
   }
   const reward='◆ +'+WILD_SHARD_REWARD+' เศษกลาง · มีทั้งหมด '+state.shards+' · ใช้สุ่มบัฟการ์ดใบไหนก็ได้';
   panel(route?.done||'ภารกิจสำเร็จ',reward+crystal,boardMode?'<button class="gold" data-close>เตรียมแข่งต่อ ▶</button>':start+'<a href="power-lab.html">การ์ดและภารกิจ ↗</a>',prev.id,5);
  }else{
   panel('ช่วยลูมิส่งของให้ถึงเมือง','สุ่ม 1 จาก 3 เหตุการณ์ · รับ ◆ '+WILD_SHARD_REWARD+' เศษกลางสำหรับสุ่มบัฟการ์ด',start,'privacy',2);
  }
  dialog.scrollTop=0;
 }catch(e){
  if(!input||e.message==='STALE_REVISION'){
   panel('ขอเชื่อมต่ออีกครั้ง',esc(explain(e)),'<button data-retry>โหลดรอบล่าสุด</button>','news',2);
  }else status.textContent=explain(e);
 }finally{busy=false;app.inert=false;}
}
export function openQuest(preparation=null){
 if(!dialog)setup();
 if(dialog.open||busy)return;
 boardMode=Boolean(preparation);
 if(boardMode){
  state=preparation.progress;
  dialog.addEventListener('close',preparation.onClose,{once:true});
 }
 if(!app.querySelector('.workshop'))app.innerHTML='<div class="panel">กำลังตามหาลูมิ…</div>';
 dialog.showModal();
 if(boardMode&&!state.run&&preparation.action?.type==='begin'){
  const id=preparation.action.id;
  status.textContent='';
  app.innerHTML='<section class="panel">'+lessonView(id)+'<div class="line"><button class="soft" data-close>กลับ</button><button data-lesson="'+esc(id)+'">เริ่มภารกิจ ▶</button></div></section>';
  dialog.scrollTop=0;
  return;
 }
 void sync(boardMode&&!state.run?preparation.action:undefined);
}
