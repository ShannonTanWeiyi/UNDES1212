import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=THREE.MathUtils.clamp,smooth=(a,b,x)=>THREE.MathUtils.smoothstep(x,a,b);

export function createPetSkin(gltf,id){
 const horse=id==='horse';gltf.scene.updateMatrixWorld(true);
 let source;gltf.scene.traverse(o=>{if(o.isMesh&&!source)source=o;});
 const geometry=source.geometry.clone().applyMatrix4(source.matrixWorld);if(!horse)geometry.translate(.04,0,.035);const pos=geometry.attributes.position;
 const bodyY=horse?1.25:.255,bones=[],rest=[],index={};
 function bone(name,p,parent){const b=new THREE.Bone();b.name=name;index[name]=bones.length;bones.push(b);rest.push(p.clone());b.position.copy(p);if(parent){b.position.sub(rest[index[parent]]);bones[index[parent]].add(b);}return b;}
 const body=bone('body',V(0,bodyY,0));
 bone('neck',V(0,horse?1.36:.29,horse?.35:.105),'body');
 bone('head',V(0,horse?1.68:.34,horse?.76:.18),'neck');
 bone('tail',V(0,horse?1.4:.305,horse?-.91:-.18),'body');
 bone('tailTip',V(0,horse?.8:.415,horse?-1.11:-.21),'tail');
 const legs=[];
 for(const [side,sign] of [['L',1],['R',-1]])for(const front of [true,false]){
  const name=(front?'front':'back')+side;
  const hip=horse?V(sign*.17,front?1.17:1.30,front?.31:-.69):V(sign>0?.043:-.04,front?.245:.24,front?.09:-.073);
  const knee=horse?V(sign*.155,front?.61:.62,front?.30:-.90):V(sign>0?.043:-.043,.125,front?(sign>0?.098:.115):(sign>0?-.082:-.064));
  const foot=horse?V(sign*.15,.055,front?.31:-.87):V(front?(sign>0?.053:-.029):(sign>0?.039:-.062),.023,front?(sign>0?.135:.154):(sign>0?-.139:-.098));
  const upper=bone(name,hip,'body'),lower=bone(name+'Knee',knee,name),paw=bone(name+'Paw',foot,name+'Knee');
  legs.push({name,upper,lower,paw,hip,knee,foot,front,side:sign,len1:hip.distanceTo(knee),len2:knee.distanceTo(foot),phase:front?(sign>0?0:Math.PI):(sign>0?Math.PI*.55:Math.PI*1.55)});
 }
 const indices=[],weights=[];
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),ws=new Map();
  const put=(key,w)=>{if(w>0)ws.set(index[key],(ws.get(index[key])||0)+w);};
  // Anatomical masks preserve the chest, belly and head while assigning each
  // separated limb to its own two-joint chain. Smooth joints avoid hard seams.
  const tail=horse?smooth(.94,1.06,-z)*(1-smooth(1.35,1.52,y)):smooth(.08,.15,-z)*smooth(.30,.35,y);
  const head=horse?smooth(.25,.58,z)*smooth(1.03,1.32,y):smooth(.085,.16,z)*smooth(.20,.29,y);
  let leg=horse?1-smooth(.86,1.25,y):1-smooth(.145,.255,y);
  const nearest=legs.reduce((a,b)=>Math.hypot(x-b.foot.x,z-b.foot.z)<Math.hypot(x-a.foot.x,z-a.foot.z)?b:a);
  // Do not pull the middle of the belly into a leg when the animal crouches.
  leg*=1-smooth(horse?.22:.052,horse?.46:.13,Math.hypot(x-nearest.hip.x,z-nearest.hip.z));
  // The low toe vertices belong entirely to their leg, even when their tips
  // extend away from the hip. Otherwise a seated torso drags the toes down.
  if(!horse)leg=THREE.MathUtils.lerp(1,leg,smooth(.065,.15,y));
  leg*=1-tail;const remainder=1-tail-leg;
  const pawWeight=1-smooth(horse?.08:.032,horse?.18:.062,y);
  const upperWeight=smooth(nearest.knee.y-(horse?.14:.035),nearest.knee.y+(horse?.14:.035),y);
  put(nearest.name,leg*(1-pawWeight)*upperWeight);
  put(nearest.name+'Knee',leg*(1-pawWeight)*(1-upperWeight));put(nearest.name+'Paw',leg*pawWeight);
  const tip=horse?1-smooth(.70,1.15,y):smooth(.35,.44,y);put('tail',tail*(1-tip));put('tailTip',tail*tip);
  put('head',remainder*head*smooth(horse?.60:.14,horse?.83:.20,z));put('neck',remainder*head*(1-smooth(horse?.60:.14,horse?.83:.20,z)));put('body',remainder*(1-head));
  const top=[...ws].sort((a,b)=>b[1]-a[1]).slice(0,4),total=top.reduce((a,b)=>a+b[1],0)||1;
  for(let k=0;k<4;k++){indices.push(top[k]?.[0]||0);weights.push((top[k]?.[1]||0)/total);}
 }
 geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(indices,4));geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
 const material=source.material.clone();material.roughness=.86;material.metalness=0;
 const mesh=new THREE.SkinnedMesh(geometry,material);mesh.add(body);mesh.bind(new THREE.Skeleton(bones));mesh.frustumCulled=false;mesh.name=id;
 return {mesh,bones,index,rest,legs};
}

export function solveLeg(p,leg,target){
 const body=p.bones[0],hip=leg.hip.clone().sub(p.rest[0]).applyQuaternion(body.quaternion).add(body.position);
 const diff=target.clone().sub(hip),distance=clamp(diff.length(),.005,leg.len1+leg.len2-.00005),direction=diff.normalize();
 const a=(leg.len1*leg.len1-leg.len2*leg.len2+distance*distance)/(2*distance),h=Math.sqrt(Math.max(0,leg.len1*leg.len1-a*a));
 const pole=V(0,0,leg.front||p.horse?-1:1);pole.addScaledVector(direction,-pole.dot(direction)).normalize();
 const knee=hip.clone().addScaledVector(direction,a).addScaledVector(pole,h);
 const upperGlobal=new THREE.Quaternion().setFromUnitVectors(leg.knee.clone().sub(leg.hip).normalize(),knee.clone().sub(hip).normalize());
 leg.upper.quaternion.copy(body.quaternion).invert().multiply(upperGlobal);
 const lowerGlobal=new THREE.Quaternion().setFromUnitVectors(leg.foot.clone().sub(leg.knee).normalize(),target.clone().sub(knee).normalize());
 leg.lower.quaternion.copy(upperGlobal).invert().multiply(lowerGlobal);leg.paw.quaternion.copy(lowerGlobal).invert();
}

