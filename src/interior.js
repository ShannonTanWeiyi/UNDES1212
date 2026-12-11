import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { routes as paths } from './interior-routes.mjs';
import { createPetSkin, solveLeg } from './pet-rig.js';
import { InteriorNavigation } from './interior-navigation.js';
import { InteriorAtmosphere } from './interior-atmosphere.js';
import { InteriorFrog } from './interior-frog.js';
import { InteriorCoinBank } from './interior-coin-bank.js';
import { addBirthdayCard } from './interior-birthday-card.js';

// The complete Blender room and two skinned cats share a live 3D scene.
const $=id=>document.getElementById(id), V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=THREE.MathUtils.clamp, smooth=(a,b,x)=>THREE.MathUtils.smoothstep(x,a,b);
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
let active=false,paused=reduced.matches,ready=false,loading=null,renderer,scene,camera,navigation,frame=0,previous=0,elapsed=0,selected='tabby',viewTime=0;
const pets=[],loader=new GLTFLoader();
let atmosphere,frog,coinBank;
function assetFile(src){return new Promise((resolve,reject)=>{
 if(window.UNDES_INTERIOR_ASSETS?.[src])return resolve(window.UNDES_INTERIOR_ASSETS[src]);
 reject(Error('Missing embedded interior model: '+src));
});}
async function model(src){const encoded=await assetFile(src);const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));const buffer=window.UNDES_INTERIOR_ENCODING==='gzip'?await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():bytes.buffer;return loader.parseAsync(buffer,'');}
function loadScript(src){return new Promise((resolve,reject)=>{const el=document.createElement('script');el.src=src;el.onload=resolve;el.onerror=()=>reject(Error('无法加载室内动物素材'));document.head.append(el);});}

