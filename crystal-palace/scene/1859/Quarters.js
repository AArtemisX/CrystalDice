import * as T from "three";
import { PORTALS } from "../../config/portals.js";
import { QUARTERS, fixtures, towerFor } from "../../config/quarters.js";
import { createShapes, createBatcher, tree, lamp, bunting, obstacleMesh, contactShadows } from "./kit.js";

const ivory="#fff1cd", white="#fffaf1", timber="#77434a", brass="#ffb542", ink="#263952";
const sides=[-1,1], half=Math.PI/2;
const sweets=["#f58088","#ffa648","#78c9b0","#9870c7","#f8d56b"];

function sign(q) {
  const canvas=document.createElement("canvas");
  canvas.width=768; canvas.height=160;
  const c=canvas.getContext("2d");
  c.fillStyle=q.color;
  c.fillRect(0,0,768,160);
  c.strokeStyle="#ffd58a";
  c.lineWidth=5;
  c.strokeRect(8,8,752,144);
  c.fillStyle="#fff9e9";
  c.font='bold 84px "Noto Sans Thai", Tahoma, sans-serif';
  c.textAlign="center";
  c.fillText(q.title,384,110,690);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const name=new T.Mesh(new T.PlaneGeometry(3.8,.79),new T.MeshBasicMaterial({map}));
  name.position.set(0,3.28,2.18);
  return name;
}

