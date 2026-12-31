// The stills and the live renderer use the same cameras and enclosure variants.
// Load only the current view at high priority. Never cross-fade to an empty image.
(() => {
  'use strict';
  const root = 'data/walk/web/';
  const asset = window.asset;
  const pending = new WeakMap();
  let frames, requested, visible, generation = 0, timer, preview;
  let ready = Promise.resolve(false);
  const mediaPath = name => name === 'data/aerial.jpg' ? root+'aerial.webp' :
    name.replace(/^data\/walk\/stills\/([\w-]+)\.jpg$/,root+'$1.webp');

  function image(alt, className) {
    const node = new Image();
    node.alt = alt;
    node.className = className;
    node.decoding = 'async';
    return node;
  }
  function load(node, name, priority) {
    if (priority==='high') node.fetchPriority='high';
    if (pending.has(node)) return pending.get(node);
    node.fetchPriority=priority;
    node.src=asset(root+name+(window.mobilePhotos?'-mobile':'')+'.webp');
    const job = node.decode().catch(async error=>{
      // A stale web cache can briefly pair fresh JS with older original stills.
      if (node.naturalWidth) return;
      if (location.protocol==='file:') throw error;
      node.src=window.mobilePhotos?asset(root+name+'.webp'):asset('data/walk/stills/'+name+'.jpg');
      await node.decode();
    }).catch(error=>{pending.delete(node); throw error});
    pending.set(node,job);
    return job;
  }
  function mayWarm() {
    const network=navigator.connection;
    return !document.hidden && !network?.saveData && !/2g|3g/.test(network?.effectiveType||'');
  }
  function get(frame, compare, priority) {
    const jobs = [load(frame.glass,frame.id,priority)];
    if (compare) jobs.push(load(frame.fence,frame.id+'__fence',priority));
    return Promise.all(jobs);
  }
  function warm(frame, compare=false) {
    if (frame && visible && mayWarm()) get(frame,compare,'low').catch(()=>{});
  }
  function mount({scenes, photos, thumbs}) {
    frames=scenes.map(({id,alt},i)=>{
      const node = photos[i], tile = thumbs[i];
      const glass=image(alt,'glass'), fence=image('','fence');
      // Use the exact same optical crop as the photo. The fence side always
      // occludes the tinted layer, including during the animated comparison.
      const panes=image('','glazing');
      panes.src=window.glazing.url(id);
      node.append(glass,panes,fence);
      const thumb = tile.querySelector('img');
      thumb.alt='';
      thumb.decoding='async';
      thumb.fetchPriority='low';
      const paneThumb=image('','glazing');
      paneThumb.src=panes.src;
      thumb.after(paneThumb);
      const frame={id,node,glass,fence,thumb,panes,paneThumb};
      const anticipate=()=>warm(frame,document.getElementById('tour').classList.contains('comparison'));
      tile.addEventListener('pointerenter',anticipate);
      tile.addEventListener('focus',anticipate);
      return frame;
    });
    const compare = document.getElementById('compare');
    const prepare=()=>{if(requested) warm(requested,true)};
    compare.addEventListener('pointerenter',prepare);
    compare.addEventListener('focus',prepare);
    // Start the street comparison when a visitor shows intent to take the tour.
    const guide = document.getElementById('guide');
    const street = frames.find(frame=>frame.id==='street');
    for(const event of ['pointerenter','focus']) guide.addEventListener(event,()=>warm(street,true));
  }
  function show(i, compare, slideshow, next=(i+1)%frames.length) {
    const stamp=++generation;
    const frame=requested=frames[i];
    clearTimeout(timer);
    const jobs=get(frame,compare,'high');
    if (!frames[0].thumb.hasAttribute('src')) {
      frame.thumb.fetchPriority='high';
      for (const item of frames) item.thumb.src=asset(root+item.id+'-thumb.webp');
    }
    // On a slow first visit the small, already requested tile can fill the
    // background until the main view decodes. Do not show a provisional split.
    if (!visible && location.protocol!=='file:') {
      frame.thumb.decode().then(()=>{
        if (generation!==stamp || visible) return;
        preview?.remove();
        preview=frame.thumb.cloneNode();
        preview.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.04);filter:blur(10px)';
        preview.style.objectPosition=frame.node.style.getPropertyValue('--position')+' 50%';
        frame.node.before(preview);
      }).catch(()=>{});
    }
    ready = jobs.then(()=>{
      if (generation!==stamp) return false;
      if (!visible) {
        preview?.remove();
        preview=null;
        frame.node.style.transition='none';
        requestAnimationFrame(()=>requestAnimationFrame(()=>{frame.node.style.transition=''}));
      }
      for (const item of frames) item.node.classList.toggle('show',item===frame);
      visible=frame;
      // Wait until this frame has actually been painted before spending any
      // bandwidth on the next stop. Each navigation cancels stale warm-ups.
      requestAnimationFrame(()=>{
        if (generation!==stamp) return;
        timer=setTimeout(()=>{
          if (generation===stamp) warm(frames[next],Boolean(slideshow && compare));
        },slideshow?120:650);
      });
      return true;
    },error=>{
      if (generation===stamp) {
        console.warn('View unavailable',frame.id,error);
        const notice=document.getElementById('notice');
        notice.textContent='This view could not load. Choose a different view or try again.';
        notice.hidden=false;
        setTimeout(()=>{if(notice.textContent.startsWith('This view')) notice.hidden=true},4300);
      }
      return false;
    });
    return ready;
  }
  const preload = i => get(frames[i],false,'low').catch(()=>{});
  function setTint(percent) {
    window.glazing.tint=percent;
    for(const {id,panes,paneThumb} of frames){
      panes.src=paneThumb.src=window.glazing.url(id);
    }
  }
  window.pictures = {mount, show, preload, mediaPath, setTint, get ready(){return ready}};
})();
