import {useState,useEffect,useRef,useCallback} from 'react';

// The navigation artwork and Apple Music previews stay tied to the existing
// collection. This is a physical browsing treatment, not a new music catalogue.
export function RecordWall({items,apiRef}) {
 const [chosen,setChosen]=useState(null),[phase,setPhase]=useState('shelf'),[audio,setAudio]=useState(()=>window.UNDES_AUDIO?.state);
 const timers=useRef([]),lastTrigger=useRef(null),stateRef=useRef({chosen,phase});
 stateRef.current={chosen,phase};
 const clear=()=>{timers.current.forEach(clearTimeout);timers.current=[];};
 const later=(fn,ms)=>timers.current.push(setTimeout(fn,ms));
 const reduce=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
 useEffect(()=>{const update=()=>setAudio({...window.UNDES_AUDIO?.state});window.addEventListener('undes:audio-state',update);return()=>{clear();window.removeEventListener('undes:audio-state',update);window.UNDES_AUDIO?.stop();};},[]);
 const putBack=useCallback(()=>{
  if(stateRef.current.chosen===null)return false;
  if(stateRef.current.phase==='returning')return true;
  clear();window.UNDES_AUDIO?.stop();setPhase('returning');
  later(()=>{setChosen(null);setPhase('shelf');requestAnimationFrame(()=>lastTrigger.current?.focus({preventScroll:true}));},reduce()?0:820);
  return true;
 },[]);
 useEffect(()=>{apiRef.current={back:putBack,get state(){return {...stateRef.current,ready:stateRef.current.phase==='ready'};}};return()=>{apiRef.current=null;};},[apiRef,putBack]);
 const pull=(i,el)=>{
  clear();lastTrigger.current=el;window.UNDES_AUDIO?.select(items[i].id);setChosen(i);setPhase(reduce()?'ready':'pulling');
  if(!reduce()){later(()=>setPhase('vinyl'),820);later(()=>setPhase('ready'),1620);}
  requestAnimationFrame(()=>document.getElementById('rwReturn')?.focus({preventScroll:true}));
 };
 const record=chosen===null?null:items[chosen],playing=audio?.playing&&audio.record.id===record?.id;
 return <section className="record-wall" aria-label="五张唱片收藏">
  <div className="rw-wall" inert={record?true:undefined}>
   <div className="rw-heading"><p className="ex-kicker">UNDES / LISTENING ROOM</p><h1>让时间，慢一面。</h1><p>5 张私人收藏 · 点击封套或抽出唱片脊</p></div>
   <div className="rw-covers">{items.map((r,i)=><button className="rw-cover" key={r.id} onClick={e=>pull(i,e.currentTarget)} aria-label={'抽出 '+r.title}><img src={r.src} alt={r.alt}/><span>{r.title}</span><small>{r.artist}</small></button>)}</div>
   <div className="rw-shelf"><div className="rw-spines">{items.map((r,i)=><button key={r.id} className="rw-spine" style={{'--record-color':r.color}} onClick={e=>pull(i,e.currentTarget)} aria-label={'从唱片架抽出 '+r.title}><span>{String(i+1).padStart(2,'0')}</span><strong>{r.title}</strong><small>{r.artist}</small></button>)}</div><span className="rw-shelf-label">PULL A RECORD. STAY A WHILE.</span></div>
   <p className="rw-note">导航封套为原创标识，非原版专辑封面。试听来自音乐平台，非完整曲目。</p>
  </div>
  {record&&<section className={'rw-listening is-'+phase+(playing?' is-playing':'')} aria-label={record.title+'试听'}>
   <button className="rw-return" id="rwReturn" onClick={putBack}>← 收回唱片</button>
   <div className="rw-object-space"><div className="rw-record-object" style={{'--record-color':record.color}}>
    <div className="rw-sleeve-back"/><div className="rw-disc"><div className="rw-disc-grooves"><span className="rw-disc-label"><strong>UNDES</strong><small>{record.title}</small><i/></span></div></div>
    <div className="rw-sleeve-front"><img src={record.src} alt={record.alt}/></div>
    <div className="rw-tonearm" aria-hidden="true"><i/><span/></div>
   </div></div>
   <div className="rw-track-info"><p className="ex-kicker">SIDE A / OFFICIAL PREVIEW</p><h2>{record.title}</h2><p>{record.artist}</p>
    <div className="rw-play-row"><button id="exRecordPlay" className="rw-play" disabled={phase!=='ready'||!record.preview||audio?.pending} aria-pressed={!!playing} onClick={()=>window.UNDES_AUDIO.toggle()}>{!record.preview?'播放源待补充':phase!=='ready'?'正在抽出唱片…':audio?.pending?'连接试听中…':playing?'Ⅱ 暂停试听':'▶ 播放试听'}</button><span className="rw-equalizer" aria-hidden="true">{[0,1,2,3,4].map(i=><i key={i} style={{'--i':i}}/>)}</span>{record.page&&<a href={record.page} target="_blank" rel="noopener noreferrer">完整曲目 ↗</a>}</div>
    <p className="rw-status" role="status">{audio?.status||'抽出唱片，放下唱针。'}</p><p className="rw-disclaimer">{record.note}</p>
   </div>
  </section>}
 </section>;
}
