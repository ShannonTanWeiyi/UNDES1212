(() => {
  'use strict';
  const $=id=>document.getElementById(id),data=window.UNDES_CONTENT,layout=window.UNDES_LAYOUT;
  const mobile=matchMedia('(max-width:900px)');
  let active=null,lastFocus=null,loaded=false,toastTimer,musicOn=false,song=null,musicPending=false;
  const records=window.UNDES_RECORDS;let record=records.find(r=>r.id==='long-season'),audioTicket=0,recordTrigger=null;
  let portfolioCollection=null,portfolioPhoto=0,portfolioTrigger=null;
  let world='exterior',weather='sunset',exteriorLoaded=false,weatherRequest=0,requestedWeather='sunset';
  const weatherNames={morning:'清晨',sunset:'黄昏',sunny:'晴日',snow:'落雪'};
  document.documentElement.style.setProperty('--scene-ratio',layout.ratio);
  function setWorld(next){
    if(next===world)return;if($('portfolioDialog').open)$('portfolioDialog').close();if($('recordsDialog').open)$('recordsDialog').close();closeIndex();closeDetail(false);
    if(next==='exterior'){stopMusic();window.UNDES_INTERIOR?.leaveTerrarium();}
    world=next;document.body.dataset.world=world;
    $('exteriorSection').hidden=world!=='exterior';$('interiorSection').hidden=world!=='interior';
    $('menuButton').hidden=world!=='interior';$('backToExterior').hidden=world!=='interior';
    window.UNDES_3D?.setActive(world==='exterior');
    window.UNDES_INTERIOR?.setActive(world==='interior');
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

  data.forEach(item=>{
    const entry=document.createElement('button');entry.disabled=true;entry.innerHTML=`<span>${item.number}</span>${escape(item.short)}<span aria-hidden="true">↗</span>`;
    entry.addEventListener('click',()=>{closeIndex();selectObject(item.id,$('menuButton'));});$('indexList').appendChild(entry);
  });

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
    closeDetail(false);portfolioCollection=id;portfolioPhoto=0;portfolioTrigger=trigger?.getClientRects().length?trigger:$('interiorCanvas');renderPortfolio();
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

  function announce(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2600);}
  function closeIndex(focus=false){$('indexPanel').hidden=true;$('menuButton').setAttribute('aria-expanded','false');if(focus)$('menuButton').focus();}
  function setModalMode(){
    const modal=!!active&&mobile.matches;$('detailPanel').setAttribute('aria-modal',String(modal));
    $('main').inert=modal;$('siteHeader').inert=modal;
  }
  function updateAudioLabels(){
    const label=(musicOn?'暂停 ':'播放 ')+record.title+' 官方试听';
    $('audioButton').setAttribute('aria-pressed',String(musicOn));$('audioButton').setAttribute('aria-label',label);$('audioButton').title=label;
    $('audioButton').querySelector('use').setAttribute('href',musicOn?'#i-sound':'#i-mute');
    const a=$('panelAudio');if(a){a.disabled=musicPending||!record.preview;a.setAttribute('aria-pressed',String(musicOn));a.innerHTML=`<span>${musicPending?'正在连接官方试听…':escape(label)}</span><svg><use href="${musicOn?'#i-sound':'#i-mute'}"/></svg>`;}
    $('recordPlay').disabled=!record.preview||musicPending;$('recordPlay').setAttribute('aria-pressed',String(musicOn));$('recordPlay').textContent=!record.preview?'播放源待补充':musicPending?'正在连接官方试听…':musicOn?'暂停试听':'播放官方试听';
  }
  function extraContent(item,petId){
    $('detailExtra').replaceChildren();
    if(item.portfolio){
      const b=document.createElement('button');b.className='detail-action';b.id='openPortfolio';
      b.innerHTML='<span>查看作品集</span><svg aria-hidden="true"><use href="#i-arrow"/></svg>';
      b.addEventListener('click',()=>openPortfolio(item.portfolio,b));$('detailExtra').appendChild(b);
    }
    if(item.kind==='sound'){
      const b=document.createElement('button');b.id='panelAudio';b.className='detail-action';b.addEventListener('click',toggleMusic);$('detailExtra').appendChild(b);updateAudioLabels();
      const choose=document.createElement('button');choose.className='detail-action';choose.textContent='更换唱片 · 5 张收藏';choose.addEventListener('click',()=>openRecords(choose));$('detailExtra').append(choose);
      const note=document.createElement('p');note.className='pet-note';note.textContent=record.artist+' — '+record.title+'。仅官方试听片段，非完整曲目。';$('detailExtra').append(note);
    }
    if(item.kind==='light'){
      const choices=document.createElement('div');choices.className='pet-actions lamp-options';choices.setAttribute('aria-label','煤油灯、星星灯和台灯统一开关');
      for(const [on,label] of [[true,'全部开灯 · 暖光'],[false,'全部关灯']]){const b=document.createElement('button');b.textContent=label;b.dataset.starLight=String(on);b.setAttribute('aria-pressed',String(window.UNDES_INTERIOR?.state.lightsOn===on));b.addEventListener('click',()=>{window.UNDES_INTERIOR.setLights(on);updateLampControls();});choices.appendChild(b);}
      $('detailExtra').appendChild(choices);
    }
    if(item.kind==='frog'){
      const live=document.createElement('div');live.id='frogLiveState';live.className='frog-state';live.setAttribute('role','status');$('detailExtra').append(live);updateFrogStatus();
      const enter=document.createElement('button');enter.className='detail-action';enter.textContent='进入树蛙盒 · 喂一只苍蝇';enter.addEventListener('click',enterTerrarium);$('detailExtra').append(enter);
    }
    if(item.kind==='companions'&&window.UNDES_PETS[petId]){
      const note=document.createElement('p');note.className='pet-note';note.id='petNote';
      const actions=document.createElement('div');actions.className='pet-actions';actions.setAttribute('aria-label','选择动物动作');
      const live=document.createElement('p');live.className='pet-live-state';live.id='petLiveState';live.setAttribute('role','status');
      function choose(id){
        const pet=window.UNDES_PETS[id];window.UNDES_INTERIOR?.select(id);
        $('detailTitle').textContent=pet.name;$('detailSubtitle').textContent=id==='tabby'?'狸花猫':'橘猫';$('detailDescription').textContent='';
        $('detailImage').src=pet.image;$('detailImage').alt=pet.name+'的模型细节';note.textContent=pet.note;actions.replaceChildren();
        for(const [action,label] of Object.entries({auto:'自由活动',walk:'散步',stand:'站立',...(id==='orange'?{sit:'坐下',groom:'舔毛'}:{}),...(id==='horse'?{}:{lie:'趴下',sleep:'睡觉'})})){
          const b=document.createElement('button');b.dataset.action=action;b.textContent=label;b.setAttribute('aria-pressed','false');
          b.addEventListener('click',()=>{if(window.UNDES_INTERIOR.command(id,action)&&action==='walk'&&window.UNDES_INTERIOR.state.paused)announce('动物活动已暂停，点击右下角继续按钮即可散步。');});actions.appendChild(b);
        }
        const cuddle=document.createElement('button');cuddle.className='detail-action';cuddle.dataset.cuddle=id;cuddle.textContent='贴贴 · 看我们的照片';cuddle.addEventListener('click',()=>openPortfolio(id,$('interiorCanvas')));actions.appendChild(cuddle);
        updatePetControls();
      }
      $('detailExtra').append(actions,live,note);choose(petId);
    }
  }
  function updateLampControls(){document.querySelectorAll('[data-star-light]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.starLight==='true')===window.UNDES_INTERIOR?.state.starLight)));}
  function updateFrogStatus(){
    const el=$('frogLiveState'),s=window.UNDES_INTERIOR?.state.frog;
    const names={rest:'在攀爬木上休息',alert:'抬头观察',feeding:'发现苍蝇，准备捕食…',satisfied:'吃到了，正在吞咽'};
    $('terrariumStatus').textContent=s?.available?(names[s.mode]||names.rest)+(s.meals?' · 已喂 '+s.meals+' 只':''):'正在载入树蛙';$('feedFrog').disabled=!s?.canFeed;
    if(!el)return;
    if(!s?.available){el.textContent='树蛙模型正在载入…';return;}
    el.innerHTML=`<p class="frog-simulation">场景模拟 · 非真实监测</p><dl><div><dt>活动</dt><dd>${s.mode==='alert'?'抬头观察':'安静休息'}${s.paused?' · 动态已暂停':''}</dd></div><div><dt>位置</dt><dd>攀爬木上</dd></div><div><dt>温湿度</dt><dd>未接入传感器</dd></div></dl>`;
  }
  window.addEventListener('undes:frog-state',updateFrogStatus);
  window.addEventListener('undes:lights-state',()=>requestAnimationFrame(updateLampControls));
  function updatePetControls(){
    const s=window.UNDES_INTERIOR?.state,live=$('petLiveState');if(!live||!s)return;
    const p=s.pets.find(p=>p.id===s.selected),names={walk:'散步',stand:'站立',lie:'趴下',sleep:'睡觉',sit:'坐下',groom:'舔毛'};
    document.querySelectorAll('#detailExtra [data-action]').forEach(b=>{b.disabled=!s.ready;b.setAttribute('aria-pressed',String(p&&(p.auto?b.dataset.action==='auto':b.dataset.action===p.mode)));});
    live.textContent=!s.ready?'正在加载三维动物…':`${window.UNDES_PETS[s.selected].name} · ${p.auto?'自由活动 / ':''}${names[p.mode]}${s.paused?' · 已暂停':''}`;
  }
  window.addEventListener('undes:pets-state',updatePetControls);
  window.addEventListener('undes:select-pet',e=>openDetail('companions',$('interiorCanvas'),e.detail));
  function selectObject(id,trigger=$('interiorCanvas')){
    if(['computer','camera','resume','saddle','rack'].includes(id)){openPortfolio(id,trigger);return;}
    if(id==='records'||id==='atmosphere'){openRecords(trigger);return;}
    if(id==='frog'){enterTerrarium();return;}
    if(id==='lantern'||id==='star'){const on=!window.UNDES_INTERIOR.state.lightsOn;window.UNDES_INTERIOR.setLights(on);announce(on?'煤油灯、星星灯和台灯已全部开启':'三盏灯已全部关闭');return;}
    openDetail(id,trigger);
  }
  window.addEventListener('undes:select-object',e=>selectObject(e.detail));
  function renderRecords(){
    $('recordList').replaceChildren();
    records.forEach((r,i)=>{const b=document.createElement('button');b.className='record-choice';b.dataset.record=r.id;b.setAttribute('aria-pressed',String(r.id===record.id));b.innerHTML=`<span class="record-sleeve" style="--record-color:${r.color}" aria-hidden="true"><span>${String(i+1).padStart(2,'0')}</span></span><span class="record-copy"><strong>${escape(r.title)}</strong><small>${escape(r.artist)}</small></span><span class="record-check" aria-hidden="true">${r.id===record.id?'✓':'+'}</span>`;b.addEventListener('click',()=>{stopMusic();song=null;record=r;window.UNDES_INTERIOR?.setRecord(r);renderRecords();$('recordList').querySelector(`[data-record="${r.id}"]`).focus();$('recordStatus').textContent='已换上 '+r.title+(r.preview?'，点击播放试听。':'，播放源待补充。');});$('recordList').append(b);});
    $('recordNow').textContent=record.artist+' — '+record.title;$('recordNote').textContent=record.note;
    $('recordService').hidden=!record.page;if(record.page)$('recordService').href=record.page;else $('recordService').removeAttribute('href');
    updateAudioLabels();
  }
  function openRecords(trigger){closeDetail(false);closeIndex();recordTrigger=trigger?.getClientRects().length?trigger:$('interiorCanvas');renderRecords();$('recordStatus').textContent='';$('recordsDialog').showModal();$('closeRecords').focus();}
  $('recordPlay').addEventListener('click',toggleMusic);
  $('closeRecords').addEventListener('click',()=>$('recordsDialog').close());
  $('recordsDialog').addEventListener('close',()=>recordTrigger?.focus({preventScroll:true}));
  $('recordsDialog').addEventListener('click',e=>{if(e.target===$('recordsDialog'))$('recordsDialog').close();});
  $('recordsDialog').addEventListener('keydown',e=>e.stopPropagation());
  function enterTerrarium(){closeDetail(false);closeIndex();if(window.UNDES_INTERIOR?.enterTerrarium()){updateFrogStatus();$('feedFrog').focus({preventScroll:true});}}
  function leaveTerrarium(){window.UNDES_INTERIOR?.leaveTerrarium();$('interiorCanvas').focus({preventScroll:true});}
  $('feedFrog').addEventListener('click',()=>{window.UNDES_INTERIOR?.feedFrog();updateFrogStatus();});$('leaveTerrarium').addEventListener('click',leaveTerrarium);
  function openDetail(id,trigger,petId){
    if(!loaded||world!=='interior')return;
    const item=data.find(x=>x.id===id);if(!item)return;
    lastFocus=trigger||lastFocus||$('interiorCanvas');active=id;closeIndex();
    $('detailIndex').textContent=`${item.number} / 空间里的日常`;$('detailTitle').textContent=item.title;$('detailSubtitle').textContent=item.subtitle;
    $('detailImage').src=item.image+'?v='+encodeURIComponent(document.documentElement.dataset.assetVersion||'');$('detailImage').alt=item.imageAlt;$('detailDescription').textContent=item.description;
    $('detailImage').closest('figure').hidden=item.kind==='light';
    $('collectionNote').innerHTML=`<strong>${escape(item.collection)}</strong>${escape(item.note)}`;
    $('detailCounter').textContent=`${item.number} / ${String(data.length).padStart(2,'0')}`;extraContent(item,petId);
    window.UNDES_INTERIOR?.selectObject(id);
    $('detailPanel').hidden=false;document.body.classList.add('has-detail');setModalMode();
    $('detailPanel').querySelector('.detail-content').scrollTop=0;
    requestAnimationFrame(()=>$('detailTitle').focus({preventScroll:true}));
  }
  function closeDetail(restore=true){
    window.UNDES_INTERIOR?.selectObject(null);
    const wasOpen=!!active;active=null;$('detailPanel').hidden=true;document.body.classList.remove('has-detail');setModalMode();
    if(restore&&wasOpen&&lastFocus?.isConnected)lastFocus.focus({preventScroll:true});
  }
  function reset(){closeIndex();closeDetail(false);window.UNDES_INTERIOR?.reset();$('interiorCanvas').focus({preventScroll:true});announce('已回到中央机位');}
  $('menuButton').addEventListener('click',()=>{const open=$('indexPanel').hidden;closeDetail(false);$('indexPanel').hidden=!open;$('menuButton').setAttribute('aria-expanded',String(open));if(open)$('indexList').querySelector('button').focus();});
  $('closeIndex').addEventListener('click',()=>closeIndex(true));$('closeDetail').addEventListener('click',()=>closeDetail());
  $('exploreButton').addEventListener('click',()=>{window.UNDES_INTERIOR?.setView('center');$('interiorCanvas').focus({preventScroll:true});});
  $('nextObject').addEventListener('click',()=>{const i=data.findIndex(x=>x.id===active);selectObject(data[(i+1)%data.length].id);});
  $('resetButton').addEventListener('click',reset);$('homeLink').addEventListener('click',e=>{e.preventDefault();if(world==='interior')setWorld('exterior');else{window.UNDES_3D?.reset();$('exteriorCanvas').focus({preventScroll:true});}});
  document.addEventListener('pointerdown',e=>{if(!$('indexPanel').hidden&&!$('indexPanel').contains(e.target)&&!$('menuButton').contains(e.target))closeIndex();});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){if(active)closeDetail();else if(!$('indexPanel').hidden)closeIndex(true);else if(document.body.classList.contains('in-terrarium'))leaveTerrarium();}
    if(e.key==='Tab'&&active&&mobile.matches){
      const focusable=[...$('detailPanel').querySelectorAll('button:not([disabled]),a[href]')].filter(el=>el.getClientRects().length),first=focusable[0],last=focusable.at(-1);
      if(e.shiftKey&&(document.activeElement===first||document.activeElement===$('detailTitle'))){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    }
  });
  mobile.addEventListener('change',setModalMode);

  function stopMusic(){audioTicket++;song?.pause();musicOn=false;musicPending=false;updateAudioLabels();}
  async function toggleMusic(){
    if(musicOn||musicPending){stopMusic();return;}
    if(!record.preview){$('recordStatus').textContent='这张唱片还没有确认的播放源。';return;}
    const ticket=++audioTicket;
    try{
      if(!song){const current=new Audio(record.preview);song=current;current.preload='none';current.volume=.45;current.addEventListener('ended',()=>{if(song!==current)return;stopMusic();$('recordStatus').textContent='官方试听结束，可打开完整曲目。';});current.addEventListener('error',()=>{if(song!==current)return;stopMusic();$('recordStatus').textContent='试听暂时不可用，请使用下方的音乐平台入口。';});}
      const current=song;musicPending=true;updateAudioLabels();await current.play();if(ticket!==audioTicket){current.pause();return;}musicPending=false;musicOn=!current.paused;updateAudioLabels();if(musicOn){$('recordStatus').textContent='正在播放官方试听片段';announce(record.artist+' · '+record.title+' · 官方试听片段');}
    }catch{if(ticket!==audioTicket)return;stopMusic();$('recordStatus').textContent='无法连接官方试听，请使用音乐平台入口。';announce('暂时无法播放官方试听，可打开音乐平台。');}
  }
  $('audioButton').addEventListener('click',()=>{if(musicOn||musicPending)stopMusic();else openRecords($('audioButton'));});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMusic();});

  function onReady(){loaded=true;document.body.classList.add('ready');$('sceneFrame').setAttribute('aria-busy','false');$('loading').hidden=true;$('loadError').hidden=true;$('exploreButton').disabled=false;$('indexList').querySelectorAll('button').forEach(b=>b.disabled=false);document.querySelectorAll('[data-interior-view],[data-interior-step]').forEach(b=>b.disabled=false);}
  function onError(){loaded=false;document.body.classList.remove('ready');$('loading').hidden=true;$('loadError').hidden=false;$('exploreButton').disabled=true;$('indexList').querySelectorAll('button').forEach(b=>b.disabled=true);document.querySelectorAll('[data-interior-view],[data-interior-step]').forEach(b=>b.disabled=true);$('sceneFrame').setAttribute('aria-busy','false');}
  window.addEventListener('undes:interior-ready',onReady);window.addEventListener('undes:interior-error',onError);
  document.querySelectorAll('[data-interior-view],[data-interior-step]').forEach(b=>b.disabled=true);
  $('retryButton').addEventListener('click',()=>location.reload());
  window.addEventListener('undes:interior-ready',()=>window.UNDES_INTERIOR?.setRecord(record));
  window.__UNDES_EXHIBIT={get state(){return {loaded,exteriorLoaded,world,weather,active,musicOn,record:record.id,portfolio:portfolioCollection,mobile:mobile.matches,hotspots:0};}};
})();
