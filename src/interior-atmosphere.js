import * as THREE from 'three';

export class InteriorAtmosphere {
 constructor(scene,room){
  this.scene=scene;this.weather=null;this.starOn=true;this.bulbs=[];this.panes=[];this.cachedViews=new Map();this.deskBulbs=[];this.lanternBulbs=[];this.starMeshes=[];this.emberMeshes=[];this.fireMeshes=[];this.recordLabels=[];
  room.traverse(o=>{if(!o.isMesh)return;
   if(o.userData.hotspot==='computer'&&o.material.name.includes('supplied Tokyo'))o.material=new THREE.MeshBasicMaterial({map:o.material.map,side:THREE.DoubleSide,toneMapped:false});
   if(o.userData.starBulb){o.material=o.material.clone();o.material.emissive.set(0xffb45c);o.material.color.set(0xffd49c);this.bulbs.push(o.material);this.starMeshes.push(o);o.castShadow=false;}
   if(o.userData.windowPane){o.material=new THREE.MeshBasicMaterial({color:0xcbd7d9,side:THREE.DoubleSide,toneMapped:false});o.castShadow=false;this.panes.push(o);}
   if(o.userData.deskBulb){o.castShadow=false;o.material=o.material.clone();this.deskBulbs.push(o);}
   if(o.userData.lanternBulb){o.castShadow=false;o.material=o.material.clone();this.lanternBulbs.push(o);}
   if(o.userData.stoveEmber){o.castShadow=false;this.emberMeshes.push(o);}
   if(o.userData.stoveFire){o.castShadow=false;o.material=o.material.clone();this.fireMeshes.push(o);}
   if(o.userData.recordSurface==='label'){o.material=o.material.clone();this.recordLabels.push(o);}
   for(const m of [].concat(o.material))if(m.transparent){m.depthWrite=false;o.castShadow=false;o.receiveShadow=false;}
   if(o.userData.component==='desk')for(const m of [].concat(o.material)){if(m.metalness>.6)m.envMapIntensity=1.5;}
  });
  if(this.deskBulbs.length){
   const bounds=new THREE.Box3();room.updateMatrixWorld(true);this.deskBulbs.forEach(o=>bounds.expandByObject(o));
   const position=bounds.getCenter(new THREE.Vector3()),direction=new THREE.Vector3(.5714,-.6784,.4618);
   this.deskLight=new THREE.SpotLight(0xffd49e,28,5,.98,.8,2);this.deskLight.position.copy(position).addScaledVector(direction,.045);this.deskLight.target.position.copy(position).add(direction);
   this.deskLight.castShadow=true;this.deskLight.shadow.mapSize.set(512,512);this.deskLight.shadow.bias=-.0002;this.deskLight.shadow.normalBias=.006;
   scene.add(this.deskLight,this.deskLight.target);
  }
  const centerOf=meshes=>{const b=new THREE.Box3();room.updateMatrixWorld(true);meshes.forEach(o=>b.expandByObject(o));return b.getCenter(new THREE.Vector3());};
  this.starLight=new THREE.PointLight(0xffc478,0,6,2);this.starLight.position.copy(centerOf(this.starMeshes));this.starLight.position.z+=.18;scene.add(this.starLight);
  this.lanternLight=new THREE.PointLight(0xffcf94,0,11,2);this.lanternLight.position.copy(centerOf(this.lanternBulbs)).add(new THREE.Vector3(0,-.20,0));scene.add(this.lanternLight);
  this.lanternBounce=new THREE.PointLight(0xffddaf,0,8,2);this.lanternBounce.position.copy(this.lanternLight.position).add(new THREE.Vector3(0,-1.7,0));scene.add(this.lanternBounce);
  this.stoveLight=new THREE.PointLight(0xff8a32,1.35,1.8,2);this.stoveLight.position.set(4.12,.54,.06);scene.add(this.stoveLight);
  this.windowLight=new THREE.PointLight(0xe7eef8,3,4.5,2);this.windowLight.position.set(1.35,2.6,-4.8);scene.add(this.windowLight);
  this.setStarLight(true);
 }
 setLights(value){
  this.starOn=!!value;
  this.bulbs.forEach(m=>{m.emissiveIntensity=this.starOn?4.2:0;m.color.set(this.starOn?0xffdda8:0xa89c81);});
  for(const o of this.deskBulbs)o.material.emissiveIntensity=this.starOn?4:0;
  for(const o of this.lanternBulbs){o.visible=this.starOn;o.material.emissiveIntensity=this.starOn?5:0;}
  this.starLight.intensity=this.starOn?44:0;if(this.deskLight)this.deskLight.intensity=this.starOn?28:0;this.lanternLight.intensity=this.starOn?65:0;this.lanternBounce.intensity=this.starOn?12:0;
  window.dispatchEvent(new CustomEvent('undes:lights-state',{detail:{on:this.starOn}}));return this.starOn;
 }
 setStarLight(value){return this.setLights(value);}
 setRecord(record){this.record=record.id;for(const o of this.recordLabels){o.material.color.set(record.color);o.material.emissive?.set(record.color);o.material.emissiveIntensity=.08;}return this.record;}
 update(time,reduced){const flicker=reduced?1:1+Math.sin(time*6.2)*.09+Math.sin(time*11.7)*.035;this.stoveLight.intensity=1.35*flicker;for(const o of this.fireMeshes)o.material.emissiveIntensity=2.6*flicker;}
 setWeather(id){
  const colors={morning:0x90a9cc,sunset:0xffbe83,sunny:0xe6f1ff,snow:0xe8eff7};if(!colors[id])return false;
  let texture=this.cachedViews.get(id);
  if(!texture){const capture=window.UNDES_3D?.captureWindowView();if(!capture||capture.weather!==id)return false;
   texture=new THREE.DataTexture(capture.data,capture.width,capture.height,THREE.RGBAFormat);texture.colorSpace=THREE.SRGBColorSpace;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;texture.needsUpdate=true;texture.name='Ger window · '+id;this.cachedViews.set(id,texture);
  }
  this.weather=id;for(const o of this.panes){o.material.color.set(0xffffff);o.material.map=texture;o.material.needsUpdate=true;}
  this.windowLight.color.set(colors[id]);this.windowLight.intensity={morning:.8,sunset:4,sunny:3.3,snow:1.8}[id];return true;
 }
 get state(){return {weather:this.weather,record:this.record,recordLabels:this.recordLabels.length,fireMeshes:this.fireMeshes.length,lightsOn:this.starOn,starLight:this.starOn,starBulbs:this.bulbs.length,starIntensity:this.starLight.intensity,starPosition:this.starLight.position.toArray(),deskLampBulbs:this.deskBulbs.length,deskLampIntensity:this.deskLight?.intensity||0,deskEmissive:this.deskBulbs.map(o=>o.material.emissiveIntensity),lanternBulbs:this.lanternBulbs.length,lanternIntensity:this.lanternLight.intensity,lanternVisible:this.lanternBulbs.every(o=>o.visible),stoveIntensity:this.stoveLight.intensity,windowPanes:this.panes.length,windowViews:[...this.cachedViews.keys()]};}
}
