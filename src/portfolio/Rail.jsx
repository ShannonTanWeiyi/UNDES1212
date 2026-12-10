import {useEffect,useRef,useState,useId} from 'react';
import {RailGarment} from './RailGarment';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export function Rail({items,collection,onOpen,active,apiRef}){
 const host=useRef(null),pieces=useRef([]),curve=useRef(null),progress=useRef(null),frame=useRef(null),s=useRef({target:0,cur:0,vel:0,hover:-1,drag:null,max:0,gap:180,offsets:[],angles:[],speeds:[],active:true});
 const [hover,setHover]=useState(-1),[ready,setReady]=useState(false),goldId=useId().replace(/:/g,'');const arc=collection.mode==='viewfinder',records=collection.railKind==='records',clothing=collection.railKind==='clothing',portrait=items.length===1&&items[0].cutout;
 useEffect(()=>{s.current.active=active;},[active]);
 useEffect(()=>{
  const el=host.current,state=s.current,reduced=matchMedia('(prefers-reduced-motion:reduce)'),abort=new AbortController();let raf=0,last=performance.now(),suppress=false,dead=false,started=false;
  const opt={signal:abort.signal},timers=[];state.offsets=items.map(()=>0);state.angles=items.map(()=>0);state.speeds=items.map(()=>0);
  function hovered(i){state.hover=i;setHover(i);}
  function layout(){
   const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;state.w=w;state.h=h;state.phone=w<=820;
   state.scale=Math.min(w/(state.phone?390:1440),h/(state.phone?680:750));state.scale=clamp(state.scale,.62,1.5);
   state.cw=arc?clamp(w*.155,110,230):clamp(w*(state.phone?.41:.19),125,245);
   if(clothing)state.cw=clamp(w*(state.phone?.30:.145),108,215);
   // Short landscape screens fit the hanging piece above the controls.
   if(h<420&&arc)state.cw=Math.min(state.cw,Math.max(60,(h*.51-80)/1.12));
   const ratio=clothing?152/144:arc?1.12:records?1:1.37;
   state.top=h<420?(records?18:Math.min(87,h*.3)):Math.min(230,Math.max(145,h*.25));state.sag=h<420?14:Math.min(64,h*.07);
   if(!arc)state.cw=Math.min(state.cw,Math.max(45,(h-(h<420?75:128)-state.top-state.sag-12)/1.2-27)/ratio);
   state.ch=state.cw*ratio;state.gap=state.cw*(arc?.84:.95);state.start=arc||items.length===1?w/2:state.phone?Math.max(state.cw*.9,w*.3):Math.max(state.cw*.9,100);
   if(clothing&&items.length>1)state.start=state.cw*.52+24;
   if(records)state.gap=Math.max(state.cw*1.12,(w-state.start*2)/3);
   else if(!arc&&items.length>2)state.gap=Math.max(state.gap,(w-state.start*2)/Math.min(5,items.length-2));
   if(portrait){state.ch=Math.max(90,h-(h<420?145:240));state.cw=state.ch*426/920;state.top=h<420?65:135;state.sag=0;}
   state.max=arc?(items.length-1)*state.gap:Math.max(0,state.start*2+(items.length-1)*state.gap-w);
   state.target=clamp(state.target,0,state.max);state.cur=clamp(state.cur,0,state.max);
   el.style.setProperty('--rail-card-w',state.cw+'px');el.style.setProperty('--rail-card-h',state.ch+'px');el.style.setProperty('--rail-unit',state.scale+'px');
   if(frame.current){frame.current.style.width=state.cw+34+'px';frame.current.style.height=state.ch+40+'px';frame.current.style.top=h*.37-18+'px';}
  }
  function yAt(x){const t=(x-state.w/2)/(state.w/2);return state.top+(1-t*t)*state.sag;}
  function move(d){state.target=clamp(state.target+d*state.gap,0,state.max);hovered(-1);}
  apiRef.current={step:move,back:()=>false,get state(){return {cur:state.cur,target:state.target,max:state.max,hover:state.hover,gap:state.gap,ready:started,angles:[...state.angles]};}};
  const ro=new ResizeObserver(layout);ro.observe(el);layout();
  if(arc){state.target=state.cur=Math.floor(items.length/2)*state.gap;}
  el.addEventListener('wheel',e=>{if(!state.active)return;e.preventDefault();hovered(-1);const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;state.target=clamp(state.target+d*.9*(e.deltaMode===1?33:1),0,state.max);},{...opt,passive:false});
  el.addEventListener('pointerdown',e=>{if(!state.active||e.button!==0)return;state.pointerType=e.pointerType;suppress=false;state.drag={id:e.pointerId,x:e.clientX,y:e.clientY,target:state.target,lastX:e.clientX,lastTime:performance.now(),velocity:0,moved:false};},opt);
  window.addEventListener('keydown',()=>{state.pointerType='keyboard';},opt);
  window.addEventListener('pointermove',e=>{const d=state.drag;if(!d||d.id!==e.pointerId)return;const dx=e.clientX-d.x,now=performance.now();if(Math.hypot(dx,e.clientY-d.y)>6){d.moved=true;hovered(-1);el.classList.add('is-dragging');state.target=clamp(d.target-dx*1.15,0,state.max);d.velocity=(e.clientX-d.lastX)/Math.max(1,now-d.lastTime);d.lastX=e.clientX;d.lastTime=now;}},opt);
  const end=e=>{const d=state.drag;if(!d||d.id!==e.pointerId)return;state.drag=null;el.classList.remove('is-dragging');suppress=d.moved;if(d.moved&&e.type!=='pointercancel'){const velocity=performance.now()-d.lastTime<90?d.velocity:0;state.target=clamp(state.target-velocity*260,0,state.max);if(arc)state.target=Math.round(state.target/state.gap)*state.gap;}};
  window.addEventListener('pointerup',end,opt);window.addEventListener('pointercancel',end,opt);
  const click=e=>{const button=e.target.closest('[data-rail-index]');if(!button||!state.active)return;const i=Number(button.dataset.railIndex);if(suppress){suppress=false;return;}
   // The photo cards use two taps for reveal and open. Garments open immediately.
   if(!clothing&&e.detail!==0&&matchMedia('(hover:none)').matches&&state.hover!==i){hovered(i);return;}
   const face=pieces.current[i]?.querySelector(clothing?'.rail-garment':'.rail-front');state.active=false;onOpen(i,face?.getBoundingClientRect(),face);
  };
  el.addEventListener('click',click,opt);
  el.addEventListener('pointerover',e=>{const b=e.target.closest('[data-rail-index]');if(b&&e.pointerType==='mouse'&&!state.drag&&state.active)hovered(Number(b.dataset.railIndex));},opt);
  el.addEventListener('pointerout',e=>{if(state.active&&e.pointerType==='mouse'&&e.target.closest('[data-rail-index]')&&!e.relatedTarget?.closest?.('[data-rail-index]'))hovered(-1);},opt);
  const animations=[];
  function intro(){
   if(dead||started)return;started=true;setReady(true);if(reduced.matches)return;
   pieces.current.forEach((p,i)=>{const drop=p?.querySelector('.rail-drop');if(!drop)return;
    const delay=Math.min(i,5)*70;
    animations.push(drop.animate([{transform:`translateY(${-42*state.scale}px)`,opacity:0,filter:'blur(6px)'},{transform:'none',opacity:1,filter:'blur(0)'}],{duration:620,delay,easing:'cubic-bezier(.2,.9,.3,1)',fill:'backwards'}));
    // Each piece catches its hook, then the scroll-inertia spring settles it.
    if(!portrait)timers.push(setTimeout(()=>{if(!dead&&!reduced.matches)state.speeds[i]+=(i%2?-1:1)*1.6;},delay+420));
   });
   el.querySelectorAll('.rail-footer > *').forEach((node,i)=>animations.push(node.animate([{opacity:0},{opacity:1}],{duration:420,delay:600+i*80,fill:'backwards'})));
  }
  // Only rails that display images need to decode the opening cards.
  const first=arc?Math.max(0,Math.floor(items.length/2)-3):0;
  const openingCards=clothing?[]:items.slice(first,first+7);
  Promise.all([document.fonts?.ready,...openingCards.map(item=>{const img=new Image();img.src=item.previewSrc||item.src;return img.decode().catch(()=>{});})]).then(intro);
  timers.push(setTimeout(intro,2500));
  reduced.addEventListener('change',()=>{if(reduced.matches){animations.forEach(a=>a.cancel());state.angles.fill(0);state.speeds.fill(0);intro();}},opt);
  function tick(now){if(dead)return;const dt=Math.min(3,(now-last)/16.667);last=now;
   if(state.active&&!document.hidden){const old=state.cur;state.cur=reduced.matches?state.target:state.cur+(state.target-state.cur)*(1-Math.pow(1-.085,dt));state.vel=(state.cur-old)/Math.max(.01,dt);
    if(curve.current){const y=yAt(0),mid=yAt(state.w/2);curve.current.querySelectorAll('path').forEach(path=>path.setAttribute('d',`M0 ${y} Q ${state.w/2} ${2*mid-y} ${state.w} ${y}`));}
    pieces.current.forEach((p,i)=>{if(!p)return;const d=i-state.hover,goal=state.hover<0?0:Math.sign(d)*[0,50,24,9,0][Math.min(4,Math.abs(d))]*(state.cw/196);state.offsets[i]=reduced.matches?goal:state.offsets[i]+(goal-state.offsets[i])*(1-Math.pow(.84,dt));
     const x=state.start+i*state.gap-state.cur+(arc?0:state.offsets[i]);let y=yAt(x),scale=1,rotation=0,opacity=1;
     if(arc){const distance=(x-state.w/2)/state.gap;y=state.h*.37+Math.pow(Math.abs(distance),1.6)*13;scale=Math.max(.42,1-Math.abs(distance)*.14);rotation=distance*8;opacity=clamp(1-Math.abs(distance)*.19,.1,1);p.style.zIndex=String(20-Math.round(Math.abs(distance)*3));}
     else p.style.zIndex=String(i===state.hover?items.length+1:i+1);
     p.style.transform=`translate3d(${x}px,${y}px,0) scale(${scale}) rotate(${rotation}deg)`;p.style.opacity=opacity;
     const sway=p.querySelector('.rail-sway');if(!reduced.matches){const a=clamp(-state.vel*.22,-7,7);state.speeds[i]+=(a-state.angles[i])*.05*dt;state.speeds[i]*=Math.pow(.88,dt);state.angles[i]+=state.speeds[i]*dt;}else state.angles[i]=0;
     sway.style.transform=`rotate(${state.angles[i]}deg)`;
    });if(progress.current)progress.current.style.left=`${state.max?state.cur/state.max*42:0}%`;
   }raf=requestAnimationFrame(tick);
  }raf=requestAnimationFrame(tick);
  return()=>{dead=true;cancelAnimationFrame(raf);abort.abort();ro.disconnect();timers.forEach(clearTimeout);animations.forEach(a=>a.cancel());apiRef.current=null;};
 },[items,arc,records,clothing,portrait,onOpen,apiRef]);
 return <div ref={host} className={`rail-experience ${arc?'viewfinder-experience':''} ${records?'record-rail':''} ${clothing?'clothing-rail':''} ${portrait?'portrait-rail':''} ${ready?'is-ready':'is-loading'}`}>
  {!arc&&!portrait&&<svg ref={curve} className="rail-line" aria-hidden="true"><defs><linearGradient id={goldId} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#e9dcbc"/><stop offset=".45" stopColor="#c2a877"/><stop offset="1" stopColor="#7f6743"/></linearGradient></defs><g fill="none"><path className="rail-tube-shadow" stroke="rgba(80,60,35,.12)"/><path className="rail-tube" stroke={`url(#${goldId})`}/><path className="rail-tube-highlight" stroke="rgba(255,247,226,.85)"/></g></svg>}
  {arc&&<div ref={frame} className="viewfinder-frame" aria-hidden="true"><span>UNDES · LARGE FORMAT</span><i/><small>◦ &nbsp; 03</small></div>}
  {items.map((item,i)=><div key={item.id} ref={el=>{pieces.current[i]=el;}} className={`rail-piece ${hover===i||items.length===1?'is-hovered':''} ${item.cutout?'is-cutout':''}`}>
   <div className="rail-drop"><div className="rail-sway"><div className="rail-lift">
    {clothing?<RailGarment index={i}/>:<>
    {!arc&&!portrait&&<span className="rail-hook" aria-hidden="true"/>}
    <div className="rail-side" aria-hidden="true"><img src={item.sideSrc||item.previewSrc||item.src} alt="" draggable="false" loading="lazy"/><span>{String(i+1).padStart(2,'0')}</span></div>
    <div className="rail-front"><img src={item.previewSrc||item.src} alt="" draggable="false" loading="lazy"/><span>{item.pending?'待上传':item.year||'UNDES'}</span></div>
    {!arc&&!portrait&&<span className="rail-piece-tag" style={{rotate:[-5,4,-3,6,-4,3,-6,4,-3,5][i%10]+'deg'}} aria-hidden="true">{String(i+1).padStart(2,'0')} / {String(items.length).padStart(2,'0')}</span>}
    </>}
   </div></div></div>
   {!arc&&<div className="rail-floor-shadow" aria-hidden="true"/>}
   <button className="rail-hit" data-rail-index={i} aria-label={`${item.title}，查看详情`} onFocus={()=>{
    const state=s.current;
    if(state.pointerType==='touch')return;
    if(clothing&&state.pointerType==='keyboard')state.target=clamp(state.start+i*state.gap-state.w/2,0,state.max);
    state.hover=i;setHover(i);
   }} onBlur={()=>{if(s.current.active){s.current.hover=-1;setHover(-1);}}}/>
  </div>)}
  <footer className="rail-footer"><p>{portrait?<>全身人像<br/><span>点击查看个人档案</span></>:hover>=0?<><strong>{items[hover].title}</strong><br/>{items[hover].pending?'真实内容待补充':items[hover].record?items[hover].artist:'点击查看详情'}</>:<>拖动或滚动，沿作品浏览<br/>{clothing?<span>选择一件衣服，查看作品</span>:<><span className="mouse-hint">悬停展开 · 点击查看</span><span className="touch-hint">轻触展开 · 再次轻触查看</span></>}</>}</p><div className="rail-progress"><i ref={progress}/></div><p>{records?'一面唱片，一段时间。':arc?'留一点时间给光。':'在日常之间，留下作品。'}<br/><span>{records?'UNDES / PRIVATE RECORDS':'UNDES / PERSONAL ARCHIVE'}</span></p></footer>
 </div>;
}
