// Each shot travels from its named stop to the next. Keep one clip ahead
// and use the normal, interactive photograph for every landing.
(() => {
  'use strict';
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const hold=1750, stillHold=2400;
  function release(video) {
    if(!video) return;
    video.onended=video.onerror=video.onplaying=null;
    video.pause();
    video.removeAttribute('src');
    video.load();
    video.remove();
  }
  function clip(scene,portrait) {
    const video=document.createElement('video');
    video.className='flight';
    video.muted=video.defaultMuted=video.playsInline=true;
    video.setAttribute('aria-hidden','true');
    video.disablePictureInPicture=true;
    video.preload='auto';
    video.dataset.portrait=String(portrait);
    const tint=window.glazing.tint;
    const folder=tint===80?'':tint+'/';
    video.src=window.asset('data/walk/flights/'+folder+scene.id+(portrait?'-portrait':'')+'.mp4');
    return video;
  }
  window.startFlights=({view,scenes,current,arrive})=>{
    const base=document.getElementById('photographs');
    const portrait=()=>location.protocol!=='file:' && !view.classList.contains('focus')
      && base.clientWidth<base.clientHeight*.8;
    let active, queued, timer, frame, timeout, stopped=false;
    const next=i=>(i+1)%scenes.length;
    const progress=ms=>view.style.setProperty('--time',ms+'ms');
    function rest(ms) {
      progress(ms);
      timer=setTimeout(start,ms);
    }
    function start() {
      const from=current, to=next(from);
      if (reduce.matches) {
        release(queued);
        queued=null;
        arrive(current=to);
        return rest(stillHold);
      }
      const vertical=portrait();
      if (queued && queued.dataset.portrait!==String(vertical)) {release(queued);queued=null}
      const video=active=queued||clip(scenes[from],vertical);
      queued=null;
      base.after(video);
      const valid=()=>!stopped && video===active;
      let landed=false, warmed=false, lastTime=-1;
      function land(){
        if (landed) return;
        landed=true;
        progress(hold+300);
        arrive(current=to);
      }
      function finish(){
        if(!valid()) return;
        clearTimeout(timeout);
        cancelAnimationFrame(frame);
        land();
        active=null;
        release(video);
        view.classList.remove('flying');
        if(!queued && !reduce.matches) queued=clip(scenes[to],portrait());
        rest(hold);
      }
      function tick(){
        if(!valid()) return;
        const t=video.currentTime, duration=video.duration;
        if (t>lastTime) {
          lastTime=t;
          clearTimeout(timeout);
          timeout=setTimeout(finish,1400);
        }
        if (Number.isFinite(duration) && duration>0) {
          const left=duration-t, u=t/duration;
          const crop=scenes[from].crop*(1-u)+scenes[to].crop*u;
          video.style.objectPosition=crop*100+'% 50%';
          video.style.opacity=Math.min(1,(t+.02)/.23,Math.max(0,left/.32));
          const buffered=video.buffered;
          if(!warmed && t>.25 && buffered.length && buffered.end(buffered.length-1)>=duration-.05) {
            warmed=true;
            queued=clip(scenes[to],portrait());
          }
          if(left<.47) land();
          if(left<.24) view.classList.remove('flying');
        }
        frame=requestAnimationFrame(tick);
      }
      // A slow connection or blocked autoplay should never strand a visitor.
      timeout=setTimeout(finish,1650);
      video.onended=video.onerror=finish;
      video.onplaying=()=>{
        if(!valid()) return;
        video.onplaying=null;
        view.classList.add('flying');
        window.pictures.preload(to);
        tick();
      };
      video.play().catch(finish);
    }
    if (reduce.matches) rest(stillHold);
    else start();
    return {
      destroy(){
        stopped=true;
        clearTimeout(timer);
        clearTimeout(timeout);
        cancelAnimationFrame(frame);
        release(active);
        release(queued);
        view.classList.remove('flying');
        view.style.removeProperty('--time');
      }
    };
  };
})();
