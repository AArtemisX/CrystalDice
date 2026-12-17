// Sample of a skin's ultimate for the collection: the cut-in card, then the same 3D burst the board plays
// (skin-burst.js), looped on a two-tile stand-in board. Nothing here touches match or wallet state.
import {describe,needsTarget} from './skins.js';

const FACTIONS={Guardian:'🛡️ Guardian',Rogue:'⚔️ Rogue'};

export function openSkinDemo(host,skin,heroName,onClose){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const box=document.createElement('div');
 box.className='sk-demo';box.style.setProperty('--accent',skin.color);
 box.setAttribute('role','region');box.setAttribute('aria-label','ตัวอย่างเอฟเฟกต์ '+skin.skill);
 box.innerHTML=`<div class="sk-demo-stage"><canvas aria-hidden="true"></canvas><div class="sk-demo-cut" hidden></div><p class="sk-demo-note" hidden></p></div>
 <div class="sk-demo-bar"><div role="group" aria-label="ผลตามฝ่าย">${Object.entries(FACTIONS).map(([f,label])=>`<button type="button" data-side="${f}">${label}</button>`).join('')}</div>
 <button type="button" data-again>เล่นอีกครั้ง</button><button type="button" data-shut>ปิดตัวอย่าง</button></div>
 <p class="sk-demo-text" aria-live="polite"></p>
 <small>ตัวอย่างบนกระดานจำลอง · ในแมตช์ใช้หลังทอยตั้งแต่รอบ 4 ครั้งเดียวต่อแมตช์</small>`;
 host.append(box);
 const canvas=box.querySelector('canvas'),cut=box.querySelector('.sk-demo-cut'),text=box.querySelector('.sk-demo-text');
 let side='Guardian',scene=null,closed=false,frame=0,start=0,cutTimer=0;
 const duration=skin.epic?4200:3000,cycle=duration+900;

 function showCut(){
  cut.hidden=false;
  cut.innerHTML=`<img src="${skin.thumb}" alt=""><div><small>${heroName} · ${skin.title}</small><b>${skin.skill}</b><span>${describe(skin[side])}</span></div>`;
  cut.classList.remove('is-playing');void cut.offsetWidth;cut.classList.add('is-playing');
  clearTimeout(cutTimer);
  if(!reduced)cutTimer=setTimeout(()=>{cut.hidden=true},1500);
 }
 function pick(next){
  side=next;
  for(const b of box.querySelectorAll('[data-side]'))b.setAttribute('aria-pressed',String(b.dataset.side===side));
  text.textContent=FACTIONS[side]+' · '+describe(skin[side]);
  start=performance.now();showCut();scene?.setSide(side);
  if(reduced)scene?.draw(.5);
 }
 box.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  e.stopPropagation();
  if(b.dataset.side)pick(b.dataset.side);
  else if('again'in b.dataset){start=performance.now();showCut();if(reduced)scene?.draw(.5)}
  else if('shut'in b.dataset)close();
 });

 function loop(now){
  if(closed||!scene)return;
  const t=((now-start)%cycle)/duration;
  scene.draw(t);
  frame=requestAnimationFrame(loop);
 }
 Promise.all([import('three'),import('./skin-burst.js')]).then(([THREE,{burst}])=>{
  if(closed)return;
  scene=stage(THREE,burst,canvas,skin);
  scene.setSide(side);
  if(reduced)scene.draw(.5);else frame=requestAnimationFrame(loop);
 }).catch(()=>{
  const note=box.querySelector('.sk-demo-note');
  note.hidden=false;note.textContent='อุปกรณ์นี้แสดงฉาก 3D ไม่ได้ จึงแสดงเฉพาะการ์ดเปิดสกิล';
 });
 pick(side);

 function close(){
  if(closed)return;
  closed=true;cancelAnimationFrame(frame);clearTimeout(cutTimer);
  scene?.dispose();box.remove();onClose?.();
 }
 return {close};
}

// A stand-in board: caster tile, plus a target tile (rival or Core) when the effect travels.
function stage(THREE,burst,canvas,skin){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(38,1,.1,100);
 camera.position.set(0,7.6,15.5);camera.lookAt(0,2.3,0);
 scene.add(new THREE.HemisphereLight('#ffffff','#7fb38a',2.2));
 const sun=new THREE.DirectionalLight('#fff4dc',1.6);sun.position.set(4,9,6);scene.add(sun);
 const owned=[];
 const add=(geo,color,x,y,z)=>{
  const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,roughness:.7}));
  m.position.set(x,y,z);scene.add(m);owned.push(m);return m;
 };
 add(new THREE.CylinderGeometry(7.2,7.2,.3,48),'#bfe6b4',0,-.2,0);
 const tiles={from:add(new THREE.BoxGeometry(2.4,.4,2.4),skin.color,-3.2,.1,0),to:add(new THREE.BoxGeometry(2.4,.4,2.4),'#8fb9df',3.2,.1,0)};
 const pawn=(color,x)=>[add(new THREE.ConeGeometry(.55,1.3,20),color,x,.95,0),add(new THREE.SphereGeometry(.38,18,12),color,x,1.8,0)];
 const caster=pawn(skin.color,-3.2),rival=pawn('#5b6b8a',3.2);
 const core=add(new THREE.OctahedronGeometry(.75),'#5fe0f0',3.2,1.5,0);
 const effect=burst(skin);scene.add(effect.group);
 let from=new THREE.Vector3(-3.2,0,0),to=from.clone();
 function setSide(side){
  const e=skin[side],travels=needsTarget(e),toCore=!travels&&e.core;
  for(const m of rival)m.visible=travels;
  core.visible=!!toCore;tiles.to.visible=travels||!!toCore;
  const solo=!travels&&!toCore;
  for(const m of [...caster,tiles.from])m.position.x=solo?0:-3.2;
  from=new THREE.Vector3(solo?0:-3.2,0,0);to=solo?from.clone():new THREE.Vector3(3.2,toCore?1:0,0);
 }
 function size(){
  const w=canvas.clientWidth||1,h=canvas.clientHeight||1;
  renderer.setSize(w,h,false);camera.aspect=w/h;
  // keep the 15 m stand-in board in frame on narrow (portrait) stages
  const back=Math.max(1,(1.1/camera.aspect)**.75);
  camera.position.set(0,7.6*back,15.5*back);camera.lookAt(0,2.3,0);camera.updateProjectionMatrix();
 }
 const watch=new ResizeObserver(size);watch.observe(canvas);size();
 function draw(t){
  const g=effect.group;
  g.visible=t>=0&&t<1;
  if(g.visible){
   g.position.copy(from).lerp(to,THREE.MathUtils.smoothstep(t,.42,.8));g.position.y+=.6;
   effect.tick(t);
  }
  core.rotation.y+=.02;
  renderer.render(scene,camera);
 }
 function dispose(){
  watch.disconnect();effect.dispose();
  for(const m of owned){m.geometry.dispose();m.material.dispose()}
  renderer.dispose();renderer.forceContextLoss();
 }
 return {draw,setSide,dispose};
}
