import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createPetSkin,solveLeg} from './pet-rig.js';
import {loading} from './materials.js';
import {terrainHeight} from './landscape.js';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=THREE.MathUtils.clamp;
// A short loop beside the doorway. Keep clear of the entrance mat, buckets
// and drying rack; the old distant herd horse has been retired.
const route=[[2.35,4.65],[3.05,4.45],[3.9,5.0],[3.8,6.0],[2.65,6.45],[1.8,5.9]];
export function makeDoorstepHorse(scene){
 const curve=new THREE.CatmullRomCurve3(route.map(([x,z])=>V(x,0,z+.85)),true,'centripetal');
 let p=null,time=0,u=.06,angle,mode='graze',speed=0,phase=0,paused=false,error=null,rollTime=0,crouch=0,rollAngle=0,graze=1,groundGap=0;
 const group=new THREE.Group();group.name='大胖橘 · 门口的小马';group.scale.setScalar(.93);scene.add(group);
 function state(){return {ready:!!p,error,name:'大胖橘',mode,auto:false,paused,time,rollTime,crouch,rollAngle,graze,groundGap,progress:u,position:group.position.toArray(),bones:p?.bones.length||0,vertices:p?.mesh.geometry.attributes.position.count||0};}
 function notify(){window.dispatchEvent(new CustomEvent('undes:doorstep-horse-state',{detail:state()}));}
 function position(dt=0){
  const point=curve.getPointAt(u),dir=curve.getTangentAt(u),target=Math.atan2(dir.x,dir.z);if(angle===undefined)angle=target;
  angle+=Math.atan2(Math.sin(target-angle),Math.cos(target-angle))*(1-Math.exp(-dt*4));
  group.rotation.y=angle;group.position.set(point.x,terrainHeight(point.x,point.z)+.012,point.z);
 }
 function pose(){
  const body=p.bones[0];body.position.copy(p.rest[0]);body.position.y-=crouch*.62;body.position.y+=Math.sin(time*1.3)*.0015;
  body.rotation.set(0,0,rollAngle);
  const neck=p.bones[p.index.neck],head=p.bones[p.index.head];
  neck.position.copy(p.rest[p.index.neck]).sub(p.rest[0]);neck.position.y-=graze*.54+crouch*.06;
  neck.rotation.set(graze*1.50+crouch*1.18+Math.sin(time*.6)*.012,0,0);
  head.rotation.set(graze*.38+crouch*.45,Math.sin(time*1.8)*.022,Math.sin(time*3.8)*.009*graze);
  p.bones[p.index.tail].rotation.z=Math.sin(time*1.15)*.09;
  p.bones[p.index.tailTip].rotation.z=Math.sin(time*1.5+.6)*.14;
  group.updateMatrixWorld(true);
  for(const leg of p.legs){
   const q=((phase+leg.phase)/(Math.PI*2))%1,swing=q<.62?0:(q-.62)/.38;
   const travel=q<.62?1-2*q/.62:-1+2*THREE.MathUtils.smoothstep(swing,0,1);
   const foot=leg.foot.clone(),amount=clamp(speed/.40,0,1)*(1-crouch);foot.z+=travel*.23*amount;foot.y+=Math.sin(Math.PI*swing)*.095*amount;
   // Place each hoof on the actual ground, including the slight grass slope.
   const groundPoint=group.localToWorld(foot.clone());foot.y+=(terrainHeight(groundPoint.x,groundPoint.z)-terrainHeight(group.position.x,group.position.z))/.93;
   if(crouch>0){const tucked=V(leg.side*.27,p.rest[0].y-.39,leg.front?.03:-.47).sub(p.rest[0]).applyQuaternion(body.quaternion).add(body.position);foot.lerp(tucked,crouch);}
   solveLeg(p,leg,foot);
   if(crouch>0)leg.paw.quaternion.multiply(new THREE.Quaternion().slerp(body.quaternion,crouch));
  }
  p.mesh.updateMatrixWorld(true);p.mesh.skeleton.update();
  // Ground contact uses the deformed mesh, not the standing bounding box.
  // This keeps the flank/back above the terrain during lying and rolling.
  if(crouch>.001||Math.abs(rollAngle)>.001){
   let lift=-Infinity;const vertex=V();
   for(let i=0;i<p.mesh.geometry.attributes.position.count;i+=8){p.mesh.getVertexPosition(i,vertex).applyMatrix4(p.mesh.matrixWorld);lift=Math.max(lift,terrainHeight(vertex.x,vertex.z)+.014-vertex.y);}
   group.position.y+=lift;group.updateMatrixWorld(true);groundGap=.008;
  }else groundGap=.012;
 }
 const ready=new GLTFLoader(loading).loadAsync('assets/interior/horse-realtime.glb').then(gltf=>{
  p={...createPetSkin(gltf,'horse'),horse:true};p.mesh.castShadow=true;p.mesh.receiveShadow=true;group.add(p.mesh);position();pose();notify();
 }).catch(e=>{error='大胖橘暂时没能加载，请重新加载页面。';notify();throw e;});
 function update(dt,isPaused){
  if(paused!==isPaused){paused=isPaused;notify();}if(!p||paused||dt<=0)return;
  time+=dt;
  if(mode==='roll'){rollTime+=dt;if(rollTime>8){mode='graze';notify();}}
  const laying=mode==='roll'?THREE.MathUtils.smoothstep(rollTime,0,1.8)*(1-THREE.MathUtils.smoothstep(rollTime,6.2,8)):0;
  const tilt=mode==='roll'?(rollTime<2?1.45*THREE.MathUtils.smoothstep(rollTime,.9,2):rollTime<6?1.45+1.50*Math.sin((rollTime-2)/4*Math.PI)**2:1.45*(1-THREE.MathUtils.smoothstep(rollTime,6,7.6))):0;
  crouch=THREE.MathUtils.damp(crouch,laying,7,dt);rollAngle=THREE.MathUtils.damp(rollAngle,tilt,7,dt);graze=THREE.MathUtils.damp(graze,mode==='graze'?1:0,3,dt);
  speed=THREE.MathUtils.damp(speed,mode==='walk'&&crouch<.01&&Math.abs(rollAngle)<.01?.40:0,3,dt);const distance=speed*dt;u=(u+distance/curve.getLength())%1;phase+=distance/(2*.23*.93/.62)*Math.PI*2;position(dt);pose();
 }
 function command(action){if(!p||!['roll','walk','graze'].includes(action))return false;mode=action;rollTime=0;speed=0;
  if(paused||matchMedia('(prefers-reduced-motion:reduce)').matches){crouch=action==='roll'?1:0;rollAngle=action==='roll'?1.45:0;rollTime=action==='roll'?2:0;graze=action==='graze'?1:0;position();pose();}notify();return true;}
 function inspect(){if(!p)return null;let minGap=Infinity,muzzleGap=Infinity;const v=V(),a=p.mesh.geometry.attributes.position;for(let i=0;i<a.count;i++){p.mesh.getVertexPosition(i,v).applyMatrix4(p.mesh.matrixWorld);const gap=v.y-terrainHeight(v.x,v.z);minGap=Math.min(minGap,gap);if(a.getZ(i)>.9&&a.getY(i)>1.03)muzzleGap=Math.min(muzzleGap,gap);}return {minGap,muzzleGap,joints:p.bones.map(b=>({name:b.name,q:b.quaternion.toArray()})),bounds:new THREE.Box3().setFromObject(p.mesh,true)};}
 return {ready,group,update,command,get state(){return state();},hit(ray){return p?ray.intersectObject(p.mesh)[0]:null;},labelPoint(camera){return group.localToWorld(V(0,2.20,0)).project(camera);},inspect,advance(seconds){for(let i=0;i<Math.ceil(seconds*60);i++)update(1/60,false);notify();return state();}};
}
