import {useState,useRef,useEffect,useLayoutEffect,useMemo,useCallback} from 'react';
import {createRoot} from 'react-dom/client';
import {CardSwap} from '../components/CardSwap';
import {collectionItems} from './artwork';
import {CurvedGallery} from './CurvedGallery';
import {Rail} from './Rail';
import {ExperienceR9} from './ExperienceR9';
import './AnimalActions';

const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
let current=null,serial=0;
const dialog=document.getElementById('experienceDialog'),root=createRoot(document.getElementById('experienceRoot'));
const recordCollection={title:'唱片里的时间',eyebrow:'THE LISTENING ROOM',headline:'慢一点，听。',mode:'record-wall',description:'五张私人收藏。抽出封套，放下唱针。',empty:''};

function PosterStack({items,front,auto,setAuto,onFrontChange,onOpen,active}){
 const host=useRef(null),stack=useRef(null);
 useLayoutEffect(()=>{
  const el=host.current,inner=stack.current;
  const fit=()=>{
   if(!el.clientWidth||!el.clientHeight)return;
   // Measure the painted slots, not the larger 360 × 350 component box.
   // This keeps the visible stack centred even with perspective and skew.
   inner.style.transform='none';
   const base=inner.getBoundingClientRect(),rects=[...inner.querySelectorAll('.csw-card')].map(c=>c.getBoundingClientRect());
   const left=Math.min(...rects.map(r=>r.left))-base.left,right=Math.max(...rects.map(r=>r.right))-base.left;
   const top=Math.min(...rects.map(r=>r.top))-base.top,bottom=Math.max(...rects.map(r=>r.bottom))-base.top;
   const scale=Math.min(2.25,(el.clientWidth-48)/(right-left),(el.clientHeight-145)/(bottom-top));
   const x=el.clientWidth/2-(left+right)*scale/2,y=(el.clientHeight-105)/2-(top+bottom)*scale/2;
   inner.style.transform=`translate(${x}px,${y}px) scale(${Math.max(.35,scale)})`;
  };
  const ro=new ResizeObserver(fit);ro.observe(el);fit();return()=>ro.disconnect();
 },[]);
 return <section ref={host} className="ex-cards-layout" aria-label="酒类海报卡片">
  <div className="ex-stack"><div ref={stack} className="ex-stack-scale"><CardSwap cards={items} auto={auto&&active} onFrontChange={onFrontChange}/></div></div>
  <div className="ex-stack-caption"><span aria-live="polite">{String(items.findIndex(i=>i.id===front)+1).padStart(2,'0')} / {String(items.length).padStart(2,'0')}</span><p>点击或轻甩，翻到下一张</p><button className="ex-auto" aria-pressed={auto} onClick={()=>setAuto(!auto)}>自动翻页 {auto?'开':'关'}</button><button className="ex-stack-open" aria-label="查看当前海报" onClick={()=>{const el=stack.current.querySelector('.csw-card[data-front]');onOpen(items.findIndex(i=>i.id===front),el?.getBoundingClientRect(),el);}}>↗</button></div>
 </section>;
}

