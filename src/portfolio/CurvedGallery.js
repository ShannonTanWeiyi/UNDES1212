import * as THREE from 'three';
const TAU=Math.PI*2,STEP=TAU/36,PW=1.36,PH=PW*763/567,PY=1.95;
const smallQuery='(max-width:819px), (orientation:portrait) and (max-width:1100px), (orientation:landscape) and (max-height:500px)';
const nearest=(angle,from)=>from+Math.atan2(Math.sin(angle-from),Math.cos(angle-from));

export class CurvedGallery{
 constructor(host,items,{onFocus,onOpen,onError}){
  Object.assign(this,{host,items,onFocus,onOpen,onError});this.dead=false;this.active=true;this.focused=null;this.ray=new THREE.Raycaster();this.ndc=new THREE.Vector2();this.planes=[];this.textures=new Set();this.geometries=new Set();this.materials=new Set();this.abort=new AbortController();this.reduced=matchMedia('(prefers-reduced-motion:reduce)');
  this.scene=new THREE.Scene();this.scene.background=new THREE.Color('#f5eee4');this.scene.fog=new THREE.Fog('#f5eee4',10,46);
  this.camera=new THREE.PerspectiveCamera(56,1,.05,100);
  this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.NoToneMapping;
  this.canvas=this.renderer.domElement;this.canvas.setAttribute('aria-label','弧形作品画廊。使用下方前后按钮浏览，或切换列表。');this.canvas.tabIndex=-1;host.append(this.canvas);
  this.build();this.resize();this.pose=this.walk(this.offset+.16);this.pose.r-=.35;this.target=this.offset;
  this.glide(this.walk(this.offset),1.4,true);this.install();this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);
  this.last=performance.now();this.frame=requestAnimationFrame(t=>this.tick(t));
 }
 texture(canvas){const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=this.renderer.capabilities.getMaxAnisotropy();this.textures.add(t);return t;}
 canvasTexture(w,h,paint){const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);return this.texture(c);}
 mesh(geometry,options,parent=this.scene){this.geometries.add(geometry);const m=new THREE.MeshBasicMaterial(options);this.materials.add(m);const mesh=new THREE.Mesh(geometry,m);parent.add(mesh);return mesh;}
 gradient(stops){return this.canvasTexture(4,256,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);stops.forEach(([a,b])=>g.addColorStop(a,b));c.fillStyle=g;c.fillRect(0,0,w,h);});}
 build(){
  const outer=this.mesh(new THREE.CylinderGeometry(18,18,6.2,160,1,true),{map:this.gradient([[0,'#eadcca'],[.2,'#f9f0e6'],[.6,'#f9f0e6'],[.86,'#f1e3d2'],[1,'#ddc7ad']]),side:THREE.BackSide});outer.position.y=3.1;
  const inner=this.mesh(new THREE.CylinderGeometry(12.2,12.2,6.2,120,1,true),{map:this.gradient([[0,'#f1e5d6'],[.3,'#fff8ef'],[.8,'#f6eee3'],[1,'#e7d4bd']])});inner.position.y=3.1;
  const floor=this.mesh(new THREE.CircleGeometry(18,160),{map:this.canvasTexture(512,512,(c,w)=>{const g=c.createRadialGradient(256,256,256*12.2/18,256,256,256);g.addColorStop(0,'#a65c42');g.addColorStop(.55,'#bd7757');g.addColorStop(1,'#af674c');c.fillStyle=g;c.fillRect(0,0,w,w);})});floor.rotation.x=-Math.PI/2;
  const roof=this.mesh(new THREE.CircleGeometry(18,160),{side:THREE.BackSide,map:this.canvasTexture(512,512,(c)=>{for(let i=0;i<48;i++){c.beginPath();c.moveTo(256,256);c.arc(256,256,365,i*TAU/48,(i+1)*TAU/48);c.closePath();c.fillStyle=i%2?'#e2d2bf':'#f8f1e7';c.fill();}})});roof.rotation.x=-Math.PI/2;roof.position.y=6.2;
  this.art=this.items.map((item,i)=>{
   const t=this.canvasTexture(600,800,c=>{c.fillStyle='#e1d9cd';c.fillRect(0,0,600,800);});
   const img=new Image();img.onload=()=>{if(this.dead)return;const c=t.image,x=c.getContext('2d'),s=Math.min(600/img.width,800/img.height);x.fillStyle='#eee8df';x.fillRect(0,0,600,800);x.drawImage(img,(600-img.width*s)/2,(800-img.height*s)/2,img.width*s,img.height*s);t.needsUpdate=true;};img.onerror=()=>{if(!this.dead){const c=t.image.getContext('2d');c.fillStyle='#28231f';c.font='26px Arial';c.fillText('图片暂时无法加载',50,400);t.needsUpdate=true;}};img.src=item.previewSrc||item.src;return t;
  });
  this.labels=this.items.map(item=>this.canvasTexture(640,260,c=>{c.fillStyle='#30271f';c.font='500 40px Arial';c.fillText(item.title,26,78,580);c.font='28px Arial';c.fillText(item.artist|| (item.pending?'真实作品待上传':'UNDES / ARCHIVE'),26,136,580);c.fillStyle='#726554';c.font='23px Arial';c.fillText(item.record?'OFFICIAL PREVIEW · 官方试听':item.year||'SELECTED WORK',26,200);}));
  const shadow=this.canvasTexture(128,128,c=>{const g=c.createRadialGradient(64,64,15,64,64,64);g.addColorStop(0,'rgba(60,35,20,.24)');g.addColorStop(1,'rgba(60,35,20,0)');c.fillStyle=g;c.fillRect(0,0,128,128);});
  const frameGeo=new THREE.BoxGeometry(PW+.07,PH+.07,.06),printGeo=new THREE.PlaneGeometry(PW,PH),labelGeo=new THREE.PlaneGeometry(.92,.92*260/640),shadowGeo=new THREE.PlaneGeometry(PW*1.25,PH*1.18);
  const add=(th,outer,i)=>{
   const g=new THREE.Group(),r=outer?17.98:12.22;g.position.set(Math.cos(th)*r,0,Math.sin(th)*r);g.lookAt(outer?new THREE.Vector3():g.position.clone().multiplyScalar(2));this.scene.add(g);
   const sh=this.mesh(shadowGeo,{map:shadow,transparent:true,depthWrite:false},g);sh.position.set(.05,PY-.06,.01);
   const f=this.mesh(frameGeo,{color:'#876e4e'},g);f.position.set(0,PY,.045);
   const p=this.mesh(printGeo,{map:this.art[i]},g);p.position.set(0,PY,.077);p.userData={index:i,th,outer};this.planes.push(p);
   const l=this.mesh(labelGeo,{map:this.labels[i],transparent:true},g);l.position.set(-PW/2+.46,PY-PH/2-.42,.02);
  };
  for(let i=0;i<36;i++)add(i*STEP,true,i%this.items.length);
  for(let i=0;i<24;i++)add((i+.5)*TAU/24,false,(i+4)%this.items.length);
 }
 resize(){
  const {width:w,height:h}=this.host.getBoundingClientRect();if(!w||!h||w===this.width&&h===this.height)return;this.width=w;this.height=h;
  this.small=matchMedia(smallQuery).matches;this.portrait=this.small&&h>w;this.offset=.14+(this.portrait?.9*STEP:0);
  this.renderer.setSize(w,h);this.camera.aspect=w/h;this.camera.fov=w>=h?56:70;this.camera.updateProjectionMatrix();
  if(this.pose){this.pose=this.focused?this.focusPose(this.focused):this.walk(this.pose.th);this.transition=null;this.target=this.pose.th;this.apply();}
 }
 walk(th){return {th,r:this.portrait?15.4:15.6,yaw:this.portrait?-.42:-.3,y:this.portrait?1.9:1.92,pitch:this.portrait?-.1:-.12};}
 focusPose(mesh){const d=mesh.userData;return {th:nearest(d.th,this.pose.th),r:d.outer?18-(this.portrait?5.2:4.26):12.2+(this.portrait?5.2:4.26),yaw:d.outer?Math.PI/2:-Math.PI/2,y:PY-(this.portrait?1.05:.52),pitch:0};}
 glide(to,duration=.95,intro=false){this.transition={from:{...this.pose},to,start:performance.now(),duration:this.reduced.matches?0:duration*1000,intro};if(this.reduced.matches){this.pose={...to};this.transition=null;this.apply();}}
 focus(mesh){this.focused=mesh;this.target=nearest(mesh.userData.th,this.pose.th);this.glide(this.focusPose(mesh));this.onFocus(mesh.userData.index,true);}
 focusIndex(index){const copies=this.planes.filter(p=>p.userData.index===index&&p.userData.outer);const mesh=copies.sort((a,b)=>Math.abs(nearest(a.userData.th,this.pose.th)-this.pose.th)-Math.abs(nearest(b.userData.th,this.pose.th)-this.pose.th))[0];if(mesh)this.focus(mesh);}
 back(){if(!this.focused)return false;this.focused=null;this.target=this.pose.th+this.offset;this.glide(this.walk(this.target));this.onFocus(0,false);return true;}
 step(d){if(this.back())return;this.transition=null;this.target=(Math.round((this.target-this.offset)/STEP)-d)*STEP+this.offset;}
 hit(e){const r=this.canvas.getBoundingClientRect();this.ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);this.ray.setFromCamera(this.ndc,this.camera);return this.ray.intersectObjects(this.planes)[0]?.object;}
 rect(mesh=this.focused){if(!mesh)return null;this.scene.updateMatrixWorld(true);this.camera.updateMatrixWorld();const r=this.canvas.getBoundingClientRect();const points=[[-PW/2,-PH/2],[PW/2,-PH/2],[-PW/2,PH/2],[PW/2,PH/2]].map(([x,y])=>mesh.localToWorld(new THREE.Vector3(x,y,0)).project(this.camera));const xs=points.map(p=>(p.x+1)*r.width/2+r.left),ys=points.map(p=>(1-p.y)*r.height/2+r.top);return {left:Math.min(...xs),top:Math.min(...ys),width:Math.max(...xs)-Math.min(...xs),height:Math.max(...ys)-Math.min(...ys)};}
 openFocused(){if(this.focused&&!this.transition)this.onOpen(this.focused.userData.index,this.rect());}
 install(){
  const opt={signal:this.abort.signal};let drag=null;
  this.canvas.addEventListener('wheel',e=>{if(!this.active)return;e.preventDefault();if(this.back())return;this.transition=null;this.target-=e.deltaY*(e.deltaMode===1?33:1)*.0016;},{...opt,passive:false});
  this.canvas.addEventListener('pointerdown',e=>{if(!this.active||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,th:this.target,moved:false};this.canvas.setPointerCapture(e.pointerId);},opt);
  this.canvas.addEventListener('pointermove',e=>{if(!this.active)return;if(!drag){this.canvas.style.cursor=this.hit(e)?'pointer':'grab';return;}if(drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>6){if(!drag.moved&&this.focused){this.back();drag.th=this.target;}drag.moved=true;this.transition=null;this.canvas.style.cursor='grabbing';this.target=drag.th+(Math.abs(dx)>Math.abs(dy)?dx:dy)*(this.small?.0042:.0022);}},opt);
  const finish=e=>{if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;if(this.canvas.hasPointerCapture(e.pointerId))this.canvas.releasePointerCapture(e.pointerId);if(e.type==='pointercancel'||d.moved||!this.active)return;const hit=this.hit(e);if(!hit){this.back();return;}if(hit===this.focused)this.openFocused();else this.focus(hit);};
  this.canvas.addEventListener('pointerup',finish,opt);this.canvas.addEventListener('pointercancel',finish,opt);
  this.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.onError?.();},opt);
 }
 apply(){const p=this.pose,t=new THREE.Vector3(Math.sin(p.th),0,-Math.cos(p.th)),n=new THREE.Vector3(Math.cos(p.th),0,Math.sin(p.th));this.camera.position.set(p.r*Math.cos(p.th),p.y,p.r*Math.sin(p.th));this.camera.lookAt(this.camera.position.clone().addScaledVector(t,Math.cos(p.yaw)).addScaledVector(n,Math.sin(p.yaw)).add(new THREE.Vector3(0,p.pitch,0)));this.camera.updateMatrixWorld();}
 tick(now){if(this.dead)return;const dt=Math.min(.1,(now-this.last)/1000);this.last=now;
  if(this.active&&!document.hidden){
   if(this.transition){const tr=this.transition,t=tr.duration?Math.min(1,(now-tr.start)/tr.duration):1;for(const k of ['th','r','yaw','y','pitch']){const e=tr.intro?(t===1?1:1-Math.pow(2,-10*t)):1-Math.pow(1-t,k==='th'?4:k==='yaw'?2:3);this.pose[k]=tr.from[k]+(tr.to[k]-tr.from[k])*e;}if(t===1)this.transition=null;}
   else if(!this.focused){this.pose.th=this.reduced.matches?this.target:this.pose.th+(this.target-this.pose.th)*(1-Math.exp(-dt/.36));const w=this.walk(this.pose.th);Object.assign(this.pose,w);}
   this.apply();this.renderer.render(this.scene,this.camera);
  }this.frame=requestAnimationFrame(t=>this.tick(t));
 }
 setActive(active){this.active=active;}
 dispose(){this.dead=true;cancelAnimationFrame(this.frame);this.abort.abort();this.observer.disconnect();this.geometries.forEach(g=>g.dispose());this.materials.forEach(m=>m.dispose());this.textures.forEach(t=>t.dispose());this.renderer.dispose();this.renderer.forceContextLoss();this.canvas.remove();}
 get state(){return {focus:this.focused?.userData.index??null,pose:{...this.pose},target:this.target,transition:!!this.transition,prints:this.planes.length,active:this.active};}
}
