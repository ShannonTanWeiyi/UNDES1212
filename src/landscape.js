import * as T from 'three';
import {Water} from 'three/addons/objects/Water.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {M,plain,random,canvasMap,loading} from './materials.js';
import {group,mesh,box,cylinder,rod} from './geometry.js';

export const WEATHER={
 morning:{name:'清晨',fog:0x526577,density:.00045,key:0xc5d2eb,power:.75,hemi:.27,ambient:0x8daccd,sun:[-.55,.7885,.275],exposure:.94,environment:.30,sky:.20,penumbra:6,mist:.60,snow:0},
 sunset:{name:'黄昏',fog:0xb4aca0,density:.0023,key:0xffc58d,power:3.4,hemi:.22,ambient:0xc5d1e2,sun:[.35,.23,-.908],exposure:1.19,environment:.52,sky:.84,penumbra:3.5,mist:.10,snow:0},
 sunny:{name:'秋日',fog:0xe5d7b2,density:.00085,key:0xffe3ac,power:3.4,hemi:1.65,ambient:0xffebbe,sun:[.55,.17,-.817],exposure:1.20,environment:1.05,sky:1.0,penumbra:2.5,mist:0,snow:0},
 snow:{name:'落雪',fog:0xc8d4df,density:.0014,key:0xe9f2ff,power:1.0,hemi:.28,ambient:0xd9e7f4,sun:[-.70,.3837,.602],exposure:1.22,environment:.58,sky:.93,penumbra:9,mist:0,snow:1}
};
const smooth=(a,b,v)=>T.MathUtils.smoothstep(v,a,b);
const hash=(x,z)=>{const n=Math.sin(x*127.1+z*311.7)*43758.5453;return n-Math.floor(n);};
export function noise(x,z){const ix=Math.floor(x),iz=Math.floor(z);let fx=x-ix,fz=z-iz;fx=fx*fx*(3-2*fx);fz=fz*fz*(3-2*fz);return T.MathUtils.lerp(T.MathUtils.lerp(hash(ix,iz),hash(ix+1,iz),fx),T.MathUtils.lerp(hash(ix,iz+1),hash(ix+1,iz+1),fx),fz);}
export function lakeDistance(x,z){const dx=(x-24)/131,dz=(z+83)/72,a=Math.atan2(dz,dx);return Math.hypot(dx,dz)/(1+.035*Math.sin(a*3)+.022*Math.sin(a*7+.8));}
export function terrainHeight(x,z){
 const d=Math.hypot(x,z),ld=lakeDistance(x,z);
 const low=.6*Math.sin(x*.045+z*.027)+.45*Math.sin(z*.08-x*.05)+.27*(noise(x*.18,z*.18)-.5);
 const near=-.085+smooth(4.4,16,d)*low;
 const hills=smooth(1.04,1.65,ld)*smooth(30,150,d)*(5+16*noise(x*.009,z*.009)+7*Math.sin(x*.006-z*.009)**2);
 const ridge=smooth(160,360,d)*(22+56*noise(x*.008+17,z*.006+31)**1.6+9*noise(x*.033,z*.024));
 const land=near+hills+ridge;
 return T.MathUtils.lerp(-3.2,land,smooth(.94,1.055,ld));
}
const glsl=`float nh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float nv(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(nh(i),nh(i+vec2(1,0)),f.x),mix(nh(i+vec2(0,1)),nh(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return .55*nv(p)+.28*nv(p*2.03+7.)+.12*nv(p*4.07)+.05*nv(p*8.11);}`;
export function snowSurface(mat,amount,{roof=false}={}){
 mat.onBeforeCompile=s=>{
  s.uniforms.snowAmount=amount;
  s.vertexShader='varying vec3 snowWorld;varying vec3 snowNormal;\n'+s.vertexShader;
  s.vertexShader=s.vertexShader.replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
  vec4 snowPos=vec4(transformed,1.);
  #ifdef USE_INSTANCING
  snowPos=instanceMatrix*snowPos;
  #endif
  snowWorld=(modelMatrix*snowPos).xyz;snowNormal=normalize(mat3(modelMatrix)*objectNormal);`);
  s.fragmentShader='uniform float snowAmount;varying vec3 snowWorld;varying vec3 snowNormal;\n'+glsl+'\n'+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float powder=snowAmount*smoothstep(${roof?'.08,.42':'.25,.7'},snowNormal.y)*mix(.84,1.,fb(snowWorld.xz*${roof?'1.3':'.3'}));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,.84,.86),powder*.97);`);
 };mat.customProgramCacheKey=()=>roof?'lake-roof-snow':'lake-ground-snow';return mat;
}
function texture(file,repeat,color=true){const t=new T.TextureLoader(loading).load('assets/nature/'+file);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeat,repeat);if(color)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;}

