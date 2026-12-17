// The 3D burst for each skin's ultimate, shared by the board (skin-fx.js) and the collection preview.
import * as THREE from 'three';

const TAU=Math.PI*2;
export function burst(s){
 const group=new THREE.Group();
 const texture=new THREE.TextureLoader().load(s.icon);
 texture.colorSpace=THREE.SRGBColorSpace;
 const crest=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false}));
 crest.position.set(0,3.7,0);
 group.add(crest);
 const ink=new THREE.MeshBasicMaterial({color:s.color,toneMapped:false,transparent:true,side:THREE.DoubleSide,depthWrite:false});
 const gold=ink.clone();gold.color.set('#fff0a0');
 function mesh(geo,mat=ink){
  const obj=new THREE.Mesh(geo,mat);group.add(obj);return obj;
 }
 const circles=[1.3,2,2.15].map((r,i)=>{
  const obj=mesh(new THREE.TorusGeometry(r,.045,6,64),i===1?ink:gold);
  obj.rotation.x=Math.PI/2;return obj;
 });
 const rays=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.14),gold,s.epic?96:48);
 rays.frustumCulled=false;group.add(rays);
 const pieces=[];
 const item=(geo,i,x,y,z,angle=0)=>{
  const obj=mesh(geo,i%2?ink:gold);obj.position.set(x,y,z);obj.rotation.z=angle;pieces.push(obj);return obj;
 };
 const n=s.index;
 const radial=(i,total,r,h)=>[r*Math.cos(i*TAU/total),h,r*Math.sin(i*TAU/total)];
 const ring=(i,total,r,h)=>item(new THREE.TorusGeometry(r,.12,6,48),i,0,h,0).rotation.set(Math.PI/2,.35,i*TAU/total);
 if(n===16){
  for(let i=0;i<12;i++)item(new THREE.BoxGeometry(.12,.12,.58),i,...radial(i,12,2.65,1)).rotation.y=Math.PI/2-i*TAU/12;
  ring(0,1,3,1);
  for(const len of [1.5,2.3]){const hand=item(new THREE.BoxGeometry(.12,.11,len).translate(0,0,len/2),0,0,1.1,0);hand.userData.clock=len}
 }else if([13,15].includes(n)){
  for(let i=0;i<9;i++){
   const a=(i-4)*.39;
   const path=new THREE.CatmullRomCurve3([new THREE.Vector3(),new THREE.Vector3(1.6*Math.sin(a),1.5,.8),new THREE.Vector3(3*Math.sin(a),1.5+2.6*Math.cos(a),-.5),new THREE.Vector3(4*Math.sin(a),2+3*Math.cos(a),-1.6)]);
   item(new THREE.TubeGeometry(path,20,.14,6,false),i,0,0,0);
  }
  if(n===15)item(new THREE.SphereGeometry(1.1,20,14),1,0,3,1);
 }else if([3,5].includes(n)){
  for(let i=0;i<12;i++)for(const side of [-1,1]){
   const wing=item(new THREE.SphereGeometry(.3,10,6).translate(.3*side,0,0),i,...radial(i,12,2,1+(i%3)*.65));
   wing.scale.set(1,1.5,.2);wing.userData.wing=side;
  }
 }else if(n===8){
  item(new THREE.SphereGeometry(1,24,12),1,0,3,0).scale.set(2,1,1);
  item(new THREE.BoxGeometry(1.7,.5,.8),0,0,1.65,0);
 }else if(n===7){
  item(new THREE.SphereGeometry(1,16,10),1,0,2,0);
  for(const x of [-.6,.6])item(new THREE.ConeGeometry(.5,1,3),1,x,2.94,0);
  for(const x of [-.38,.38])item(new THREE.SphereGeometry(.13),0,x,2.2,.92);
 }else if(n===9){
  for(let i=0;i<6;i++){
   const pts=[0,1,2,3,4,5].map(j=>new THREE.Vector3(...radial(i+j%2*.38,6,1+j*.25,j)));
   item(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),15,.08,4),i,0,0,0);
  }
 }else if(n===12||n===10){
  ring(1,1,2.3,1);
  for(let i=0;i<16;i++)item(new THREE.BoxGeometry(.46,.35,n===12?.6:2),i,...radial(i,16,n===12?2.4:1.15,1)).rotation.y=Math.PI/2-i*TAU/16;
 }else if(n===0){
  for(let i=0;i<6;i++)ring(i,6,1+i*.42,.4+i*.25);
 }else if(n===6){
  item(new THREE.BoxGeometry(4,.08,3),0,0,1,0);
  for(let i=0;i<5;i++)item(new THREE.OctahedronGeometry(.28),1,i*.7-1.4,1.3,Math.sin(i));
 }else{
  if(n===11){item(new THREE.CylinderGeometry(.9,.72,1.2),1,0,1,0);item(new THREE.CylinderGeometry(1.3,1.3,.12),0,0,1.6,0)}
  if(n===2) item(new THREE.TorusGeometry(1.6,.18,8,36),1,0,2,0);
  if(n===14)item(new THREE.SphereGeometry(1.2),0,0,3,0);
  for(let i=0;i<12;i++){
   const obj=item(n===1?new THREE.IcosahedronGeometry(.47):n===2||n===11?new THREE.BoxGeometry(.62,1,.08):new THREE.SphereGeometry(.36,8,6),i,...radial(i,12,n===4?1.25:2.6,n===4?.6:1.5+i%3*.6),i);
   if(n===4||n===14){obj.scale.x=2;obj.rotation.set(0,-i*TAU/12,.3)}
  }
 }
 return {group,tick(t){
  const pulse=Math.sin(t*Math.PI);
  group.scale.setScalar(Math.max(.01,Math.min(1,pulse*3)));
  group.rotation.y=t*(s.epic?4:2);
  crest.scale.setScalar((s.epic?2.4:2)*Math.min(1,pulse*2));
  crest.material.opacity=Math.max(0,1-THREE.MathUtils.smoothstep(t,.35,.64));
  ink.opacity=.8*Math.min(1,pulse*5);gold.opacity=ink.opacity;
  circles.forEach((o,i)=>o.scale.setScalar(.45+(t*2+i/3)%1*2.2));
  const matrix=new THREE.Matrix4();
  for(let i=0;i<rays.count;i++){
   const f=(t*2+i*.618)%1;
   matrix.makeScale(1,2.5*(1-f),1).setPosition(...radial(i,31,1+f*(s.epic?7:4),Math.sin(f*Math.PI)*(1+i%6)));
   rays.setMatrixAt(i,matrix);
  }
  rays.instanceMatrix.needsUpdate=true;
  for(const [i,o] of pieces.entries()){
   if(o.userData.clock)o.rotation.y=-t*TAU*o.userData.clock;
   if(o.userData.wing)o.rotation.y=o.userData.wing*Math.sin(36*t+i*.06);
   if(n===1)o.position.y=(1-(2*t+i*.27)%1)*7;
   if(n===0)o.position.y=.6+.45*Math.sin(i+t*12);
  }
 },dispose(){for(const obj of group.children)if(obj!==crest)obj.geometry.dispose();texture.dispose();crest.material.dispose();rays.dispose();ink.dispose();gold.dispose()}};
}
