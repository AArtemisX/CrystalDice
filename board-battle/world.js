import {SkinEffect} from './skin-fx.js';
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { html, React } from "../map-3d/runtime.js";
import { TILE_POSITIONS } from "../map-3d/board-data.js";
import { BoardTile } from "../map-3d/BoardTile.js";
import { CharacterToken } from "../map-3d/CharacterToken.js";
import { Dice3D } from "../map-3d/Dice3D.js";
import { AICore } from "../map-3d/AICore.js";
import { CityFoundation } from "../map-3d/CityFoundation.js";
import { SkyDecor } from "../map-3d/SkyDecor.js";
import { TransitDecor } from "../map-3d/TransitDecor.js";
import { NeoDistrict } from "../map-3d/NeoDistrict.js";
import { NatureDecor } from "../map-3d/NatureDecor.js";
import {createRoot} from 'react-dom/client';
import {worldTiles,frameChanges,pawnColor} from './world-state.mjs';
const offsets=[[-.43,0,.38],[.43,0,.38],[-.43,0,-.38],[.43,0,-.38]];
const target=[0,1,0];
const eye=[27,13,-22];
const mobile=matchMedia('(pointer:coarse), (max-width:760px)').matches;
function Fit({onReady}){
 const {camera,size,gl,controls}=useThree();
 React.useLayoutEffect(()=>{
  if(size.height<1||size.width<1)return;
  const w=size.width,h=size.height;
  const portrait=w<h;
  const fit=Math.min(h<560&&!portrait ? .83 : .97,w/h*.73);
  camera.fov=2*Math.atan(Math.tan(17.5*Math.PI/180)/fit)*180/Math.PI;
  camera.zoom=1;
  camera.setViewOffset(w,h,0,h*(portrait ? .085 : h<560 ? .06 : .1),w,h);
  camera.updateProjectionMatrix();
 },[camera,size.width,size.height]);
 React.useEffect(()=>{
  if(!controls)return;
  const reset=()=>{camera.position.set(...eye);controls.target.set(...target);controls.update()};
  gl.domElement.addEventListener('reset-board',reset);
  return ()=>gl.domElement.removeEventListener('reset-board',reset);
 },[controls,gl,camera]);
 React.useEffect(()=>{
  const id=requestAnimationFrame(()=>onReady(gl.domElement));
  return ()=>cancelAnimationFrame(id);
 },[gl]);
 return null;
}
function Scene({match,onSelectTile,onReady,changes}){
  return html`<${React.Fragment}>
    <${Fit} onReady=${onReady}/>
    <color attach="background" args=${["#9fdcf2"]} />
    <fog attach="fog" args=${["#cfeedd", 38, 66]} />
    <ambientLight intensity=${.62} />
    <hemisphereLight args=${["#eef8ff", "#7cc46a", .9]} />
    <directionalLight position=${[-14,9,-10]} intensity=${.38} color="#c9b8ff" />
    <directionalLight position=${[11,19,9]} intensity=${2.25} color="#fff0d6" castShadow shadow-mapSize-width=${1024} shadow-mapSize-height=${1024} shadow-camera-far=${45} shadow-camera-left=${-20} shadow-camera-right=${20} shadow-camera-top=${20} shadow-camera-bottom=${-20} />
    <group position=${[0,-.15,0]}>
      <${CityFoundation} />
      <${TransitDecor} />
      <${NeoDistrict} />
      <${NatureDecor} />
      ${worldTiles(match).map(tile=>html`<${BoardTile} key=${tile.index} tile=${tile} eventType=${tile.type}
       visual=${tile.visual} selected=${match.players[match.turn].position===tile.index} onSelect=${onSelectTile}/>`)}
      <${AICore}/>
      ${(changes.dice.length?changes.dice:[null]).map((roll,i)=>html`<group key=${i} position-x=${changes.dice.length===2?(i? .72:-.72):0}><${Dice3D} rollRequest=${roll}/></group>`)}
      ${match.players.map((p,i)=>html`<${CharacterToken} key=${p.id} tilePositions=${TILE_POSITIONS} tileIndex=${p.position}
        color=${pawnColor(match.players,i)} offset=${offsets[i]} moveRequest=${changes.moves[p.id]}/>`)}
      ${match.fx&&html`<${SkinEffect} key=${match.fx.sequence} event=${match.fx}/>`}
      <${SkyDecor}/>
    </group>
    <${OrbitControls} makeDefault target=${target} minPolarAngle=${.28} maxPolarAngle=${1.12} enablePan=${false} dampingFactor=${.08} minDistance=${16} maxDistance=${53}/>
  </${React.Fragment}>`;
}
class Boundary extends React.Component{
 constructor(props){super(props);this.state={failed:false};}
 static getDerivedStateFromError(){return {failed:true};}
 componentDidCatch(){this.props.fail();}
 render(){return this.state.failed?null:this.props.children;}
}
export function createWorld(host,select,failed,loaded){
 const root=createRoot(host);
 let previous,disposed=false;
 const fail=()=>{if(!disposed)failed();};
 function onReady(canvas){
  if(disposed)return;
  canvas.addEventListener('webglcontextlost',fail,{once:true});
  host.dataset.ready='true';loaded();
 }
 return {
  update(match){
   const changes=frameChanges(previous,match);
   previous=match;
   root.render(html`<${Boundary} fail=${fail}>
    <${Canvas} shadows=${!mobile} dpr=${mobile?1:[1,1.5]} camera=${{position:eye,fov:35,near:.1,far:100}}>
     <${Scene} match=${match} changes=${changes} onSelectTile=${select} onReady=${onReady}/>
    </${Canvas}>
   </${Boundary}>`);
  },
  reset(){host.querySelector("canvas")?.dispatchEvent(new Event("reset-board"))},
  dispose(){disposed=true;root.unmount();document.body.style.cursor='';}
 };
}
