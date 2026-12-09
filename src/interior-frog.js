import * as THREE from 'three';

// This is an animated scene animal, never a feed of real husbandry/health data.
export class InteriorFrog {
 constructor(room){
  this.time=0;this.mode='rest';this.paused=true;this.parts={};this.lastState='';this.feedTime=-1;this.meals=0;this.cooldown=0;
  let attachment;const byPart={};room.traverse(o=>{if(o.isMesh&&o.userData.frogPart)(byPart[o.userData.frogPart]??=[]).push(o);if(o.userData.frogMouth)attachment=JSON.parse(o.userData.frogMouth);});room.updateMatrixWorld(true);
  for(const [name,objects] of Object.entries(byPart)){
   const b=new THREE.Box3();objects.forEach(o=>b.expandByObject(o));const g=new THREE.Group();g.name='Tree frog · '+name;
   const parent=objects[0].parent;parent.add(g);g.position.copy(parent.worldToLocal(b.getCenter(new THREE.Vector3())));g.updateMatrixWorld(true);objects.forEach(o=>g.attach(o));this.parts[name]=g;
  }
  if(this.parts.head)for(const id of ['eyeL','eyeR','throat'])if(this.parts[id])this.parts.head.attach(this.parts[id]);
  const parts=Object.values(this.parts),bounds=new THREE.Box3();parts.forEach(o=>bounds.expandByObject(o));
  if(parts.length){const parent=parts[0].parent;this.root=new THREE.Group();this.root.name='Whole tree frog';parent.add(this.root);this.root.position.copy(parent.worldToLocal(bounds.getCenter(new THREE.Vector3())));this.root.updateMatrixWorld(true);parts.filter(g=>g.parent===parent).forEach(g=>this.root.attach(g));}
  if(this.root){
   this.rest=this.root.position.clone();this.effects=new THREE.Group();this.root.add(this.effects);
   this.mouth=this.root.worldToLocal(new THREE.Vector3(...attachment.position));
   this.front=new THREE.Vector3(...attachment.normal).transformDirection(this.root.matrixWorld.clone().invert());
   this.side=new THREE.Vector3().crossVectors(this.front,new THREE.Vector3(0,1,0)).normalize();
   this.skin=byPart.body;this.ray=new THREE.Raycaster();
   const mat=new THREE.MeshStandardMaterial({color:0x1a231e,roughness:.62}),wingMat=new THREE.MeshStandardMaterial({color:0xb1c7c0,transparent:true,opacity:.26,roughness:.7,side:THREE.DoubleSide,depthWrite:false});
   this.fly=new THREE.Group();this.fly.scale.setScalar(.7);this.effects.add(this.fly);this.fly.visible=false;
   const sphere=(scale,pos,material)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),material);o.scale.set(...scale);o.position.set(...pos);this.fly.add(o);return o;};
   sphere([.007,.006,.011],[0,0,.007],mat);sphere([.006,.006,.006],[0,.001,-.005],mat);sphere([.005,.0045,.004],[0,.001,-.013],mat);
   const eyes=new THREE.MeshStandardMaterial({color:0x6c2926,roughness:.5});for(const side of [-1,1])sphere([.0025,.003,.002],[side*.0038,.002,-.014],eyes);
   this.wings=[];
   for(const side of [-1,1]){const wing=sphere([.010,.0006,.017],[side*.010,.005,.005],wingMat);wing.rotation.y=side*.45;this.wings.push(wing);
    for(let i=0;i<3;i++){const a=new THREE.Vector3(side*.004,0,-.006+i*.006),k=new THREE.Vector3(side*.010,-.007,-.010+i*.009),end=new THREE.Vector3(side*.016,-.008,-.015+i*.014);for(const [u,v] of [[a,k],[k,end]]){const leg=new THREE.Mesh(new THREE.CylinderGeometry(.00055,.00065,u.distanceTo(v),5),mat);leg.position.copy(u).add(v).multiplyScalar(.5);leg.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.clone().sub(u).normalize());this.fly.add(leg);}}
   }
   this.tongue=new THREE.Mesh(new THREE.CylinderGeometry(.002,.003,1,8),new THREE.MeshStandardMaterial({color:0xc2878c,roughness:.72}));this.tongue.visible=false;this.effects.add(this.tongue);
  }
 }
 feed(){
  if(!this.root||this.feedTime>=0||this.cooldown>0)return false;
  this.feedTime=0;this.mode='feeding';this.fly.visible=true;
  this.root.rotation.set(0,0,0);this.root.position.copy(this.rest);if(this.parts.body)this.parts.body.scale.setScalar(1);if(this.parts.head)this.parts.head.rotation.set(0,0,0);
  if(matchMedia('(prefers-reduced-motion:reduce)').matches){this.finishFeed();}else this.update(0,this.paused);
  window.dispatchEvent(new Event('undes:frog-state'));return true;
 }
 finishFeed(){this.meals++;this.feedTime=-1;this.cooldown=2.5;this.mode='satisfied';this.fly.visible=false;this.tongue.visible=false;this.root.position.copy(this.rest);window.dispatchEvent(new Event('undes:frog-state'));}
 cancelFeed(){this.feedTime=-1;if(this.fly)this.fly.visible=false;if(this.tongue)this.tongue.visible=false;if(this.root)this.root.position.copy(this.rest);}
 update(dt,paused){
  this.paused=paused;if(!paused)this.time+=dt;const phase=this.time%28;this.cooldown=Math.max(0,this.cooldown-dt);this.mode=this.feedTime>=0?'feeding':this.cooldown>0?'satisfied':phase>22?'alert':'rest';
  if(!paused&&this.feedTime<0){
   const breathe=Math.sin(this.time*2.1);
   if(this.parts.body)this.parts.body.scale.set(1+breathe*.004,1+breathe*.007,1);
   if(this.parts.throat)this.parts.throat.scale.setScalar(1+breathe*.028);
   if(this.parts.head)this.parts.head.rotation.y=this.mode==='alert'?Math.sin((phase-22)/6*Math.PI)*.09:0;
   if(this.root){const look=this.mode==='alert'?Math.sin((phase-22)/6*Math.PI):0;this.root.rotation.x=look*.035;this.root.rotation.y=look*.04;}
   const blink=this.time%6.7;const openness=blink<.18?1-Math.sin(blink/.18*Math.PI)*.9:1;
   for(const id of ['eyeL','eyeR'])if(this.parts[id])this.parts[id].scale.y=openness;
  }
  // Feeding is an explicit user action, independent of paused roaming.
  if(this.feedTime>=0){
   this.feedTime+=dt;const t=this.feedTime,mouth=this.mouth;
   // The attachment was calibrated against the actual skin in Blender. Both
   // effects share the frog transform: no world/local mismatch and no lunge.
   const hover=Math.min(t,.9),target=mouth.clone().addScaledVector(this.front,.105+Math.sin(hover*5)*.006).addScaledVector(this.side,Math.sin(hover*7)*.005);
   const reaching=t>=.9&&t<1.12,retracting=t>=1.12&&t<1.46;
   const reach=reaching?THREE.MathUtils.smoothstep(t,.9,1.12):retracting?1-THREE.MathUtils.smoothstep(t,1.12,1.46):0;
   const tip=mouth.clone().lerp(target,reach),delta=tip.clone().sub(mouth);
   this.tongue.visible=(reaching||retracting)&&delta.length()>.003;
   if(this.tongue.visible){this.tongue.position.copy(mouth).add(tip).multiplyScalar(.5);this.tongue.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.clone().normalize());this.tongue.scale.y=delta.length();}
   // The fly meets the tongue at full extension, then returns with its tip.
   // It disappears at the lip, not through the head or on an arbitrary timer.
   this.fly.position.copy(retracting?tip.clone().addScaledVector(this.front,.004):target);
   this.fly.visible=t<1.46&&(!retracting||delta.length()>.008);
   this.wings.forEach((w,i)=>w.rotation.z=Math.sin(t*90+i)*.7);this.fly.rotation.y=t<1.12?t*.9:1;
   if(t>1.46&&this.parts.throat)this.parts.throat.scale.setScalar(1+Math.sin(THREE.MathUtils.clamp((t-1.46)/.7,0,1)*Math.PI)*.09);
   if(t>2.3)this.finishFeed();
  }
  const key=this.mode+'/'+paused+'/'+(this.cooldown>0);if(key!==this.lastState){this.lastState=key;window.dispatchEvent(new Event('undes:frog-state'));}
 }
 inspect(){
  if(!this.root)return null;this.root.updateMatrixWorld(true);const mouth=this.root.localToWorld(this.mouth.clone()),front=this.front.clone().transformDirection(this.root.matrixWorld);
  this.ray.set(mouth.clone().addScaledVector(front,.001),front);this.ray.far=.13;
  return {mouth:mouth.toArray(),front:front.toArray(),skinHitsInFeedingPath:this.ray.intersectObjects(this.skin,true).length,feedTime:this.feedTime,tongueVisible:this.tongue.visible,flyWorld:this.fly.getWorldPosition(new THREE.Vector3()).toArray()};
 }
 get bounds(){const b=new THREE.Box3();Object.values(this.parts).forEach(o=>b.expandByObject(o));return b;}
 get state(){return {available:!!this.parts.body,simulation:true,mode:this.mode,location:'climbing-wood',paused:this.paused,time:this.time,sensorsConnected:false,meals:this.meals,feeding:this.feedTime>=0,canFeed:this.feedTime<0&&this.cooldown<=0,flyVisible:!!this.fly?.visible};}
}