function QuickView({item,index,total,origin,mode,onClose,closeRef,onBrowse}){
 const imageRef=useRef(null),flyRef=useRef(null),timer=useRef(null),closeTimer=useRef(null),flightToken=useRef(0),closing=useRef(false),[landed,setLanded]=useState(false),[details,setDetails]=useState(false),[error,setError]=useState(false);
 useLayoutEffect(()=>{
  setError(false);
  let dead=false;const token=++flightToken.current,destination=imageRef.current,rect=destination.getBoundingClientRect(),from=origin?.rect;
  let animation;
  if(from&&from.width>0&&!reduced()){
   const fly=document.createElement('img');fly.src=item.src;fly.alt='';fly.className='ex-flyer'+(item.cutout?' is-cutout':'');Object.assign(fly.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'});dialog.append(fly);flyRef.current=fly;
   animation=fly.animate([{transform:`translate(${from.left-rect.left}px,${from.top-rect.top}px) scale(${from.width/rect.width},${from.height/rect.height})`,opacity:.7},{transform:'none',opacity:1}],{duration:mode==='gallery'?300:700,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'});
   animation.finished.then(()=>{if(dead||token!==flightToken.current)return;fly.remove();flyRef.current=null;setLanded(true);}).catch(()=>{});
  }else setLanded(true);
  if(onBrowse&&!origin)setDetails(true);
  else timer.current=setTimeout(()=>setDetails(true),reduced()?0:mode==='gallery'?1000:320);
  return()=>{dead=true;++flightToken.current;clearTimeout(timer.current);clearTimeout(closeTimer.current);animation?.cancel();flyRef.current?.getAnimations().forEach(a=>a.cancel());flyRef.current?.remove();flyRef.current=null;};
 },[item,origin,mode,onBrowse]);
 const close=useCallback(()=>{
  if(closing.current)return;closing.current=true;const token=++flightToken.current;
  const measured=origin?.element?.isConnected?origin.element.getBoundingClientRect():null,dest=measured?.width>4?measured:origin?.rect;
  if(!dest||reduced()){onClose();return;}
  clearTimeout(timer.current);setDetails(false);const from=(flyRef.current||imageRef.current).getBoundingClientRect();
  flyRef.current?.getAnimations().forEach(a=>a.cancel());flyRef.current?.remove();
  const fly=document.createElement('img');fly.src=item.src;fly.alt='';fly.className='ex-flyer'+(item.cutout?' is-cutout':'');Object.assign(fly.style,{left:from.left+'px',top:from.top+'px',width:from.width+'px',height:from.height+'px'});dialog.append(fly);flyRef.current=fly;setLanded(false);
  const duration=mode==='gallery'?300:520;let finished=false;
  const finish=()=>{if(finished||token!==flightToken.current)return;finished=true;clearTimeout(closeTimer.current);fly.getAnimations().forEach(a=>a.cancel());fly.remove();if(flyRef.current===fly)flyRef.current=null;onClose();};
  fly.animate([{transform:'none',opacity:1},{transform:`translate(${dest.left-from.left}px,${dest.top-from.top}px) scale(${dest.width/from.width},${dest.height/from.height})`,opacity:0}],{duration,easing:'cubic-bezier(.55,0,.2,1)',fill:'both'}).finished.then(finish).catch(()=>{});
  closeTimer.current=setTimeout(finish,duration+60);
 },[onClose,origin,item,mode]);
 useEffect(()=>{closeRef.current=close;return()=>{closeRef.current=null;};},[close,closeRef]);
 useEffect(()=>{document.getElementById('exCloseDetail')?.focus({preventScroll:true});},[]);
 const browse=direction=>{
  const next=index+direction;
  if(!closing.current&&next>=0&&next<total)onBrowse?.(direction);
 };
 const handleBrowseKey=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();
  browse(e.key==='ArrowLeft'?-1:1);
 };
 const showArrows=onBrowse&&total>1;
 return <section className={`ex-detail ${details?'details-ready':''} ${item.cutout?'is-cutout':''}`} aria-labelledby="exDetailTitle" onKeyDown={onBrowse?handleBrowseKey:undefined}>
  <button id="exCloseDetail" className="ex-detail-back" onClick={close}>← 返回作品</button>
  <div className={`ex-detail-grid${showArrows?' has-image-navigation':''}`}>
   <figure>
    <div className="ex-detail-media">
     <img key={item.src} ref={imageRef} src={item.src} alt={item.alt||item.title} style={{opacity:landed?1:0}} onError={()=>setError(true)}/>
     {showArrows&&<nav className="ex-detail-arrows" aria-label="图片翻阅">
      <button type="button" aria-label="上一张" aria-keyshortcuts="ArrowLeft" aria-disabled={index===0} onClick={()=>browse(-1)}>
       <svg className="ex-detail-prev-icon" aria-hidden="true"><use href="#i-arrow"/></svg>
      </button>
      <button type="button" aria-label="下一张" aria-keyshortcuts="ArrowRight" aria-disabled={index===total-1} onClick={()=>browse(1)}>
       <svg aria-hidden="true"><use href="#i-arrow"/></svg>
      </button>
     </nav>}
    </div>
    {error&&<p role="status">图片暂时无法加载。</p>}
    <figcaption><span aria-live={onBrowse?'polite':undefined}>{String(index+1).padStart(2,'0')} / {String(total).padStart(2,'0')}</span><span>{item.record?'私人唱片收藏':item.pending?'内容待补充':'UNDES / ARCHIVE'}</span></figcaption>
   </figure>
   <div className="ex-detail-copy"><p className="ex-kicker">{item.record?'ON THE TURNTABLE':item.pending?'AWAITING ORIGINAL WORK':'A CLOSER LOOK'}</p><h2 id="exDetailTitle">{item.title}</h2>{item.artist&&<p className="ex-artist">{item.artist}</p>}{item.description&&<p>{item.description}</p>}{item.pending&&<p className="ex-notice">此卡位仅用于体验浏览动效，不是真实作品。上传照片或海报后会在这里完整展示。</p>}{item.record&&<p className="ex-notice">可在音乐平台打开完整曲目。</p>}</div>
  </div>
  {mode==='profile'&&<a className="ex-profile-image-link ex-pill" href={item.src} target="_blank" rel="noopener noreferrer">打开大图 ↗</a>}
 </section>;
}

function RecordPlayer(){
 const [state,setState]=useState(()=>window.UNDES_AUDIO?.state);
 useEffect(()=>{const update=()=>setState(window.UNDES_AUDIO?.state);window.addEventListener('undes:audio-state',update);update();return()=>window.removeEventListener('undes:audio-state',update);},[]);
 if(!state)return null;const r=state.record;
 return <aside className="ex-record-player" aria-label="唱片试听播放器"><span className={'ex-vinyl '+(state.playing?'playing':'')} aria-hidden="true"/><div><strong>{r.title}</strong><small>{r.artist} · 官方试听片段</small></div><button className="ex-pill" id="exRecordPlay" disabled={!r.preview||state.pending} aria-pressed={state.playing} onClick={()=>window.UNDES_AUDIO.toggle()}>{!r.preview?'播放源待补充':state.pending?'连接中…':state.playing?'暂停试听':'播放试听'}</button>{r.page&&<a href={r.page} target="_blank" rel="noopener noreferrer">完整曲目 ↗</a>}<span className="ex-audio-status" role="status">{state.status}</span></aside>;
}

function Gallery({items,engine,onOpen,onFocus,active,onError}){
 const host=useRef(null);
 useEffect(()=>{let gallery;try{gallery=new CurvedGallery(host.current,items,{onOpen,onFocus,onError});engine.current=gallery;}catch(e){onError();}return()=>{gallery?.dispose();engine.current=null;};},[items,engine,onOpen,onFocus,onError]);
 useEffect(()=>{engine.current?.setActive(active);},[active,engine]);
 return <div ref={host} className="ex-gallery-viewport"/>;
}

function Experience({id,collection,close}){
 const items=useMemo(()=>collectionItems(id,collection),[id,collection]);
 const [mode,setMode]=useState('gallery'),[detail,setDetail]=useState(null),[focused,setFocused]=useState(null),[front,setFront]=useState(items[0]?.id),[auto,setAuto]=useState(false),[failed,setFailed]=useState(false);
 const engine=useRef(null),closeDetail=useRef(null),lastIndex=useRef(null),previousFocus=useRef(null),wrapper=useRef(null);
 const cards=collection.mode==='cards',gallery=collection.mode==='gallery',realCount=items.filter(i=>!i.pending).length;
 const open=useCallback((index,rect,element)=>{lastIndex.current=index;previousFocus.current=document.activeElement;if(items[index].record)window.UNDES_AUDIO?.select(items[index].id);setDetail({index,origin:{rect,element}});},[items]);
 const browseDetail=useCallback(direction=>{
  setDetail(current=>{
   if(!current)return current;
   const index=current.index+direction;
   return index>=0&&index<items.length?{index,origin:null}:current;
  });
 },[items.length]);
 const focus=useCallback((index,isFocus)=>setFocused(isFocus?index:null),[]);
 const failure=useCallback(()=>{setFailed(true);setMode('list');},[]);
 const returnDetail=useCallback(()=>{setDetail(null);requestAnimationFrame(()=>{if(previousFocus.current?.isConnected)previousFocus.current.focus({preventScroll:true});else document.getElementById('exGalleryMode')?.focus();});},[]);
 const back=useCallback(()=>{if(detail){closeDetail.current?.();return;}if(mode==='list'){setMode('gallery');return;}if(gallery&&engine.current?.back())return;close();},[detail,mode,gallery,close]);
 const showGallery=()=>{if(detail){closeDetail.current?.();return;}setMode('gallery');if(gallery&&lastIndex.current!==null)engine.current?.focusIndex(lastIndex.current);};
 useEffect(()=>{const cancel=e=>{e.preventDefault();back();};dialog.addEventListener('cancel',cancel);return()=>dialog.removeEventListener('cancel',cancel);},[back]);
 useEffect(()=>{
  const key=e=>{e.stopPropagation();if(detail||mode==='list'||e.target.closest('.csw'))return;if(['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(e.key)){e.preventDefault();engine.current?.step(['ArrowRight','ArrowDown'].includes(e.key)?1:-1);}};
  dialog.addEventListener('keydown',key);return()=>dialog.removeEventListener('keydown',key);
 },[detail,mode]);
 useEffect(()=>{document.getElementById('exExit')?.focus();if(!reduced())wrapper.current?.querySelectorAll('.ex-animate').forEach((el,i)=>el.animate([{transform:'translateY(105%)',opacity:0},{transform:'none',opacity:1}],{duration:1000,delay:250+i*60,easing:'cubic-bezier(.2,.7,.2,1)',fill:'backwards'}));},[]);
 useEffect(()=>{window.__UNDES_PORTFOLIO_TEST={get state(){return {id,mode,detail:detail?.index??null,focused,front,items:items.length,realCount,engine:engine.current?.state};},point(index){const g=engine.current;if(!g?.planes)return null;g.apply();g.scene.updateMatrixWorld(true);for(const mesh of g.planes.filter(p=>p.userData.index===index)){const rect=g.rect(mesh);if(rect&&rect.left>0&&rect.top>65&&rect.left+rect.width<innerWidth&&rect.top+rect.height<innerHeight-90){const e={clientX:rect.left+rect.width/2,clientY:rect.top+rect.height/2};if(g.hit(e)===mesh)return {x:e.clientX,y:e.clientY};}}return null;}};return()=>{delete window.__UNDES_PORTFOLIO_TEST;};},[id,mode,detail,focused,front,items,realCount]);
 return <div ref={wrapper} className={`experience ex-${collection.mode} ${detail?'has-quick-view':''} ${id==='records'?'has-player':''}`} data-collection={id}>
  <header className="ex-nav"><button className="ex-brand" onClick={showGallery}>UNDES<span>PERSONAL ARCHIVE</span></button><span className="ex-nav-title">{collection.title}</span><button className="ex-exit" id="exExit" onClick={close}>返回工作室 <span aria-hidden="true">×</span></button></header>
  <div className="ex-body" inert={detail?true:undefined}>
   <div className={'ex-stage '+(mode==='list'?'is-hidden':'')}>
    {gallery?<Gallery items={items} engine={engine} onOpen={open} onFocus={focus} active={mode==='gallery'&&!detail} onError={failure}/>:cards?<PosterStack items={items} front={front} auto={auto} setAuto={setAuto} onFrontChange={setFront} onOpen={open} active={!detail&&mode==='gallery'}/>:<><div className="ex-rail-heading">{collection.eyebrow&&<p className="ex-kicker ex-animate">{collection.eyebrow}</p>}<h1 className="ex-animate">{collection.headline}</h1>{realCount===0&&<p>真实内容待补充</p>}</div><Rail items={items} collection={collection} onOpen={open} active={mode==='gallery'&&!detail} apiRef={engine}/></>}
    {gallery&&<div className="ex-gallery-ui"><div className="ex-gallery-caption"><p className="ex-kicker ex-animate">{collection.eyebrow}</p><h1 className="ex-animate">{collection.headline}</h1>{realCount===0&&<p className="ex-content-note">真实作品待上传 · 当前为空白展位</p>}</div><p className="ex-gallery-hint" aria-live="polite">{focused===null?'滚动或拖动，沿画廊漫步':'再次点击作品，展开详情'}<br/>{focused===null?'点击作品，走近一点':'Esc 或点击空白处退回'}</p>{focused!==null&&<button className="ex-open-focused ex-pill" onClick={()=>engine.current?.openFocused()}>展开 {items[focused].title} ↗</button>}</div>}
    {!cards&&items.length>1&&<nav className="ex-arrows" aria-label="浏览作品"><button onClick={()=>engine.current?.step(-1)} aria-label="上一件作品">←</button><button onClick={()=>engine.current?.step(1)} aria-label="下一件作品">→</button></nav>}
   </div>
   {mode==='list'&&<section className="ex-list"><p className="ex-kicker">{collection.eyebrow||'THE COMPLETE ARCHIVE'}</p><h1>{collection.title}</h1>{failed&&<p role="status">三维画廊暂时不可用，仍可在列表中浏览所有内容。</p>}<div className="ex-list-grid">{items.map((item,i)=><button key={item.id} className="ex-list-card" data-item={item.id} onClick={e=>open(i,e.currentTarget.querySelector('img').getBoundingClientRect(),e.currentTarget.querySelector('img'))}><img src={item.previewSrc||item.src} alt={item.alt||item.title} loading="lazy"/><strong>{item.title}</strong><small>{item.artist|| (item.pending?'真实内容待补充':item.year||'个人档案')}</small></button>)}</div>{collection.documentUrl&&<a className="ex-pill" href={collection.documentUrl} target="_blank" rel="noopener noreferrer">打开简历文件 ↗</a>}</section>}
   <div className="ex-view-toggle" role="group" aria-label="浏览方式"><button id="exGalleryMode" aria-pressed={mode==='gallery'} disabled={failed} onClick={showGallery}>{gallery?'画廊':cards?'卡片':'展览'}</button><button aria-pressed={mode==='list'} onClick={()=>setMode('list')}>列表</button></div>
  </div>
  {detail&&<QuickView item={items[detail.index]} index={detail.index} total={items.length} origin={detail.origin} mode={collection.mode} onClose={returnDetail} closeRef={closeDetail} onBrowse={collection.railKind==='clothing'?browseDetail:undefined}/>}
  {id==='records'&&<RecordPlayer/>}
 </div>;
}

window.UNDES_PORTFOLIO_UI={
 open(id,options={}){
  const collection=id==='records'?recordCollection:window.UNDES_PORTFOLIO[id];if(!collection?.mode)return false;
  if(current)this.close();const token=++serial;current={id,options,token};
  window.UNDES_INTERIOR?.setActive(false);window.UNDES_3D?.setActive(false);document.body.classList.add('experience-open');if(!dialog.open)dialog.showModal();
  root.render(['circular','circular-gallery','flex','dome','profile','record-wall'].includes(collection.mode)?<ExperienceR9 key={token} id={id} collection={collection} close={()=>this.close()} Detail={QuickView}/>:<Experience key={token} id={id} collection={collection} close={()=>this.close()}/>);return true;
 },
 close(){if(!current)return;const old=current;current=null;root.render(null);dialog.close();document.body.classList.remove('experience-open');if(document.body.dataset.world==='interior')window.UNDES_INTERIOR?.setActive(true);else window.UNDES_3D?.setActive(true);old.options.onClose?.();requestAnimationFrame(()=>{if(!current)old.options.trigger?.focus?.({preventScroll:true});});},
 get state(){return current?{id:current.id}:null;}
};
