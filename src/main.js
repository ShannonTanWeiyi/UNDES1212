import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {makeExterior} from './exterior.js';
import {WEATHER,terrainHeight} from './landscape.js';
import {loading} from './materials.js';
import {makeDoorstepHorse} from './outdoor-horse.js';
import {skyOrientation,makeIndirectSky} from './lighting.js';

const $=id=>document.getElementById(id),canvas=$('exteriorCanvas'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
let resolveReady,rejectReady;const ready=new Promise((res,rej)=>{resolveReady=res;rejectReady=rej;});ready.catch(()=>{});
let renderer,scene,camera,controls,model,horse,horseTrigger,horsePanelOpen=false,horseCloseTimer,active=true,mode='orbit',weather='sunset',rendered=false,goal=null,frameCount=0;
const home=new T.Vector3(-10,5.2,27),homeTarget=new T.Vector3(0,1.4,0),lookEye=new T.Vector3(-8,1.85,14);
const skies={},ray=new T.Raycaster(),pointer=new T.Vector2();let yaw=0,pitch=0,down=null,dragged=false,lastTime=0,animationTime=0,paused=false;
const api={ready,setWeather,reset,setMode,setActive(value){active=value;if(active)resize();},entrancePoint(){const p=new T.Vector3(.7,1.2,.12);model.door.localToWorld(p);p.project(camera);const r=canvas.getBoundingClientRect();return {x:r.left+(p.x+1)*r.width/2,y:r.top+(1-p.y)*r.height/2};},get state(){return {ready:rendered,weather,mode,active,paused,frameCount,reducedMotion:reduced.matches,camera:camera?.position.toArray(),target:controls?.target.toArray(),yaw,pitch,azimuth:controls?.getAzimuthalAngle(),polar:controls?.getPolarAngle(),distance:controls?.getDistance(),...model?.landscape.state};}};
window.UNDES_3D=api;
// Sample the same landscape and selected weather through a camera just outside
// the rear window. Pixel readback crosses the two WebGL contexts safely.
api.captureWindowView=()=>{
 if(!rendered||!renderer||!scene)return null;
 const width=768,height=640,linear=new T.WebGLRenderTarget(width,height,{type:T.HalfFloatType,depthBuffer:true}),target=new T.WebGLRenderTarget(width,height,{type:T.UnsignedByteType,depthBuffer:false});
 const eye=new T.PerspectiveCamera(66,width/height,.1,1600);eye.position.set(.9,2.25,-3.8);eye.lookAt(20,7,-115);
 const previous=renderer.getRenderTarget(),data=new Uint8Array(width*height*4),quadScene=new T.Scene(),quadCamera=new T.OrthographicCamera(-1,1,1,-1,0,1);
 // Render targets bypass renderer tone mapping. Apply the same AgX exposure
 // explicitly so the photographed window never clips the sky or lake to white.
 const material=new T.ShaderMaterial({uniforms:{source:{value:linear.texture},toneMappingExposure:{value:renderer.toneMappingExposure}},vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D source; varying vec2 vUv;\n#include <tonemapping_pars_fragment>\nvoid main(){gl_FragColor=sRGBTransferOETF(vec4(AgXToneMapping(texture2D(source,vUv).rgb),1.));}',depthTest:false,depthWrite:false,toneMapped:false});
 const geometry=new T.PlaneGeometry(2,2);quadScene.add(new T.Mesh(geometry,material));
 try{renderer.setRenderTarget(linear);renderer.render(scene,eye);renderer.setRenderTarget(target);renderer.render(quadScene,quadCamera);renderer.readRenderTargetPixels(target,0,0,width,height,data);}finally{renderer.setRenderTarget(previous);target.dispose();linear.dispose();material.dispose();geometry.dispose();}
 return {data,width,height,weather};
};
window.UNDES_DOORSTEP_HORSE={get state(){return horse?.state;},command(action){return horse?.command(action)||false;},inspect(){return horse?.inspect();},screenPoint(){if(!horse||!camera)return null;const p=horse.group.localToWorld(new T.Vector3(0,1.1,0)).project(camera),r=canvas.getBoundingClientRect();return {x:r.left+(p.x+1)*r.width/2,y:r.top+(1-p.y)*r.height/2};}};
if(location.hash==='#motion-test')window.__UNDES_HORSE_TEST={advance(seconds){return horse.advance(seconds);},focus(){controls.target.copy(horse.group.position).add(new T.Vector3(0,.85,0));camera.position.copy(controls.target).add(new T.Vector3(3,1,3.8));camera.filmOffset=0;camera.fov=43;camera.updateProjectionMatrix();controls.update();renderer.render(scene,camera);},clearance(){const info=horse.inspect();return {bounds:info?.bounds,state:horse.state};}};
function horseUI(){
 const s=horse?.state;if(!s)return;$('horseAccess').disabled=!s.ready;
 const names={walk:'散步',roll:'躺下翻滚',graze:'低头吃草'};$('horseLiveState').textContent=s.error||`${names[s.mode]}${paused||reduced.matches?' · 静态姿势':''}`;
 document.querySelectorAll('[data-horse-action]').forEach(b=>{b.disabled=!s.ready;b.setAttribute('aria-pressed',String(s.auto?b.dataset.horseAction==='auto':b.dataset.horseAction===s.mode));});
 $('horseResume').hidden=!(paused||reduced.matches);$('horseResume').textContent=reduced.matches?'已按系统偏好减少动态效果':'继续活动';$('horseResume').disabled=reduced.matches;
}
function showHorse(trigger,hover=false,e){if(!horse?.state.ready)return;clearTimeout(horseCloseTimer);horseTrigger=trigger||canvas;const panel=$('horsePanel');if(hover&&horsePanelOpen)return;horsePanelOpen=true;panel.hidden=false;panel.dataset.hover=String(hover);panel.style.left=hover?Math.max(12,Math.min(innerWidth-280,e.clientX+28))+'px':'';panel.style.top=hover?Math.max(90,Math.min(innerHeight-285,e.clientY-70))+'px':'';$('horseAccess').setAttribute('aria-expanded','true');horseUI();if(!hover)$('horseTitle').focus({preventScroll:true});}
function closeHorse(restore=true){clearTimeout(horseCloseTimer);horsePanelOpen=false;$('horsePanel').hidden=true;$('horseAccess').setAttribute('aria-expanded','false');if(restore)horseTrigger?.focus({preventScroll:true});}
function scheduleHorseClose(){if($('horsePanel').dataset.hover!=='true')return;clearTimeout(horseCloseTimer);horseCloseTimer=setTimeout(()=>closeHorse(false),650);}
$('horsePanel').addEventListener('pointerenter',()=>clearTimeout(horseCloseTimer));$('horsePanel').addEventListener('pointerleave',scheduleHorseClose);canvas.addEventListener('pointerleave',scheduleHorseClose);
window.addEventListener('undes:doorstep-horse-state',horseUI);
$('horseAccess').addEventListener('click',e=>{reset();showHorse(e.currentTarget);});$('horseLabel').addEventListener('click',e=>showHorse(e.currentTarget));$('closeHorse').addEventListener('click',()=>closeHorse());
document.querySelectorAll('[data-horse-action]').forEach(b=>b.addEventListener('click',()=>{horse.command(b.dataset.horseAction);horseUI();}));
$('horseResume').addEventListener('click',()=>{if(paused)$('pauseExterior').click();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&horsePanelOpen){e.preventDefault();closeHorse();}});
const setActive=api.setActive;api.setActive=value=>{if(!value)closeHorse(false);setActive(value);};
function notify(text){$('viewAnnouncement').textContent=text;}
function resize(){if(!renderer)return;const r=$('exteriorStage').getBoundingClientRect();if(!r.width||!r.height)return;camera.aspect=r.width/r.height;if(mode==='orbit'){camera.fov=camera.aspect<1?62:43;camera.filmOffset=camera.aspect<1?0:6.2;}camera.updateProjectionMatrix();renderer.setSize(r.width,r.height,false);}
function setMode(next){
 if(!rendered)return;mode=next;goal=null;controls.enabled=mode==='orbit';
 if(mode==='look'){camera.filmOffset=0;camera.position.copy(lookEye);camera.fov=62;const d=new T.Vector3(0,1.7,0).sub(lookEye).normalize();yaw=Math.atan2(d.x,-d.z);pitch=Math.asin(d.y);look();}
 else{camera.filmOffset=6.2;camera.fov=43;camera.position.copy(home);controls.target.copy(homeTarget);controls.update();}
 resize();camera.updateProjectionMatrix();$('viewHelp').textContent=mode==='orbit'?'拖动环绕 · 滚轮靠近':'拖动环视 · 可抬头、低头、转身';
 document.querySelectorAll('[data-view-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.viewMode===mode)));
 notify(mode==='look'?'已切换站立环视，可以查看天空和脚下':'已切换三维环绕，可以绕蒙古包一整圈');
}
function look(){camera.lookAt(camera.position.clone().add(new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))));}
function reset(){if(!rendered)return;setMode('orbit');notify('已回到湖边初始视角');}
async function setWeather(id){
 if(!WEATHER[id])return;await ready;weather=id;const v=WEATHER[id];scene.background=skies[id].hdr;scene.environment=skies[id].env;
 scene.backgroundRotation.copy(skyOrientation(id,v.sun));scene.environmentRotation.copy(scene.backgroundRotation);scene.backgroundIntensity=v.sky;
 scene.environmentIntensity=v.environment;scene.fog.color.set(v.fog);scene.fog.density=v.density;
 renderer.toneMappingExposure=v.exposure;api.key.color.set(v.key);api.key.intensity=v.power;api.key.position.copy(api.key.target.position).addScaledVector(new T.Vector3(...v.sun).normalize(),85);api.key.shadow.radius=v.penumbra;api.hemi.intensity=v.hemi;api.hemi.color.set(v.ambient);api.hemi.groundColor.set(id==='snow'?0xa2acb1:0x5f594c);
 model.landscape.setWeather(id);notify('外景已切换为'+v.name);
}
function hitGer(e){const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const hit=ray.intersectObject(model.ger,true)[0];if(!hit)return false;const land=ray.intersectObject(model.landscape.ground)[0];return !land||land.distance>hit.distance;}
function hitHorse(e){const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const hit=horse?.hit(ray);if(!hit)return false;const obstruction=ray.intersectObjects([model.ger,model.landscape.ground],true)[0];return !obstruction||hit.distance<obstruction.distance;}
function setupInput(){
 canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;down={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY};dragged=false;goal=null;canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';});
 canvas.addEventListener('pointermove',e=>{if(!down){const horseHit=hitHorse(e);canvas.style.cursor=horseHit||hitGer(e)?'pointer':'grab';if(horseHit&&e.pointerType!=='touch')showHorse(canvas,true,e);else scheduleHorseClose();return;}if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>5)dragged=true;if(mode==='look'&&dragged){yaw-=(e.clientX-down.lx)*.004;pitch=T.MathUtils.clamp(pitch+(e.clientY-down.ly)*.003,-Math.PI/2+.001,Math.PI/2-.001);look();}down.lx=e.clientX;down.ly=e.clientY;});
 canvas.addEventListener('pointerup',e=>{if(down&&!dragged){if(hitHorse(e))showHorse(canvas,e.pointerType!=='touch',e);else if(hitGer(e))window.dispatchEvent(new Event('undes:enter'));}down=null;canvas.style.cursor='grab';});canvas.addEventListener('pointercancel',()=>{down=null;dragged=false;});
 canvas.addEventListener('wheel',e=>{if(mode==='look'){e.preventDefault();camera.fov=T.MathUtils.clamp(camera.fov+e.deltaY*.03,32,85);camera.updateProjectionMatrix();}},{passive:false});
 canvas.addEventListener('keydown',e=>{
  if(e.key==='Enter'){window.dispatchEvent(new Event('undes:enter'));return;}if(e.key==='Home'){e.preventDefault();reset();return;}
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','_'].includes(e.key))return;e.preventDefault();
  if(mode==='look'){if(e.key==='ArrowLeft')yaw+=.14;if(e.key==='ArrowRight')yaw-=.14;if(e.key==='ArrowUp')pitch+=.12;if(e.key==='ArrowDown')pitch-=.12;pitch=T.MathUtils.clamp(pitch,-Math.PI/2+.001,Math.PI/2-.001);if('+=-_'.includes(e.key))camera.fov=T.MathUtils.clamp(camera.fov+('+-'.indexOf(e.key)===0||e.key==='='?-4:4),32,85);camera.updateProjectionMatrix();look();}
  else{const s=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));if(e.key==='ArrowLeft')s.theta-=.18;if(e.key==='ArrowRight')s.theta+=.18;if(e.key==='ArrowUp')s.phi-=.12;if(e.key==='ArrowDown')s.phi+=.12;if(e.key==='+'||e.key==='=')s.radius*=.88;if(e.key==='-'||e.key==='_')s.radius*=1.12;s.phi=T.MathUtils.clamp(s.phi,controls.minPolarAngle,controls.maxPolarAngle);s.radius=T.MathUtils.clamp(s.radius,controls.minDistance,controls.maxDistance);camera.position.setFromSpherical(s).add(controls.target);controls.update();}
 });
 document.querySelectorAll('[data-view-mode]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.viewMode)));
 $('resetExterior').addEventListener('click',reset);
 $('fullscreenExterior').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{notify('浏览器没有允许全屏；仍可拖动查看场景。');}});
 document.addEventListener('fullscreenchange',()=>{$('fullscreenExterior').setAttribute('aria-pressed',String(!!document.fullscreenElement));$('fullscreenExterior').setAttribute('aria-label',document.fullscreenElement?'退出全屏':'全屏查看外景');resize();});
 $('pauseExterior').addEventListener('click',()=>{paused=!paused;$('pauseExterior').setAttribute('aria-pressed',String(paused));$('pauseExterior').setAttribute('aria-label',paused?'继续环境动效':'暂停环境动效');$('pauseExterior').querySelector('use').setAttribute('href',paused?'#i-play':'#i-pause');notify(paused?'大胖橘与环境动效已暂停':'大胖橘与环境动效已继续');horseUI();});
}
function animate(ms){
 requestAnimationFrame(animate);if(!active||document.hidden||!renderer)return;
 const dt=Math.min(.05,(ms-lastTime)/1000);if(ms-lastTime<30)return;lastTime=ms;
 if(!paused&&!reduced.matches)animationTime+=dt;
 if(mode==='orbit'){
  controls.update();const minY=Math.max(.3,terrainHeight(camera.position.x,camera.position.z)+.65);if(camera.position.y<minY)camera.position.y=minY;
  // Keep the lens outside the ger rather than orbiting through its wall.
  const d=Math.hypot(camera.position.x,camera.position.z);if(d<4.1&&camera.position.y<4.6){camera.position.x*=4.1/Math.max(.01,d);camera.position.z*=4.1/Math.max(.01,d);}camera.lookAt(controls.target);
 }
 horse?.update(dt,paused||reduced.matches);
 model.landscape.update(reduced.matches?0:animationTime,camera);renderer.render(scene,camera);frameCount++;
 if(horse?.state.ready){const p=horse.labelPoint(camera);let visible=p.z>-1&&p.z<1&&Math.abs(p.x)<.92&&Math.abs(p.y)<.85;
  if(visible){const center=horse.group.localToWorld(new T.Vector3(0,1.1,0)),direction=center.clone().sub(camera.position),distance=direction.length();ray.set(camera.position,direction.normalize());const wall=ray.intersectObject(model.ger,true)[0];visible=!wall||wall.distance>distance;}
  $('horseLabel').hidden=true;}
}
async function boot(){try{
 renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.toneMapping=T.AgXToneMapping;renderer.outputColorSpace=T.SRGBColorSpace;
 scene=new T.Scene();scene.background=new T.Color(0xc5d0d0);scene.fog=new T.FogExp2(0xb8c4c4,.0015);
 camera=new T.PerspectiveCamera(43,innerWidth/innerHeight,.1,1600);camera.filmOffset=6.2;camera.position.copy(home);
 controls=new OrbitControls(camera,canvas);controls.enableDamping=!reduced.matches;controls.dampingFactor=.09;controls.enablePan=false;controls.minAzimuthAngle=-Infinity;controls.maxAzimuthAngle=Infinity;controls.minPolarAngle=.055;controls.maxPolarAngle=Math.PI/2-.015;controls.minDistance=13;controls.maxDistance=130;controls.target.copy(homeTarget);controls.rotateSpeed=.55;controls.zoomSpeed=.8;controls.update();
 const hemi=new T.HemisphereLight(0xffe7cb,0x706b4f,1);scene.add(hemi);api.hemi=hemi;
 const key=new T.DirectionalLight(0xffdfb4,3);key.position.set(-60,24,-42);key.target.position.set(0,1,3);key.castShadow=true;key.shadow.mapSize.set(4096,4096);Object.assign(key.shadow.camera,{left:-25,right:25,top:25,bottom:-25,near:.5,far:175});key.shadow.bias=-.000035;key.shadow.normalBias=.012;key.shadow.radius=3;scene.add(key,key.target);api.key=key;
 model=makeExterior(scene,()=>{});model.ger.userData.clickable=true;
 horse=makeDoorstepHorse(scene);
 const pmrem=new T.PMREMGenerator(renderer);pmrem.compileEquirectangularShader();const hdrLoader=new HDRLoader(loading);
 const skyPromise=Promise.all(Object.keys(WEATHER).map(async id=>{const hdr=await hdrLoader.loadAsync('assets/nature/'+id+'.hdr');
  if(id==='morning'){const data=hdr.image.data,half=hdr.type===T.HalfFloatType;for(let i=0;i<data.length;i+=4){const rgb=[0,1,2].map(k=>half?T.DataUtils.fromHalfFloat(data[i+k]):data[i+k]),l=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];for(let k=0;k<3;k++){const v=l*[.20,.40,.72][k];data[i+k]=half?T.DataUtils.toHalfFloat(v):v;}}hdr.needsUpdate=true;}
  hdr.mapping=T.EquirectangularReflectionMapping;const indirect=makeIndirectSky(hdr),env=pmrem.fromEquirectangular(indirect).texture;indirect.dispose();skies[id]={hdr,env};}));
 const texturePromise=new Promise((resolve,reject)=>{loading.onLoad=resolve;loading.onError=url=>reject(new Error('素材加载失败：'+url.slice(0,120)));});
 resize();addEventListener('resize',resize);new ResizeObserver(resize).observe($('exteriorStage'));
 await Promise.all([skyPromise,model.landscape.ready,horse.ready,texturePromise]);pmrem.dispose();
 rendered=true;setupInput();canvas.setAttribute('aria-busy','false');resolveReady();requestAnimationFrame(animate);setWeather('sunset');
 }catch(err){rejectReady(err);$('viewAnnouncement').textContent='三维场景加载失败，可重新加载或进入室内。';console.error(err);}}
boot();
if(location.hash==='#motion-test'){
 window.__UNDES_HORSE_TEST={...window.__UNDES_HORSE_TEST,advance(seconds){if(!horse?.state.ready||!paused&&!reduced.matches)throw Error('Pause a loaded exterior before testing.');const result=horse.advance(seconds);horse.update(0,true);renderer.render(scene,camera);return result;}};
 window.__UNDES_LIGHTING_TEST={inspect(){const v=WEATHER[weather];return {weather,sun:new T.Vector3(...v.sun).normalize().toArray(),key:api.key.position.clone().sub(api.key.target.position).normalize().toArray(),water:model.landscape.water.material.uniforms.sunDirection.value.toArray(),skyRotation:scene.backgroundRotation.toArray(),environmentRotation:scene.environmentRotation.toArray(),shadowMap:api.key.shadow.mapSize.toArray(),exposure:renderer.toneMappingExposure,environment:scene.environmentIntensity,frame:frameCount};},lookAtLight(){setMode('look');const d=new T.Vector3(...WEATHER[weather].sun).normalize();yaw=Math.atan2(d.x,-d.z);pitch=Math.asin(d.y);look();}};
}