function storefront(kit,q) {
  const {at,ball,glow}=kit.frame(0,0,0);
  const box=(...args)=>at("block",...args);
  const {color,tile,theme}=q;
  const glass=theme==="garden"||theme==="water";
  const tower=towerFor(q);
  box(glass?"#b3e4db":ivory,0,1.82,-1.35,10,3.64,5.1);
  box(timber,0,.17,-1.35,10.1,.34,5.2);
  box(color,0,3.42,-1.35,10.2,.27,5.3);
  // Both pitches overlap slightly under a rounded ridge. Alternating tiles are instanced.
  for(const s of sides){
    for(let i=0;i<6;i++){
      for(let j=0;j<16;j++){
        const shade=(i*3+j*7)%11;
        box(shade<2?color:shade<5?tile:glass?"#96dace":q.shingle,
          (j-7.5)*.68,5.55-i*.36,-1.35+s*(.24+i*.55),.677,.16,.72,s*.58);
      }
    }
    box(timber,0,3.59,-1.35+s*3.18,11,.2,.24);
    box(ivory,0,3.72,-1.35+s*3.18,11,.1,.26);
    box(color,s*4.85,1.86,-1.35,.3,3.4,5.23);
    for(let i=0;i<9;i++) box(ivory,s*4.9,3.7+i*.22,-1.35,.18,.23,5.94-i*.66);
    for(const v of [-2.65,-.05]){
      box(timber,s*5.02,1.84,v,.13,2.04,1.85);
      box("#ffc377",s*5.1,1.84,v,.06,1.82,1.64);
      box(ivory,s*5.15,1.84,v,.08,1.82,.09);
      box(ivory,s*5.15,2.2,v,.08,.09,1.64);
    }
    const x=s*3.28;
    box(timber,x,1.75,1.25,3.14,2.34,.15);
    box("#efa257",x,1.75,1.33,2.92,2.15,.1);
    for(let j=-1;j<=1;j++){
      box("#ffda8d",x+j*.95,1.73,1.4,.84,1.97,.05);
      for(let i=0;i<2;i++){
        const u=x+j*.95+(i-.5)*.37, shade=sweets[((j+1)*2+i)%5];
        if(theme==="library"||theme==="detective"){
          box(shade,u,1.19,1.51,.31,.62+i*.21,.21);
          box(ivory,u,1.05,1.63,.28,.05,.02);
        }else if(theme==="cafe"||theme==="festival"){
          for(let k=0;k<3;k++) at("cyl",k===1?white:shade,u,1+k*.12,1.56,.18,.13,.18);
          ball("#ed5153",u,1.46,1.56,.083);
        }else if(theme==="tailor"){
          ball(ivory,u,1.84,1.53,.13);
          at("cone",shade,u,1.4,1.53,.23,.77,.22);
          at("cyl",brass,u,1.4,1.53,.13,.07,.13);
        }else{
          at("pot",shade,u,1.1,1.54,.17,.37,.17);
          at("petal",theme==="garden"?"#488660":white,u,1.49,1.54,.16,.25,.16);
        }
      }
    }
    for(const j of [-1,1])box(ivory,x+j*.47,1.71,1.71,.075,2.03,.09);
    box(ivory,x,2.16,1.69,2.95,.08,.1);
    box(white,x,.85,1.53,3.23,.13,.57);
    for(let i=-4;i<=4;i++){
      const fabric=i%2?white:tile;
      box(fabric,x+i*.369,2.99,1.88,.37,.12,1.46,.41);
      at("ball",fabric,x+i*.369,2.67,2.54,.186,.215,.085);
    }
    // Lanterns flank the arched door.
    box(timber,s*1.34,2.4,1.49,.09,.09,.56);
    at("cone",ink,s*1.34,2.34,1.74,.22,.23,.22);
    glow("#ffec9b",s*1.34,2.09,1.74,.17);
    at("cyl",brass,s*1.34,1.91,1.74,.1,.08,.1);
  }
  at("cyl",color,0,5.79,-1.35,.18,11,.18,0,0,half);
  for(const [r,c,z] of [[1.16,timber,1.24],[1.05,white,1.32],[.95,color,1.4],[.8,tile,1.47]]){
    at("disc",c,0,1.95,z,r,.1,r,half);
    box(c,0,1,z,2*r,2,.1);
  }
  for(const s of sides){
    box(ink,s*.41,1.79,1.54,.68,1.18,.08);
    box("#ffd481",s*.41,1.79,1.59,.56,1.05,.05);
    box(white,s*.41,1.86,1.63,.56,.07,.04);
    box(color,s*.41,.61,1.54,.68,.78,.08);
    ball(brass,s*.16,1.03,1.64,.08);
  }
  box(ivory,0,3.28,1.74,4.02,.91,.82);
  // Round attic with an inset clock, a jewel, or a greenhouse rosette.
  for(const [r,c,v] of [[1.16,ivory,1.02],[.92,timber,1.24],[.83,brass,1.33],[.73,color,1.42]]){
    at("disc",c,0,4.4,v,r,.26,r,half);
  }
  if(tower){
    at("disc",ivory,0,4.4,1.58,.63,.07,.63,half);
    box(ink,0,4.61,1.64,.07,.46,.07);
    box(ink,.17,4.32,1.64,.4,.07,.07,0,0,-.46);
    ball(brass,0,4.4,1.7,.09);
    // tall: spire to 8.45 m; low (under the side gallery): squat cupola to 6.24 m (config/quarters.js)
    const t=tower==="low"
      ?{body:[4.4,1.6],bands:[4.45,5.15],louvre:[4.82,.5],cone:[5.6,.9,1.2],ball:[6.1,.14]}
      :{body:[4.95,2.45],bands:[5.03,6.13],louvre:[5.58,.64],cone:[7.17,2.13,1.25],ball:[8.28,.17]};
    at("cyl",ivory,-3.72,t.body[0],-1.35,.93,t.body[1],.93);
    for(const y of t.bands)at("cyl",color,-3.72,y,-1.35,1.03,.17,1.03);
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4;
      box(ink,-3.72+Math.sin(a)*.92,t.louvre[0],-1.35+Math.cos(a)*.92,.38,t.louvre[1],.07,0,a);
    }
    at("cone",tile,-3.72,t.cone[0],-1.35,t.cone[2],t.cone[1],t.cone[2]);
    ball(brass,-3.72,t.ball[0],-1.35,t.ball[1]);
  }else if(glass){
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      at("ball",ivory,.37*Math.sin(a),4.4+.37*Math.cos(a),1.61,.13,.24,.08,0,0,-a);
    }
    ball(brass,0,4.4,1.65,.23);
    at("ball",tile,0,5.31,-1.35,2.08,1.84,2.08);
    at("cone",brass,0,7.25,-1.35,.28,.55,.28);
  }else{
    if(theme==="cafe"){
      at("ring",ivory,.31,4.45,1.68,.19,.18,.88);
      at("pot",white,0,4.41,1.72,.34,.38,.14);
      box(brass,0,4.16,1.72,.88,.07,.12);
    }else if(theme==="festival"){
      for(let j=0;j<5;j++){
        const a=j*Math.PI*.4;
        at("tri",brass,.29*Math.sin(a),4.4+.29*Math.cos(a),1.7,.26,.59,.12,0,0,-a);
      }
    }else{
      box(ivory,0,4.4,1.62,.7,.7,.1,0,0,.785);
      box(brass,0,4.4,1.71,.45,.45,.1,0,0,.785);
    }
    box(timber,3.58,5.42,-2,.77,2.31,.85);
    box(ivory,3.58,6.55,-2,.92,.25,1);
  }
}

