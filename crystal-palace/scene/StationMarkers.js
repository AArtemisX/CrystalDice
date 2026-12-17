import { CanvasTexture, SRGBColorSpace, Vector3 } from "three";
import { useFrame } from "@react-three/fiber";
import { html, React } from "../../map-3d/runtime.js";
import { STATIONS } from "../config/lobby-stations.js";

function Station({ item, controller, fontsReady, onPick, reducedMotion, pavilions }) {
  const root = React.useRef(), gem = React.useRef(), sign = React.useRef();
  const projected = React.useMemo(()=>new Vector3(),[]);
  const texture = React.useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width=512;
    canvas.height=128;
    const ctx=canvas.getContext("2d");
    ctx.fillStyle="#fff9e9";
    ctx.beginPath();
    ctx.roundRect(5,5,502,118,59);
    ctx.fill();
    ctx.lineWidth=8;
    ctx.strokeStyle=item.color;
    ctx.stroke();
    ctx.fillStyle=item.color;
    ctx.beginPath();
    ctx.arc(68,64,47,0,Math.PI*2);
    ctx.fill();
    ctx.textAlign="center";
    ctx.textBaseline="middle";
    ctx.font="bold 56px Kanit,sans-serif";
    ctx.fillStyle="#fff";
    ctx.fillText(item.number,68,68);
    ctx.fillStyle="#203e4b";
    ctx.fillText(item.title,303,67,342);
    const map=new CanvasTexture(canvas);
    map.colorSpace=SRGBColorSpace;
    return map;
  },[item,fontsReady]);
  React.useEffect(()=>()=>texture.dispose(),[texture]);
  useFrame(({clock,camera,size})=>{
    const p=controller.current.player;
    const distance=Math.hypot(p.x-item.x,p.z-item.z);
    const yaw=controller.current.world1859?.charMode.cam.yaw || 0;
    const depth=(item.x-p.x)*Math.sin(yaw)+(item.z-p.z)*Math.cos(yaw);
    root.current.visible=distance<14 && Math.abs(p.y||0)<1 && depth<3.5;
    if (!root.current.visible) return;
    sign.current.visible=!controller.current.photoMode && distance>1.35 && distance<11 && depth<2.2;
    // Keep the numbered label within the portrait viewport when the beacon is near an edge.
    if (sign.current.visible) {
      const width=size.width<size.height ? 2.04 : 2.35;
      sign.current.scale.set(width,width/4,1);
      projected.set(item.x,2.36,item.z).applyMatrix4(camera.matrixWorldInverse);
      const span=width*camera.projectionMatrix.elements[0]/Math.max(.01,-projected.z);
      projected.applyMatrix4(camera.projectionMatrix);
      sign.current.visible=Math.abs(projected.x)<1 && projected.z<1;
      const inset=16/size.width;
      sign.current.center.x=Math.max(0,Math.min(1,
        Math.max(1-(1-inset-projected.x)/span,Math.min(.5,(1-inset+projected.x)/span))));
    }
    if(!gem.current)return; // stations with a pavilion (scene/1859/StationBooths.js) have no crystal
    gem.current.visible=distance>1;
    if(!reducedMotion){
      gem.current.rotation.y=clock.elapsedTime*.9;
      gem.current.position.y=1.24+Math.sin(clock.elapsedTime*2+item.number)*.09;
    }
  });
  const pick=event=>{
    if(event.delta>7 || !root.current.visible || !event.object.visible)return;
    event.stopPropagation();
    onPick(item);
  };
  return html`<group ref=${root} position=${[item.x,0,item.z]} onClick=${pick}>
    <mesh rotation-x=${-Math.PI/2} position-y=${item.plaza ? .07 : .05}>
      <ringGeometry args=${[.81,.98,48]}/><meshBasicMaterial color=${item.color} toneMapped=${false}/>
    </mesh>
    <mesh rotation-x=${-Math.PI/2} position-y=${item.plaza ? .076 : .056}>
      <ringGeometry args=${[.72,.79,48]}/><meshBasicMaterial color="#fff7d3" toneMapped=${false}/>
    </mesh>
    ${(!pavilions || item.id==="core") && html`<group ref=${gem} position-y=${1.24}>
      <mesh scale=${[.72,1,.72]}><octahedronGeometry args=${[.63]}/>
        <meshStandardMaterial color=${item.color} emissive=${item.color} emissiveIntensity=${.42} flatShading/>
      </mesh>
      <mesh rotation-x=${1.1}><torusGeometry args=${[.64,.035,8,40]}/><meshBasicMaterial color="#ffcb62" toneMapped=${false}/></mesh>
      ${item.id==="core" && html`<mesh rotation-y=${1} rotation-x=${-.8}><torusGeometry args=${[.72,.028,8,40]}/><meshBasicMaterial color="#66f5ee" toneMapped=${false}/></mesh>`}
    </group>`}
    <sprite ref=${sign} position-y=${2.36} scale=${[2.35,.5875,1]}>
      <spriteMaterial map=${texture} transparent depthWrite=${false} toneMapped=${false}/>
    </sprite>
  </group>`;
}
export function StationMarkers(props) {
  return STATIONS.map(item=>html`<${Station} key=${item.id} item=${item} ...${props}/>`);
}
