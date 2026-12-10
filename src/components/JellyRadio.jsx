/*! JellyRadio — React Bits, Copyright (c) 2026 David Haz.
 * MIT + Commons Clause; see REACT-BITS-LICENSE.md. Adapted for UNDES. */
'use client';
import {forwardRef,useEffect,useLayoutEffect,useRef,useState} from 'react';
import {animate,motion,motionValue,useReducedMotion,useTransform} from 'motion/react';
import './JellyRadio.css';
const SIZES={sm:[28,12,12],md:[36,13,16],lg:[44,14,20]};
const spring=(k,m,bounce)=>({type:'spring',stiffness:k,damping:2*Math.sqrt(k*m)*(1-bounce),mass:m});
const Chip=forwardRef(function Chip({mv,children,...rest},ref){
 const transform=useTransform(()=>`translateX(${mv.x.get()}px) scale(${mv.sx.get()}, ${mv.sy.get()})`);
 return <motion.button ref={ref} style={{transform}} {...rest}>{children}</motion.button>;
});
export default function JellyRadio({items=[],value,defaultValue,onChange,chipColor='#27272a',activeColor='#f5f5f5',textColor='#f5f5f5',activeTextColor='#18181b',size='md',gap=8,radius=18,swell=.2,barge=6,shrink=.05,jelly=1,bounce=.25,stagger=22,stiffness=580,disabled=false,ariaLabel='选项',className='',actions=false}){
 const list=items.map(it=>typeof it==='string'?{value:it,label:it}:it),[inner,setInner]=useState(()=>defaultValue??list.find(i=>!i.disabled)?.value),current=value??inner;
 const found=list.findIndex(it=>it.value===current),at=actions?-1:found>=0?found:list.findIndex(it=>!it.disabled);
 const reduce=useReducedMotion(),groupRef=useRef(null),chipRefs=useRef([]),widths=useRef([]),mvs=useRef([]),applied=useRef(at),cfg=useRef({}),timer=useRef(null);
 cfg.current={swell,barge,shrink,jelly,bounce,stagger,stiffness,reduce,count:list.length};
 const [h,font,px]=SIZES[size]??SIZES.md,itemsKey=list.map(it=>`${it.value}:${!!it.disabled}`).join('|');
 const mvFor=i=>mvs.current[i]??(mvs.current[i]={x:motionValue(0),sx:motionValue(1),sy:motionValue(1)});
 const apply=(sel,instant)=>{
  const C=cfg.current,rtl=groupRef.current&&getComputedStyle(groupRef.current).direction==='rtl',push=sel<0?0:((widths.current[sel]??0)*C.swell)/2+C.barge;
  for(let i=0;i<C.count;i++){
   const mv=mvFor(i),on=i===sel,far=Math.abs(i-sel),dir=Math.sign(i-sel)*(rtl?-1:1),x=dir*push,s=sel<0?1:on?1+C.swell:1-C.shrink;
   if(instant||C.reduce){mv.x.jump(x);mv.sx.jump(s);mv.sy.jump(s);continue;}
   const k=C.stiffness*(1-.12*Math.min(far,3)),inFlight=mv.x.isAnimating()||mv.sx.isAnimating()||mv.sy.isAnimating(),delay=inFlight?0:far*C.stagger/1000,j=C.jelly;
   animate(mv.x,x,{...spring(k,.9,C.bounce),delay});
   animate(mv.sx,s,{...spring(k*(1+.24*j),.9-.1*j,Math.min(.85,C.bounce+.3*j)),delay});
   animate(mv.sy,s,{...spring(k*(1-.14*j),.9+.05*j,C.bounce),delay:delay+.05*j});
  }
 };
 useLayoutEffect(()=>{
  let alive=true;const settle=()=>{if(!alive||!groupRef.current)return;widths.current=chipRefs.current.map(el=>el?.offsetWidth??0);const maxW=Math.max(0,...widths.current),chipH=chipRefs.current[0]?.offsetHeight??0;groupRef.current.style.setProperty('--jr-pad-x',`${Math.ceil(maxW*swell*1.3/2+barge)+2}px`);groupRef.current.style.setProperty('--jr-pad-y',`${Math.ceil(chipH*swell/2)+2}px`);apply(applied.current,true);};
  settle();const observer=new ResizeObserver(settle);observer.observe(groupRef.current);document.fonts?.ready.then(settle);return()=>{alive=false;observer.disconnect();};
 },[itemsKey,size,gap,swell,barge,shrink]);
 useEffect(()=>{if(applied.current===at)return;applied.current=at;apply(at,true);},[at]);
 useEffect(()=>{if(reduce)apply(at,true);},[reduce]);
 useEffect(()=>()=>{clearTimeout(timer.current);mvs.current.forEach(mv=>{mv.x.destroy();mv.sx.destroy();mv.sy.destroy();});},[]);
 const commit=(i,instant)=>{
  if(disabled||(!actions&&i===at)||!list[i]||list[i].disabled)return;
  applied.current=i;apply(i,instant);if(!actions&&value===undefined)setInner(list[i].value);onChange?.(list[i].value,i);
  if(actions){clearTimeout(timer.current);timer.current=setTimeout(()=>{applied.current=-1;apply(-1,false);},220);}
 };
 const stepFrom=(i,dir)=>{let j=i;for(let tries=0;tries<list.length;tries++){j=(j+dir+list.length)%list.length;if(!list[j].disabled)return j;}return i;};
 const onKeyDown=(e,i)=>{
  let next=null;if(['ArrowRight','ArrowDown'].includes(e.key))next=stepFrom(i,1);else if(['ArrowLeft','ArrowUp'].includes(e.key))next=stepFrom(i,-1);else if(e.key==='Home')next=stepFrom(-1,1);else if(e.key==='End')next=stepFrom(list.length,-1);
  if(next===null)return;e.preventDefault();e.stopPropagation();if(!actions)commit(next,true);chipRefs.current[next]?.focus();
 };
 return <div ref={groupRef} role={actions?'group':'radiogroup'} aria-label={ariaLabel} data-disabled={disabled?'':undefined} className={`jelly-radio ${className}`} style={{'--jr-chip':chipColor,'--jr-active':activeColor,'--jr-text':textColor,'--jr-active-text':activeTextColor,'--jr-gap':`${gap}px`,'--jr-radius':`${radius}px`,'--jr-h':`${h}px`,'--jr-font':`${font}px`,'--jr-px':`${px}px`}}>
  {list.map((it,i)=><Chip key={it.value} mv={mvFor(i)} ref={el=>{chipRefs.current[i]=el;}} type="button" role={actions?'button':'radio'} aria-checked={actions?undefined:i===at} tabIndex={actions||i===at?0:-1} disabled={disabled||!!it.disabled} className="jelly-radio__chip" data-on={i===at?'true':'false'} onClick={e=>commit(i,e.detail===0)} onKeyDown={e=>onKeyDown(e,i)}><span className="jelly-radio__skin">{it.icon&&<span className="jelly-radio__icon">{it.icon}</span>}<span className="jelly-radio__label">{it.label}</span></span></Chip>)}
 </div>;
}