export function makeLandscape(parent){
 const root=group(parent);root.userData.animated=true;
 const snow={value:0},autumn={value:0},time={value:0},groundFlora=[];let selected='sunset';
 // Choose a hue per crown, with broader hillslope clusters and living texture detail.
 function autumnSurface(mat,kind='grass',world='snowWorld'){
  const compile=mat.onBeforeCompile,cacheKey=mat.customProgramCacheKey();
  const tree=kind==='tree'||kind==='fir';
  mat.onBeforeCompile=s=>{
   compile(s);s.uniforms.autumnAmount=autumn;s.fragmentShader='uniform float autumnAmount;\n'+s.fragmentShader;
   if(tree){
    s.vertexShader='varying vec2 autumnTree;varying float autumnCrown;\n'+s.vertexShader;
    s.vertexShader=s.vertexShader.replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
     autumnTree=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz;
     autumnCrown=position.y;`);
    s.fragmentShader='varying vec2 autumnTree;varying float autumnCrown;\n'+s.fragmentShader;
   }
   const palette=tree?`
    float stand=fb(autumnTree*.036);
    float specimen=nh(autumnTree*.73);
    float season=stand*.61+specimen*.39;
    float evergreen=1.-smoothstep(${kind==='fir'?'.39,.51':'.27,.39'},season);
    float shift=clamp((season-.27)*1.55+autumnCrown*.12+(fb(${world}.xz*.63)-.5)*.15,0.,1.);
    vec3 changing=mix(vec3(.23,.22,.062),vec3(.67,.43,.071),smoothstep(.10,.55,shift));
    changing=mix(changing,vec3(.45,.19,.053),smoothstep(.60,.92,shift));
    vec3 autumnColor=mix(changing,vec3(.075,.112,.046),evergreen);
    autumnColor*=clamp(sqrt(max(autumnLuma,0.))*1.86+.17,.15,1.12);
   `:`
    float meadowPatch=fb(${world}.xz*.15);
    vec3 autumnColor=mix(vec3(.32,.24,.127),vec3(.50,.38,.188),meadowPatch);
    autumnColor*=clamp(autumnLuma*2.25+.09,.05,.92);
   `;
   s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float autumnLuma=dot(diffuseColor.rgb,vec3(.299,.587,.114));
    ${palette}
    diffuseColor.rgb=mix(diffuseColor.rgb,autumnColor,autumnAmount${kind==='ground'?'*(1.-smoothstep(36.,72.,snowWorld.y))':''});
   `);
  };
  mat.customProgramCacheKey=()=>cacheKey+'-autumn-r12-'+kind;
  return mat;
 }
 const snowTexture=texture('snow-powder.jpg',1),snowNormal=texture('snow-powder-normal.jpg',600,false);
 const turf=texture('meadow-green.jpg',400),normal=texture('meadow-normal.jpg',400,false);
 const groundGeo=new T.PlaneGeometry(1200,1200,360,360);groundGeo.rotateX(-Math.PI/2);const gp=groundGeo.attributes.position,gc=[];
 for(let i=0;i<gp.count;i++){
  const x=gp.getX(i),z=gp.getZ(i),h=terrainHeight(x,z);gp.setY(i,h);
  const col=new T.Color(0xe4dec1).lerp(new T.Color(0xb7c6a6),noise(x*.027,z*.027));
  // Bare gray-brown highland rock interrupts the former uniform green hills.
  const alpine=smooth(36,72,h)*smooth(160,330,Math.hypot(x,z));
  col.lerp(new T.Color(0x87867c).lerp(new T.Color(0xc2b5a2),noise(x*.045,z*.045)),alpine*.86);
  const shore=1-smooth(.008,.09,Math.abs(lakeDistance(x,z)-1.025));col.lerp(new T.Color(0x777462),shore*.55);gc.push(col.r,col.g,col.b);
 }
 groundGeo.setAttribute('color',new T.Float32BufferAttribute(gc,3));groundGeo.computeVertexNormals();
 const groundMat=snowSurface(plain(0xd1d3ba,{vertexColors:true,map:turf,normalMap:normal,normalScale:new T.Vector2(.65,.65),roughness:.97}),snow);
 const groundCompile=groundMat.onBeforeCompile;groundMat.onBeforeCompile=s=>{groundCompile(s);s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float pathWidth=.55+.18*sin(snowWorld.z*.8);
  float track=(1.-smoothstep(pathWidth,pathWidth+.35,abs(snowWorld.x-.22*sin(snowWorld.z*.3))))*smoothstep(3.6,4.8,snowWorld.z)*(1.-smoothstep(9.,13.,snowWorld.z));
  vec3 earth=mix(vec3(.13,.105,.073),vec3(.21,.175,.12),fb(snowWorld.xz*9.));
  diffuseColor.rgb=mix(diffuseColor.rgb,earth,track*.75);
 `);s.fragmentShader=s.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
  float footing=(1.-smoothstep(3.5,4.25,length(snowWorld.xz)))*.34;
  reflectedLight.indirectDiffuse*=1.-footing;
 `);s.uniforms.powderMap={value:snowTexture};s.fragmentShader='uniform sampler2D powderMap;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`vec3 powderColor=texture2D(powderMap,snowWorld.xz*.5).rgb;
 float snowCover=snowAmount*smoothstep(.20,.66,snowNormal.y)*mix(.94,1.,fb(snowWorld.xz*.16));
 diffuseColor.rgb=mix(diffuseColor.rgb,powderColor*vec3(.91,.96,1.),snowCover);
 #include <roughnessmap_fragment>`);};groundMat.customProgramCacheKey=()=> 'ground-ph-powder-snow-r5';
 autumnSurface(groundMat,'ground');
 const ground=mesh(root,groundGeo,groundMat);ground.castShadow=false;

 // Bent, tapered blades with per-patch height/colour variation, not vertical spikes.
 const pv=[],nv=[],uv=[],cv=[];const col=new T.Color();
 for(let i=0;i<240000;i++){
  const angle=random()*Math.PI*2,r=4.0+random()**.7*44,x=Math.cos(angle)*r,z=Math.sin(angle)*r;
  if(lakeDistance(x,z)<1.04||z>3.5&&z<18&&Math.abs(x-.25*Math.sin(z*.3))<.7)continue;
  const patch=noise(x*.18,z*.18);if(random()<.14+patch*.24)continue;
  const y=terrainHeight(x,z)-.035,h=.10+random()*.19+patch*.13,w=.009+random()*.012,a=random()*6.283,dx=Math.cos(a)*w,dz=Math.sin(a)*w,bx=Math.sin(a)*h*.40,bz=Math.cos(a)*h*.40;
  const base=[x-dx,y,z-dz,x+dx,y,z+dz],mid=[x-dx*.55+bx*.36,y+h*.6,z-dz*.55+bz*.36,x+dx*.55+bx*.36,y+h*.6,z+dz*.55+bz*.36],tip=[x+bx,y+h,z+bz];
  pv.push(...base.slice(0,3),...base.slice(3),...mid.slice(0,3),...base.slice(3),...mid.slice(3),...mid.slice(0,3),...mid.slice(0,3),...mid.slice(3),...tip);
  col.setHSL(.19+random()*.05,.26+random()*.20,.24+random()*.12,T.SRGBColorSpace);if(patch>.57)col.lerp(new T.Color(0x8c854c),.25);
  // Tilt the shading normal toward each blade's orientation; all-up normals
  // made the entire meadow glow uniformly even when the sun was at the side.
  const normal=new T.Vector3(-Math.sin(a)*.55,.83,Math.cos(a)*.55).normalize();
  for(const v of [0,0,.6,0,.6,.6,.6,.6,1]){nv.push(normal.x,normal.y,normal.z);uv.push(v,0);const f=.48+v*.52;cv.push(col.r*f,col.g*f,col.b*f);}
 }
 const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(pv,3));gg.setAttribute('normal',new T.Float32BufferAttribute(nv,3));gg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));gg.setAttribute('color',new T.Float32BufferAttribute(cv,3));
 const gm=plain(0xffffff,{vertexColors:true,side:T.DoubleSide,roughness:1});gm.onBeforeCompile=s=>{s.uniforms.windTime=time;s.uniforms.snowAmount=snow;s.vertexShader='uniform float windTime;varying vec3 bladeWorld;varying float bladeHeight;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbladeWorld=position;bladeHeight=uv.x;transformed.x+=uv.x*uv.x*sin(windTime*.75+position.x*.17+position.z*.19)*.075;');s.fragmentShader='uniform float snowAmount;varying vec3 bladeWorld;varying float bladeHeight;\n'+glsl+'\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0'));s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat settledSnow=snowAmount*smoothstep(.38,.67,fb(bladeWorld.xz*.3));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.77,.78),settledSnow*mix(.55,.88,bladeHeight));');};
 const grassCompile=gm.onBeforeCompile;gm.onBeforeCompile=s=>{grassCompile(s);s.vertexShader='uniform float snowAmount;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('bladeWorld=position;','transformed.y-=uv.x*.29*snowAmount;bladeWorld=position;');s.fragmentShader=s.fragmentShader.replace('snowAmount*smoothstep(.38,.67,fb(bladeWorld.xz*.3))','snowAmount*.97');};gm.customProgramCacheKey=()=> 'short-snow-grass-r5';
 autumnSurface(gm,'grass','bladeWorld');
 const grass=mesh(root,gg,gm);grass.castShadow=false;

 // Crossed foliage cards are a distant LOD, rendered from the licensed full tree.
 // Near trees below use a real branch-and-needle mesh; the hills are 360° geometry.
 const treeMats=[0,1,2].map(i=>{const tex=new T.TextureLoader(loading).load('assets/nature/tree-'+i+'.png');tex.colorSpace=T.SRGBColorSpace;return plain(0xbcc3ad,{map:tex,alphaTest:.35,side:T.DoubleSide,roughness:1});});treeMats.forEach(m=>autumnSurface(snowSurface(m,snow,{roof:true}),'tree'));
 const matrix=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),treePositions=[];
 for(let i=0;i<6500;i++){
  const a=random()*6.283,r=62+Math.sqrt(random())*365,x=Math.cos(a)*r,z=Math.sin(a)*r;
  if(lakeDistance(x,z)<1.075||noise(x*.022,z*.022)<.32||terrainHeight(x,z)>53||z>10&&Math.abs(x)<65)continue;
  treePositions.push([x,terrainHeight(x,z)-.14,z,6+random()*9,random()*6.283]);
 }
 for(let variant=0;variant<3;variant++){
  const gs=[];
  for(let face=0;face<3;face++){const g=new T.PlaneGeometry(.747,1.12);g.translate(0,.50,0);g.rotateY(face*Math.PI/3);gs.push(g);}
  const geo=mergeGeometries(gs),places=treePositions.filter((_,i)=>i%3===variant),trees=new T.InstancedMesh(geo,treeMats[variant],places.length);
  places.forEach(([x,y,z,h,a],i)=>{q.setFromAxisAngle(up,a);matrix.compose(new T.Vector3(x,y,z),q,new T.Vector3(h,h,h));trees.setMatrixAt(i,matrix);trees.setColorAt(i,new T.Color().setScalar(.78+random()*.35));});
  trees.receiveShadow=true;trees.castShadow=false;trees.computeBoundingSphere();root.add(trees);gs.forEach(g=>g.dispose());
 }

 const waterNormal=canvasMap(512,512,(c,w,h)=>{const im=c.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=x/w*6.283,v=y/h*6.283,k=(y*w+x)*4,nx=Math.sin(u*17+Math.cos(v*9))*.095+Math.sin(u*31-v*23)*.043,ny=Math.cos(v*19+Math.sin(u*12))*.088+Math.cos(v*41+u*25)*.036;im.data[k]=128+nx*127;im.data[k+1]=128+ny*127;im.data[k+2]=255;im.data[k+3]=255;}c.putImageData(im,0,0);});waterNormal.colorSpace=T.NoColorSpace;waterNormal.wrapS=waterNormal.wrapT=T.RepeatWrapping;
 const water=new Water(new T.PlaneGeometry(280,160),{textureWidth:1024,textureHeight:1024,waterNormals:waterNormal,sunDirection:new T.Vector3(-1,.5,-1).normalize(),sunColor:0xffedcc,waterColor:0x485956,distortionScale:.12,alpha:1,fog:true});water.rotation.x=-Math.PI/2;water.position.set(24,-.64,-83);water.material.uniforms.size.value=1.7;root.add(water);
 water.material.fragmentShader=water.material.fragmentShader.replace('#include <logdepthbuf_fragment>',`#include <logdepthbuf_fragment>
 vec2 lp=vec2((worldPosition.x-24.)/131.,(worldPosition.z+83.)/72.);float la=atan(lp.y,lp.x);float ld=length(lp)/(1.+.035*sin(la*3.)+.022*sin(la*7.+.8));if(ld>1.05)discard;`);

 const mistTex=canvasMap(256,128,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(221,230,227,.5)');g.addColorStop(.38,'rgba(221,230,227,.27)');g.addColorStop(1,'rgba(221,230,227,0)');c.scale(1,.5);c.fillStyle=g;c.fillRect(0,0,w,h*2);});
 // Shallow horizontal layers are clipped to the actual lake shoreline. No
 // screen-space haze or sprites can rise across the mountain/tree silhouettes.
 const mistAmount={value:0},mists=[];for(let i=0;i<12;i++){
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time,amount:mistAmount,layer:{value:i},tint:{value:new T.Vector3(.84,.89,.90)}},vertexShader:'varying vec3 wp;void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:'varying vec3 wp;uniform vec3 tint;uniform float time;uniform float amount;uniform float layer;'+glsl+'void main(){vec2 lp=vec2((wp.x-24.)/131.,(wp.z+83.)/72.);float a=atan(lp.y,lp.x);float edge=length(lp)/(1.+.035*sin(a*3.)+.022*sin(a*7.+.8));float mask=1.-smoothstep(.76,.96,edge);float strand=smoothstep(.28,.72,fb(wp.xz*vec2(.045,.09)+vec2(time*.012,layer*.24)));gl_FragColor=vec4(tint,mask*strand*amount*.085);}' });
  const s=new T.Mesh(new T.PlaneGeometry(260,144),mat);s.rotation.x=-Math.PI/2;s.position.set(24,-.30+i*.12,-83);root.add(s);mists.push(s);
 }

 // A small iron stove and thin smoke echo the reference without copying its UI.
 const stove=group(root,[-4.1,terrainHeight(-4.1,-.3),-.3]);box(stove,[.57,.5,.43],[0,.37,0],M.iron);for(const x of [-.22,.22])for(const z of [-.15,.15])rod(stove,[x,0,z],[x,.2,z],.025,M.iron);cylinder(stove,.055,.055,1.9,[.12,1.52,0],M.iron);const smoke=[];
 for(let i=0;i<12;i++){const s=new T.Sprite(new T.SpriteMaterial({map:mistTex,color:0xc3cbc8,transparent:true,depthWrite:false,opacity:.12}));stove.add(s);smoke.push(s);}

 const sg=new T.BufferGeometry(),sp=[],fall=[];for(let i=0;i<4800;i++){sp.push((random()-.5)*72,random()*30,(random()-.5)*72);fall.push(.25+random());}sg.setAttribute('position',new T.Float32BufferAttribute(sp,3));sg.setAttribute('fall',new T.Float32BufferAttribute(fall,1));
 const sm=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time,amount:snow},vertexShader:'uniform float time;attribute float fall;varying float dep;void main(){vec3 p=position;p.y=mod(p.y-time*(.45+fall*.75),30.);p.x=mod(p.x+36.+time*.09,72.)-36.+sin(time*.4+position.z)*.7;p.z+=cos(time*.35+position.x)*.4;vec4 mv=modelViewMatrix*vec4(p,1.);dep=-mv.z;gl_Position=projectionMatrix*mv;gl_PointSize=clamp(58./max(dep,1.)*(.65+fall),1.,7.);}',fragmentShader:'uniform float amount;varying float dep;void main(){float a=(1.-smoothstep(.05,.5,length(gl_PointCoord-.5)))*amount*.78*smoothstep(.5,2.,dep);gl_FragColor=vec4(.95,.98,1.,a);}' });const flakes=new T.Points(sg,sm);flakes.frustumCulled=false;root.add(flakes);
 const sunDiscMap=canvasMap(128,128,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'#fffff4');g.addColorStop(.87,'#fff9db');g.addColorStop(.96,'rgba(255,244,202,.8)');g.addColorStop(1,'rgba(255,244,202,0)');c.fillStyle=g;c.fillRect(0,0,w,h);});
 const sunGlowMap=canvasMap(256,256,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(255,239,184,.8)');g.addColorStop(.16,'rgba(255,226,152,.22)');g.addColorStop(.4,'rgba(255,230,176,.07)');g.addColorStop(1,'rgba(255,240,215,0)');c.fillStyle=g;c.fillRect(0,0,w,h);});
 const sunDisc=new T.Sprite(new T.SpriteMaterial({map:sunDiscMap,transparent:true,depthWrite:false,toneMapped:false})),sunGlow=new T.Sprite(new T.SpriteMaterial({map:sunGlowMap,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending}));sunDisc.scale.set(17,17,1);sunGlow.scale.set(115,115,1);root.add(sunDisc,sunGlow);
 const herd=group(root),animals=[];let animalsLoaded=0;const loader=new GLTFLoader(loading);
 const faunaReady=Promise.all([['cow',[[11,9,.6,.66],[15,6,1.2,.75]]],['sheep',[[8,12,1,.8],[11,16,-.2,.8],[18,13,2,.7],[14,18,1,.9]]]].map(async([kind,places])=>{
  const gltf=await loader.loadAsync('assets/pets/'+kind+'.glb');
  for(const [x,z,angle,scale] of places){const model=cloneSkeleton(gltf.scene),g=group(herd,[x,terrainHeight(x,z),z],angle);g.scale.setScalar(scale);g.add(model);model.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false;}});const head=model.getObjectByName('Head');animals.push({g,head,kind,rest:head?.quaternion.clone(),phase:random()*6.283});animalsLoaded++;}
 }));
 const floraReady=Promise.all(['fir-trees','meadow-clumps'].map(async kind=>{
  const cutout=kind==='meadow-clumps'?new T.TextureLoader(loading).load('assets/nature/grass-cutout.png'):null;if(cutout){cutout.flipY=false;cutout.colorSpace=T.SRGBColorSpace;}
  const {scene:source}=await loader.loadAsync('assets/nature/'+kind+'.glb');source.updateMatrixWorld(true);
  let variants=source.children;if(kind==='meadow-clumps')variants=variants.filter(o=>/medium_[abcdef]$/.test(o.name));
  const places=[];const count=kind==='fir-trees'?350:19000;
  for(let i=0;i<count;i++){
   const a=random()*6.283,r=kind==='fir-trees'?65+random()*100:4+Math.sqrt(random())*48,x=Math.cos(a)*r,z=Math.sin(a)*r;
   if(lakeDistance(x,z)<1.07||kind==='fir-trees'&&z>0&&Math.abs(x)<62||kind==='meadow-clumps'&&z>3.5&&z<18&&Math.abs(x)<.8)continue;
   places.push([x,terrainHeight(x,z)-.02,z,kind==='fir-trees'?5+random()*6:.16+random()*.25,random()*6.283]);
  }
  variants.forEach((v,idx)=>{
   const bounds=new T.Box3().setFromObject(v),height=bounds.max.y-bounds.min.y,center=bounds.getCenter(new T.Vector3());const selected=places.filter((_,i)=>i%variants.length===idx);
   v.traverse(o=>{if(!o.isMesh)return;const geo=o.geometry.clone();geo.applyMatrix4(o.matrixWorld);geo.translate(-center.x,-bounds.min.y,-center.z);geo.scale(1/height,1/height,1/height);
    const mat=o.material.clone();mat.color.multiplyScalar(kind==='fir-trees'?.80:.62);mat.roughness=1;mat.metalness=0;mat.side=T.DoubleSide;if(cutout){mat.map=cutout;mat.alphaTest=.42;mat.transparent=false;mat.normalScale.set(.25,.25);}autumnSurface(snowSurface(mat,snow,{roof:true}),kind==='fir-trees'?'fir':'grass');
    const instances=new T.InstancedMesh(geo,mat,selected.length);selected.forEach(([x,y,z,h,a],i)=>{q.setFromAxisAngle(up,a);matrix.compose(new T.Vector3(x,y,z),q,new T.Vector3(h,h,h));instances.setMatrixAt(i,matrix);instances.setColorAt(i,new T.Color().setScalar(.85+random()*.25));});instances.receiveShadow=true;instances.castShadow=false;instances.computeBoundingSphere();root.add(instances);if(kind==='meadow-clumps')groundFlora.push(instances);
   });
  });
 }));
 // Thin, curved leaf silhouettes: real instanced geometry, not a screen overlay.
 const leafShape=new T.Shape();leafShape.moveTo(0,-.55);leafShape.bezierCurveTo(-.12,-.25,-.48,-.02,-.24,.30);leafShape.quadraticCurveTo(-.10,.48,0,.62);leafShape.quadraticCurveTo(.10,.45,.29,.22);leafShape.bezierCurveTo(.47,-.08,.13,-.33,0,-.55);
 const leafGeo=new T.ShapeGeometry(leafShape,5);const lp=leafGeo.attributes.position;for(let i=0;i<lp.count;i++)lp.setZ(i,.15*Math.sin(lp.getY(i)*4)+Math.abs(lp.getX(i))*.2);leafGeo.computeVertexNormals();
 const leafMat=plain(0xffffff,{side:T.DoubleSide,roughness:.85}),leafGroup=group(root),leafDummy=new T.Object3D();
 const fallingLeaves=new T.InstancedMesh(leafGeo,leafMat,160),fallenLeaves=new T.InstancedMesh(leafGeo,leafMat,460),leafSeeds=[];
 fallingLeaves.instanceMatrix.setUsage(T.DynamicDrawUsage);fallingLeaves.frustumCulled=false;fallingLeaves.receiveShadow=true;fallenLeaves.receiveShadow=true;leafGroup.add(fallingLeaves,fallenLeaves);
 const leafColors=[0xc9a235,0xb58234,0xd9bc54,0x93622e,0x9f9a4d];
 // A separate seed leaves the original terrain/tree/animal placement unchanged.
 let leafSeed=20261210;const leafRandom=()=>{leafSeed=(Math.imul(1664525,leafSeed)+1013904223)>>>0;return leafSeed/4294967296;};
 for(let i=0;i<fallingLeaves.count;i++){
  const side=i%2?1:-1;leafSeeds.push({x:side*(7+leafRandom()*22),z:-21+leafRandom()*45,h:leafRandom()*18,phase:leafRandom()*Math.PI*2,speed:.6+leafRandom()*.6,size:.14+leafRandom()*.20});fallingLeaves.setColorAt(i,new T.Color(leafColors[i%leafColors.length]));
 }
 for(let i=0;i<fallenLeaves.count;i++){
  const a=leafRandom()*Math.PI*2,r=5+leafRandom()*28,x=Math.cos(a)*r,z=Math.sin(a)*r;leafDummy.position.set(x,terrainHeight(x,z)+.07,z);leafDummy.rotation.set(-Math.PI/2,leafRandom()*.3,leafRandom()*Math.PI*2);leafDummy.scale.setScalar(.15+leafRandom()*.17);leafDummy.updateMatrix();fallenLeaves.setMatrixAt(i,leafDummy.matrix);fallenLeaves.setColorAt(i,new T.Color(leafColors[i%leafColors.length]));
 }fallenLeaves.computeBoundingSphere();
 function updateLeaves(t){leafSeeds.forEach((s,i)=>{const phase=t*.8+s.phase,y=(s.h-t*s.speed)%18;leafDummy.position.set(s.x+Math.sin(phase*.7)*2.4,terrainHeight(s.x,s.z)+.3+(y+18)%18,s.z+Math.sin(phase*.45)*1.6);leafDummy.rotation.set(Math.sin(phase)*.75,phase*.8,Math.cos(phase*.63)*.7);leafDummy.scale.setScalar(s.size);leafDummy.updateMatrix();fallingLeaves.setMatrixAt(i,leafDummy.matrix);});fallingLeaves.instanceMatrix.needsUpdate=true;}
 updateLeaves(0);
 const ready=Promise.all([faunaReady,floraReady]);
 function setWeather(id){selected=id;snow.value=WEATHER[id].snow;autumn.value=id==='sunny'?1:0;leafGroup.visible=id==='sunny';herd.visible=id==='sunset';mistAmount.value=WEATHER[id].mist;mists.forEach(o=>o.material.uniforms.tint.value.set(...(id==='morning'?[.29,.38,.47]:[.84,.89,.90])));groundMat.normalMap=id==='snow'?snowNormal:normal;groundMat.normalScale.setScalar(id==='snow'?.26:.65);groundFlora.forEach(o=>o.visible=id!=='snow');sunDisc.visible=sunGlow.visible=id==='sunny';sunDisc.position.set(...WEATHER[id].sun).normalize().multiplyScalar(620);sunGlow.position.copy(sunDisc.position);water.material.uniforms.sunColor.value.set(WEATHER[id].key).multiplyScalar(id==='sunny'?2.0:id==='sunset'?1.1:.4);water.material.uniforms.sunDirection.value.set(...WEATHER[id].sun).normalize();water.material.uniforms.waterColor.value.set(id==='snow'?0x526877:id==='sunset'?0x454a41:id==='sunny'?0x485340:0x314c48);water.material.uniforms.distortionScale.value=id==='sunny'?.22:id==='snow'?.08:.14;}
 function update(t,camera){time.value=t;water.material.uniforms.time.value=t*.23;if(leafGroup.visible)updateLeaves(t);smoke.forEach((s,i)=>{const f=(t*.13+i/12)%1;s.position.set(.12+f*f*1.8,2.48+f*3.5,Math.sin(f*4+i)*.15);s.scale.setScalar(.28+f*1.8);s.material.opacity=Math.sin(f*Math.PI)*.12;});for(const a of animals){if(a.head&&a.kind!=='horse'){a.head.quaternion.copy(a.rest);a.head.rotateX(.18+Math.sin(t*.45+a.phase)*.08);}}if(camera)flakes.position.set(camera.position.x,Math.max(0,camera.position.y-12),camera.position.z);}
 setWeather(selected);
 return {root,snow,water,ground,ready,setWeather,update,get state(){return {weather:selected,animalsLoaded,trees:treePositions.length,fullTerrain:true,mistLakeOnly:true,mistHeight:[-.3,1.02],sunVisible:sunDisc.visible,sunPosition:sunDisc.position.toArray(),autumn:autumn.value,fallingLeaves:leafGroup.visible?fallingLeaves.count:0,fallenLeaves:leafGroup.visible?fallenLeaves.count:0,leafSample:leafGroup.visible?Array.from(fallingLeaves.instanceMatrix.array.slice(12,15)):null,snowParticles:4800,snowMaterial:selected==='snow'?'Poly Haven Snow 02':'meadow',environmentTime:time.value};}};
}