function courtyard(kit,q,parts){
  const {add,frame}=kit;
  const {at,ball}=frame(0,0,0);
  const box=(...args)=>at("block",...args);
  const {color,tile,theme}=q;
  // Keep the inlay below the character's click marker (y = 5 cm).
  const paving=(c,x,y,z,w,h,d,...angles)=>{
    box(c,x,y*.32,z,w,h*.32,d,...angles);
  };
  paving("#cc9a76",0,.016,.2,28,.03,11.6);
  paving("#ffe1b6",0,.034,.2,27.65,.01,11.25);
  for(const s of sides){
    paving(color,0,.045,.2+s*5.4,27.3,.01,.1);
    paving(color,s*13.6,.045,.2,.1,.01,10.88);
    for(let j=-2;j<=2;j++)paving("#efc49c",s*6.6,.046,.2+j*1.84,12.8,.01,.048);
    for(let j=1;j<=7;j++)paving("#efc49c",s*j*1.85,.046,.2,.048,.01,10.5);
  }
  for(const [r,c,y] of [[2.23,color,.06],[2.1,ivory,.073],[1.89,tile,.086],[1.57,ivory,.099]]){
    at("disc",c,0,y*.32,3.48,r,.004,r);
  }
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4;
    paving(j%2?brass:color,.89*Math.sin(a),.11,3.48+.89*Math.cos(a),.32,.008,.84,0,a);
  }
  at("disc",brass,0,.039,3.48,.47,.004,.47);
  for(const {kind,u:x,v:z,w} of parts){
    if(kind==="lamp") lamp(add,x,z,3.45);
    if(kind==="tree"){
      at("cyl",ivory,x,.24,z,w/2,.42,w/2);
      at("cyl","#75a652",x,.47,z,w/2,.12,w/2);
      tree(add,{x,z,h:x>0?4.7:5.2,kind:z< -3?"pine":theme==="festival"?"autumn":"round",tone:1});
    }
    if(kind==="bench"){
      for(const s of sides)box(ink,x+s*.9,.34,z,.14,.55,.62);
      box(timber,x,.61,z,2.5,.16,.78);
      for(const y of [.87,1.14])box(color,x,y,z-.35,2.45,.22,.11);
    }
    if(kind==="flowers"){
      box(color,x,.34,z,w,.54,.69);
      box(ivory,x,.61,z,w+.08,.11,.78);
      for(let j=-5;j<=5;j++){
        const u=x+j*.25;
        at("leaf",j%2?"#609558":"#80af64",u,.79,z+.28,.25,.21,.26);
        for(let i=0;i<3;i++)ball(sweets[(j+5+i)%5],u+.1*i-.1,.88+.12*Math.cos(i+j),z+.47,.095);
      }
    }
    if(kind==="island"){
      at("disc",ivory,x,.26,z,1.73,.45,1.73);
      at("disc",color,x,.49,z,1.7,.08,1.7);
      if(theme==="water"||theme==="garden"){
        at("disc","#6ddde6",x,.54,z,1.54,.07,1.54);
        at("cyl",ivory,x,1,z,.27,1,.27);
        at("pot",ivory,x,1.53,z,.87,.37,.87);
        at("disc","#6ddde6",x,1.74,z,.79,.07,.79);
        at("petal",tile,x,2.44,z,.47,.91,.47);
        for(let i=0;i<10;i++){
          const a=i*Math.PI/5;
          at("cyl","#95eff4",x+.83*Math.sin(a),1.12,z+.83*Math.cos(a),.047,1.18,.047);
        }
      }else if(theme==="festival"||theme==="cafe"){
        at("cyl",timber,x,1.67,z,.08,2.4,.08);
        at("cone",tile,x,2.88,z,1.76,.86,1.76);
        at("cone",ivory,x,3.08,z,1.14,.61,1.14);
        ball(brass,x,3.4,z,.12);
        for(let j=0;j<10;j++){
          const a=j*Math.PI/5;
          at("ball",j%2?ivory:tile,x+1.54*Math.sin(a),2.46,z+1.54*Math.cos(a),.51,.25,.51);
          at("pot",sweets[j%5],x+1.32*Math.sin(a),.77,z+1.32*Math.cos(a),.27,.49,.27);
        }
      }else if(theme==="market"||theme==="tailor"){
        for(let j=-1;j<=1;j++){
          const y=j===0?1.55:1;
          box(timber,x+j*.89,y,z,.83,2*y-1,.96);
          box(brass,x+j*.89,2*y-.47,z,.89,.12,1);
          at("petal",j===0?"#69e2d5":"#e79aeb",x+j*.89,2*y+.26,z,.42,.71,.42);
        }
      }else{
        for(const s of sides){
          box(timber,x+s*1.11,1.52,z,.15,2,.68);
          box(white,x,1.55+s*.96,z,2.35,.14,.68);
        }
        for(let i=-3;i<=3;i++){
          const h=1.13+.53*Math.cos(i*3);
          box(sweets[(i+3)%5],x+i*.29,.65+h/2,z,.27,h,.55);
          box(brass,x+i*.29,.82,z,.28,.07,.59);
        }
        at("petal",tile,x,3.06,z,.55,.64,.55);
      }
    }
  }
  for(const s of sides)bunting(add,{x:s*5.6,y:3.38,z:4.4},{x:s*12.4,y:3.44,z:-2.9},.42,.54);
}