function makeRig(gltf,id){
 const horse=id==='horse', {mesh,bones,index,rest,legs}=createPetSkin(gltf,id);
 const group=new THREE.Group();group.name=id+' actor';group.add(mesh);group.scale.setScalar(horse?.93:(id==='tabby'?1.55:1.62));scene.add(group);
 const curve=new THREE.CatmullRomCurve3(paths[id].map(([x,y])=>V(x,.065,-y)),true,'centripetal');
 const p={id,horse,group,mesh,bones,index,rest,legs,curve,length:curve.getLength(),u:horse?.88:(id==='orange'?.25:0),direction:1,turning:0,mode:id==='orange'?'sit':'stand',auto:true,timer:id==='orange'?3:1,cycle:id==='orange'?0:-1,phase:0,blend:0,sit:id==='orange'?1:0,groom:0,sleep:0,speed:0,gaitSpeed:0,hold:0};
 p.shadow=makeShadow(horse);scene.add(p.shadow);pets.push(p);positionPet(p);pose(p,0);return p;
}
function makeShadow(horse){const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d'),gr=ctx.createRadialGradient(32,32,1,32,32,32);gr.addColorStop(0,'rgba(28,18,11,.35)');gr.addColorStop(.5,'rgba(28,18,11,.19)');gr.addColorStop(1,'rgba(28,18,11,0)');ctx.fillStyle=gr;ctx.fillRect(0,0,64,64);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const m=new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,opacity:.75});const o=new THREE.Mesh(new THREE.PlaneGeometry(horse?1.1:.65,horse?2.25:.95),m);o.rotation.x=-Math.PI/2;return o;}
function positionPet(p,dt=0){const pt=p.curve.getPointAt(p.u),dir=p.curve.getTangentAt(p.u).multiplyScalar(p.direction),target=p.mode==='sit'||p.mode==='groom'?.65:Math.atan2(dir.x,dir.z);p.group.position.copy(pt);if(p.angle===undefined)p.angle=target;const delta=Math.atan2(Math.sin(target-p.angle),Math.cos(target-p.angle));p.angle+=delta*(1-Math.exp(-dt*5));p.group.rotation.y=p.angle;p.shadow.position.set(pt.x,.055,pt.z);p.shadow.rotation.z=-p.group.rotation.y;}
function pose(p,dt){
 const target=p.mode==='lie'||p.mode==='sleep'?1:0,rate=1-Math.exp(-dt*2.2);p.blend=THREE.MathUtils.lerp(p.blend,target,rate);p.sleep=THREE.MathUtils.lerp(p.sleep,p.mode==='sleep'?1:0,rate);
 p.sit=THREE.MathUtils.lerp(p.sit,p.mode==='sit'||p.mode==='groom'?1:0,rate);p.groom=THREE.MathUtils.lerp(p.groom,p.mode==='groom'?1:0,1-Math.exp(-dt*1.7));
 // Sit by lowering the haunches and lifting the chest. IK keeps the supporting
 // forepaw on the floor while one forepaw rises to the face for grooming.
 const body=p.bones[0];body.position.y=p.rest[0].y-p.blend*.125-p.sit*.058+Math.sin(elapsed*1.7+p.phase)*.002*(p.mode==='sleep'?1:.6);body.rotation.x=-p.sit*.74;
 const lick=.5+.5*Math.sin(elapsed*5.5),wipe=smooth(4.3,5.2,elapsed%8)*(1-smooth(6.5,7.5,elapsed%8));
 p.bones[p.index.neck].rotation.x=(p.horse?.018:.055)*Math.sin(elapsed*.65)*(1-p.groom)+p.sleep*.34+p.sit*.22+p.groom*.12;
 p.bones[p.index.head].rotation.x=p.sleep*.38+p.sit*.44+p.groom*(.35+.16*lick-.18*wipe);p.bones[p.index.head].rotation.y=(1-p.sleep)*.045*Math.sin(elapsed*.38)+p.groom*.14;
 p.bones[p.index.tail].rotation.z=Math.sin(elapsed*1.1)*.06*(1-p.sleep)+p.sit*.5;p.bones[p.index.tail].rotation.x=-p.blend*1.15-p.sit*1.1;
 p.bones[p.index.tailTip].rotation.z=Math.sin(elapsed*1.35+.6)*.10*(1-p.sleep)+p.sit*.4;p.bones[p.index.tailTip].rotation.x=-p.blend*.25;
 for(const leg of p.legs){
  const phase=((p.phase+leg.phase)/(Math.PI*2))%1,amount=clamp(p.gaitSpeed/(p.horse?.40:.20),0,1)*(1-p.blend)*(1-p.sit),stride=p.horse?.23:.054;
  const swing=phase<.62?0:(phase-.62)/.38;
  const travel=phase<.62?1-2*phase/.62:-1+2*smooth(0,1,swing);
  const foot=leg.foot.clone();foot.z+=travel*stride*amount+p.blend*(leg.front?.048:.038);foot.y+=Math.sin(Math.PI*swing)*(p.horse?.095:.035)*amount;
  foot.x+=p.blend*(leg.front?0:.012)*leg.side;
  if(!p.horse){
   const seated=V(leg.side*(leg.front?.052:.070),.023,leg.front?.153:-.042);foot.lerp(seated,p.sit);
   if(leg.name==='frontL')foot.lerp(V(.022+wipe*.03,.290+wipe*.038,.190-.025*wipe+.007*lick),p.groom*p.sit);
  }
  solveLeg(p,leg,foot);
  if(leg.name==='frontL'&&p.groom>0)leg.paw.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0),p.groom*.65));
 }
 p.mesh.updateMatrixWorld(true);p.mesh.skeleton.update();
}
function capsule(p,u=p.u){const point=p.curve.getPointAt(u),dir=p.curve.getTangentAt(u),half=p.horse?.82:.24;return {a:point.clone().addScaledVector(dir,-half),b:point.clone().addScaledVector(dir,half),r:p.horse?.25:.19};}
function segmentDistance(a,b,c,d){
 const ab=b.clone().sub(a),cd=d.clone().sub(c);let best=Infinity;
 for(let i=0;i<=8;i++){const v=a.clone().addScaledVector(ab,i/8),t=clamp(v.clone().sub(c).dot(cd)/cd.lengthSq(),0,1);best=Math.min(best,v.distanceTo(c.clone().addScaledVector(cd,t)));}
 return best;
}
function move(p,dt){
 if(p.auto&&(p.timer-=dt)<0){
  if(p.horse){p.mode=p.mode==='walk'?'stand':'walk';p.timer=p.mode==='walk'?22:5;}
  else {const order=p.id==='orange'?['sit','groom','stand','walk','lie','sleep','stand']:['walk','stand','lie','sleep','stand'];p.cycle=((p.cycle??-1)+1)%order.length;p.mode=order[p.cycle];p.timer={walk:16,stand:3,lie:6,sleep:13,sit:5,groom:10}[p.mode];}
  dispatch();
 }
 const oldPosition=p.group.position.clone();p.turning=Math.max(0,p.turning-dt);
 const goal=p.mode==='walk'&&p.blend<.08&&p.sit<.08&&p.turning===0?(p.horse?.40:.20):0;
 p.speed=THREE.MathUtils.damp(p.speed,goal,3,dt);
 const next=(p.u+p.direction*p.speed*dt/p.length+1)%1,c= capsule(p,next);
 let blocked=false;
 for(const other of pets){if(other===p)continue;const o=capsule(other),current=capsule(p),d=segmentDistance(c.a,c.b,o.a,o.b);if(d<c.r+o.r+.07&&d<segmentDistance(current.a,current.b,o.a,o.b)){
  // A resting pet retains its space. A blocked cat turns and takes the route
  // in the other direction, rather than walking in place indefinitely.
  blocked=true;
 }}
 if(blocked){p.hold+=dt;p.speed*=Math.exp(-dt*8);if(p.hold>2&&!p.horse&&p.mode==='walk'){p.direction*=-1;p.turning=1.3;p.speed=0;p.hold=0;}}else{p.u=next;if(p.turning===0)p.hold=0;}
 positionPet(p,dt);const traveled=p.group.position.distanceTo(oldPosition);p.gaitSpeed=traveled/Math.max(dt,.00001);
 if(p.mode==='walk')p.phase+=traveled/(2*(p.horse?.23:.054)*p.group.scale.x/.62)*Math.PI*2;
 pose(p,dt);
}
function resize(){if(!renderer||!camera)return;const r=$('sceneFrame').getBoundingClientRect();if(r.width&&r.height){renderer.setSize(r.width,r.height,false);navigation.resize(r.width,r.height);navigation.project();draw();}}
function focusRegion(){
 const p=pets.find(p=>p.id===selected);if(!p)return null;if(!p.mesh.geometry.boundingBox)p.mesh.geometry.computeBoundingBox();const b=p.mesh.geometry.boundingBox,pts=[];
 for(const x of [b.min.x,b.max.x])for(const y of [0,b.max.y-p.blend*.14+p.sit*.11])for(const z of [b.min.z,b.max.z])pts.push(V(x,y,z).applyMatrix4(p.group.matrixWorld).project(camera));
 if(pts.some(p=>p.z>1||p.z<-1))return null;
 const x=(Math.min(...pts.map(p=>p.x))+1)*50,y=(1-Math.max(...pts.map(p=>p.y)))*50;
 return {x:x-1,y:y-1,w:(Math.max(...pts.map(p=>p.x))+1)*50-x+2,h:(1-Math.min(...pts.map(p=>p.y)))*50-y+2};
}
function draw(){if(renderer&&ready){renderer.render(scene,camera);window.dispatchEvent(new CustomEvent('undes:pet-focus',{detail:focusRegion()}));}}
function tick(now){frame=0;if(!active||document.hidden||!ready)return;const dt=clamp((now-previous)/1000||0,0,.1);previous=now;viewTime+=dt;if(!paused){elapsed+=dt;for(const p of pets)move(p,dt);}frog?.update(dt,paused);atmosphere?.update(elapsed,paused||reduced.matches);coinBank?.update(dt);navigation.update(dt,viewTime);draw();frame=requestAnimationFrame(tick);}
function play(){cancelAnimationFrame(frame);frame=0;previous=performance.now();if(active&&!document.hidden&&ready)frame=requestAnimationFrame(tick);else draw();}
function dispatch(){window.dispatchEvent(new CustomEvent('undes:pets-state',{detail:snapshot()}));}
function snapshot(){return {ready,active,paused,selected,elapsed,camera:navigation?.state,...atmosphere?.state,frog:frog?.state,coinBank:coinBank?.state,pets:pets.map(p=>({id:p.id,mode:p.mode,auto:p.auto,position:p.group.position.toArray(),progress:p.u,blend:p.blend,sit:p.sit,groom:p.groom,bones:p.bones.length,vertices:p.mesh.geometry.attributes.position.count,walking:p.speed>.01}))};}
async function init(){
 $('petsStatus').hidden=false;$('petsStatus').textContent='正在载入完整的三维工作室…';
 try{
  if(!window.UNDES_INTERIOR_ASSETS)await loadScript('interior-assets.js?v='+encodeURIComponent(document.documentElement.dataset.assetVersion||''));
  renderer=new THREE.WebGLRenderer({canvas:$('interiorCanvas'),antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setClearColor(0xf2f2ef);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.AgXToneMapping;renderer.toneMappingExposure=1.23;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();scene.background=new THREE.Color(0xf2f2ef);
  scene.add(new THREE.HemisphereLight(0xf3eee4,0x766452,1.45));const key=new THREE.DirectionalLight(0xffead0,3.4);key.position.set(-5,9,6);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:30});key.shadow.normalBias=.025;key.shadow.bias=-.00015;key.shadow.radius=3;scene.add(key);const fill=new THREE.DirectionalLight(0xe1eaf4,.65);fill.position.set(6,6,1);scene.add(fill);
  const [room,cat,orange]=await Promise.all(['room-live','cat-realtime','orange-realtime'].map(id=>model(id)));scene.add(room.scene);
  coinBank=new InteriorCoinBank(room.scene);coinBank.attach(scene);
  if(window.UNDES_BIRTHDAY_LETTER?.trim())addBirthdayCard(room.scene);
  makeRig(cat,'tabby');makeRig(orange,'orange');
  for(const p of pets){p.mesh.castShadow=true;p.mesh.receiveShadow=true;}
  navigation=new InteriorNavigation({scene,renderer,room:room.scene,pets,onSelect:id=>window.dispatchEvent(new CustomEvent('undes:select-object',{detail:id})),onPet:id=>{selected=id;window.dispatchEvent(new CustomEvent('undes:select-pet',{detail:id}));}});camera=navigation.camera;
  atmosphere=new InteriorAtmosphere(scene,room.scene);atmosphere.setWeather(document.body.dataset.weather||'sunset');
  navigation.installHoverEffects();
  frog=new InteriorFrog(room.scene);frog.update(0,paused);
  await renderer.compileAsync(scene,camera);
  ready=true;$('petsStatus').hidden=true;$('pausePets').disabled=false;$('interiorCanvas').setAttribute('aria-busy','false');new ResizeObserver(resize).observe($('sceneFrame'));resize();dispatch();play();
  window.dispatchEvent(new Event('undes:interior-ready'));
  $('interiorCanvas').addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;play();$('petsStatus').hidden=false;$('petsStatus').textContent='正在恢复三维画面…';window.dispatchEvent(new Event('undes:interior-error'));dispatch();});
  $('interiorCanvas').addEventListener('webglcontextrestored',async()=>{try{renderer.setPixelRatio(1);key.shadow.mapSize.set(1024,1024);navigation.refreshEnvironment();await renderer.compileAsync(scene,camera);ready=true;resize();$('petsStatus').hidden=true;window.dispatchEvent(new Event('undes:interior-ready'));dispatch();play();}catch{window.dispatchEvent(new Event('undes:interior-error'));}});
 }catch(err){$('petsStatus').hidden=true;console.error(err);window.dispatchEvent(new Event('undes:interior-error'));dispatch();}
}
function command(id,action){const p=pets.find(x=>x.id===id);if(!p||!['auto','walk','stand','lie','sleep','sit','groom'].includes(action)||p.horse&&['lie','sleep','sit','groom'].includes(action))return false;
 selected=id;if(action==='auto'){p.auto=true;p.mode=id==='orange'?'sit':'walk';p.timer=id==='orange'?5:18;p.cycle=0;}else{p.auto=false;p.mode=action;}
 // Explicit pose selection works with reduced motion, without starting roaming.
 if(paused){p.blend=p.mode==='lie'||p.mode==='sleep'?1:0;p.sleep=p.mode==='sleep'?1:0;p.sit=p.mode==='sit'||p.mode==='groom'?1:0;p.groom=p.mode==='groom'?1:0;p.speed=0;p.gaitSpeed=0;positionPet(p,1);pose(p,0);draw();}
 dispatch();return true;}
