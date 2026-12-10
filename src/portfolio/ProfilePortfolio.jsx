import {useEffect,useRef} from 'react';
import {FingerPrintIcon} from '@hugeicons/core-free-icons';
import ProfileCard from '../components/ProfileCard';

const projects=[
 {id:'camera',number:'01',name:'摄影集',en:'LIGHT & MEMORY',copy:'胶片、中画幅与光经过的地方。'},
 {id:'alcohol',number:'02',name:'酒类品牌平面设计',en:'TYPE & EVERYDAY',copy:'酒类海报，关于文字、色彩和日常。'},
 {id:'rack',number:'03',name:'服饰品牌拍摄',en:'LOOKBOOK',copy:'服饰摄影与平面设计。'},
 {id:'saddle',number:'04',name:'马背摄影',en:'OUT IN THE OPEN',copy:'从马背上记录的沿途风景。'}
];

export function ProfileIntro({item,onEnter}){
 return <section className="profile-intro" aria-label="个人照片">
  <div className="profile-entry" role="button" tabIndex={0} aria-label="点击人像卡片进入详细 Portfolio" onClick={onEnter} onKeyDown={e=>{if(e.target===e.currentTarget&&['Enter',' '].includes(e.key)){e.preventDefault();onEnter();}}}>
   <ProfileCard avatarUrl={item.src} avatarAlt={item.alt} name="UNDES 温都苏" title="Photographer" status="Active"
    statusOnTile cornerIcon={FingerPrintIcon} theme="dark" backdropColor="#383b43" holo={.8} glare={.5}
    tiltStrength={12} parallax={8} radius={16} intro showUserInfo={false}/>
  </div>
 </section>;
}

export function ProfilePortfolio({collection,item,documents,onOpenDocument,onBack,onNavigate}){
 const host=useRef(null);
 useEffect(()=>{host.current?.focus({preventScroll:true});},[]);
 const scroll=id=>host.current?.querySelector('#'+id)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'start'});
 return <article className="profile-portfolio" ref={host} tabIndex={-1} aria-label="UNDES 详细 Portfolio">
  <section className="pp-hero" id="ppHome">
   <nav className="pp-menu" aria-label="Portfolio 导航"><button onClick={onBack}>← 工卡</button><button onClick={()=>scroll('ppAbout')}>关于</button><button onClick={()=>scroll('ppWorks')}>作品</button></nav>
   <span className="pp-edition">PERSONAL PORTFOLIO<br/>DESIGN / PHOTOGRAPHY / LIFE</span>
   <h1>UNDES</h1>
   <div className="pp-about-small"><span>● ABOUT</span><p>设计、影像与生活中的片段。<br/>在这里，慢慢看。</p><button onClick={()=>scroll('ppWorks')}>浏览作品 ↗</button></div>
   <img className="pp-portrait" src={item.src} alt={item.alt}/>
   <div className="pp-module pp-module-left"><span>个人档案 / PROFILE</span><strong>胶片、数码摄影师/<wbr/>黑白暗房爱好者</strong><p>个人简介与工作经历</p>{collection.documentUrl?<a href={collection.documentUrl} target="_blank" rel="noopener noreferrer">查看简历 ↗</a>:documents.length>0?<button className="pp-document-link" onClick={()=>scroll('ppDocuments')}>查看简历 ↓</button>:<span className="pp-pending">简历文件待添加</span>}</div>
   <button className="pp-module pp-module-right" onClick={()=>onNavigate('camera')}><span>SELECTED ARCHIVE / 01</span><div className="pp-optic" aria-hidden="true"/><strong>光经过的地方 <span>↗</span></strong><small>摄影作品集 · {(window.UNDES_PORTFOLIO.camera.photos||[]).length?'查看原作':'原作待上传'}</small></button>
   <div className="pp-hero-footer"><span>UNDES / PERSONAL ARCHIVE</span><button onClick={()=>scroll('ppAbout')}>往下看看 ↓</button><span>LIVE IN THE DETAILS</span></div>
  </section>
  <section className="pp-about" id="ppAbout"><p className="ex-kicker">A PERSONAL POINT OF VIEW</p><h2>把设计、影像，<br/>与日常放在一起。</h2><p>从工作桌到马背，从一张照片到一张唱片。<br/>这些片段，组成了 WHO AM I</p>
   {collection.sections?.length>0&&<div className="pp-bio">{collection.sections.map((s,i)=><section key={i}><h3>{s.title}</h3><p>{s.body}</p></section>)}</div>}
   {documents.length>0&&<section id="ppDocuments" className="pp-documents" aria-labelledby="ppDocumentsTitle">
    <h3 id="ppDocumentsTitle">个人简历</h3>
    <div className="pp-document-grid">{documents.map(doc=><button key={doc.id} className="pp-document" onClick={e=>onOpenDocument(doc,e.currentTarget.querySelector('img'))}>
     <img src={doc.src} alt="" loading="lazy"/><span>{doc.title} <span aria-hidden="true">↗</span></span>
    </button>)}</div>
   </section>}
  </section>
  <section className="pp-works" id="ppWorks"><header><p className="ex-kicker">THE SELECTED ARCHIVES</p><h2>一些作品。<br/>一些正在发生的事。</h2></header>
   <div className="pp-projects">{projects.map(p=>{const c=window.UNDES_PORTFOLIO[p.id],photo=c.cover||c.photos?.[0];return <button key={p.id} className={'pp-project pp-project-'+p.id} onClick={()=>onNavigate(p.id)}><div className="pp-project-art">{photo?<img src={photo.previewSrc||photo.src} alt={photo.alt||photo.title} loading="lazy"/>:<><span>{p.number}</span><small>原作待上传 / AWAITING ORIGINALS</small></>}</div><p>{p.en} <span>↗</span></p><h3>{p.name}</h3><p>{p.copy}</p></button>;})}</div>
  </section><footer className="pp-footer"><strong>UNDES.</strong><span>设计 · 影像 · 日常</span><button onClick={()=>scroll('ppHome')}>回到顶部 ↑</button></footer>
 </article>;
}
