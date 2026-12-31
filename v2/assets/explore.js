/* Live-only adapter for the existing Biscayne renderer. It stays unloaded until
   requested, and owns its keyboard shortcuts, styles and GPU in a separate frame. */
(() => {
  'use strict';

  // The renderer fades the registered stills back in at each camera stop and
  // reveals the navigable model when a visitor starts moving or looking around.
  const shell = `<!doctype html><html lang="en">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <style>
      html,body,#stage,#stage canvas,#touch{width:100%;height:100%;margin:0;overflow:hidden}
      body{background:#1c3029;overscroll-behavior:none}
      .still{position:fixed;inset:0;width:100%;height:100%;object-fit:cover;
        object-position:var(--crop,50%) 50%;opacity:0;pointer-events:none;transition:opacity .48s}
      .still[style*="opacity: 0"]{transition-duration:.18s}
      @media(prefers-reduced-motion:reduce){.still{transition:none}}
      canvas{display:block} #touch{position:fixed;inset:0;touch-action:none;cursor:grab}
      #touch.drag{cursor:grabbing}
    </style>
    <body>
      <div id="stage"></div>
      <img id="stillGlass" class="still" alt=""><img id="panes" class="still" alt=""><img id="stillFence" class="still" alt="">
      <div id="touch" aria-label="Drag to look around. Use W, A, S and D to move."></div>
      <div hidden>
        <div id="proj"></div><span id="brandProduct"></span><i id="brandSep"></i>
        <div id="credit"></div><div id="status"></div><div id="loading"></div>
        <div id="dock"><span id="capLabel"></span><p id="capText"></p><p id="capSub"></p></div>
        <div id="stops"></div><div id="wall"></div><div id="hint"></div>
        <button id="prev"></button><button id="next"></button>
        <button id="play"></button><button id="back"></button>
        <div id="media"><div id="videoView"><video id="video"></video></div>
          <div id="gifView"><img id="gif" alt=""></div><div id="mediaLabel"></div>
          <button id="save"></button></div>
        <div id="views"><button data-view="tour"></button><p id="viewsTip"></p></div>
      </div>
    </body></html>`;

  // In the single-file edition, local data/ paths are packed as object URLs.
  // Only the embedded document needs these two translations. Its renderer is
  // otherwise identical to the hosted edition, with no change to walk.js.
  function usePackedData(frame, asset, getTint) {
    const plate=frame.document.getElementById('stillGlass');
    const panes=frame.document.getElementById('panes');
    new frame.MutationObserver(()=>{panes.style.opacity=plate.style.opacity})
      .observe(plate,{attributes:true,attributeFilter:['style']});
    const local = path => typeof path === 'string' && path.startsWith('data/') ? asset(path) : path;
    const fetchFile = frame.fetch.bind(frame);
    frame.fetch = (input, init) => fetchFile(local(input), init);
    const prototype = frame.HTMLImageElement.prototype;
    const src = Object.getOwnPropertyDescriptor(prototype, 'src');
    let view;
    function refreshPanes(){
      if(!view) return panes.removeAttribute('src');
      const next=window.glazing.url(view,getTint());
      if(panes.getAttribute('src')!==next) src.set.call(panes,next);
    }
    Object.defineProperty(prototype, 'src', {
      ...src,
      set(path) {
        if(this===plate){
          view=/stills\/([\w-]+)\.jpg$/.exec(path)?.[1];
          refreshPanes();
        }
        src.set.call(this, local(path));
      }
    });
    return refreshPanes;
  }

  window.openWalk = function openWalk(host, options = {}) {
    const asset = window.asset || (path => path);
    const iframe = document.createElement('iframe');
    iframe.title = 'Biscayne Shores and Gardens interactive 3D walk';
    iframe.style.cssText = 'width:100%;height:100%;display:block;border:0';
    const failure = '3D is unavailable in this browser. You can still explore all six rendered views.';
    let index = options.index ?? 0, fence = Boolean(options.fence);
    const tints = [0,50,80,100];
    let tint = tints.includes(options.tint) ? options.tint : 80, refreshPanes;
    let frame, doc, observer, poll, watchdog, controls, ready = false, closed = false;

    function stopWaiting() {
      observer?.disconnect();
      clearInterval(poll);
      clearTimeout(watchdog);
    }

    function destroy() {
      if (closed) return;
      closed = true;
      stopWaiting();
      window.removeEventListener('blur', releaseKeys);
      iframe.remove();
      frame = doc = controls = observer = refreshPanes = null;
    }

    function fail() {
      if (closed) return;
      destroy();
      options.onError?.(failure);
    }

    function focus() {
      if (ready && !closed) frame.focus();
    }

    function goto(next, useFence = fence) {
      if (closed || !Number.isInteger(next) || next < 0 || next >= (controls?.length ?? 6)) return;
      const newStop = next !== index, newWall = fence !== Boolean(useFence);
      index = next;
      fence = Boolean(useFence);
      if (controls) {
        if (newWall) setWall();
        // An enclosure change alone keeps the exact point of view.
        if (newStop) {
          doc.documentElement.style.setProperty('--crop',options.crops[index]);
          controls[index].click();
        }
        focus();
      }
      if (newStop || newWall) options.onChange?.(index, fence);
    }

    function setWall() {
      doc.querySelector(fence ? '#wall [data-v="fence"]' : '#wall [data-v="glass"]')?.click();
    }

    function setTint(percent) {
      if (closed || !tints.includes(percent)) return;
      tint = percent;
      frame?.setPickleTint?.(tint);
      refreshPanes?.();
    }

    function reset() {
      if (!ready || closed) return;
      const state = frame.__walk.state();
      if (state.mode !== 'fly') doc.getElementById('back').click();
      focus();
    }

    function move(key, down) {
      if (!ready || closed || !['w', 'a', 's', 'd', 'shift'].includes(key)) return;
      frame.dispatchEvent(new frame.KeyboardEvent(down ? 'keydown' : 'keyup', {key}));
    }
    function releaseKeys() {
      for (const key of ['w', 'a', 's', 'd', 'shift']) move(key, false);
    }

    function handleKey(event) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (!['Escape', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) return;
      event.preventDefault();
      // Disable the legacy spacebar slideshow, whose controls are hidden.
      event.stopImmediatePropagation();
      if (event.key === 'Escape') options.onExit?.();
      if (controls && !event.repeat && event.key.startsWith('Arrow')) {
        const n = controls.length;
        goto((index + (event.key === 'ArrowLeft' ? n - 1 : 1)) % n);
      }
    }

    function checkReady() {
      if (closed) return;
      const api = frame.__walk;
      if (api?.error || api?.liveError) return fail();
      if (!api?.ready) return;
      const canvas = doc.querySelector('#stage canvas');
      if (!api.live || !canvas || !controls) return fail();
      stopWaiting();
      // Also cover choices made while the model or shaders were loading.
      setTint(tint);
      ready = true;
      canvas.addEventListener('webglcontextlost', fail, {once:true});
      focus();
      options.onReady?.();
    }

    iframe.addEventListener('load', () => {
      if (closed) return;
      try {
        frame = iframe.contentWindow;
        doc = iframe.contentDocument;
        doc.documentElement.style.setProperty('--crop',options.crops[index]);
        frame.addEventListener('keydown', handleKey, true);
        window.addEventListener('blur', releaseKeys);
        const source = asset('assets/walk.js');
        refreshPanes = usePackedData(frame, path => asset(window.pictures.mediaPath(path)), () => tint);

        // The buttons are created in a single pass before GPU initialization.
        // Choosing a stop here starts there without a flight from the aerial.
        observer = new MutationObserver(() => {
          if (closed) return;
          controls = doc.querySelectorAll('#stops button');
          if (!controls.length) return;
          observer.disconnect();
          if (!controls[index]) index = 0;
          controls[index].click();
          setWall();
        });
        observer.observe(doc.getElementById('stops'), {childList:true});
        const script = doc.createElement('script');
        script.type = 'module';
        script.addEventListener('error', fail, {once:true});
        script.src = source;
        doc.head.append(script);
        poll = setInterval(checkReady, 90);
      } catch {
        fail();
      }
    }, {once:true});

    watchdog = setTimeout(fail, 90000);
    iframe.srcdoc = shell;
    host.append(iframe);
    return {goto, setTint, reset, move, destroy};
  };
})();
