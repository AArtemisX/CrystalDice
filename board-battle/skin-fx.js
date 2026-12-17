import {html,React} from '../map-3d/runtime.js';
import {useFrame,useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {TILE_POSITIONS} from '../map-3d/board-data.js';
import {skins} from './skins.js';
import {burst} from './skin-burst.js';

export function SkinEffect({event}){
 const {camera,controls}=useThree();
 const effect=React.useMemo(()=>burst(skins[event.skinId]),[event.sequence]);
 const pose=React.useRef();
 const restore=()=>{
  if(!pose.current)return;
  camera.zoom=pose.current.zoom;camera.position.copy(pose.current.pos);camera.updateProjectionMatrix();
  if(controls){controls.target.copy(pose.current.target);controls.enabled=pose.current.enabled;controls.update()}
  pose.current=null;
 };
 React.useLayoutEffect(()=>()=>{restore();effect.dispose()},[effect]);
 useFrame(()=>{
  const t=(performance.now()-event.start)/event.duration;
  const g=effect.group;
  g.visible=t>=0&&t<1;
  if(!g.visible){restore();return}
  if(!pose.current){
   pose.current={zoom:camera.zoom,pos:camera.position.clone(),target:controls?.target.clone()||new THREE.Vector3(),enabled:controls?.enabled};
   if(controls)controls.enabled=false;
  }
  const from=new THREE.Vector3(...TILE_POSITIONS[event.origin]);
  const to=event.targetId?new THREE.Vector3(...TILE_POSITIONS[event.target]):event.core?new THREE.Vector3(0,2,0):from;
  g.position.copy(from).lerp(to,THREE.MathUtils.smoothstep(t,.42,.8));g.position.y+=.6;
  const focus=g.position.clone().sub(pose.current.target).multiplyScalar(.85*Math.sin(t*Math.PI));
  camera.position.copy(pose.current.pos).add(focus);
  if(controls)controls.target.copy(pose.current.target).add(focus);
  camera.zoom=pose.current.zoom*(1+.26*Math.sin(t*Math.PI));camera.updateProjectionMatrix();
  effect.tick(t);
 });
 return html`<primitive object=${effect.group} visible=${false}/>`;
}
