(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll(selector)];
  const on = (id, fn) => $(id).addEventListener('click', fn);
  const num = n => String(n).padStart(2, '0');
  const svg = id => '<svg aria-hidden="true"><use href="#i-' + id + '"/></svg>';
  const file = window.asset;
  const scenes = [
    {id:'hero', name:'Overview', title:'Biscayne Shores and Gardens', eyebrow:'Miami, Florida  ·  21 courts',
     text:'Fly from the street to the courts, or select a marker to look around.',
     alt:'An aerial view of the entire center, with separate roofs over padel and pickleball.', point:[49.65,59.1], crop:.50},
    {id:'street', name:'Street', title:'From the sidewalk', eyebrow:'Along the north edge',
     text:'PICKLEGLASS lines all eight street-facing tennis courts. Change the tint or compare the view with a windscreen.',
     alt:'The sidewalk and the long tennis enclosure facing the neighborhood.', point:[28.6,7.27], crop:.47},
    {id:'court', name:'Tennis', title:'From the baseline', eyebrow:'Tennis · Court 4',
     text:'The darker tint behind each baseline gives players a consistent backdrop for tracking the ball. The middle of each sideline stays open.',
     alt:'The view across tennis court four toward the two canopies beyond.', point:[44.74,31.82], crop:.54},
    {id:'ninth', name:'Court 9', title:'Open to the sky', eyebrow:'Tennis · Court 9',
     text:'On the left, a walkway lined with low PICKLEGLASS separates open-air tennis from covered pickleball.',
     alt:'The ninth tennis court, fully uncovered, between the two banks of courts.', point:[70,70.3], crop:.50},
    {id:'padel', name:'Padel', title:'Beside the clubhouse', eyebrow:'Six padel courts',
     text:'All six padel courts have clear glass. Changing the tint here affects only the tennis enclosure across the lawn.',
     alt:'Clear padel glass on the right and PICKLEGLASS around tennis across the lawn.', point:[38.86,78.18], crop:.58},
    {id:'pickleball', name:'Pickleball', title:'Under the canopy', eyebrow:'Six pickleball courts',
     text:'One canopy covers six courts. Four-foot PICKLEGLASS dividers help stop stray balls without blocking the view across games.',
     alt:'The view across the covered pickleball courts.', point:[84.21,70.3], crop:.51}
  ];
  const highlights = [
    {index:1,name:'Street view',title:'Watch from the sidewalk',
     detail:'PICKLEGLASS is designed to reduce court noise while keeping the game visible from the street.'},
    {index:2,name:'Tennis',title:'A darker backdrop for the ball',
     detail:'Ten-foot PICKLEGLASS panels help contain stray balls. The deeper tint behind each baseline helps the ball stand out.'},
    {index:5,name:'Pickleball',title:'Six games under one roof',
     detail:'Four-foot glass dividers help keep loose balls out of neighboring games without blocking the view across courts.'},
    {index:3,name:'Canopies',title:'Shade for 11 courts',
     detail:'Two canopies cover six pickleball and five padel courts. Court 9 stays open to the sky between them.'}
  ];
  let chapter = -1, touchedSplit = false, sweep = 0;
  const view = $('tour');
  const photos = [], thumbs = [], planViews = [], pins = [];
  const isFile = location.protocol === 'file:';
  const glazing=window.glazing;
  function readTint(){
    const value=new URLSearchParams(location.hash.split('?')[1]).get('tint');
    return ['0','50','80','100'].includes(value)?Number(value):80;
  }
  glazing.tint=readTint();
  let current = 0, compare = false, percent = 50, fullscreen = false;
  let walk = null, ready = false, fence = false, slideshow = 0, noticeTimer;
  const text = (id, value) => { if ($(id).textContent !== value) $(id).textContent = value; };
  function message(value, delay=3400){
    clearTimeout(noticeTimer);
    $('notice').hidden = !value;
    text('notice', value);
    if (delay) noticeTimer = setTimeout(() => { $('notice').hidden = true; },delay);
  }
  function btn(container, cls, label, click) {
    const node = document.createElement('button');
    node.className = cls;
    node.setAttribute('aria-label', label);
    node.addEventListener('click', click);
    $(container).append(node);
    return node;
  }
  $('logo').src = file('assets/pickletile.svg');
  let roofs=true, mediaType='video';
  $('link').hidden = isFile || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  for (const [i,s] of scenes.entries()){
    const pic = document.createElement('div');
    pic.className = 'pair';
    pic.dataset.view=s.id;
    pic.style.setProperty('--position',s.crop*100+'%');
    $('photographs').append(pic);
    photos.push(pic);
    const tile = btn('stops','stop',s.name,()=>go(i));
    tile.append(new Image(),document.createElement('span'),document.createElement('i'));
    tile.querySelector('span').textContent = s.name;
    thumbs.push(tile);
    const choose = ()=>{ $('plans').close(); if (chapter>=0) {chapter=-1;compare=false} go(i); };
    const pin = btn('map','mapPin','Open '+s.name,choose);
    pin.textContent = num(i+1);
    pin.style.left = s.point[0]+'%';
    pin.style.top = s.point[1]+'%';
    const row = btn('planList','',s.name,choose);
    row.innerHTML = '<span class="idx">'+num(i+1)+'</span><span>'+['Aerial overview','Street frontage','Tennis court 4','Open-air court 9','Padel courts','Covered pickleball'][i]+'</span>'+svg('right');
    for (const target of [pin,row]){
      target.addEventListener('pointerenter',()=>highlight(i));
      target.addEventListener('pointerleave',()=>highlight(current));
      target.addEventListener('focus',()=>highlight(i));
      target.addEventListener('blur',()=>highlight(current));
    }
    planViews.push([pin,row]);
  }
  window.pictures.mount({scenes,photos,thumbs});
  const tintToggle=$('tintToggle'), tintMenu=$('tintMenu');
  function openTints(show) {
    tintMenu.hidden=!show;
    tintToggle.setAttribute('aria-expanded',String(show));
    if(show)tintMenu.querySelector(':checked').focus({preventScroll:true});
  }
  function syncTint() {
    const label=glazing.tint===0?'Clear':glazing.tint+'%';
    text('tintValue',label);
    tintToggle.setAttribute('aria-label','PICKLEGLASS tint, '+label);
    $('tintControl').style.setProperty('--tint',glazing.tint/100);
    tintMenu.querySelector('input[value="'+glazing.tint+'"]').checked=true;
  }
  on('tintToggle',()=>openTints(tintMenu.hidden));
  $('tintLevels').addEventListener('click',event=>{
    if(event.target.name!=='tint')return;
    pause();
    const value=Number(event.target.value);
    window.pictures.setTint(value);
    walk?.setTint(value);
    // A tint choice should be visible immediately even from the all-fence view.
    if(walk && fence)walk.goto(current,false);
    if(compare && percent===100)percent=0;
    touchedSplit=true;
    render();
  });
  for(const type of ['pointerdown','focusin'])document.addEventListener(type,e=>{
    if(!tintMenu.hidden && !$('tintControl').contains(e.target))openTints(false);
  },true);
  window.addEventListener('blur',()=>openTints(false));
  const chapterButtons = highlights.map(({name},i)=>{
    const el=btn('chapters','chapter', (i+1)+' of '+highlights.length+' · '+name,()=>showChapter(i));
    el.innerHTML='<span>'+num(i+1)+'</span><b>'+name+'</b>';
    return el;
  });
  // Normalized coordinates in the original aerial. Convert after any cover crop.
  for (const [i,x,y] of [[2,.505,.588],[4,.661,.45],[5,.391,.377],[3,.47,.435]]){
    const el = btn('locations','pin','Visit '+scenes[i].name,()=>go(i));
    el.innerHTML = '<span>'+scenes[i].name+'</span>';
    pins.push({el,x,y,idx:i});
  }
  function position(){
    const {clientWidth:w,clientHeight:h} = $('scene');
    const imageWidth = Math.max(w,h*16/9), imageHeight = imageWidth*9/16;
    for (const {el,x,y,idx} of pins){
      const left = imageWidth*x-(imageWidth-w)*scenes[0].crop;
      const top = imageHeight*y-(imageHeight-h)/2;
      el.style.left = left+'px';
      el.style.top = top+'px';
      const short = h<360;
      el.style.setProperty('--stem', (idx===3 ? Math.min(short?74:124,h*.205) : short ? 20 : y>.55 ? 26 : Math.min(h*.08,78))+'px');
      el.hidden = left<38 || left>w-38 || top<63 || top>h-26 || (idx===3 && (h<246 || (w<380 && h<345)));
    }
  }
  new ResizeObserver(position).observe($('scene'));
  function highlight(n){
    planViews.forEach((pair,i)=>pair.forEach(el=>el.classList.toggle('here',n===i)));
  }
  function updateURL(){
    const modal = $('media').open ? mediaType : $('plans').open ? ($('dimensions').hidden ? 'plan':'section') : '';
    const page = modal || (chapter>=0 ? 'guide-'+(chapter+1) : scenes[current].id) + (compare ? '/'+percent : '');
    const hash=page+(glazing.tint===80?'':'?tint='+glazing.tint);
    if (location.hash !== '#'+hash){
      try {history.replaceState(null,'','#'+hash);} catch {}
    }
  }
  function changeSplit(n,writeURL=true){
    percent = Math.max(0,Math.min(n,100));
    $('split').value = percent;
    $('split').setAttribute('aria-valuetext',percent+'% chain link, '+(100-percent)+'% PICKLEGLASS');
    $('scene').style.setProperty('--split', (compare ? percent : 0)+'%');
    $('sliderLine').hidden = percent===0 || percent===100;
    $('reveal').classList.toggle('glassOnly',percent===0);
    $('reveal').classList.toggle('fenceOnly',percent===100);
    all('[data-split]').forEach(node=>{
      const val = +node.dataset.split;
      node.setAttribute('aria-pressed',String(val===50 ? percent>0 && percent<100 : val===percent));
    });
    $('dragTip').hidden=touchedSplit || percent<22 || percent>78;
    if (compare && chapter<0){
      const label=scenes[current].id==='padel'?'Tennis wall':scenes[current].name;
      text('heading',label+' · '+(percent===100?'Chain link':percent===0?'PICKLEGLASS':'Side by side'));
      text('summary',glazing.tint===100 && current!==4 ?
        'The glass is fully opaque. Choose a lighter tint to see through it.' : [
        'Follow the long wall along the street. Glass opens up the view of the tennis courts.',
        'Watch the tennis courts come into view as you move the divider to the left.',
        'Look beyond the net to see how the glass changes the view from the baseline.',
        'Look at the walls behind both baselines of the open tennis court.',
        'Compare the tennis enclosure on the left. The padel glass on the right stays clear in both views.',
        'Compare the view through the dividers and out to the gardens beyond the courts.'
      ][current]);
    }
    if(writeURL) updateURL();
  }
  function render(){
    const s = scenes[current];
    const live = !!walk;
    syncTint();
    const clear=glazing.tint===0, opaque=glazing.tint===100;
    const finish=clear?'Clear':opaque?'Opaque':'Tinted';
    cancelAnimationFrame(sweep);
    const guided=chapter>=0;
    const home=!current && !compare && !live;
    // Both alternatives retain the clear padel kit. Name the wall that changes.
    const besidePadel=s.id==='padel';
    text('glassLabel',besidePadel?'Tennis · '+finish+' glass':finish+' PICKLEGLASS™');
    text('meshLabel',besidePadel?'Tennis · Chain link':'Chain link + windscreen');
    text('compareLabel',besidePadel?'Compare tennis wall':'Compare glass');
    view.classList.toggle('guided',guided);
    view.classList.toggle('home',home);
    dockPlayer();
    $('exitGuide').hidden=$('guideBar').hidden=!guided;
    $('rail').hidden=document.querySelector('.actions').hidden=guided;
    $('compare').className=home ? 'action' : 'primary';
    if(guided){
      const h=highlights[chapter];
      chapterButtons.forEach((button,i)=>button.setAttribute('aria-current',i===chapter?'step':'false'));
      $('guideNext').querySelector('span').textContent=chapter===highlights.length-1?'Finish':'Next';
      text('kicker','Guided tour   ·   '+(chapter+1)+' of '+highlights.length+'   ·   '+h.name);
      text('heading',h.title);
      text('summary',h.detail);
      if(chapter===0 && opaque){
        text('heading','Privacy along the street');
        text('summary','At 100% opacity, the tennis courts are screened from the sidewalk. Choose a lighter tint to see through the glass.');
      }
      if(chapter===1 && clear){
        text('heading','A clear view from the baseline');
        text('summary','Ten-foot PICKLEGLASS panels help contain stray balls. Try a darker tint to see how it changes the backdrop.');
      }
      if(chapter===2 && opaque)text('summary','Four-foot glass dividers help keep loose balls out of neighboring games. At 100% opacity, they block the view through the glass.');
    }
    view.classList.toggle('live',ready);
    view.classList.toggle('focus',fullscreen);
    view.classList.toggle('comparison',compare);
    $('model').hidden = !live;
    $('walkControls').hidden = !ready;
    $('locations').hidden = !!current || live || compare || fullscreen;
    $('walk').setAttribute('aria-pressed',String(live));
    $('walk').querySelector('span').textContent = live ? 'Exit 3D' : '3D walk';
    $('walk').querySelector('use').setAttribute('href',live?'#i-close':'#i-box');
    $('expand').hidden = live;
    $('shrink').hidden = !fullscreen;
    $('section').hidden = ![3,4,5].includes(current) || compare || live;
    $('compare').hidden = compare || live || chapter===highlights.length-1;
    $('comparing').hidden = $('reveal').hidden = !compare;
    $('play').disabled = live;
    if (live) text('material',fence?'Show glass':'Show chain link');
    text('number',num(current+1));
    $('kicker').hidden = compare && !guided;
    if (!compare && !guided) {
      text('kicker',s.eyebrow);
      text('heading',s.title);
      let summary=s.text;
      if(current===2 && clear)summary='The panels behind each baseline are clear. Choose a darker tint to see how it changes the backdrop for tracking the ball.';
      if(current===5 && opaque)summary='One canopy covers six courts. The four-foot PICKLEGLASS dividers are shown at full opacity.';
      text('summary',ready ? (matchMedia('(pointer:coarse)').matches ? 'Drag to look around. Hold the arrows to walk. Reset view returns to the rendering.' : 'Drag to look around. Walk with W A S D. Reset view returns to the rendering.') : summary);
    }
    window.pictures.show(current,compare,slideshow,guided ? (highlights[chapter+1]?.index ?? 0) : undefined);
    changeSplit(percent);
    photos.forEach((node,i)=>{
      node.setAttribute('aria-hidden',String(current!==i || ready));
      thumbs[i].setAttribute('aria-current',String(current===i));
    });
    highlight(current);
    const tile = thumbs[current], rail = $('stops');
    if (rail.scrollWidth>rail.clientWidth){
      rail.scrollLeft += tile.getBoundingClientRect().left - rail.getBoundingClientRect().left - (rail.clientWidth-tile.offsetWidth)/2;
    }
    position();
  }
  function go(i, automatic=false){
    if (!automatic) pause();
    current = (i+scenes.length)%scenes.length;
    if (walk) walk.goto(current,fence);
    render();
  }
  function step(d,automatic=false){
    if(chapter>=0) return showChapter(chapter+d);
    go(current+d,automatic);
  }
  function leaveGuide(){
    chapter=-1;
    compare=false;
    go(0);
    $('guide').focus({preventScroll:true});
  }
  function showChapter(i){
    if(i<0 || i>=highlights.length) return leaveGuide();
    const entering=chapter<0;
    chapter=i;
    compare=i===0;
    percent=50;
    touchedSplit=false;
    go(highlights[i].index);
    if(entering) $('guideNext').focus({preventScroll:true});
    if(i===0 && !matchMedia('(prefers-reduced-motion:reduce)').matches){
      // Demonstrate the drag once. Do not move a client's chosen position.
      window.pictures.ready.then(ok=>{
        if(!ok || touchedSplit || chapter!==0 || !compare) return;
        const start=performance.now();
        function move(now){
          if(touchedSplit || chapter!==0 || !compare) return;
          const t=Math.min(1,(now-start)/1900);
          const x=50+Math.round(27*Math.sin(t*2*Math.PI)*Math.sin(t*Math.PI));
          $('scene').style.setProperty('--split',x+'%');
          if(t<1) sweep=requestAnimationFrame(move);
        }
        sweep=requestAnimationFrame(move);
      });
    }
  }
  on('guide',()=>showChapter(0));
  on('guideBack',()=>step(-1));
  on('guideNext',()=>step(1));
  on('exitGuide',leaveGuide);
  function setCompare(enabled,n=50){
    pause();
    compare = enabled;
    touchedSplit = false;
    percent = n;
    render();
  }
  // In the padel view only the tennis wall at the far left changes material.
  // Start the comparison on that wall, accounting for the 7% cover crop.
  function splitPosition(){
    if(scenes[current].id!=='padel') return 50;
    const {clientWidth:w,clientHeight:h}=$('scene');
    return Math.min(48,Math.round(7+9*Math.max(1,h*16/(9*w))));
  }
  on('compare',()=>setCompare(true,splitPosition()));
  on('finish',()=>{setCompare(false);$('compare').focus()});
  function chooseSplit(value,write=true){
    pause();
    touchedSplit=true;
    changeSplit(value,write);
  }
  $('split').addEventListener('input',e=>chooseSplit(+e.target.value,false));
  $('split').addEventListener('change',updateURL);
  // The entire photo is a drag surface. Keep the native range for keyboards.
  const surface = document.createElement('div');
  surface.className = 'dragSurface';
  surface.setAttribute('aria-hidden','true');
  $('split').after(surface);
  let dragging = null;
  function drag(e){
    if(dragging!==e.pointerId) return;
    const bounds=surface.getBoundingClientRect();
    changeSplit(Math.round(100*(e.clientX-bounds.left)/bounds.width),false);
  }
  surface.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0) return;
    e.preventDefault();
    pause();
    touchedSplit=true;
    dragging=e.pointerId;
    surface.setPointerCapture(dragging);
    drag(e);
  });
  surface.addEventListener('pointermove',drag);
  surface.addEventListener('pointerup',e=>{
    if(dragging!==e.pointerId) return;
    drag(e);
    dragging=null;
    updateURL();
  });
  surface.addEventListener('lostpointercapture',e=>{
    if(dragging===e.pointerId){dragging=null;updateURL()}
  });
  all('[data-split]').forEach(node=>node.addEventListener('click',()=>{
    const value=Number(node.dataset.split);
    chooseSplit(value===50?splitPosition():value);
  }));
  on('prev',()=>step(-1));
  on('next',()=>step(1));
  function dockPlayer(){
    const button=$('play'), running=view.classList.contains('playing');
    const cover=view.classList.contains('home') && !running;
    $('guide').hidden=!cover;
    const focused=button===document.activeElement;
    if(cover && button.parentNode!==$('responses')) $('compare').after(button);
    if(!cover && button.parentNode!==$('rail')) $('stops').before(button);
    button.classList.toggle('primary',cover);
    text('playLabel',running?'Pause':cover?'Play flythrough':'Flythrough');
    if(focused && document.activeElement!==button) button.focus({preventScroll:true});
  }
  function pause(){
    if (!slideshow) return;
    slideshow.destroy();
    slideshow=null;
    view.classList.remove('playing');
    $('play').setAttribute('aria-label','Play flythrough');
    $('play').querySelector('use').setAttribute('href','#i-play');
    dockPlayer();
  }
  function play(){
    if (walk || chapter>=0) return;
    openTints(false);
    if (slideshow) return pause();
    if (compare) {compare=false;render()}
    view.classList.add('playing');
    $('play').setAttribute('aria-label','Pause flythrough');
    $('play').querySelector('use').setAttribute('href','#i-pause');
    dockPlayer();
    slideshow=window.startFlights({view,scenes,current,arrive:i=>go(i,true)});
  }
  on('play',play);
  document.addEventListener('visibilitychange',()=>{if(document.hidden) pause()});
  function focusImage(state){
    pause();
    fullscreen=state;
    render();
    $(state?'shrink':'expand').focus();
  }
  on('expand',()=>focusImage(true));
  on('shrink',()=>focusImage(false));
  let touch=null;
  $('scene').addEventListener('pointerdown',e=>{
    if(!walk && !compare && !e.target.closest('button')) touch=[e.clientX,e.clientY,e.pointerId];
  });
  $('scene').addEventListener('pointerup',e=>{
    if(touch && e.pointerId===touch[2]){
      const diff=e.clientX-touch[0];
      if(Math.abs(diff)>40 && Math.abs(diff)>1.4*Math.abs(e.clientY-touch[1])) step(diff>0?-1:1);
      else if(slideshow && Math.hypot(diff,e.clientY-touch[1])<10) pause();
    }
    touch=null;
  });
  $('scene').addEventListener('pointercancel',()=>touch=null);
  function showPlan(section){
    pause();
    $('planList').hidden=section;
    $('dimensions').hidden=!section;
    $('layoutTab').setAttribute('aria-pressed',String(!section));
    $('sectionTab').setAttribute('aria-pressed',String(section));
    text('planHeading',section?'Two canopies':'21 courts, three sports');
    text('planIntro',section?'Both roofs rise from 24 ft at the eaves to 30 ft at the peak. Tennis court 9 stays open between them.':'Choose a numbered view to visit the courts. Hide the roofs to see the layout underneath.');
    setRoofs(true);
    if (!$('plans').open) $('plans').showModal();
    $('plans').scrollTop=0;
    updateURL();
  }
  on('plan',()=>showPlan(false));
  on('section',()=>showPlan(true));
  on('layoutTab',()=>showPlan(false));
  on('sectionTab',()=>showPlan(true));
  on('enter',()=>{$('plans').close();chapter=-1;compare=false;go(3)});
  function setRoofs(visible){
    roofs=visible;
    $('planImg').src=file('assets/plan.svg')+(visible?'':'#open');
    $('peel').setAttribute('aria-pressed',String(visible));
    $('peel').querySelector('span').textContent=visible?'Show courts beneath roofs':'Restore canopy view';
  }
  on('peel',()=>setRoofs(!roofs));
  function media(type,autoplay=true){
    pause();
    mediaType=type;
    const gif=type==='gif', plan=type==='film';
    const video=$('video');
    $('clip').hidden=!gif;
    video.hidden=gif;
    video.pause();
    if(gif) $('clip').src=file('data/walk/media/tour.gif');
    else {
      $('clip').removeAttribute('src');
      video.poster=file(plan?'data/walk/media/film.jpg':'data/walk/web/hero.webp');
      const src=file('data/walk/media/'+(plan?'film':'tour')+'.mp4');
      if(video.getAttribute('src')!==src) video.src=src;
    }
    $('save').href=gif?$('clip').src:video.src;
    $('save').download='Biscayne_Shores_'+(gif?'Tour.gif':plan?'Plan.mp4':'Tour.mp4');
    $('save').querySelector('span').textContent=gif?'Download GIF':'Download film';
    $('movie').setAttribute('aria-pressed',String(type==='video'));
    $('planFilm').setAttribute('aria-pressed',String(plan));
    $('gif').setAttribute('aria-pressed',String(gif));
    if(!$('media').open) $('media').showModal();
    if(!gif && autoplay) video.play().catch(()=>{});
    updateURL();
  }
  on('film',()=>media('video'));
  on('movie',()=>media('video'));
  on('planFilm',()=>media('film'));
  on('gif',()=>media('gif'));
  all('dialog').forEach(dialog=>{
    dialog.querySelector('.close').onclick=()=>dialog.close();
    dialog.addEventListener('click',e=>{
      if (e.target!==dialog) return;
      const box=dialog.getBoundingClientRect();
      if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom) dialog.close();
    });
    dialog.addEventListener('close',()=>{
      $('video').pause();
      $('clip').removeAttribute('src');
      updateURL();
    });
  });
  function leaveWalk(){
    walk?.destroy();
    walk=null;
    ready=false;
    message('');
    render();
    $('walk').focus();
  }
  function enterWalk(){
    if (walk) return leaveWalk();
    pause();
    fence=compare && percent>50;
    compare=false;
    message('Opening the 3D model…',0);
    $('model').hidden=false;
    try {
      walk=window.openWalk($('model'),{
        index:current, fence, tint:glazing.tint, crops:scenes.map(scene=>scene.crop*100+'%'),
        onChange(i,wall){current=i;fence=wall;render()},
        onReady(){ready=true;message('');render()},
        onExit:leaveWalk,
        onError(error){leaveWalk();message(error,5500)}
      });
      render();
    } catch {leaveWalk();message('3D is unavailable here. All six renderings are still available.')}
  }
  on('walk',enterWalk);
  on('reset',()=>walk?.reset());
  on('material',()=>walk?.goto(current,!fence));
  all('[data-move]').forEach(b=>{
    b.addEventListener('pointerdown',e=>{
      e.preventDefault();b.setPointerCapture(e.pointerId);walk?.move(b.dataset.move,true);
    });
    b.addEventListener('lostpointercapture',()=>walk?.move(b.dataset.move,false));
    b.addEventListener('contextmenu',e=>e.preventDefault());
  });
  on('link',async()=>{
    pause();
    updateURL();
    try {await navigator.clipboard.writeText(location.href);message('View link copied')}
    catch {message('Copy the link from your address bar.')}
  });
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||document.querySelector('dialog[open]'))return;
    if(!tintMenu.hidden){
      if(e.key==='Escape'){openTints(false);tintToggle.focus({preventScroll:true})}
      return;
    }
    if(e.key==='Escape'){
      if(fullscreen) focusImage(false);
      else if(walk) leaveWalk();
      else if(chapter>=0) leaveGuide();
      else if(compare) setCompare(false);
      else pause();
      return;
    }
    if(e.target===$('split'))return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
    if(e.key===' ' && !e.target.closest('button')){e.preventDefault();play()}
    if(ready && !e.repeat) walk.move(e.key.toLowerCase(),true);
  });
  document.addEventListener('keyup',e=>walk?.move(e.key.toLowerCase(),false));
  function route(){
    pause();
    openTints(false);
    fullscreen=false;
    const [slug,ratio]=location.hash.slice(1).split('?')[0].split('/');
    const tint=readTint();
    const n=scenes.findIndex(s=>s.id===slug);
    if($('plans').open) $('plans').close();
    if($('media').open) $('media').close();
    if(walk) leaveWalk();
    if(glazing.tint!==tint)window.pictures.setTint(tint);
    const selected=/^guide-(\d+)$/.exec(slug);
    chapter=selected && highlights[+selected[1]-1] ? +selected[1]-1 : -1;
    current=chapter>=0 ? highlights[chapter].index : n<0 ? 0 : n;
    touchedSplit=false;
    compare=/^\d{1,3}$/.test(ratio) && +ratio<=100;
    percent=compare?+ratio:50;
    render();
    if(slug==='plan'||slug==='section') showPlan(slug==='section');
    if(['gif','video','film'].includes(slug)) media(slug,false);
  }
  addEventListener('hashchange',route);
  route();
  if(view.classList.contains('home')) window.pictures.ready.then(ok=>{
    if(!ok || !view.classList.contains('home') || slideshow) return;
    view.classList.add('arriving');
    setTimeout(()=>view.classList.remove('arriving'),1600);
  });
})();
