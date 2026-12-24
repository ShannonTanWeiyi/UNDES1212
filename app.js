(() => {
  'use strict';
  const $=id=>document.getElementById(id),data=window.UNDES_CONTENT,layout=window.UNDES_LAYOUT;
  const mobile=matchMedia('(max-width:900px)');
  let active=null,loaded=false,toastTimer,musicOn=false,song=null,musicPending=false;
  const records=window.UNDES_RECORDS;let record=records.find(r=>r.id==='long-season'),audioTicket=0,recordTrigger=null;
  let portfolioCollection=null,portfolioPhoto=0,portfolioTrigger=null;
  const birthdayDialog=$('birthdayCardDialog'),birthdayLetter=$('birthdayCardLetter'),birthdayAccess=$('openBirthdayCard');
  let birthdayTrigger=null;
  let world='exterior',weather='sunset',exteriorLoaded=false,weatherRequest=0,requestedWeather='sunset',entryOverview=false;
  const weatherNames={morning:'清晨',sunset:'黄昏',sunny:'秋日',snow:'落雪'};
  document.documentElement.style.setProperty('--scene-ratio',layout.ratio);
  function setWorld(next){
    if(next===world)return;window.UNDES_PORTFOLIO_UI?.close();if($('portfolioDialog').open)$('portfolioDialog').close();if($('recordsDialog').open)$('recordsDialog').close();if(birthdayDialog.open)birthdayDialog.close();window.UNDES_ANIMALS?.hide();
    if(next==='exterior')window.UNDES_INTERIOR?.leaveTerrarium();
    world=next;document.body.dataset.world=world;
    $('exteriorSection').hidden=world!=='exterior';$('interiorSection').hidden=world!=='interior';
    $('backToExterior').hidden=world!=='interior';
    window.UNDES_3D?.setActive(world==='exterior');
    entryOverview=world==='interior';window.UNDES_INTERIOR?.setActive(world==='interior');
    if(entryOverview&&window.UNDES_INTERIOR?.state.ready){window.UNDES_INTERIOR.setView('overview');entryOverview=false;}
    requestAnimationFrame(()=>{if(world==='exterior')$('exteriorCanvas').focus({preventScroll:true});else $('interiorCanvas').focus({preventScroll:true});});
  }
  async function applyWeather(id){
    if(!weatherNames[id])return;
    requestedWeather=id;const ticket=++weatherRequest;
    $('weatherStatus').textContent=exteriorLoaded?'正在切换'+weatherNames[id]:'正在加载三维湖岸与材质';$('weatherStatus').hidden=false;$('weatherError').hidden=true;$('exteriorStage').setAttribute('aria-busy','true');
    try{
      if(!window.UNDES_3D)throw Error('三维场景未启动');
      await window.UNDES_3D.ready;if(ticket!==weatherRequest)return;await window.UNDES_3D.setWeather(id);if(ticket!==weatherRequest)return;
      weather=id;exteriorLoaded=true;document.body.dataset.weather=id;window.UNDES_INTERIOR?.setWeather(id);
      document.querySelectorAll('#weatherControls button[data-weather]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.weather===id)));
      $('enterStudio').disabled=false;$('weatherStatus').hidden=true;$('exteriorStage').setAttribute('aria-busy','false');
      try{localStorage.setItem('undes-lakeside-weather',id);}catch{}
    }catch{
      if(ticket!==weatherRequest)return;$('weatherStatus').hidden=true;$('weatherError').hidden=false;$('exteriorStage').setAttribute('aria-busy','false');$('enterStudio').disabled=false;
    }
  }
  document.querySelectorAll('#weatherControls button[data-weather]').forEach(b=>b.addEventListener('click',()=>applyWeather(b.dataset.weather)));
  $('retryWeather').addEventListener('click',()=>location.reload());
  window.addEventListener('undes:enter',()=>setWorld('interior'));$('enterStudio').addEventListener('click',()=>setWorld('interior'));$('backToExterior').addEventListener('click',()=>setWorld('exterior'));
  let initialWeather='sunset';try{const saved=localStorage.getItem('undes-lakeside-weather');if(weatherNames[saved])initialWeather=saved;}catch{}
  applyWeather(initialWeather);
  const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));


  function renderPortfolio(){
    const collection=window.UNDES_PORTFOLIO[portfolioCollection];
    const photos=collection.photos||[];
    $('portfolioTitle').textContent=collection.title;
    const sections=collection.sections||[];
    $('portfolioEmpty').hidden=photos.length>0||sections.length>0||!!collection.documentUrl;
    $('portfolioEmptyText').textContent=collection.empty||'这里将放入你的真实作品，尚未添加图片。';
    $('portfolioText').replaceChildren();$('portfolioText').hidden=!sections.length;
    for(const section of sections){const h=document.createElement('h3'),p=document.createElement('p');h.textContent=section.title;p.textContent=section.body;$('portfolioText').append(h,p);}
    $('portfolioDocument').hidden=!collection.documentUrl;if(collection.documentUrl)$('portfolioDocument').href=collection.documentUrl;else $('portfolioDocument').removeAttribute('href');
    $('portfolioViewer').hidden=photos.length===0;
    if(!photos.length)return;
    portfolioPhoto=(portfolioPhoto+photos.length)%photos.length;
    const photo=photos[portfolioPhoto];
    $('portfolioImage').hidden=false;$('portfolioImageError').hidden=true;
    $('portfolioImage').src=photo.src;$('portfolioImage').alt=photo.alt||photo.title||'UNDES 摄影作品';
    $('portfolioCaption').textContent=[photo.title,photo.year].filter(Boolean).join(' · ');
    $('portfolioCounter').textContent=`${portfolioPhoto+1} / ${photos.length}`;
    $('previousPhoto').hidden=$('nextPhoto').hidden=photos.length<2;
  }
  function openPortfolio(id,trigger){
    if(!window.UNDES_PORTFOLIO?.[id])return;
    if(window.UNDES_PORTFOLIO[id].mode&&window.UNDES_PORTFOLIO_UI){window.UNDES_ANIMALS?.hide();portfolioCollection=id;portfolioTrigger=trigger?.getClientRects().length?trigger:$('interiorCanvas');window.UNDES_PORTFOLIO_UI.open(id,{trigger:portfolioTrigger,onClose:()=>{portfolioCollection=null;}});return;}
    window.UNDES_ANIMALS?.hide();portfolioCollection=id;portfolioPhoto=0;portfolioTrigger=trigger?.getClientRects().length?trigger:$('interiorCanvas');renderPortfolio();
    $('portfolioDialog').showModal();$('closePortfolio').focus();
  }
  $('closePortfolio').addEventListener('click',()=>$('portfolioDialog').close());
  $('portfolioDialog').addEventListener('close',()=>{portfolioTrigger?.focus({preventScroll:true});portfolioCollection=null;});
  $('portfolioDialog').addEventListener('click',e=>{if(e.target===$('portfolioDialog'))$('portfolioDialog').close();});
  $('portfolioDialog').addEventListener('keydown',e=>{
    e.stopPropagation();
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();portfolioPhoto+=e.key==='ArrowRight'?1:-1;renderPortfolio();}
  });
  $('previousPhoto').addEventListener('click',()=>{portfolioPhoto--;renderPortfolio();});
  $('nextPhoto').addEventListener('click',()=>{portfolioPhoto++;renderPortfolio();});
  $('portfolioImage').addEventListener('error',()=>{$('portfolioImage').hidden=true;$('portfolioImageError').hidden=false;});

  const birthdayTitle=$('birthdayCardTitle');
  const [birthdayHeading,...birthdayFirst]=(window.UNDES_BIRTHDAY_LETTER||'').trim().split(/\r?\n/);
  const birthdayPages=[{title:birthdayHeading,lines:birthdayFirst}];
  const birthdaySecond=window.UNDES_BIRTHDAY_LETTER_PAGE_TWO?.trim();
  if(birthdaySecond)birthdayPages.push({title:birthdayHeading,lines:birthdaySecond.split(/\r?\n/)});
  for(const letter of [window.UNDES_BIRTHDAY_LETTER_PAGE_THREE,window.UNDES_BIRTHDAY_LETTER_PAGE_FOUR]){
    if(!letter?.trim())continue;
    const [title,...lines]=letter.trim().split(/\r?\n/);
    birthdayPages.push({title,lines});
  }
  $('birthdayPagination').hidden=birthdayPages.length<2;
  const birthdayPrevious=$('birthdayPrevious'),birthdayNext=$('birthdayNext');
  let birthdayPage=0;

  function showBirthdayPage(index){
    if(index<0||index>=birthdayPages.length)return;
    birthdayPage=index;
    const {title,lines}=birthdayPages[index];
    birthdayTitle.textContent=title;
    const paragraphs=lines.filter(line=>line.trim()).map(line=>{
      const paragraph=document.createElement('p');
      paragraph.textContent=line;
      if(line.startsWith('——'))paragraph.classList.add('birthday-signature');
      return paragraph;
    });
    birthdayLetter.replaceChildren(...paragraphs);
    birthdayLetter.scrollTop=0;
    birthdayLetter.setAttribute('aria-label',`第 ${index+1} 页信件正文`);
    $('birthdayPageStatus').textContent=`第 ${index+1} 页 / 共 ${birthdayPages.length} 页`;
    birthdayPrevious.setAttribute('aria-disabled',String(index===0));
    birthdayNext.setAttribute('aria-disabled',String(index===birthdayPages.length-1));
  }

  function openBirthdayCard(trigger){
    if(world!=='interior'||birthdayAccess.hidden||birthdayDialog.open)return;
    birthdayTrigger=trigger;
    window.UNDES_ANIMALS?.hide();
    window.UNDES_INTERIOR?.selectObject('birthdayCard');
    showBirthdayPage(0);
    birthdayDialog.showModal();
    birthdayTitle.focus({preventScroll:true});
  }

  birthdayAccess.addEventListener('click',()=>openBirthdayCard(birthdayAccess));
  birthdayPrevious.addEventListener('click',()=>showBirthdayPage(birthdayPage-1));
  birthdayNext.addEventListener('click',()=>showBirthdayPage(birthdayPage+1));
  birthdayDialog.addEventListener('keydown',e=>{
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
    e.preventDefault();
    e.stopPropagation();
    showBirthdayPage(birthdayPage+(e.key==='ArrowRight'?1:-1));
  });
  birthdayDialog.addEventListener('close',()=>{
    if(world==='interior')birthdayTrigger?.focus({preventScroll:true});
    birthdayTrigger=null;
  });

  function announce(message,coinDeposit=false){const toast=$('toast');toast.textContent=message;toast.classList.toggle('coin-deposit',coinDeposit);toast.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('visible'),2600);}
  function updateAudioLabels(){
    const label=(musicOn?'暂停 ':musicPending?'取消播放 ':'播放 ')+record.title+' 官方试听';
    for(const button of [$('audioButton'),$('audioExterior')]){
      button.setAttribute('aria-pressed',String(musicOn));button.setAttribute('aria-label',label);button.title=label;
      button.querySelector('use').setAttribute('href',musicOn?'#i-sound':'#i-mute');
    }
    $('audioExterior').hidden=!song;
    const a=$('panelAudio');if(a){a.disabled=musicPending||!record.preview;a.setAttribute('aria-pressed',String(musicOn));a.innerHTML=`<span>${musicPending?'正在连接官方试听…':escape(label)}</span><svg><use href="${musicOn?'#i-sound':'#i-mute'}"/></svg>`;}
    $('recordPlay').disabled=!record.preview||musicPending;$('recordPlay').setAttribute('aria-pressed',String(musicOn));$('recordPlay').textContent=!record.preview?'请前往音乐平台':musicPending?'正在连接官方试听…':musicOn?'暂停试听':'播放官方试听';
    window.dispatchEvent(new CustomEvent('undes:audio-state'));
  }
  function selectObject(id,trigger=$('interiorCanvas')){
    if(['computer','camera','largeCamera','alcohol','resume','saddle','rack','sculpture','tabby','orange'].includes(id)){openPortfolio(id,trigger);return;}
    if(id==='records'||id==='atmosphere'){openRecords(trigger);return;}
    if(id==='coinBank'){const count=window.UNDES_INTERIOR?.depositCoin();if(count)announce('已投进 1 枚硬币 · 共 '+count+' 枚',true);return;}
    if(id==='birthdayCard'){openBirthdayCard(trigger);return;}
    if(id==='frog'){window.UNDES_ANIMALS?.show('frog',{pinned:true});return;}
    if(id==='lantern'||id==='star'){const on=!window.UNDES_INTERIOR.state.lightsOn;window.UNDES_INTERIOR.setLights(on);announce(on?'煤油灯、星星灯和台灯已全部开启':'三盏灯已全部关闭');return;}
    if(id==='companions')window.UNDES_ANIMALS?.show('orange',{pinned:true});
  }
  window.addEventListener('undes:select-object',e=>selectObject(e.detail));
  $('depositCoin').addEventListener('click',()=>selectObject('coinBank'));
  function renderRecords(){
    $('recordList').replaceChildren();
    records.forEach((r,i)=>{const b=document.createElement('button');b.className='record-choice';b.dataset.record=r.id;b.setAttribute('aria-pressed',String(r.id===record.id));b.innerHTML=`<span class="record-sleeve" style="--record-color:${r.color}" aria-hidden="true">${r.cover?`<img src="${escape(r.cover)}" alt="">`:`<span>${String(i+1).padStart(2,'0')}</span>`}</span><span class="record-copy"><strong>${escape(r.title)}</strong><small>${escape(r.artist)}</small></span><span class="record-check" aria-hidden="true">${r.id===record.id?'✓':'+'}</span>`;b.addEventListener('click',()=>{stopMusic();song=null;record=r;window.UNDES_INTERIOR?.setRecord(r);renderRecords();$('recordList').querySelector(`[data-record="${r.id}"]`).focus();$('recordStatus').textContent='已换上 '+r.title+(r.preview?'，点击播放试听。':'，可前往音乐平台播放。');});$('recordList').append(b);});
    $('recordNow').textContent=record.artist+' — '+record.title;$('recordNote').textContent=record.note;
    $('recordService').hidden=!record.page;if(record.page){$('recordService').href=record.page;$('recordService').textContent='在 '+record.platform+' 播放 ↗';}else $('recordService').removeAttribute('href');
    updateAudioLabels();
  }
  function openRecords(trigger){window.UNDES_ANIMALS?.hide();recordTrigger=trigger?.getClientRects().length?trigger:$('interiorCanvas');renderRecords();if(window.UNDES_PORTFOLIO_UI){window.UNDES_PORTFOLIO_UI.open('records',{trigger:recordTrigger});return;}$('recordsDialog').showModal();$('closeRecords').focus();}
  $('recordPlay').addEventListener('click',toggleMusic);
  $('closeRecords').addEventListener('click',()=>$('recordsDialog').close());
  $('recordsDialog').addEventListener('close',()=>recordTrigger?.focus({preventScroll:true}));
  $('recordsDialog').addEventListener('click',e=>{if(e.target===$('recordsDialog'))$('recordsDialog').close();});
  $('recordsDialog').addEventListener('keydown',e=>e.stopPropagation());
  function reset(){window.UNDES_ANIMALS?.hide();window.UNDES_INTERIOR?.reset();$('interiorCanvas').focus({preventScroll:true});announce('已回到中央机位');}
  window.addEventListener('undes:select-pet',e=>openPortfolio(e.detail,$('interiorCanvas')));
  $('exploreButton').addEventListener('click',()=>{window.UNDES_INTERIOR?.setView('center');$('interiorCanvas').focus({preventScroll:true});});
  $('resetButton').addEventListener('click',reset);$('homeLink').addEventListener('click',e=>{e.preventDefault();if(world==='interior')setWorld('exterior');else{window.UNDES_3D?.reset();$('exteriorCanvas').focus({preventScroll:true});}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented&&document.body.classList.contains('in-terrarium')){window.UNDES_INTERIOR?.leaveTerrarium();$('interiorCanvas').focus({preventScroll:true});}});
  function stopMusic(){audioTicket++;song?.pause();musicOn=false;musicPending=false;updateAudioLabels();}
  async function toggleMusic(){
    if(musicOn||musicPending){stopMusic();$('recordStatus').textContent='已暂停试听。';return;}
    if(!record.preview){$('recordStatus').textContent='请前往音乐平台播放这首曲目。';return;}
    const ticket=++audioTicket;
    try{
      if(!song){const current=new Audio(record.preview);song=current;current.preload='none';current.volume=.45;current.addEventListener('ended',()=>{if(song!==current)return;stopMusic();$('recordStatus').textContent='官方试听结束，可打开完整曲目。';});current.addEventListener('error',()=>{if(song!==current)return;stopMusic();$('recordStatus').textContent='试听暂时不可用，请使用下方的音乐平台入口。';});}
      const current=song;musicPending=true;updateAudioLabels();await current.play();if(ticket!==audioTicket)return;musicPending=false;musicOn=!current.paused;updateAudioLabels();if(musicOn){$('recordStatus').textContent='正在播放官方试听片段';announce(record.artist+' · '+record.title+' · 官方试听片段');}
    }catch{if(ticket!==audioTicket)return;stopMusic();$('recordStatus').textContent='无法连接官方试听，请使用音乐平台入口。';announce('暂时无法播放官方试听，可打开音乐平台。');}
  }
  $('audioButton').addEventListener('click',()=>{if(musicOn||musicPending)toggleMusic();else openRecords($('audioButton'));});
  $('audioExterior').addEventListener('click',toggleMusic);
  window.UNDES_AUDIO={get state(){return {record,playing:musicOn,pending:musicPending,status:$('recordStatus').textContent};},select(id){const next=records.find(r=>r.id===id);if(!next||next===record)return;stopMusic();song=null;record=next;window.UNDES_INTERIOR?.setRecord(record);renderRecords();$('recordStatus').textContent=record.preview?'已换上唱片，点击播放试听。':'可前往音乐平台播放。';updateAudioLabels();},stop:stopMusic,toggle:toggleMusic};
  new MutationObserver(()=>window.dispatchEvent(new CustomEvent('undes:audio-state'))).observe($('recordStatus'),{childList:true,characterData:true,subtree:true});

  function onReady(){loaded=true;document.body.classList.add('ready');$('sceneFrame').setAttribute('aria-busy','false');$('loading').hidden=true;$('loadError').hidden=true;$('exploreButton').disabled=false;$('depositCoin').disabled=false;birthdayAccess.hidden=!window.UNDES_BIRTHDAY_LETTER?.trim();document.querySelectorAll('[data-interior-view]').forEach(b=>b.disabled=false);}
  function onError(){loaded=false;document.body.classList.remove('ready');$('loading').hidden=true;$('loadError').hidden=false;$('exploreButton').disabled=true;$('depositCoin').disabled=true;birthdayAccess.hidden=true;document.querySelectorAll('[data-interior-view]').forEach(b=>b.disabled=true);$('sceneFrame').setAttribute('aria-busy','false');}
  window.addEventListener('undes:interior-ready',onReady);window.addEventListener('undes:interior-error',onError);
  document.querySelectorAll('[data-interior-view]').forEach(b=>b.disabled=true);
  $('retryButton').addEventListener('click',()=>location.reload());
  window.addEventListener('undes:interior-ready',()=>{window.UNDES_INTERIOR?.setRecord(record);if(world==='interior'&&entryOverview){window.UNDES_INTERIOR?.setView('overview');entryOverview=false;}});
  window.__UNDES_EXHIBIT={get state(){return {loaded,exteriorLoaded,world,weather,active,musicOn,record:record.id,portfolio:portfolioCollection,mobile:mobile.matches,hotspots:0};}};
})();
