import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { obstacles } from './interior-routes.mjs';
import { installFurnitureShimmer } from './interior-hover.js';
const V=(...p)=>new THREE.Vector3(...p),clamp=THREE.MathUtils.clamp;
const interactiveHotspots=new Set(['computer','camera','largeCamera','alcohol','resume','saddle','rack','sculpture','records','atmosphere','frog','lantern','star','coinBank','birthdayCard']);
export const viewpoints={
 overview:{label:'整体',position:[0,4.4,17.2],target:[0,2.2,0],fov:38,minHorizontalFov:46,mode:'orbit'},
 center:{label:'中央',position:[.35,1.72,1.35],target:[4.22,1.05,-.42],fov:72,mode:'look'},
 desk:{label:'工作桌',position:[-.25,2.12,-.65],target:[-.25,1.72,-4.02],fov:48,minHorizontalFov:68,mode:'look'}
};
export class InteriorNavigation{
 constructor({scene,renderer,room,pets,onSelect,onPet}){
  Object.assign(this,{scene,renderer,room,pets,onSelect,onPet});this.canvas=renderer.domElement;this.camera=new THREE.PerspectiveCamera(68,1,.06,100);this.mode='look';this.current='center';this.keys=new Set();this.yaw=0;this.pitch=0;this.shell=[];this.meshes=[];this.targetObjects={};this.lastProject=-1;this.selected=null;
  room.traverse(o=>{if(!o.isMesh)return;this.meshes.push(o);if(o.userData.interiorShell)this.shell.push(o);o.receiveShadow=true;o.castShadow=!o.userData.interiorShell&&!/felt/.test(o.name);if(o.userData.hotspot)(this.targetObjects[o.userData.hotspot]??=[]).push(o);for(const m of [].concat(o.material)){m.side=THREE.DoubleSide;if(m.transmission){m.transmission=0;m.transparent=true;m.opacity=.24;m.depthWrite=false;}if(m.map)m.map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());}});
  this.hovered=null;this.hoverGroups={};this.hoverPointer=null;this.dragging=false;room.updateMatrixWorld(true);
  for(const o of this.meshes){if(o.userData.hotspot==='records')o.userData.hoverGroup='records';if(o.userData.hotspot==='atmosphere')o.userData.hoverGroup='turntable';}
  for(const id of ['sculpture','camera','rack','computer','deskCamera','resume','saddle','beer','beerTree','records','turntable','coinBank','birthdayCard']){
   const objects=this.meshes.filter(o=>o.userData.hoverGroup===id),bounds=new THREE.Box3();if(!objects.length)continue;
   objects.forEach(o=>bounds.expandByObject(o));const g=new THREE.Group();g.name='Interactive furniture · '+id;bounds.getCenter(g.position);g.position.y=bounds.min.y;room.add(g);g.updateMatrixWorld(true);objects.forEach(o=>g.attach(o));this.hoverGroups[id]=g;
  }
  // Keep the original silhouette hittable during enlargement, so thin parts
  // do not flicker out from beneath a stationary pointer. Proxies never render.
  room.updateMatrixWorld(true);this.hoverProxies={};
  for(const [id,g] of Object.entries(this.hoverGroups))this.hoverProxies[id]=g.children.map(source=>{const proxy=new THREE.Mesh(source.geometry,source.material);proxy.matrixAutoUpdate=false;proxy.matrixWorld.copy(source.matrixWorld);proxy.userData.source=source;return proxy;});
  this.refreshEnvironment();
  this.controls=new OrbitControls(this.camera,this.canvas);Object.assign(this.controls,{enableDamping:true,dampingFactor:.09,enablePan:false,minDistance:7,maxDistance:25,minPolarAngle:.15,maxPolarAngle:1.48,enabled:false});
  this.ray=new THREE.Raycaster();this.pointer=new THREE.Vector2();this.focusBox=new THREE.Box3();this.euler=new THREE.Euler(0,0,0,'YXZ');this.install();this.setView('center',true);
 }
 install(){
  const canvas=this.canvas;let drag=null;
  canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;canvas.focus({preventScroll:true});drag={lastX:e.clientX,lastY:e.clientY,distance:0,id:e.pointerId,started:e.timeStamp};this.dragging=true;this.clearHover();if(this.mode==='look')canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(!drag){if(e.pointerType!=='touch')this.hoverPointer={clientX:e.clientX,clientY:e.clientY};return;}if(e.pointerId!==drag.id)return;const dx=e.clientX-drag.lastX,dy=e.clientY-drag.lastY;drag.distance+=Math.hypot(dx,dy);drag.lastX=e.clientX;drag.lastY=e.clientY;if(this.mode==='look'){this.yaw-=dx*.004;this.pitch=clamp(this.pitch-dy*.004,-1.25,1.25);this.orient();}});
  canvas.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;const click=drag.distance<6,showActions=e.pointerType==='touch'&&e.timeStamp-drag.started>=500;drag=null;this.dragging=false;if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);if(click)this.pick(e,showActions);});canvas.addEventListener('pointercancel',()=>{drag=null;this.dragging=false;this.clearHover();});canvas.addEventListener('pointerleave',()=>this.clearHover());
  canvas.addEventListener('contextmenu',e=>{if(drag&&e.pointerType==='touch')e.preventDefault();});
  canvas.addEventListener('wheel',e=>{if(this.mode!=='look')return;e.preventDefault();this.move(clamp(-e.deltaY*.002,-.5,.5),0);},{passive:false});
  canvas.addEventListener('keydown',e=>{if(e.code==='Home'){e.preventDefault();this.setView('center');return;}if(['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){e.preventDefault();this.keys.add(e.code);}});
  canvas.addEventListener('keyup',e=>this.keys.delete(e.code));canvas.addEventListener('blur',()=>this.keys.clear());document.addEventListener('visibilitychange',()=>this.keys.clear());
  document.querySelectorAll('[data-interior-view]').forEach(b=>b.addEventListener('click',()=>this.setView(b.dataset.interiorView)));
 }
 refreshEnvironment(){const pmrem=new THREE.PMREMGenerator(this.renderer),environment=new RoomEnvironment();this.environment?.dispose();this.environment=pmrem.fromScene(environment,.045);this.scene.environment=this.environment.texture;this.scene.environmentIntensity=.30;environment.dispose();pmrem.dispose();}
 orient(){this.camera.quaternion.setFromEuler(this.euler.set(this.pitch,this.yaw,0));}
 syncAngles(){this.euler.setFromQuaternion(this.camera.quaternion,'YXZ');this.yaw=this.euler.y;this.pitch=this.euler.x;}
 resize(width,height){
  const v=viewpoints[this.current]||{fov:60,minHorizontalFov:56};this.camera.aspect=width/height;
  const horizontal=this.current==='overview'&&this.camera.aspect<.8?42:v.minHorizontalFov;
  const fit=horizontal?THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(horizontal)/2)/this.camera.aspect)):0;
  this.camera.fov=Math.max(v.fov,fit);this.camera.updateProjectionMatrix();
 }
 setView(id,instant=false){
  const v=viewpoints[id];if(!v)return false;this.controls.enableDamping=false;this.controls.update();this.controls.enableDamping=true;this.restoreGlass();this.returnView=null;document.body.classList.remove('in-terrarium');document.getElementById('terrariumControls').hidden=true;this.clearHover(true);this.keys.clear();this.current=id;this.mode=v.mode;Object.assign(this.controls,{minDistance:7,maxDistance:25,minPolarAngle:.15,maxPolarAngle:1.48});this.controls.enabled=this.mode==='orbit';this.controls.target.fromArray(v.target);for(const o of this.shell)o.visible=this.mode!=='orbit';
  // Presets cut between safe locations; we never fly through solid furniture.
  if(!instant&&!matchMedia('(prefers-reduced-motion:reduce)').matches)this.canvas.animate([{opacity:.45},{opacity:1}],{duration:400,easing:'ease-out'});
  this.camera.position.fromArray(v.position);this.camera.lookAt(...v.target);const r=this.canvas.getBoundingClientRect();this.resize(r.width||1,r.height||1);this.syncAngles();if(this.mode==='orbit')this.controls.update();this.lastProject=-1;
  document.querySelectorAll('[data-interior-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.interiorView===id)));
  document.getElementById('interiorHelp').textContent=this.mode==='orbit'?'拖动环绕 · 滚轮靠近 · 选择机位进入室内':'拖动环视 · 滚轮 / W S 推进 · A D 平移';document.getElementById('interiorViewStatus').textContent='当前机位：'+v.label;return true;
 }
 enterTerrarium(frog){
  if(!frog?.root||this.current==='terrarium')return false;
  this.returnView={id:this.current,position:this.camera.position.clone(),quaternion:this.camera.quaternion.clone(),target:this.controls.target.clone(),fov:this.camera.fov};
  this.clearHover(true);this.keys.clear();this.current='terrarium';this.mode='inspect';this.controls.enabled=true;for(const o of this.shell)o.visible=true;
  const target=frog.bounds.getCenter(V());this.controls.target.copy(target);
  this.camera.position.copy(target).add(V(.25,.085,.31));this.camera.lookAt(target);this.syncAngles();this.camera.fov=60;this.camera.updateProjectionMatrix();
  Object.assign(this.controls,{minDistance:.23,maxDistance:.56,minPolarAngle:.45,maxPolarAngle:1.8});
  this.hiddenGlass=this.meshes.filter(o=>o.userData.component==='terrarium'&&[].concat(o.material).some(m=>m.transparent&&m.opacity<.6));this.hiddenGlass.forEach(o=>o.visible=false);
  this.controls.update();document.body.classList.add('in-terrarium');document.getElementById('terrariumControls').hidden=false;document.getElementById('interiorViewStatus').textContent='树蛙盒内部近景';return true;
 }
 restoreGlass(){this.hiddenGlass?.forEach(o=>o.visible=true);this.hiddenGlass=[];}
 leaveTerrarium(){const old=this.returnView;if(!old)return false;this.setView(old.id,true);this.camera.position.copy(old.position);this.camera.quaternion.copy(old.quaternion);this.controls.target.copy(old.target);this.camera.fov=old.fov;this.camera.updateProjectionMatrix();this.syncAngles();if(this.mode==='orbit')this.controls.update();return true;}
 safe(position){
  if(Math.hypot(position.x,position.z)>5.13)return false;const x=position.x,y=-position.z,r=.24;
  for(const o of obstacles){const dx=x-o.x,dy=y-o.y;if(o.radius){if(Math.hypot(dx,dy)<o.radius+r)return false;}else{const a=o.rotation||0,u=Math.cos(a)*dx+Math.sin(a)*dy,v=-Math.sin(a)*dx+Math.cos(a)*dy;if(Math.abs(u)<o.half[0]+r&&Math.abs(v)<o.half[1]+r)return false;}}return true;
 }
 move(forward,side){
  if(this.mode!=='look')return false;const d=V(-Math.sin(this.yaw),0,-Math.cos(this.yaw)).multiplyScalar(forward).addScaledVector(V(Math.cos(this.yaw),0,-Math.sin(this.yaw)),side),steps=Math.max(1,Math.ceil(d.length()/.06));d.divideScalar(steps);let moved=false;
  for(let i=0;i<steps;i++){const p=this.camera.position.clone().add(d);if(this.safe(p)){this.camera.position.copy(p);moved=true;}else for(const axis of ['x','z']){const q=this.camera.position.clone();q[axis]+=d[axis];if(this.safe(q)){this.camera.position.copy(q);moved=true;}}}return moved;
 }
 update(dt,time){
  if(this.mode==='orbit'||this.mode==='inspect')this.controls.update();else{this.move((Number(this.keys.has('KeyW'))-Number(this.keys.has('KeyS')))*dt*1.45,(Number(this.keys.has('KeyD'))-Number(this.keys.has('KeyA')))*dt*1.3);this.yaw+=(Number(this.keys.has('ArrowLeft'))-Number(this.keys.has('ArrowRight')))*dt;this.pitch=clamp(this.pitch+(Number(this.keys.has('ArrowUp'))-Number(this.keys.has('ArrowDown')))*dt,-1.25,1.25);this.orient();}
  this.scene.updateMatrixWorld();this.camera.updateMatrixWorld();if(time-this.lastProject>.09||this.lastProject<0){if(this.hoverPointer&&!this.dragging)this.hover(this.hoverPointer);this.lastProject=time;}
  const instant=matchMedia('(prefers-reduced-motion:reduce)').matches;
  for(const [id,g] of Object.entries(this.hoverGroups)){
   const on=id===this.hovered,goal=on?1.045:1,value=instant?goal:THREE.MathUtils.damp(g.scale.x,goal,12,dt);g.scale.setScalar(Math.abs(value-goal)<.00001?goal:value);
   const u=g.userData.shimmer;if(u){u.uArchiveHover.value=instant?Number(on):THREE.MathUtils.damp(u.uArchiveHover.value,Number(on),10,dt);u.uArchiveStill.value=Number(instant);if(on&&!instant)u.uArchiveTime.value+=dt;else if(!on&&u.uArchiveHover.value<.001)u.uArchiveTime.value=0;}
  }
 }
 visibleMeshes(){return this.meshes.filter(o=>o.visible);}
 hit(e){const r=this.canvas.getBoundingClientRect();this.pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);this.ray.setFromCamera(this.pointer,this.camera);this.ray.far=Infinity;const proxies=(this.hoverProxies[this.hovered]||[]).filter(p=>p.userData.source.visible),hit=this.ray.intersectObjects([...this.visibleMeshes(),...this.pets.map(p=>p.mesh),...proxies],false)[0];if(hit?.object.userData.source)hit.object=hit.object.userData.source;return hit;}
 pick(e,showActions=false){
  if(this.mode==='inspect')return;
  const hit=this.hit(e);if(!hit)return;
  const pet=this.pets.find(p=>p.mesh===hit.object);if(pet){if(showActions)window.UNDES_ANIMALS?.show(pet.id,{pinned:true,x:e.clientX,y:e.clientY});
   else this.onPet(pet.id);
   return;}const id=hit.object.userData.hotspot;if(interactiveHotspots.has(id))this.onSelect(id);
 }
 hover(e){const hit=this.hit(e),id=hit?.object.userData.hoverGroup,pet=this.pets.find(p=>p.mesh===hit?.object),interactive=hit&&(interactiveHotspots.has(hit.object.userData.hotspot)||pet);this.hovered=interactive&&this.hoverGroups[id]?id:null;this.canvas.style.cursor=interactive?'pointer':'grab';const animal=pet?.id||(hit?.object.userData.hotspot==='frog'?'frog':null);if(animal){this.hoverAnimal=animal;window.UNDES_ANIMALS?.show(animal,{x:e.clientX,y:e.clientY});}else if(this.hoverAnimal){window.UNDES_ANIMALS?.leave(this.hoverAnimal);this.hoverAnimal=null;}}
 clearHover(instant=false){this.hovered=null;this.hoverPointer=null;this.canvas.style.cursor='grab';if(this.hoverAnimal)window.UNDES_ANIMALS?.leave(this.hoverAnimal);this.hoverAnimal=null;if(instant)Object.values(this.hoverGroups).forEach(g=>{g.scale.setScalar(1);if(g.userData.shimmer){g.userData.shimmer.uArchiveHover.value=0;g.userData.shimmer.uArchiveTime.value=0;}});}
 installHoverEffects(){installFurnitureShimmer(this.hoverGroups);}
 project(){} // Object selection is ray-based; no projected marker layer.
 select(id){this.selected=id;this.clearHover(true);}
 inspectEnclosure(){
  const eye=V(.85,1.72,.65),hits=[];
  for(let i=0;i<24;i++){const a=i*Math.PI/12;this.ray.set(eye,V(Math.sin(a),0,Math.cos(a)));const hit=this.ray.intersectObjects(this.visibleMeshes(),false)[0];hits.push({angle:i*15,distance:hit?.distance??null,object:hit?.object.name??null});}return hits;
 }
 get state(){return {view:this.current,mode:this.mode,position:this.camera.position.toArray(),direction:this.camera.getWorldDirection(V()).toArray(),fov:this.camera.fov,shellVisible:this.shell.every(o=>o.visible),safe:this.mode==='orbit'||this.mode==='inspect'||this.safe(this.camera.position),hovered:this.hovered,hoverScales:Object.fromEntries(Object.entries(this.hoverGroups).map(([id,g])=>[id,g.scale.x])),shimmer:Object.fromEntries(Object.entries(this.hoverGroups).map(([id,g])=>[id,{strength:g.userData.shimmer?.uArchiveHover.value||0,time:g.userData.shimmer?.uArchiveTime.value||0,meshes:g.children.length}]))};}
}
