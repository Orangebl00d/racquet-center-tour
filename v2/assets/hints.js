/* Optional shortcuts and context help. No additional image or font requests. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const tour = $('tour');
  const touch = () => matchMedia('(pointer: coarse)').matches;
  const walking = () => $('walk').getAttribute('aria-pressed') === 'true';
  const playing = () => tour.classList.contains('playing');
  const icon = id => '<svg aria-hidden="true"><use href="#i-' + id + '"/></svg>';

  const help = document.createElement('button');
  help.id = 'tourHelp';
  help.className = 'icon';
  help.setAttribute('aria-label','Tour tips');
  help.setAttribute('aria-haspopup','dialog');
  help.setAttribute('aria-controls','tourTips');
  help.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7.5 8a4.5 4.5 0 1 1 7.3 3.5C12.6 13 12 13.1 12 15"/><circle cx="12" cy="19" r="1.15" fill="currentColor" stroke="none"/></svg>';
  $('expand').before(help);

  const panel = document.createElement('dialog');
  panel.id = 'tourTips';
  panel.setAttribute('aria-labelledby','tipsTitle');
  panel.setAttribute('aria-describedby','tipsIntro');
  const actions = [
    ['play','play','Play flythrough','Fly between six views. Pause to look around.'],
    ['guide','section','Product tour','See PICKLEGLASS and the canopies up close.'],
    ['compare','compare','Compare enclosures','Drag to compare glass with chain link and a windscreen.'],
    ['plan','map','Site plan','Pick a view or hide the roofs to see the courts below.'],
    ['walk','box','3D walk','Drag to look around. Walk with W A S D.'],
    ['film','film','Watch film','Play the overview or site plan film.']
  ];
  panel.innerHTML = `
    <div class="tipsHeading">
      <h2 id="tipsTitle">Tour tips</h2>
      <button class="icon close" aria-label="Close tips" autofocus>${icon('close')}</button>
    </div>
    <p id="tipsIntro"></p>
    <nav aria-label="Tour shortcuts">${actions.map(([id,symbol,name,copy]) => `
      <button data-open="${id}">
        <span class="tipsSymbol">${icon(symbol)}</span>
        <span><strong>${name}</strong><small>${copy}</small></span>
        ${icon('right')}
      </button>`).join('')}
    </nav>`;
  document.body.append(panel);
  const entry = id => panel.querySelector('[data-open="'+id+'"]');
  help.addEventListener('click',() => {
    if (playing()) $('play').click();
    $('tipsIntro').textContent = walking()
      ? 'Use the arrows at the bottom to visit another court.'
      : touch() ? 'Tap a court on the overview or use the arrows to change views.'
                : 'Use a court marker or the arrow keys to change views.';
    entry('walk').querySelector('strong').textContent = walking() ? 'Resume 3D walk' : '3D walk';
    entry('walk').querySelector('small').textContent = touch()
      ? 'Drag to look around. Hold the on-screen arrows to walk.'
      : 'Drag to look around. Walk with W A S D.';
    entry('guide').hidden = !$('guide');
    entry('play').hidden = walking();
    panel.showModal();
    panel.scrollTop = 0;
  });
  panel.addEventListener('close',() => {if (pending && !document.querySelector('dialog[open]')) dismiss();});
  panel.querySelector('.close').addEventListener('click',() => panel.close());
  panel.addEventListener('click',event => {
    if (event.target === panel) {
      const box = panel.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) panel.close();
      return;
    }
    const button = event.target.closest('[data-open]');
    if (!button) return;
    const id = button.dataset.open;
    panel.close();
    if (walking() && (id === 'guide' || id === 'compare')) $('walk').click();
    if (id === 'compare') {
      if (!tour.classList.contains('comparison')) $('compare').click();
      $('split').focus({preventScroll:true});
    } else if (id === 'walk' && walking()) {
      $('model').querySelector('iframe')?.focus();
    } else $(id).click();
  });

  // Each control has a description even before a visual hint is displayed.
  // A hint stays visible if the pointer moves from its control to the text.
  let active, pending, showTimer, hideTimer, count = 0;
  function dismiss() {
    clearTimeout(showTimer);
    clearTimeout(hideTimer);
    if (active) active.hidden = true;
    pending = active = null;
  }
  function describe(control, getText) {
    if (!control) return;
    control.removeAttribute('title');
    const hint = document.createElement('div');
    hint.id = 'tourHint' + (++count);
    hint.className = 'tourHint';
    hint.setAttribute('role','tooltip');
    hint.hidden = true;
    const update = () => {hint.textContent = typeof getText === 'function' ? getText() : getText;};
    update();
    if (typeof getText === 'function') {
      const attr = control.id === 'play' ? 'aria-label' : 'aria-pressed';
      new MutationObserver(update).observe(control,{attributes:true,attributeFilter:[attr]});
    }
    (control.closest('dialog') || document.body).append(hint);
    const desc = [control.getAttribute('aria-describedby'),hint.id].filter(Boolean);
    control.setAttribute('aria-describedby',desc.join(' '));

    function show() {
      if (pending !== hint || control.disabled || !control.getClientRects().length) return;
      update();
      const anchor = control.querySelector('span') && control.classList.contains('pin')
        ? control.querySelector('span') : control;
      const box = anchor.getBoundingClientRect();
      active = hint;
      hint.hidden = false;
      const w = hint.offsetWidth, h = hint.offsetHeight;
      const mid = box.left + box.width / 2;
      const left = Math.max(8, Math.min(innerWidth - w - 8, mid - w / 2));
      const below = box.top < h + 18;
      hint.classList.toggle('tipBelow',below);
      hint.style.left = left + 'px';
      hint.style.top = (below ? box.bottom + 10 : box.top - h - 10) + 'px';
      hint.style.setProperty('--tipArrow',Math.max(14,Math.min(w-14,mid-left)) + 'px');
    }
    function schedule(delay) {
      if (panel.open) return;
      dismiss();
      pending = hint;
      showTimer = setTimeout(show,delay);
    }
    function leave() {
      if (pending !== hint) return;
      if (active !== hint) return dismiss();
      hideTimer = setTimeout(dismiss,120);
    }
    control.addEventListener('pointerenter',e => {
      if (e.pointerType === 'mouse' && !e.buttons) schedule(420);
    });
    control.addEventListener('pointerleave',leave);
    control.addEventListener('focus',() => {
      if (control.matches(':focus-visible')) schedule(140);
    });
    control.addEventListener('blur',() => {if (pending === hint) dismiss();});
    hint.addEventListener('pointerenter',() => clearTimeout(hideTimer));
    hint.addEventListener('pointerleave',leave);
  }

  const captions = [
    'See all 21 courts from above.',
    'See how the enclosure looks from the sidewalk.',
    'Look across the glass dividers from the baseline.',
    'See open-air tennis between the two roofs.',
    'See clear padel glass on the right and PICKLEGLASS across the lawn.',
    'Step beneath the canopy over six pickleball courts.'
  ];
  const stops = [...document.querySelectorAll('#stops .stop')];
  stops.forEach((el,i) => describe(el,captions[i] || el.textContent));
  document.querySelectorAll('#locations .pin').forEach(el => {
    const i = stops.findIndex(stop => stop.textContent.trim() === el.textContent.trim());
    if (i >= 0) describe(el,captions[i]);
  });
  const hints = {
    tourHelp:'Tour tips and quick ways to explore.',
    plan:'Find a court on the map or check canopy coverage.',
    walk:() => walking() ? 'Return to the still views.' : 'Move through the courts and look around from this view.',
    tintToggle:'Change the tint on tennis and pickleball glass. Padel stays clear.',
    film:'View the films and GIF with the default 80% tint.',
    expand:'See the whole image without the menus.',
    shrink:'Bring back the tour controls.',
    guide:'Explore the views through glass and the shade from two canopies.',
    compare:'Drag across this view to compare PICKLEGLASS with chain link and a windscreen.',
    finish:'Return to the glass view.',
    section:'Check which courts have shade and how high the roofs rise.',
    material:'Switch the enclosure without changing your position.',
    reset:'Return to the starting position for this view.',
    play:() => playing() ? 'Pause here or tap the image to explore.' : 'Fly between six views. Tap the image to pause.',
    prev:'Previous view. You can also use the left arrow key.',
    next:'Next view. You can also use the right arrow key.',
    peel:() => $('peel').getAttribute('aria-pressed') === 'true'
      ? 'Lift the two roofs to see the court layout.' : 'See which courts the two canopies cover.',
    link:'Share this view with the selected tint and comparison setting.'
  };
  for (const [id,copy] of Object.entries(hints)) describe($(id),copy);

  for (const type of ['resize','blur','scroll','click','pointerdown']) {
    window.addEventListener(type,dismiss,{capture:true,passive:true});
  }
  document.addEventListener('keydown',event => {
    if (event.key === 'Escape' && active) {
      event.preventDefault();
      event.stopImmediatePropagation();
      dismiss();
    } else if (event.key === '?' && !event.metaKey && !event.ctrlKey &&
               !event.altKey && !document.querySelector('dialog[open]') &&
               help.getClientRects().length) {
      event.preventDefault();
      help.click();
    } else if (pending) dismiss();
  },true);
})();