// Walk-through light arches. Only E or a tap starts a trip.
function arch(kit,x,z,r,h){
  const {at,glow}=kit.frame(x,z,0);
  for(const s of sides){
    at("cyl","#227f8d",s*r,h/2,0,.065,h,.065);
    at("cyl",brass,s*r,.15,0,.15,.3,.15);
    for(let i=1;i<=4;i++)glow("#94fff7",s*r,h*i/5,.06,.048);
  }
  at("arch","#36cfc3",0,h,0,r,r,r);
  for(let i=0;i<=12;i++){
    const a=Math.PI*i/12;
    glow(i%2?"#fff6ba":"#adffff",r*Math.cos(a),h+r*Math.sin(a),.07,.052);
  }
  at("petal",brass,0,h+r,0,.16,.24,.16);
}

export function palaceQuarters(){
  const root=new T.Group(), walls=[], clusters=[];
  const shapes=createShapes();
  shapes.arch=new T.TorusGeometry(1,.055,6,24,Math.PI);
  shapes.block=new T.BoxGeometry();
  const kit=createBatcher(shapes);
  kit.begin();
  for(const p of PORTALS.filter(p=>p.gate)){
    arch(kit,p.x,p.z+(p.id==="road"?-1.15:1.15),1.65,2.4);
    kit.add("ring","#42bcb6",p.x,.028,p.z,1.38,1.38,.22,half);
  }
  root.add(kit.finish());
  for(const q of QUARTERS){
    const parts=fixtures(q);
    for(const part of parts){
      const wall=obstacleMesh(part);
      root.add(wall);
      walls.push(wall);
    }
    const cluster=new T.Group();
    cluster.position.set(q.x,0,q.cz);
    cluster.rotation.y=q.yaw;
    cluster.name=q.id;
    root.add(cluster);
    kit.begin();
    const shingle=new T.Color(q.tile).lerp(new T.Color(q.color),.45);
    storefront(kit,{...q,shingle});
    arch(kit,0,1.86,1.04,1.83);
    const house=kit.finish();
    house.add(sign(q));
    kit.begin();
    courtyard(kit,q,parts);
    const yard=kit.finish();
    const shadows=contactShadows(parts.map(p=>[p.u,p.v,p.w*1.5,p.d*1.5,0]));
    shadows.position.y-=.035;
    cluster.add(house,yard,shadows);
    clusters.push({cluster,yard,shadows,q});
  }
  function updateVisibility(player){
    for(const {cluster,yard,shadows,q} of clusters){
      const distance=Math.hypot(player.x-q.x,player.z-q.cz);
      cluster.visible=distance<94;
      yard.visible=distance<57;
      shadows.visible=distance<36;
    }
  }
  return {root,walls,updateVisibility};
}
