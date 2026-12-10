/*! CircularGallery — React Bits, Copyright (c) 2026 David Haz.
 * MIT + Commons Clause; see REACT-BITS-LICENSE.md.
 * Adapted from the user-supplied JavaScript + CSS source: local fonts/items,
 * archive lifecycle, error fallback and engine controls. */
'use client';
import {useEffect,useRef,useState} from 'react';
import './CircularGallery.css';
const SEGMENTS_X=32,SEGMENTS_Y=24,WORLD_HEIGHT=16.57;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,ease=v=>v*v*(3-2*v),wrap=(v,n)=>((v%n)+n)%n;
const VERTEX=`#version 300 es
in vec2 aPosition;
uniform vec2 uResolution, uCenter, uSize;
uniform float uAngle, uPad, uWave, uWaveTime, uFocal;
out vec2 vLocal;
void main(){
 vec2 local=aPosition*(uSize+2.0*uPad);
 vec2 unit=local/max(uSize,vec2(1.0));
 float z=uWave*(sin(unit.x*4.0+uWaveTime)+cos(unit.y*2.0+uWaveTime))*.5;
 float depth=uFocal/max(uFocal-z,1.0);
 float c=cos(uAngle),s=sin(uAngle);
 vec2 turned=vec2(c*local.x-s*local.y,s*local.x+c*local.y);
 vLocal=local;gl_Position=vec4((uCenter+turned*depth)/(uResolution*.5),0.0,1.0);
}`;
const FRAGMENT=`#version 300 es
precision highp float;
uniform sampler2D uTexture;
uniform vec2 uResolution,uSize,uShadowOffset;
uniform float uRadius,uImageAspect,uReady,uGray,uDim,uAlpha,uRing,uRingWidth,uRingGap,uFade,uShadow,uBlur;
uniform vec3 uPlaceholder,uRingColor;
in vec2 vLocal;
out vec4 outColor;
float roundBox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.0))+min(max(q.x,q.y),0.0)-r;}
float smoother(float x){x=clamp(x,0.0,1.0);return x*x*x*(x*(x*6.0-15.0)+10.0);}
float edgeFade(){if(uFade<=0.0)return 1.0;float u=gl_FragCoord.x/uResolution.x;return smoother(u/uFade)*smoother((1.0-u)/uFade);}
void main(){
 vec2 extent=uSize*.5;
 if(uShadow>0.0){float d=roundBox(vLocal-uShadowOffset,extent,uRadius);float a=uShadow*(1.0-smoothstep(-uBlur,uBlur,d))*uAlpha*edgeFade();outColor=vec4(0.0,0.0,0.0,a);return;}
 float d=roundBox(vLocal,extent,uRadius),pixel=max(length(vec2(dFdx(d),dFdy(d))),1e-4),cover=clamp(.5-d/pixel,0.0,1.0);
 vec2 uv=vLocal/uSize+.5;
 float aspect=uSize.x/uSize.y;
 vec2 crop=aspect>uImageAspect?vec2(1.0,uImageAspect/aspect):vec2(aspect/uImageAspect,1.0);
 vec3 image=texture(uTexture,(uv-.5)*crop+.5).rgb,color=mix(uPlaceholder,image,uReady);
 float luma=dot(color,vec3(.2126,.7152,.0722));color=mix(color,vec3(luma),uGray)*(1.0-uDim);
 float body=cover*mix(.08,1.0,uReady),band=abs(d-uRingGap-uRingWidth*.5)-uRingWidth*.5,ring=clamp(.5-band/pixel,0.0,1.0)*uRing;
 vec4 card=vec4(color*body,body),outline=vec4(uRingColor*ring,ring);outColor=(card+outline*(1.0-card.a))*uAlpha*edgeFade();
}`;
const link=gl=>{
 const compile=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(gl.getShaderParameter(s,gl.COMPILE_STATUS))return s;gl.deleteShader(s);return null;};
 const vertex=compile(gl.VERTEX_SHADER,VERTEX),fragment=compile(gl.FRAGMENT_SHADER,FRAGMENT),program=gl.createProgram();
 if(!vertex||!fragment||!program){if(vertex)gl.deleteShader(vertex);if(fragment)gl.deleteShader(fragment);if(program)gl.deleteProgram(program);return null;}
 gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.bindAttribLocation(program,0,'aPosition');gl.linkProgram(program);gl.deleteShader(vertex);gl.deleteShader(fragment);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);return null;}
 const uniforms={};for(let i=0;i<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);i++){const info=gl.getActiveUniform(program,i);if(info)uniforms[info.name]=gl.getUniformLocation(program,info.name);}return {program,uniforms};
};
export default function CircularGallery({items=[],bend=3,textColor='#ffffff',borderRadius=.05,font='500 30px system-ui',scrollSpeed=2,scrollEase=.05,itemSize=1,itemAspect=.78,gap=.26,wave=1,fadeEdges=.12,shadow=.25,grayscale=false,showTitles=true,snap=true,autoScroll=0,openOnClick=true,intro=true,onItemClick,onActiveChange,onOpenChange,onError,dpr,className='',style,apiRef,running=true,...rest}){
 const containerRef=useRef(null),canvasRef=useRef(null),labelsRef=useRef(null),captionRef=useRef(null),buttonsRef=useRef([]),engineRef=useRef(null);
 const [active,setActive]=useState(0),[open,setOpen]=useState(false),[unavailable,setUnavailable]=useState(false);
 const settingsRef=useRef({});settingsRef.current={items,bend,textColor,borderRadius:clamp(borderRadius,0,.5),font,scrollSpeed:Math.max(0,scrollSpeed),scrollEase:clamp(scrollEase,.001,1),itemSize:clamp(itemSize,.2,2),itemAspect:clamp(itemAspect,.2,5),gap:Math.max(0,gap),wave:Math.max(0,wave),fadeEdges:clamp(fadeEdges,0,.5),shadow:clamp(shadow,0,1),grayscale,showTitles,snap,autoScroll,openOnClick,intro,onItemClick,onActiveChange,onOpenChange,onError,dpr,running};
 useEffect(()=>{
  const container=containerRef.current,canvas=canvasRef.current,labelLayer=labelsRef.current,caption=captionRef.current;
  const fail=()=>{setUnavailable(true);settingsRef.current.onError?.();};
  let gl;try{gl=canvas?.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false});}catch{}
  if(!container||!gl){fail();return;}
  const program=link(gl);if(!program){fail();return;}const u=program.uniforms;
  const vertices=[],indices=[];for(let y=0;y<=SEGMENTS_Y;y++)for(let x=0;x<=SEGMENTS_X;x++)vertices.push(x/SEGMENTS_X-.5,y/SEGMENTS_Y-.5);
  for(let y=0;y<SEGMENTS_Y;y++)for(let x=0;x<SEGMENTS_X;x++){const a=y*(SEGMENTS_X+1)+x,b=a+1,c=a+SEGMENTS_X+1,d=c+1;indices.push(a,b,d,a,d,c);}
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  const vertexBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  const indexBuffer=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
  const anisotropy=gl.getExtension('EXT_texture_filter_anisotropic'),blank=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,blank);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  const probe=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),colorCache=new Map();
  const parse=value=>{if(colorCache.has(value))return colorCache.get(value);let rgb=[1,1,1];if(probe){probe.clearRect(0,0,1,1);probe.fillStyle='#ffffff';probe.fillStyle=value;probe.fillRect(0,0,1,1);const [r,g,b]=probe.getImageData(0,0,1,1).data;rgb=[r/255,g/255,b/255];}colorCache.set(value,rgb);return rgb;};
  const preference=matchMedia('(prefers-reduced-motion:reduce)');let reduce=preference.matches;
  const textures=new Map(),view={width:1,height:1,ratio:1},state={scroll:0,target:0,velocity:0,open:0,openTarget:0,intro:settingsRef.current.intro&&!reduce?0:1,waveTime:0,ring:0,keyboard:false,hovered:null,hover:new Map(),focus:new Map(),drag:null,lastInput:0,active:0,spacing:1};
  let cards=[],pool=[],raf=0,last=0,visible=true,snapTimer=0,lastItems=null,typing=false,alive=true,resizePending=false;
  function wake(){if(alive&&!raf&&visible&&!document.hidden&&settingsRef.current.running)raf=requestAnimationFrame(frame);}
  const textureFor=url=>{
   if(textures.has(url))return textures.get(url);
   const entry={texture:null,aspect:1,ready:0,loaded:false};textures.set(url,entry);const image=new Image();entry.image=image;image.crossOrigin='anonymous';image.decoding='async';
   image.onload=()=>{if(!alive||!textures.has(url))return;const texture=gl.createTexture();try{gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(anisotropy)gl.texParameterf(gl.TEXTURE_2D,anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));entry.texture=texture;entry.aspect=image.naturalWidth/Math.max(1,image.naturalHeight);entry.loaded=true;wake();}catch{gl.deleteTexture(texture);fail();}};
   image.onerror=()=>{if(alive)fail();};image.src=url;return entry;
  };
  const measure=()=>{const s=settingsRef.current,h=.6*view.height*s.itemSize,w=h*s.itemAspect,scale=Math.min(1,view.width*.82/w);return {w:w*scale,h:h*scale,spacing:w*scale*(1+s.gap)};};
  const arcOf=x=>{const s=settingsRef.current;if(!s.bend)return {y:0,angle:0};const depth=Math.abs(s.bend)*view.height/WORLD_HEIGHT,half=Math.max(view.width,view.height*1.9)/2,radius=(half*half+depth*depth)/(2*depth),reach=Math.min(Math.abs(x),half,radius*.999),arc=radius-Math.sqrt(radius*radius-reach*reach),angle=Math.sign(x)*Math.asin(reach/radius);return s.bend>0?{y:-arc,angle:-angle}:{y:arc,angle};};
  const captionSize=()=>clamp(view.height*.045,15,22);
  const layout=()=>{
   const s=settingsRef.current,list=s.items,count=list.length,{w,h,spacing}=measure();state.spacing=spacing;
   const introEase=1-Math.pow(1-state.intro,3),scroll=state.scroll+(1-introEase)*spacing*1.6,margin=Math.max(20,Math.min(view.width,view.height)*.06),baseLabel=h*.072*(parseFloat(s.font.match(/(\d+(?:\.\d+)?)px/)?.[1]||30)/30);
   const openFrame=item=>{const aspect=textureFor(item.image).aspect||w/h,titleSpace=item.text&&s.showTitles?captionSize()*2.4:0,captionSpace=titleSpace+(item.description?52:0),width=Math.min(view.width-margin*2,Math.max(30,view.height-margin*2-captionSpace)*aspect);return {width,height:width/aspect,y:captionSpace/2,titleSpace};};
   const activeFrame=openFrame(list[wrap(state.active,count)]),spread=Math.max(0,activeFrame.width/2-w/2),activeX=state.active*spacing-scroll,first=Math.floor((scroll-view.width/2-spacing*2)/spacing),lastSlot=Math.ceil((scroll+view.width/2+spacing*2)/spacing),next=[];let lead=null;
   for(let slot=first;slot<=lastSlot;slot++){
    const index=wrap(slot,count),item=list[index],entry=textureFor(item.image),focus=ease(state.focus.get(slot)||0);let x=slot*spacing-scroll;x+=Math.sign(x-activeX)*state.open*(1-focus)*spread;
    const arc=arcOf(x),frame=focus>0?openFrame(item):activeFrame,order=Math.abs(slot*spacing-state.scroll)/spacing,shown=ease(clamp(state.intro*2.2-order*.22,0,1)),hover=state.hover.get(slot)||0,lift=1+hover*.04*(1-focus);
    const card={slot,index,item,entry,x:mix(x,0,focus),y:mix(arc.y,frame.y,focus)-(1-shown)*h*.18,angle:arc.angle*(1-focus),w:mix(w,frame.width,focus)*lift,h:mix(h,frame.height,focus)*lift,radius:s.borderRadius*Math.min(w,h),alpha:shown*mix(1,.12,state.open*(1-focus)),dim:state.open*(1-focus)*.4,gray:s.grayscale?1-Math.max(hover,focus,slot===state.active?state.ring:0):0,focus,labelAlpha:mix(1-state.open,1,focus),labelSize:mix(baseLabel,captionSize(),focus),frame};
    if(!lead||focus>lead.focus)lead=card;next.push(card);
   }
   next.sort((a,b)=>a.focus-b.focus||Math.abs(b.x)-Math.abs(a.x));cards=next;const frame=lead&&lead.focus>0?lead.frame:activeFrame;return {w,h,spacing,openH:frame.height,openY:frame.y,titleSpace:frame.titleSpace};
  };
  const draw=metrics=>{
   const s=settingsRef.current,ratio=view.ratio,speed=Math.min(Math.abs(state.velocity)/Math.max(metrics.spacing*4,1),1),wavePx=reduce?0:s.wave*speed*view.height*.08*ratio;
   gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(program.program);gl.bindVertexArray(vao);
   gl.uniform2f(u.uResolution,canvas.width,canvas.height);gl.uniform1f(u.uFocal,view.height*1.207*ratio);gl.uniform1f(u.uWaveTime,state.waveTime);gl.uniform1f(u.uFade,s.fadeEdges);gl.uniform3fv(u.uPlaceholder,parse(s.textColor));gl.uniform3fv(u.uRingColor,parse(s.textColor));gl.uniform1f(u.uRingWidth,2*ratio);gl.uniform1f(u.uRingGap,5*ratio);gl.activeTexture(gl.TEXTURE0);gl.uniform1i(u.uTexture,0);
   const count=SEGMENTS_X*SEGMENTS_Y*6,blur=Math.max(10,metrics.h*.09)*ratio;
   const place=card=>{gl.uniform2f(u.uCenter,card.x*ratio,card.y*ratio);gl.uniform2f(u.uSize,card.w*ratio,card.h*ratio);gl.uniform1f(u.uAngle,card.angle);gl.uniform1f(u.uRadius,Math.min(card.radius,card.w/2,card.h/2)*ratio);gl.uniform1f(u.uWave,wavePx*(1-card.focus));gl.uniform1f(u.uAlpha,card.alpha);};
   if(s.shadow>0){gl.uniform1f(u.uShadow,s.shadow);gl.uniform1f(u.uBlur,blur);gl.uniform2f(u.uShadowOffset,0,-blur*.45);gl.uniform1f(u.uPad,blur*1.6);gl.bindTexture(gl.TEXTURE_2D,blank);cards.forEach(card=>{place(card);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);});}
   gl.uniform1f(u.uShadow,0);gl.uniform1f(u.uPad,10*ratio);cards.forEach(card=>{place(card);gl.bindTexture(gl.TEXTURE_2D,card.entry.texture||blank);gl.uniform1f(u.uImageAspect,card.entry.aspect);gl.uniform1f(u.uReady,card.entry.ready);gl.uniform1f(u.uGray,card.gray);gl.uniform1f(u.uDim,card.dim);gl.uniform1f(u.uRing,card.slot===state.active?state.ring*(1-card.focus):0);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);});
  };
  const placeLabels=metrics=>{
   const s=settingsRef.current,size=Math.ceil(view.width/Math.max(metrics.spacing,1))+8;
   if(pool.length!==size){labelLayer.replaceChildren();pool=Array.from({length:size},()=>{const el=document.createElement('span');el.className='circular-gallery-label';el.style.opacity='0';labelLayer.appendChild(el);return {el};});}
   const used=new Set(),fade=value=>{if(s.fadeEdges<=0)return 1;const t=clamp(value/s.fadeEdges,0,1);return t*t*t*(t*(t*6-15)+10);};
   if(s.showTitles)cards.forEach(card=>{if(!card.item.text)return;const entry=pool[wrap(card.slot,pool.length)];used.add(entry);entry.el.textContent=card.item.text;entry.el.style.font=s.font;const size=card.labelSize,offset=card.h/2+size*1.1,x=card.x+Math.sin(card.angle)*offset,y=card.y-Math.cos(card.angle)*offset,cssX=view.width/2+x,cssY=view.height/2-y,edge=fade(cssX/view.width)*fade(1-cssX/view.width);Object.assign(entry.el.style,{fontSize:`${size}px`,color:s.textColor,transform:`translate(${cssX}px,${cssY}px) translate(-50%,-50%) rotate(${-card.angle}rad)`,opacity:String(card.alpha*card.labelAlpha*mix(edge,1,card.focus))});});
   pool.forEach(entry=>{if(!used.has(entry))entry.el.style.opacity='0';});const top=view.height/2-(metrics.openY-metrics.openH/2)+metrics.titleSpace+4;
   Object.assign(caption.style,{transform:`translate(-50%,${top}px)`,opacity:String(ease(clamp((state.open-.5)/.5,0,1))),color:s.textColor,font:s.font,fontWeight:'400',fontSize:`${captionSize()*.8}px`});
  };
  const nearest=()=>Math.round(state.target/Math.max(state.spacing,1));
  const setSlot=(slot,announce=true)=>{const s=settingsRef.current;state.target=slot*state.spacing;if(slot!==state.active){state.active=slot;const index=wrap(slot,s.items.length);if(announce)setActive(index);s.onActiveChange?.(index);}wake();};
  const openSlot=slot=>{setSlot(slot);state.openTarget=1;setOpen(true);settingsRef.current.onOpenChange?.(true);wake();};
  const close=()=>{state.openTarget=0;setOpen(false);settingsRef.current.onOpenChange?.(false);wake();};
  const applyResize=()=>{const s=settingsRef.current;view.width=Math.max(1,container.clientWidth);view.height=Math.max(1,container.clientHeight);view.ratio=Math.min(s.dpr||devicePixelRatio||1,2);canvas.width=Math.max(1,Math.round(view.width*view.ratio));canvas.height=Math.max(1,Math.round(view.height*view.ratio));const before=state.spacing,{spacing}=measure();if(before>1&&spacing!==before){state.scroll=state.scroll/before*spacing;state.target=state.target/before*spacing;}state.spacing=spacing;};
  function frame(now){
   raf=0;if(!alive||!visible||document.hidden||!settingsRef.current.running){last=0;return;}if(resizePending){resizePending=false;applyResize();}
   const s=settingsRef.current;if(!s.items.length)return;const dt=last?clamp((now-last)/1000,.0005,.05):1/60;last=now;
   if(s.items!==lastItems){lastItems=s.items;const keep=new Set(s.items.map(i=>i.image));textures.forEach((e,url)=>{if(!keep.has(url)){if(e.texture)gl.deleteTexture(e.texture);e.image.onload=e.image.onerror=null;textures.delete(url);}});s.items.forEach(i=>textureFor(i.image));}
   const idle=now-state.lastInput>1800,auto=s.autoScroll&&!reduce&&!state.drag&&state.open<.01&&state.hovered===null&&!state.keyboard&&idle;if(auto)state.target+=s.autoScroll*state.spacing*.25*dt;
   const follow=reduce?1:1-Math.pow(1-s.scrollEase,dt*60),before=state.scroll;state.scroll+=(state.target-state.scroll)*follow;if(Math.abs(state.target-state.scroll)<.05)state.scroll=state.target;
   const velocity=(state.scroll-before)/dt;state.velocity+=(velocity-state.velocity)*(1-Math.exp(-dt/.08));if(Math.abs(state.velocity)<.5)state.velocity=0;state.waveTime+=dt*2.4;
   state.open+=(state.openTarget-state.open)*(reduce?1:1-Math.exp(-dt/.14));if(Math.abs(state.openTarget-state.open)<.001)state.open=state.openTarget;
   state.ring+=((state.keyboard?1:0)-state.ring)*(1-Math.exp(-dt/.1));if(Math.abs((state.keyboard?1:0)-state.ring)<.002)state.ring=state.keyboard?1:0;
   if(state.intro<1)state.intro=reduce?1:Math.min(1,state.intro+dt/1.4);let settling=false;
   state.hover.forEach((value,slot)=>{const goal=slot===state.hovered?1:0,next=reduce?goal:value+(goal-value)*(1-Math.exp(-dt/.12));if(Math.abs(goal-next)<.002){if(!goal)state.hover.delete(slot);else state.hover.set(slot,1);}else{state.hover.set(slot,next);settling=true;}});
   if(state.openTarget>0&&!state.focus.has(state.active))state.focus.set(state.active,0);
   state.focus.forEach((value,slot)=>{const goal=state.openTarget>0&&slot===state.active?1:0,next=reduce?goal:value+(goal-value)*(1-Math.exp(-dt/.16));if(Math.abs(goal-next)<.001){if(!goal)state.focus.delete(slot);else state.focus.set(slot,1);}else{state.focus.set(slot,next);settling=true;}});
   textures.forEach(entry=>{if(!entry.loaded||entry.ready>=1)return;entry.ready=reduce?1:Math.min(1,entry.ready+dt/.45);settling=true;});
   const slot=auto?Math.round(state.scroll/Math.max(state.spacing,1)):nearest();if(slot!==state.active&&!state.drag){state.active=slot;const index=wrap(slot,s.items.length);setActive(index);s.onActiveChange?.(index);}
   const metrics=layout();draw(metrics);placeLabels(metrics);
   if(auto||state.scroll!==state.target||state.velocity!==0||state.open!==state.openTarget||state.intro<1||(state.ring!==0&&state.ring!==1)||settling)raf=requestAnimationFrame(frame);else last=0;
  }
  const resize=()=>{resizePending=true;wake();},point=e=>{const r=container.getBoundingClientRect();return {x:e.clientX-r.left-r.width/2,y:r.height/2-(e.clientY-r.top)};};
  const hit=({x,y})=>{for(let i=cards.length-1;i>=0;i--){const card=cards[i];if(card.alpha<.05)continue;const dx=x-card.x,dy=y-card.y,c=Math.cos(-card.angle),s=Math.sin(-card.angle),lx=c*dx-s*dy,ly=s*dx+c*dy;if(Math.abs(lx)<=card.w/2&&Math.abs(ly)<=card.h/2)return card;}return null;};
  const setPointer=card=>{const slot=card?card.slot:null;if(slot!==state.hovered){state.hovered=slot;if(slot!==null&&!state.hover.has(slot))state.hover.set(slot,0);wake();}container.toggleAttribute('data-pointer',!!card);};
  const snapNow=()=>{if(settingsRef.current.snap||state.open>.5)setSlot(nearest());};
  const clickSlot=slot=>{const s=settingsRef.current,index=wrap(slot,s.items.length);s.onItemClick?.(s.items[index],index);if(!s.openOnClick)setSlot(slot);else if(state.open>.5&&slot===state.active)close();else openSlot(slot);};
  const onDown=e=>{if(e.button!==0||e.target.closest('button'))return;state.drag={id:e.pointerId,x0:e.clientX,y0:e.clientY,start:state.target,moved:false,samples:[],p:point(e)};state.lastInput=performance.now();wake();};
  const onMove=e=>{
   const drag=state.drag;if(drag&&drag.id===e.pointerId){const dx=e.clientX-drag.x0,dy=e.clientY-drag.y0;if(!drag.moved&&Math.hypot(dx,dy)>6){if(Math.abs(dy)>Math.abs(dx)&&e.pointerType!=='mouse'){state.drag=null;return;}drag.moved=true;container.setPointerCapture?.(e.pointerId);container.setAttribute('data-dragging','');setPointer(null);}
    if(drag.moved){state.target=drag.start-dx*(settingsRef.current.scrollSpeed/2);drag.samples.push({x:e.clientX,t:performance.now()});if(drag.samples.length>6)drag.samples.shift();state.lastInput=performance.now();wake();}return;}
   if(e.pointerType==='mouse')setPointer(hit(point(e)));
  };
  const onUp=e=>{const drag=state.drag;if(!drag||drag.id!==e.pointerId)return;state.drag=null;container.removeAttribute('data-dragging');if(container.hasPointerCapture?.(e.pointerId))container.releasePointerCapture(e.pointerId);
   if(drag.moved){const samples=drag.samples;if(samples.length>1){const a=samples[0],b=samples.at(-1),speed=(b.x-a.x)/Math.max(b.t-a.t,16)*1000;state.target-=speed*.18*(settingsRef.current.scrollSpeed/2);}snapNow();return;}
   const card=hit(drag.p);if(card)clickSlot(card.slot);else if(state.open>.5)close();
  };
  const onCancel=e=>{if(state.drag?.id===e.pointerId){state.drag=null;container.removeAttribute('data-dragging');if(container.hasPointerCapture?.(e.pointerId))container.releasePointerCapture(e.pointerId);snapNow();}};
  const onLeave=()=>setPointer(null);
  const onWheel=e=>{const unit=e.deltaMode===1?16:e.deltaMode===2?view.height:1,delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;if(!delta)return;e.preventDefault();state.target+=delta*unit*(settingsRef.current.scrollSpeed/2);state.lastInput=performance.now();clearTimeout(snapTimer);snapTimer=setTimeout(snapNow,140);wake();};
  const onKey=e=>{const step={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];state.lastInput=performance.now();if(step){e.preventDefault();state.keyboard=true;setSlot(nearest()+step);buttonsRef.current[wrap(state.active,settingsRef.current.items.length)]?.focus({preventScroll:true});}else if(e.key==='Home'||e.key==='End'){e.preventDefault();const n=settingsRef.current.items.length,base=nearest()-wrap(nearest(),n);setSlot(e.key==='Home'?base:base+n-1);buttonsRef.current[wrap(state.active,n)]?.focus({preventScroll:true});}else if(e.key==='Escape'&&state.openTarget>0){e.preventDefault();e.stopPropagation();close();}};
  const onFocus=e=>{if(e.target.closest('[data-gallery-list]')){state.keyboard=typing||e.target.matches(':focus-visible');wake();}},onBlur=e=>{if(!container.contains(e.relatedTarget)){state.keyboard=false;wake();}};
  const anyKey=e=>{if(e.key==='Tab'||e.key.startsWith('Arrow'))typing=true;},anyPointer=()=>{typing=false;},visibility=()=>{last=0;wake();},motionChange=e=>{reduce=e.matches;wake();};
  const lost=e=>{e.preventDefault();cancelAnimationFrame(raf);raf=0;fail();};
  const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(container);const intersection=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);if(visible){last=0;wake();}});intersection.observe(container);
  const events={pointerdown:onDown,pointermove:onMove,pointerup:onUp,pointercancel:onCancel,pointerleave:onLeave,keydown:onKey,focusin:onFocus,focusout:onBlur};Object.entries(events).forEach(([name,fn])=>container.addEventListener(name,fn));container.addEventListener('wheel',onWheel,{passive:false});document.addEventListener('visibilitychange',visibility);document.addEventListener('keydown',anyKey,true);document.addEventListener('pointerdown',anyPointer,true);preference.addEventListener('change',motionChange);canvas.addEventListener('webglcontextlost',lost);
  const slotFor=index=>{const count=settingsRef.current.items.length,slot=nearest(),base=slot-wrap(slot,count)+index;return [base-count,base,base+count].reduce((best,v)=>Math.abs(v-slot)<Math.abs(best-slot)?v:best);};
  engineRef.current={wake,open:index=>openSlot(slotFor(index)),activate:index=>clickSlot(slotFor(index)),focus:index=>setSlot(slotFor(index),false),close,step:delta=>{state.lastInput=performance.now();setSlot(nearest()+delta);},back:()=>{if(!state.openTarget)return false;close();return true;},get state(){return {ready:!!cards.length,active:wrap(state.active,settingsRef.current.items.length),open:state.openTarget>0,scroll:state.scroll,target:state.target,introDone:state.intro===1,loaded:[...textures.values()].filter(e=>e.loaded).length,running:settingsRef.current.running};}};
  if(apiRef)apiRef.current=engineRef.current;resize();
  return()=>{alive=false;cancelAnimationFrame(raf);clearTimeout(snapTimer);if(state.drag&&container.hasPointerCapture?.(state.drag.id))container.releasePointerCapture(state.drag.id);engineRef.current=null;if(apiRef)apiRef.current=null;resizeObserver.disconnect();intersection.disconnect();Object.entries(events).forEach(([name,fn])=>container.removeEventListener(name,fn));container.removeEventListener('wheel',onWheel);document.removeEventListener('visibilitychange',visibility);document.removeEventListener('keydown',anyKey,true);document.removeEventListener('pointerdown',anyPointer,true);preference.removeEventListener('change',motionChange);canvas.removeEventListener('webglcontextlost',lost);labelLayer.replaceChildren();textures.forEach(e=>{e.image.onload=e.image.onerror=null;if(e.texture)gl.deleteTexture(e.texture);});textures.clear();gl.deleteTexture(blank);gl.deleteProgram(program.program);gl.deleteBuffer(vertexBuffer);gl.deleteBuffer(indexBuffer);gl.deleteVertexArray(vao);gl.getExtension('WEBGL_lose_context')?.loseContext();};
 },[]);
 useEffect(()=>{engineRef.current?.wake();});
 const count=items.length,current=items[active%count]||items[0];
 return <div ref={containerRef} className={`circular-gallery ${className}`} style={{color:textColor,...style}} role="region" aria-roledescription="carousel" aria-label="木雕作品弧形画廊" {...rest}>
  <canvas ref={canvasRef} className="circular-gallery-canvas" aria-hidden="true"/><div ref={labelsRef} className="circular-gallery-labels" aria-hidden="true"/>
  <div ref={captionRef} className="circular-gallery-caption" aria-hidden={!open}>{current?.description&&<p className="circular-gallery-caption-text">{current.description}</p>}</div>
  <button type="button" className="circular-gallery-close" data-gallery-close="" data-visible={open?'':undefined} tabIndex={open?0:-1} aria-hidden={!open} aria-label="收起当前木雕作品" onClick={()=>engineRef.current?.close()}><svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg></button>
  <ul className="circular-gallery-hidden" data-gallery-list="">{items.map((item,index)=><li key={`${item.image}-${index}`}><button type="button" ref={el=>{buttonsRef.current[index]=el;}} tabIndex={index===active?0:-1} aria-label={`${item.text||item.alt||'图片'}，${index+1} / ${count}`} aria-current={index===active?'true':undefined} onFocus={()=>engineRef.current?.focus(index)} onClick={()=>engineRef.current?.activate(index)}>{item.text||item.alt||`图片 ${index+1}`}</button></li>)}</ul>
  <div className="circular-gallery-hidden" aria-live="polite">{open&&current?`${current.text||current.alt||'作品'} 已展开`:''}</div>
  {unavailable&&<p role="status">画廊暂不可用，请在列表中浏览。</p>}
 </div>;
}
