import {useEffect,useRef,useState} from 'react';
import {useFrame} from '@react-three/fiber';
import {Html} from '@react-three/drei';
import {html} from '../../map-3d/runtime.js';
import {CHARACTER_BY_ID} from '../../characters/character-roster.js';
import {PlayerAvatar} from './PlayerAvatar.js';
import {ACTIVE_PALACE} from '../config/palace-variant.js';
import {connectVisitors,useVisitors} from '../data/visitor-feed.js';
import {followVisitor} from '../systems/visitor-motion.mjs';
import {SpriteAvatar,playableCharacters} from './1859/character-mode.js';
import {spriteFor} from './1859/Palace1859Viewer.js';

function Visitor({member,controller,mine,show,reducedMotion}){
  const pose=useRef({player:{...member,y:member.y??0,moving:false},rig:{state:'FOLLOW'}});
  const label=useRef(),sprite=useRef(),mount=useRef();
  const [fallback,setFallback]=useState(ACTIVE_PALACE==='classic');
  const hero=CHARACTER_BY_ID[member.characterId]||CHARACTER_BY_ID.alexander;
  useEffect(()=>{
    if(mine||fallback)return;
    let live=true,avatar;
    async function load(){
      await playableCharacters();
      if(!live)return;
      avatar=new SpriteAvatar(spriteFor(hero.id));
      await avatar.loaded;
      if(!live)return;
      mount.current.add(avatar.group);
      sprite.current=avatar;
    }
    load().catch(()=>{if(live)setFallback(true);});
    return ()=>{live=false;sprite.current=null;avatar?.dispose();};
  },[mine,hero.id,fallback]);
  useFrame(({camera,gl},dt)=>{
    const p=mine?controller.current.player:pose.current.player;
    if(!mine)followVisitor(p,member,dt);
    const y=p.y||0;
    if(sprite.current){
      const avatar=sprite.current;
      avatar.group.position.set(p.x,y,p.z);
      avatar.update(Math.min(.1,dt),camera,gl,{heading:p.heading,speed:p.speed,animation:p.moving&&!reducedMotion?'Walk':'Idle'});
    }
    label.current.position.set(p.x,y+3.05,p.z);
  });
  return html`<group>
    <group ref=${mount}/>
    ${!mine&&fallback&&html`<${PlayerAvatar} controller=${pose} portraitSrc=${hero.artwork.src.replace('assets/','assets/thumbs/')} accent="#9b77d2" reducedMotion=${reducedMotion}/>`}
    <group ref=${label}><${Html} center distanceFactor=${14} zIndexRange=${[3,1]} style=${{pointerEvents:'none'}}>
      <div className=${'cp-visitor-name'+(mine?' is-self':'')} data-character=${hero.id}>${member.name}</div>
      ${show&&member.bubble&&member.bubble.expiresAt>Date.now()?html`<div className="cp-speech">${member.bubble.body}</div>`:null}
    </${Html}></group>
  </group>`;
}

export function SocialVisitors({controller,characterId,reducedMotion}){
  const {members,self}=useVisitors();
  const [show,setShow]=useState(()=>{try{return localStorage.getItem('palace-bubbles')!=='off';}catch{return true;}});
  useEffect(()=>connectVisitors(controller,characterId),[controller,characterId]);
  useEffect(()=>{
    const onBubble=e=>setShow(e.detail);
    window.addEventListener('palace-bubbles',onBubble);
    return ()=>window.removeEventListener('palace-bubbles',onBubble);
  },[]);
  return members.map(m=>html`<${Visitor} key=${m.id+':'+m.characterId} member=${m} controller=${controller} mine=${m.id===self} show=${show} reducedMotion=${reducedMotion}/>`);
}
