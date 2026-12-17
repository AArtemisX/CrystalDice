import {html,React} from '../../map-3d/runtime.js';
import {Html} from '@react-three/drei';
import {useFrame} from '@react-three/fiber';
import {COURIER} from '../config/lobby-stations.js';

export function Courier({controller,reducedMotion,onPick}){
 const badge=React.useRef(),root=React.useRef(),body=React.useRef(),wings=React.useRef([]);
 useFrame(({clock})=>{
  const p=controller.current.player,dx=p.x-COURIER.x,dz=p.z-COURIER.z;
  root.current.visible=Math.hypot(dx,dz)<14&&Math.abs(p.y||0)<1;
  if(badge.current)badge.current.hidden=!root.current.visible;
  if(!root.current.visible)return;
  const t=reducedMotion?0:clock.elapsedTime;
  body.current.position.y=1.27+Math.sin(2.6*t)*.12;
  body.current.rotation.y=Math.atan2(dx,dz)*.64;
  wings.current.forEach((w,i)=>w.rotation.z=(i?1:-1)*(.42+.35*Math.sin(t*7)));
 });
 const talk=e=>{e.stopPropagation();if(!(e.delta>6))onPick(COURIER);};
 return html`<group ref=${root} position=${[COURIER.x,0,COURIER.z]}>
  <mesh rotation-x=${-Math.PI/2} position-y=${.055}>
   <ringGeometry args=${[.56,.65,36]}/><meshBasicMaterial color="#ffb447" toneMapped=${false}/>
  </mesh>
  <group ref=${body} onClick=${talk}>
   <mesh scale=${[.57,.54,.49]}><sphereGeometry args=${[1,24,16]}/><meshStandardMaterial color="#fff4cc"/></mesh>
   <mesh scale=${[.46,.34,.19]} position=${[0,.02,.34]}><sphereGeometry args=${[1,24,16]}/><meshBasicMaterial color="#143c51"/></mesh>
   ${[-1,1].map((side,i)=>html`<group key=${i}>
    <mesh position=${[side*.16,.055,.518]} scale=${[.054,.109,.035]}><sphereGeometry args=${[1,12,10]}/><meshBasicMaterial color="#73ffe6" toneMapped=${false}/></mesh>
    <group ref=${node=>{wings.current[i]=node}} position=${[side*.46,.01,0]}>
     <mesh position-x=${side*.21} scale=${[.34,.15,.19]}><sphereGeometry args=${[1,16,10]}/><meshStandardMaterial color="#41cfbe"/></mesh>
    </group>
   </group>`)}
   <mesh position-y=${.62}><cylinderGeometry args=${[.025,.03,.22]}/><meshBasicMaterial color="#365365"/></mesh>
   <mesh position-y=${.78}><octahedronGeometry args=${[.17]}/><meshBasicMaterial color="#ffc64a" toneMapped=${false}/></mesh>
   <mesh position-y=${-.41} rotation-x=${Math.PI/2}><torusGeometry args=${[.31,.08,8,24]}/><meshStandardMaterial color="#ffa537"/></mesh>
  </group>
  <${Html} center position=${[0,2.52,0]} zIndexRange=${[4,2]}>
   <button ref=${badge} className="cp-lumi" onClick=${talk} aria-haspopup="dialog">✦ ช่วยลูมิ</button>
  </${Html}>
 </group>`;
}
