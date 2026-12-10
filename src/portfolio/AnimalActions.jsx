import {useState,useEffect,useLayoutEffect,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import JellyRadio from '../components/JellyRadio';
import './animal-actions.css';

const names={orange:'大胖橘',tabby:'巴日',horse:'大胖橘 · 小马',frog:'树蛙'};
const catOptions=[{value:'auto',label:'自由活动'},{value:'walk',label:'散步'},{value:'stand',label:'站立'},{value:'sit',label:'坐下'},{value:'groom',label:'舔毛'},{value:'lie',label:'趴下'},{value:'sleep',label:'睡觉'}];
const horseOptions=[{value:'roll',label:'躺下翻滚'},{value:'walk',label:'散步'},{value:'graze',label:'低头吃草'}];
function AnimalActions(){
 const [view,setView]=useState(null),[revision,refresh]=useState(0),host=useRef(null),live=useRef(null),leaveTimer=useRef(0),over=useRef(false),openedAt=useRef(0);
 const hide=(focus=false)=>{clearTimeout(leaveTimer.current);leaveTimer.current=0;over.current=false;const id=live.current?.id;live.current=null;setView(null);if(focus)document.getElementById(id==='horse'?'exteriorCanvas':'interiorCanvas')?.focus({preventScroll:true});};
 const leave=id=>{if(live.current?.id!==id||live.current.pinned||over.current||host.current?.contains(document.activeElement)||leaveTimer.current)return;leaveTimer.current=setTimeout(()=>{leaveTimer.current=0;if(!over.current&&!host.current?.contains(document.activeElement))hide();},550);};
 const show=(id,options={})=>{
  if(!names[id]||document.querySelector('dialog[open]'))return;clearTimeout(leaveTimer.current);leaveTimer.current=0;
  if(live.current?.id===id){if(options.pinned&&!live.current.pinned){live.current={...live.current,pinned:true};setView(live.current);}return;}
  const point=id==='horse'?window.UNDES_DOORSTEP_HORSE?.screenPoint():null;
  live.current={id,pinned:!!options.pinned,x:options.x??point?.x??innerWidth/2,y:options.y??point?.y??innerHeight*.5};openedAt.current=performance.now();setView(live.current);
 };
 useEffect(()=>{
  window.UNDES_ANIMALS={show,hide,leave,get state(){return live.current;}};
  const update=()=>refresh(v=>v+1),outside=e=>{if(host.current?.contains(e.target)||performance.now()-openedAt.current<150)return;hide();};
  const escape=e=>{if(e.key==='Escape'&&live.current){e.preventDefault();e.stopImmediatePropagation();hide(true);}};
  const events=['undes:pets-state','undes:doorstep-horse-state','undes:frog-state'];events.forEach(e=>window.addEventListener(e,update));
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape,true);
  const observer=new MutationObserver(()=>{if(document.querySelector('dialog[open]'))hide();});document.querySelectorAll('dialog').forEach(d=>observer.observe(d,{attributes:true,attributeFilter:['open']}));
  return()=>{delete window.UNDES_ANIMALS;clearTimeout(leaveTimer.current);observer.disconnect();events.forEach(e=>window.removeEventListener(e,update));document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape,true);};
 },[]);
 const closeup=view?.id==='frog'&&window.UNDES_INTERIOR?.state.camera?.view==='terrarium';
 useLayoutEffect(()=>{
  if(!view||!host.current)return;
  const position=()=>{const el=host.current,r=el.getBoundingClientRect(),left=Math.max(12,Math.min(innerWidth-r.width-12,(closeup?innerWidth/2:view.x)-r.width/2)),preferred=view.y+24,top=preferred+r.height<innerHeight-90?preferred:view.y-r.height-22;el.style.left=left+'px';el.style.top=(closeup?Math.max(82,innerHeight-r.height-24):Math.max(82,Math.min(innerHeight-r.height-82,top)))+'px';};
  position();const ro=new ResizeObserver(position);ro.observe(host.current);window.addEventListener('resize',position);return()=>{ro.disconnect();window.removeEventListener('resize',position);};
 },[view,closeup]);
 useEffect(()=>{document.getElementById('horseAccess')?.setAttribute('aria-expanded',String(view?.id==='horse'));if(view?.pinned)host.current?.querySelector('[role=radio][aria-checked=true],button')?.focus({preventScroll:true});},[view?.id,view?.pinned]);
 const accessible=<nav className="animal-keyboard-access" aria-label="动物互动快捷入口">{['tabby','orange','frog'].map(id=><button key={id} onClick={()=>show(id,{pinned:true})}>{names[id]}互动</button>)}</nav>;
 if(!view)return accessible;
 const {id}=view,interior=window.UNDES_INTERIOR?.state,horse=window.UNDES_DOORSTEP_HORSE?.state,pet=interior?.pets?.find(p=>p.id===id),frog=interior?.frog;
 const options=id==='horse'?horseOptions:catOptions.filter(o=>id==='orange'||!['sit','groom'].includes(o.value));
 const mode=id==='horse'?horse?.mode:pet?.auto?'auto':pet?.mode||'auto';
 const command=value=>{if(id==='horse')window.UNDES_DOORSTEP_HORSE?.command(value);else window.UNDES_INTERIOR?.command(id,value);refresh(v=>v+1);};
 const action=value=>{
  if(value==='photos'){hide();window.UNDES_PORTFOLIO_UI?.open(id,{trigger:document.getElementById('interiorCanvas')});}
  if(value==='feed'){window.UNDES_INTERIOR?.feedFrog();refresh(v=>v+1);}
  if(value==='resume'){document.getElementById(id==='horse'?'pauseExterior':'pausePets')?.click();refresh(v=>v+1);}
 };
 const common={size:'md',swell:.15,barge:3,gap:7,chipColor:'#f8f6f0',activeColor:'#35372f',textColor:'#383a32',activeTextColor:'#fffef9'};
 return <>{accessible}<section id="animalActions" ref={host} className="animal-actions" aria-label={names[id]+'互动'} data-animal={id} onPointerEnter={()=>{over.current=true;clearTimeout(leaveTimer.current);leaveTimer.current=0;}} onPointerLeave={()=>{over.current=false;leave(id);}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))leave(id);}}>
  <header><span>{names[id]}</span><button onClick={()=>hide(true)} aria-label="收起动物按钮">×</button></header>
  {id==='frog'?<>
   <div className="animal-actions-scroll"><JellyRadio {...common} ariaLabel="树蛙视角" items={[{value:'room',label:'在工作室看'},{value:'close',label:'近看树蛙'}]} value={interior?.camera?.view==='terrarium'?'close':'room'} onChange={value=>{value==='close'?window.UNDES_INTERIOR?.enterTerrarium():window.UNDES_INTERIOR?.leaveTerrarium();refresh(v=>v+1);}}/></div>
   <JellyRadio {...common} actions ariaLabel="树蛙互动" items={[{value:'feed',label:'喂一只苍蝇',disabled:!frog?.canFeed}]} onChange={action}/>
   <p role="status">{frog?.mode==='feeding'?'正在捕食…':frog?.mode==='satisfied'?'吃到了，正在吞咽':'场景模拟 · 在攀爬木上休息'}</p>
  </>:<>
   <div className="animal-actions-scroll"><JellyRadio {...common} ariaLabel={names[id]+'动作'} items={options} value={mode} onChange={command}/></div>
   <JellyRadio {...common} actions ariaLabel="更多互动" items={[...(id!=='horse'?[{value:'photos',label:'贴贴 · 看我们的照片 ↗'}]:[]),...((id==='horse'?window.UNDES_3D?.state.paused:interior?.paused)&&!matchMedia('(prefers-reduced-motion:reduce)').matches?[{value:'resume',label:'继续活动'}]:[])]} onChange={action}/>
   {(id==='horse'?window.UNDES_3D?.state.paused:interior?.paused)&&<p role="status">{matchMedia('(prefers-reduced-motion:reduce)').matches?'已按系统偏好减少动态 · 可切换静态姿势':'活动已暂停 · 可切换姿势'}</p>}
  </>}
 </section></>;
}
const mount=document.getElementById('animalActionsRoot');if(mount)createRoot(mount).render(<AnimalActions/>);
