import {useState,useMemo,useRef,useEffect,useCallback} from 'react';
import CircularCarousel from '../components/CircularCarousel';
import FlexCarousel from '../components/FlexCarousel';
import CircularGallery from '../components/CircularGallery';
import DomeGallery from '../components/DomeGallery';
import {collectionItems} from './artwork';
import {RecordWall} from './RecordWall';
import {ProfileIntro,ProfilePortfolio} from './ProfilePortfolio';
import './experience-r9.css';

export function ExperienceR9({id,collection,close,Detail}){
 const items=useMemo(()=>collectionItems(id,collection).map(i=>({...i,subtitle:i.pending?'真实内容待上传':i.subtitle||i.year||''})),[id,collection]);
 const carouselItems=useMemo(()=>items.map(item=>item.previewSrc?{...item,src:item.previewSrc}:item),[items]);
 const hideImageCaptions=collection.hideImageCaptions;
 const galleryItems=useMemo(()=>items.map(item=>({image:item.src,text:item.title,description:hideImageCaptions?undefined:item.description,alt:item.alt})),[items,hideImageCaptions]);
 const type=collection.mode;
 const localList=location.protocol==='file:'&&['flex','circular-gallery'].includes(type);
 const [mode,setMode]=useState(localList?'list':'gallery'),[detail,setDetail]=useState(null),[active,setActive]=useState(0),[fullProfile,setFullProfile]=useState(false),[failed,setFailed]=useState(localList),[auto,setAuto]=useState(true),[galleryOpen,setGalleryOpen]=useState(false);
 const engine=useRef(null),closeDetail=useRef(null),restore=useRef(null),host=useRef(null);
 const realCount=items.filter(i=>!i.pending).length;
 const open=useCallback((index,element)=>{restore.current=element?.closest('button')||document.activeElement;setDetail({index,origin:element?.tagName==='IMG'?{rect:element.getBoundingClientRect(),element}:null});},[]);
 const returnDetail=useCallback(()=>{setDetail(null);requestAnimationFrame(()=>{if(restore.current?.isConnected)restore.current.focus?.({preventScroll:true});else document.getElementById('r9OpenCurrent')?.focus();});},[]);
 const back=useCallback(()=>{
  if(detail){closeDetail.current?.();return;}
  if(fullProfile){setFullProfile(false);requestAnimationFrame(()=>host.current?.querySelector('.profile-entry')?.focus());return;}
  if(mode==='list'&&!failed){setMode('gallery');return;}
  if(engine.current?.back?.())return;
  close();
 },[detail,fullProfile,mode,failed,close]);
 useEffect(()=>{const dialog=document.getElementById('experienceDialog'),cancel=e=>{e.preventDefault();back();};dialog.addEventListener('cancel',cancel);return()=>dialog.removeEventListener('cancel',cancel);},[back]);
 useEffect(()=>{document.getElementById('exExit')?.focus({preventScroll:true});},[]);
 useEffect(()=>{window.__UNDES_PORTFOLIO_TEST={get state(){return {id,mode,type,detail:detail?.index??null,active,fullProfile,items:items.length,realCount,engine:engine.current?.state};}};return()=>{delete window.__UNDES_PORTFOLIO_TEST;};},[id,mode,type,detail,active,fullProfile,items,realCount]);
 const onError=useCallback(()=>{setFailed(true);setMode('list');},[]);
 const navigate=next=>window.UNDES_PORTFOLIO_UI.open(next,{trigger:document.getElementById('interiorCanvas')});
 const isDome=type==='dome',isCat=['tabby','orange'].includes(id),profileOnly=type==='profile'&&!fullProfile;
 return <div ref={host} className={`experience r9-experience r9-${type} ${galleryOpen?'has-gallery-open':''} ${detail?'has-quick-view':''} ${profileOnly?'is-profile-intro':''} ${isCat?'is-cat-diary':''}`} data-collection={id}>
  {profileOnly?<button id="exExit" className="profile-close" onClick={close} aria-label="返回工作室"><span aria-hidden="true">×</span></button>:<header className="ex-nav"><button className="ex-brand" onClick={()=>{if(detail)closeDetail.current?.();else if(!failed){setMode('gallery');setFullProfile(false);}}}>UNDES<span>PERSONAL ARCHIVE</span></button><span className="ex-nav-title">{collection.title}</span><button id="exExit" className="ex-exit" onClick={close}>返回工作室 <span aria-hidden="true">×</span></button></header>}
  <div className="ex-body" inert={detail?true:undefined}>
   {type==='profile'?(fullProfile?<ProfilePortfolio collection={collection} item={items[0]} documents={items.slice(1).filter(item=>!item.textOnly)} onOpenDocument={(doc,element)=>open(items.indexOf(doc),element)} onBack={()=>setFullProfile(false)} onNavigate={navigate}/>:<ProfileIntro item={items[0]} onEnter={()=>setFullProfile(true)}/>):type==='record-wall'?<RecordWall items={items} apiRef={engine}/>:<>
    <div className={'r9-exhibit '+(mode==='list'?'is-hidden':'')} inert={mode==='list'?true:undefined}>
     <header className="r9-title"><p className="ex-kicker">{collection.eyebrow||'UNDES / SELECTED WORK'}</p><h1>{collection.headline||collection.title}</h1>{realCount===0&&<p>真实内容待补充 · 当前为空白展位</p>}</header>
     <div className="r9-canvas">
      {type==='circular'&&<CircularCarousel items={carouselItems} preset="cylinder" intro="rise" cardWidth={220} aspectRatio={1} speed={14} captions fadeColor="#f8f5ef" cornerRadius={8} apiRef={engine} running={!detail&&mode==='gallery'} autoplay={auto?'drift':'off'} onChange={setActive} onItemClick={(_,i)=>setActive(i)}/>}
      {type==='flex'&&!failed&&<FlexCarousel items={items} preset="liquid" intro="rise" cardHeight={.5} gap={12} squeeze={.2} focusOnClick captions apiRef={engine} running={!detail&&mode==='gallery'} onChange={setActive} onError={onError}/>}
      {type==='circular-gallery'&&!failed&&<CircularGallery items={galleryItems} showTitles={!hideImageCaptions} bend={3} textColor="#514c42" font="500 30px system-ui" borderRadius={.05} scrollEase={.05} itemSize={1.12} apiRef={engine} running={!detail&&mode==='gallery'} onActiveChange={setActive} onOpenChange={setGalleryOpen} onItemClick={(_,i)=>setActive(i)} onError={onError}/>}
      {isDome&&mode==='gallery'&&<DomeGallery images={items} segments={24} minRadius={380} maxRadius={720} fit={.65} fitBasis="max" padFactor={.06} enlargeTransitionMs={500} openedImageWidth="" openedImageHeight="" imageBorderRadius="12px" openedImageBorderRadius="16px" overlayBlurColor="#f8f5ef" grayscale={false} apiRef={engine}/>}
     </div>
     <div className="r9-toolbar"><div className="r9-directions"><button aria-label="上一件作品" onClick={()=>engine.current?.step(-1)}>←</button><button aria-label="下一件作品" onClick={()=>engine.current?.step(1)}>→</button></div>
      <p>{isDome?'拖动穹顶 · 点击照片展开':type==='circular-gallery'?'拖动弧形画廊 · 点击展开 · 滚轮切换':type==='flex'?'拖动浏览 · 点击作品，让画面舒展':'拖动环绕 · 悬停暂停 · 点击卡片转到正面'}</p>
      {type==='circular'&&<button className="r9-auto" aria-pressed={auto} onClick={()=>setAuto(v=>!v)}>自动旋转 {auto?'开':'关'}</button>}
      {!isDome&&<button className="ex-pill" id="r9OpenCurrent" onClick={()=>type==='circular-gallery'?engine.current?.open(active):open(active)}>查看当前作品 ↗</button>}
     </div>
    </div>
    {mode==='list'&&<section className="ex-list"><p className="ex-kicker">THE COMPLETE ARCHIVE</p><h1>{collection.title}</h1>{failed&&<p role="status">{localList?'直接打开网页文件时，作品以列表浏览。':'设备暂不支持此画廊，仍可在列表中浏览并打开全部作品。'}</p>}<div className="ex-list-grid">{items.map((item,i)=><button key={item.id} className="ex-list-card" data-item={item.id} onClick={e=>open(i,e.currentTarget.querySelector('img'))}><img src={item.previewSrc||item.src} alt={item.alt||item.title} loading="lazy"/>{!hideImageCaptions&&<><strong>{item.title}</strong><small>{item.artist||item.subtitle}</small></>}</button>)}</div></section>}
    <div className="ex-view-toggle" role="group" aria-label="浏览方式"><button id="exGalleryMode" disabled={failed} aria-pressed={mode==='gallery'} onClick={()=>setMode('gallery')}>{isDome?'穹顶':'展览'}</button><button aria-pressed={mode==='list'} onClick={()=>{engine.current?.back?.();setMode('list');}}>列表</button></div>
   </>}
  </div>
  {detail&&<Detail key={items[detail.index].id} item={items[detail.index]} index={detail.index} total={items.length} origin={detail.origin} mode={type} onClose={returnDetail} closeRef={closeDetail}/>}
 </div>;
}
