import {portalById} from '../config/portals.js';
import {useSyncExternalStore} from 'react';
import {onlineRequest} from '../../scenario-adventure/online-client.js';
import {supabase} from '../../supabase-client.js';
import {ACTIVE_PALACE} from '../config/palace-variant.js';

// Palace channel (plan item 7): "auto" (first public channel with a seat), a public channel number, or a
// classroom channel "class-CODE". Remembered on this device; switching re-joins in place.
export const CHANNEL_KEY='ai-district.palace-channel';
export function readChannel(){try{return localStorage.getItem(CHANNEL_KEY)||'auto';}catch{return 'auto';}}
let rejoin=null;
export function switchChannel(channel){
  try{localStorage.setItem(CHANNEL_KEY,channel);}catch{}
  rejoin?.();
}
export const listChannels=()=>onlineRequest('palace-channels?palace='+encodeURIComponent(ACTIVE_PALACE));

const listeners=new Set();
const initial={members:[],self:null,notice:'กำลังเข้าวัง…'};
let current=initial;
const subscribe=listener=>{listeners.add(listener);return ()=>listeners.delete(listener);};
const read=()=>current;
export const useVisitors=()=>useSyncExternalStore(subscribe,read);
function publish(value){
  current=value;
  for(const listener of listeners) listener();
}

// One transport shared by the WebGL scene, people list and map. Never queue moves.
export function connectVisitors(controller,characterId){
  let active=true,joined=false,lapsed=false,replaced=false,timer,failures=0,running=false;
  let visit=crypto.randomUUID(),self;
  const modern=ACTIVE_PALACE==='1859';
  let pending=null;
  function finishWarp(ok){
    const request=pending;
    pending=null;
    request?.resolve(ok);
  }
  function warp(id){
    if(!active||!modern||!joined||replaced||pending)return Promise.resolve(false);
    return new Promise(resolve=>{
      pending={id,resolve};
      if(!running){clearTimeout(timer);void tick();}
    });
  }
  controller.current.warp=warp;
  function accept(snapshot){
    const members=snapshot.members.map(m=>({...m,
      bubble:m.bubble?{...m.bubble,expiresAt:Date.now()+Math.min(5000,m.bubble.expiresAt-snapshot.now)}:null}));
    publish({members,self,channel:snapshot.channel,label:snapshot.label,notice:(snapshot.label?snapshot.label+' · ':'')+members.length+'/'+snapshot.capacity+' คน'});
  }
  async function tick(){
    running=true;
    const key=visit;
    const live=()=>active&&key===visit;
    const ctrl=controller.current;
    let delay=400;
    try{
      if(!joined){
        if(modern&&!ctrl.world1859?.charMode.active)return;
        const {data:{session}}=await supabase.auth.getSession();
        if(!session?.user)throw Error('AUTH_REQUIRED');
        if(!live())return;
        self=session.user.id;
        let snapshot;
        // After a lapse in the same visit, ask to rejoin where the player stands instead of at the door.
        const at=lapsed?{x:ctrl.player.x,y:ctrl.player.y||0,z:ctrl.player.z,heading:ctrl.player.heading}:undefined;
        try{snapshot=await onlineRequest('palace-join',{palace:ACTIVE_PALACE,characterId,visit:key,channel:readChannel(),at});}
        catch(e){
          // a chosen channel that is full or no longer valid: fall back to the first free public channel
          if(!['PALACE_FULL','INVALID_PALACE_CHANNEL'].includes(e.message)||readChannel()==='auto')throw e;
          try{localStorage.setItem(CHANNEL_KEY,'auto');}catch{}
          snapshot=await onlineRequest('palace-join',{palace:ACTIVE_PALACE,characterId,visit:key,channel:'auto',at});
        }
        if(!live())return;
        const own=snapshot.members.find(m=>m.id===self);
        if(!own)throw Error('PALACE_JOIN_REQUIRED');
        const {x,y=0,z,heading}=own;
        Object.assign(ctrl.player,{x,y,z,heading});
        ctrl.target=null;
        ctrl.world1859?.teleport({x,y,z,heading});
        joined=true;
        lapsed=false;
        accept(snapshot);
      }else{
        const {x,y=0,z,heading}=ctrl.player;
        const request=pending;
        const snapshot=await onlineRequest('palace-move',{x,y,z,heading,visit:key,warp:request?.id});
        if(!live())return;
        if(request){
          const own=snapshot.members.find(m=>m.id===self);
          if(!own)throw Error('PALACE_JOIN_REQUIRED');
          const {x,y,z,heading}=own;
          Object.assign(ctrl.player,{x,y,z,heading,moving:false});
          ctrl.world1859.teleport({x,y,z,heading});
          const goal=portalById(request.id);
          finishWarp(own.x===goal?.x && own.z===goal?.z);
        }
        accept(snapshot);
      }
      failures=0;
      delay=document.hidden?4000:ctrl.player.moving?300:current.members.length>1?500:1100;
    }catch(e){
      if(!live())return;
      finishWarp(false);
      failures++;
      if(e.message==='PALACE_VISIT_REPLACED'){
        replaced=true;
        publish({members:[],self,notice:'เปิดวังในอีกแท็บ · แตะเพื่อกลับมา',resume});
        return;
      }
      if(e.message==='PALACE_JOIN_REQUIRED'&&joined)lapsed=true;
      if(['PALACE_JOIN_REQUIRED','INVALID_PALACE_MOVEMENT','INVALID_PALACE_POSITION'].includes(e.message))joined=false;
      delay=Math.min(5000,500*2**Math.min(4,failures));
      const notice=e.message==='PALACE_FULL'?'วังเต็ม · กำลังรอที่ว่าง':'กำลังเชื่อมต่อใหม่…';
      publish({members:failures>1?[]:current.members,self,notice});
    }finally{
      running=false;
      if(live()&&!replaced)timer=setTimeout(tick,pending?0:delay);
    }
  }
  function pause(){
    if(!active)return;
    finishWarp(false);
    active=false;
    clearTimeout(timer);
    if(!replaced)void onlineRequest('palace-leave',{visit}).catch(()=>{});
    joined=false;
  }
  function resume(){
    if(active&&!replaced)return;
    active=true;
    replaced=false;
    joined=false;
    visit=crypto.randomUUID();
    publish(initial);
    void tick();
  }
  rejoin=()=>{joined=false;if(running||!active||replaced)return;clearTimeout(timer);void tick();}; // an in-flight tick re-joins next
  window.addEventListener('pagehide',pause);
  window.addEventListener('pageshow',resume);
  void tick();
  return ()=>{
    window.removeEventListener('pagehide',pause);
    window.removeEventListener('pageshow',resume);
    if(controller.current.warp===warp)delete controller.current.warp;
    rejoin=null;
    pause();
    publish(initial);
  };
}
