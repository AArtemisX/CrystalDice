import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { stationBooths } from "./StationBooths.js";
import { palaceQuarters } from "./Quarters.js";
import { gardenPlazas } from "./GardenPlazas.js";
import { landscape } from "./Landscape.js";

// Small exhibition pavilions behind the two existing entrance crystals.
// Batch repeated details by shape, including the flowers, into one draw per geometry.
export function welcomeCourt() {
  const root = new T.Group(), walls = [], booths = [];
  const common = new Map();
  let batches = common;
  const cream = "#fff1ce", gold = "#ffb444", rose = "#f26e58", mint = "#36c9bb", ink = "#235567";
  const shapes = {
    box: new RoundedBoxGeometry(1,1,1,2,.09),
    ball: new T.SphereGeometry(1,12,8),
    petal: new T.IcosahedronGeometry(1,0),
    pot: new T.CylinderGeometry(1,.72,1,16),
    ring: new T.TorusGeometry(1,.018,6,64),
    disc: new T.CylinderGeometry(1,1,1,64),
  };
  const pose = new T.Object3D();
  function add(shape,color,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    pose.position.set(x,y,z);
    pose.scale.set(w,h,d);
    pose.rotation.set(rx,ry,rz);
    pose.updateMatrix();
    if (!batches.has(shape)) batches.set(shape,[]);
    batches.get(shape).push([pose.matrix.clone(),new T.Color(color)]);
  }
  const box = (...a)=>add("box",...a);
  const ball = (color,x,y,z,r)=>add("ball",color,x,y,z,r,r,r);
  function obstacle(x,z,w,h,d) {
    const mesh = new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({side:T.DoubleSide}));
    mesh.position.set(x,h/2,z);
    mesh.visible=false;
    walls.push(mesh);
    root.add(mesh);
  }
  // Soft contact shadows under the pots and counters even in the shade of the roof.
  const spots=[];
  function planter(x,z) {
    spots.push([x,z,1.8,1.8]);
    obstacle(x,z,.91,1.65,.91);
    add("pot",cream,x,.38,z,.49,.76,.49);
    add("pot",gold,x,.7,z,.53,.12,.53);
    ball("#409477",x,1,z,.56);
    ball("#8bc55b",x,1.52,z,.45);
    for(let i=0;i<18;i++){
      const t=i*2.4, r=.52-i*.007;
      const u=x+r*Math.sin(t), v=z+r*Math.cos(t), y=.92+i*.046;
      for(let j=0;j<5;j++){
        const a=j*2*Math.PI/5;
        add("petal",[rose,"#ff96ba",cream,"#ac8cfa"][i%4],u+.09*Math.cos(a)*Math.cos(t),y+.085*Math.sin(a),v-.09*Math.cos(a)*Math.sin(t),.085,.085,.085);
      }
      ball(gold,u+.04*Math.sin(t),y,v+.04*Math.cos(t),.066);
    }
  }

  // Flush enamel compass at the spawn. The marker and click targets remain above it.
  for(const [r,c,y] of [[3.35,gold,.006],[3.26,cream,.009],[3.06,mint,.012],[2.7,cream,.015],[2.57,"#91e0d7",.018]]){
    add("disc",c,0,y,50,r,.004,r);
  }
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    box(cream,2.88*Math.sin(a),.021,50+2.88*Math.cos(a),.15,.007,.15,0,a+Math.PI/4);
    add("ball",i%2?cream:"#ffce77",1.35*Math.sin(a),.024,50+1.35*Math.cos(a),.16,.005,i%2?.65:1,0,a);
  }
  add("disc",cream,0,.031,50,.83,.005,.83);

  for (const side of [-1,1]) {
    const x=side*5, accent=side<0?mint:rose;
    spots.push([x,43,8,5],[x,46,2.4,2.4]);
    obstacle(x,43,4.8,4,2.25);
    batches = new Map();
    box(cream,x,1.82,43,4.8,3.64,2.2);
    for(const s of [-1,1]){
      const u=x+s*2.41;
      box(accent,u,1.85,43,.09,2.38,1.82);
      box("#ffcb75",u+s*.06,1.85,43,.07,2.12,1.56);
      box(cream,u+s*.11,1.85,43,.08,2.17,.09);
      box(cream,u+s*.11,2.3,43,.08,.09,1.56);
      box(accent,u+s*.11,.75,43,.27,.16,1.82);
    }
    box(accent,x,.49,44.08,4.75,.94,.18);
    box(ink,x,1.83,44.12,4,1.87,.14);
    box("#ffb56d",x,1.85,44.2,3.74,1.62,.1);
    for (let i=-2;i<=2;i++) box(cream,x+i*.77,1.84,44.28,.08,1.72,.1);
    for(const y of [.17,1.02,2.21,3.52]) box(cream,x,y,44.26,4.76,.11,.25);
    for(const s of [-1,1]){
      box(accent,x+s*2.18,1.9,44.14,.25,3.4,.3);
      ball("#fff2ac",x+s*2.16,2.18,44.51,.22);
      add("pot",gold,x+s*2.16,2.4,44.51,.14,.15,.14);
      planter(x+s*2.36,44.92);
    }
    // Tiled hip roof, striped canvas and rounded scallops.
    for(let i=0;i<5;i++){
      box(i%2?"#c35848":"#e8764e",x,3.66+i*.22,43,5.4-i*.58,.31,3.05-i*.43);
    }
    for(let i=-6;i<=6;i++){
      const c=i%2?accent:cream, u=x+i*.39;
      box(c,u,3.07,44.64,.405,.16,1.54,.42);
      add("ball",c,u,2.75,45.32,.204,.23,.095);
    }
    add("ring",gold,x,4,44.48,.68,.68,.68);
    add("disc",ink,x,4,44.47,.66,.12,.66,Math.PI/2);
    // Passport and information emblems face the arriving player.
    if(side<0){
      box(cream,x,4,44.56,.58,.78,.05);
      add("ring",ink,x,4.09,44.6,.17,.17,.63);
      box(ink,x,3.79,44.6,.33,.05,.03);
    } else {
      ball(cream,x,4.29,44.58,.11);
      box(cream,x,3.9,44.58,.18,.49,.05);
      box(cream,x,3.68,44.58,.39,.08,.05);
    }
    for(let i=0;i<10;i++){
      const u=x-1.8+i*.4;
      box("#558b65",u,1.19,44.48,.42,.22,.32);
      for(let j=0;j<3;j++) ball([rose,cream,"#ff91ab"][(i+j)%3],u+j*.12-.12,1.32+.06*Math.sin(i+j),44.56,.095);
    }
    ball(cream,x,4.95,43,.21);
    const group = new T.Group();
    root.add(group);
    booths.push({group,x});
    buildBatch(group,batches);
    batches = common;
    for(const z of [48.2,50.4]) planter(side*4.35,z);
    for(const z of [38,33,28]) planter(side*3.5,z);
  }
  // Brass edging and diamonds lead from the compass to the Arena arch.
  for(const side of [-1,1]){
    for(const [offset,tint,width] of [[1.72,gold,.07],[1.86,mint,.12]])
      box(tint,side*offset,.012,38.3,width,.008,18.8);
    for(let j=0;j<10;j++)
      box(cream,side*1.86,.019,29.4+j*1.9,.24,.005,.24,0,Math.PI/4);
  }
  buildBatch(root,common);
  function buildBatch(parent, parts) {
    for(const [shape,items] of parts){
      const mat=new T.MeshStandardMaterial({roughness:.78});
      const mesh=new T.InstancedMesh(shapes[shape],mat,items.length);
      items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
      parent.add(mesh);
    }
  }
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext("2d"), gradient=ctx.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,"rgba(60,24,35,.63)");
  gradient.addColorStop(1,"rgba(60,24,35,0)");
  ctx.fillStyle=gradient;
  ctx.fillRect(0,0,64,64);
  const shadow=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false
  }),spots.length);
  spots.forEach(([x,z,w,d],i)=>{
    pose.position.set(x,.012,z);
    pose.rotation.set(-Math.PI/2,0,0);
    pose.scale.set(w,d,1);
    pose.updateMatrix();
    shadow.setMatrixAt(i,pose.matrix);
  });
  root.add(shadow);
  // Themed pavilions behind the lobby stations, sharing this court's collision and hiding rules.
  const street = stationBooths();
  root.add(street.root);
  walls.push(...street.walls);
  const gardens = gardenPlazas(); // atrium plazas: AI Lab, Learning Centre, Exhibition Hall, resting garden
  const quarters = palaceQuarters();
  root.add(quarters.root);
  walls.push(...quarters.walls);
  root.add(gardens.root);
  walls.push(...gardens.walls);
  const land = landscape(); // phase 12.2: walks, feature trees, palms, beds and baskets of the built zones
  root.add(land.root);
  walls.push(...land.walls);
  // Remove each pavilion as a whole when it falls between the player and camera.
  // Its collision volume stays active, even while its awning is hidden.
  function updateVisibility(player, yaw) {
    for(const {group,x} of booths){
      const depth=(x-player.x)*Math.sin(yaw)+(43-player.z)*Math.cos(yaw);
      group.visible=depth<.6 || player.y>5;
    }
    street.updateVisibility(player, yaw);
    gardens.updateVisibility(player, yaw);
    quarters.updateVisibility(player);
    land.updateVisibility(player);
  }
  return {root,walls,updateVisibility,setQuality:land.setQuality};
}