window.UNDES_INTERIOR={setActive(value){active=value;if(!value)navigation?.clearHover(true);if(value&&!loading)loading=init();navigation?.keys.clear();if(value)resize();play();},setPaused(value){paused=value;play();dispatch();},command,select(id){selected=id;draw();dispatch();},setView(id){return navigation?.setView(id);},reset(){navigation?.setView('center');},selectObject(id){navigation?.select(id);},move(forward,side=0){return navigation?.move(forward,side);},get state(){return snapshot();},
 setWeather(id){const ok=atmosphere?.setWeather(id);if(ok)draw();return ok;},setRecord(record){const value=atmosphere?.setRecord(record);draw();return value;},setStarLight(on){const value=atmosphere?.setLights(on);draw();return value;},setLights(on){const value=atmosphere?.setLights(on);draw();return value;},
 depositCoin(){if(!ready||!active)return null;const count=coinBank.deposit(reduced.matches);draw();return count;},
 enterTerrarium(){const ok=navigation?.enterTerrarium(frog);draw();return ok;},leaveTerrarium(){frog?.cancelFeed();const ok=navigation?.leaveTerrarium();draw();return ok;},feedFrog(){const ok=frog?.feed();draw();return ok;},
 // Diagnostics are read-only snapshots; useful when replacing a rig or route.
 inspect(){return {region:focusRegion(),triangles:renderer?.info.render.triangles,enclosure:navigation?.inspectEnclosure(),pets:pets.map(p=>({id:p.id,joints:p.bones.map(b=>({name:b.name,q:b.quaternion.toArray(),position:b.getWorldPosition(V()).toArray()})),bounds:p.mesh.geometry.boundingBox?.clone(),deformedBounds:new THREE.Box3().setFromObject(p.mesh,true),scale:p.group.scale.x}))};}
};
$('pausePets').addEventListener('click',()=>window.UNDES_INTERIOR.setPaused(!paused));
document.addEventListener('visibilitychange',play);reduced.addEventListener('change',e=>{if(e.matches)window.UNDES_INTERIOR.setPaused(true);});
window.addEventListener('undes:pets-state',()=>{const b=$('pausePets');b.setAttribute('aria-pressed',String(paused));b.setAttribute('aria-label',paused?'继续动物活动':'暂停动物活动');b.title=paused?'继续动物活动':'暂停动物活动';b.querySelector('use').setAttribute('href',paused?'#i-play':'#i-pause');});
dispatch();
// Deterministic acceptance harness, available only on the explicit test URL.
if(location.hash==='#motion-test')window.__UNDES_MOTION_TEST={previewObject(id){
 const boxes={shelf:{position:[-.8,2.1,.5],target:[-3.22,1.8,-2.65],fov:50},lp:{position:[-2.1,2.65,2.9],target:[-4.02,1.16,-.48],fov:32},terrarium:{position:[-1.56,1.24,-1.38],target:[-2.81,.85,-2.94],fov:32},purpleCap:{position:[3.18,2.94,-.75],target:[2.92,2.65,-2.8],fov:28},stove:{position:[1.6,2.4,2.8],target:[4.22,1.05,-.42],fov:42},lantern:{position:[1.3,3.6,2.5],target:[0,4.4,-.5],fov:35}};
 const v=boxes[id];if(!v)return false;navigation.setView('center',true);camera.position.fromArray(v.position);camera.lookAt(...v.target);camera.fov=v.fov;camera.updateProjectionMatrix();navigation.syncAngles();draw();return true;
},frogInspect(){return frog.inspect();},frogFrame(t,angle=0){frog.cancelFeed();frog.cooldown=0;frog.feedTime=0;frog.root.rotation.set(0,0,0);frog.parts.body.scale.setScalar(1);frog.update(t,true);const target=frog.bounds.getCenter(V()),front=V(...frog.inspect().front),side=V().crossVectors(front,V(0,1,0)).normalize();camera.position.copy(target).addScaledVector(front,.39*Math.cos(angle)).addScaledVector(side,.39*Math.sin(angle)).add(V(0,.10,0));navigation.controls.target.copy(target);camera.lookAt(target);navigation.syncAngles();draw();return frog.inspect();},advanceFrog(seconds){frog.update(seconds,false);draw();return frog.state;},previewDoor(){
 navigation.setView('center',true);camera.position.set(0,1.7,1.8);camera.lookAt(0,1.40,5.32);camera.fov=48;camera.updateProjectionMatrix();navigation.syncAngles();draw();
 const hit=navigation.hit({clientX:innerWidth/2,clientY:innerHeight/2});return {hit:hit?.object.userData.component,object:hit?.object.name};
},components(){
 const result={};for(const o of navigation.meshes){const id=o.userData.component||'room';const entry=result[id]??={objects:0,triangles:0};entry.objects++;entry.triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;}return result;
},advance(seconds){
 if(!ready||!paused)throw Error('Pause a loaded interior before stepping the test clock.');
 for(let i=0;i<Math.ceil(seconds*60);i++){elapsed+=1/60;for(const p of pets)move(p,1/60);}draw();dispatch();return snapshot();
},screenPoint(id){
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);const pet=pets.find(p=>p.id===id),objects=pet?[pet.mesh]:(navigation.targetObjects[id]||navigation.meshes.filter(o=>o.userData.hoverGroup===id)),box=new THREE.Box3();objects.forEach(o=>box.expandByObject(o,true));if(box.isEmpty())return null;
 const corners=[];for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])corners.push(V(x,y,z).project(camera));
 const r=renderer.domElement.getBoundingClientRect(),xs=corners.map(p=>r.left+(p.x+1)*r.width/2),ys=corners.map(p=>r.top+(1-p.y)*r.height/2),lo=[Math.min(...xs),Math.min(...ys)],hi=[Math.max(...xs),Math.max(...ys)],points=[];
 for(let a=1;a<12;a++)for(let b=1;b<12;b++)points.push({clientX:lo[0]+(hi[0]-lo[0])*a/12,clientY:lo[1]+(hi[1]-lo[1])*b/12,d:(a-6)**2+(b-6)**2});
 for(const p of points.sort((a,b)=>a.d-b.d)){if(p.clientX<r.left||p.clientX>r.right||p.clientY<r.top||p.clientY>r.bottom)continue;const hit=navigation.hit(p);if(hit&&objects.includes(hit.object))return {x:p.clientX,y:p.clientY};}return null;
},windowPixels(){const t=atmosphere?.cachedViews.get(atmosphere.weather);return t?{weather:atmosphere.weather,width:t.image.width,height:t.image.height,rgba:Array.from(t.image.data)}:null;},clearance(){return pets.flatMap((p,i)=>pets.slice(i+1).map(q=>{const a=capsule(p),b=capsule(q);return {pair:p.id+' / '+q.id,gap:segmentDistance(a.a,a.b,b.a,b.b)-a.r-b.r};}));},lowest(id){
 const p=pets.find(p=>p.id===id);let low=Infinity,result;
 for(let i=0;i<p.mesh.geometry.attributes.position.count;i++){const pt=p.mesh.getVertexPosition(i,V()).applyMatrix4(p.mesh.matrixWorld);if(pt.y<low){low=pt.y;result={world:pt.toArray(),rest:V().fromBufferAttribute(p.mesh.geometry.attributes.position,i).toArray(),bones:Array.from({length:4},(_,k)=>({name:p.bones[p.mesh.geometry.attributes.skinIndex.array[i*4+k]].name,weight:p.mesh.geometry.attributes.skinWeight.array[i*4+k]}))};}}
 return result;
}};
