(() => {
  const muteButtons = [...document.querySelectorAll('.crt-mute')];
  const screen = document.getElementById('crt-screen');
  const archive = document.getElementById('zoea-archive');
  const {isDetail,tileFor} = window.zoeaRoutes;
  const preference = 'zoea.crt.muted';
  const sounds = new Map();
  const icon = new Image();
  let muted = false;
  let playing;
  let currentView;
  let navigationKey = '';
  let keyReset;
  let lastCueAt = -Infinity;

  try {
    muted = localStorage.getItem(preference) === 'true';
  } catch {
    // The current tab can still be muted when storage is unavailable.
  }

  function prepare(names) {
    for (const name of names) {
      if (sounds.has(name)) continue;
      const audio = new Audio();
      audio.preload = 'auto';
      audio.src = './assets/audio/'+name+'.wav?v=20261215c';
      sounds.set(name,audio);
    }
  }

  function updateMute() {
    const {text} = window.zoeaLocale;
    for (const button of muteButtons) {
      button.setAttribute('aria-pressed',String(muted));
      button.setAttribute('aria-label',text('mute','静音'));
      button.title = muted ? text('enableSound','开启音效') : text('disableSound','关闭音效');
    }
  }

  // Match the owner of the projected hit area, not its changing canvas/text children.
  const hoverCues = [
    ['.game-cartridge','hover_cart'],
    ['.preview-thumb,.asset-enlarge,.asset-tabs button,.asset-original','hover_photo'],
    ['.dossier-card-open,.dossier-original,.dossier-film,.dossier-zoom-toggle,.dossier-zoom-reset,[data-step],[data-zoom-step],video[controls]','hover_glass'],
    ['.file-tile','hover_disk'],
    ['.tool-disclosure,.dossier-group-toggle,.dossier-lock,.dossier-resume-launch,.preview-close,.about-contact,[aria-haspopup="dialog"]','hover_panel']
  ];
  const hoverSounds = ['hover_key',...hoverCues.map(([,name])=>name)];
  const interactive = 'button,a[href],input:not([type="hidden"]),[role="button"],video[controls]';
  let hovered, hoverTimer, hoverPlayer;
  let lastHoverAt = -Infinity, lastDiskAt = -Infinity;

  function cancelHover() {
    clearTimeout(hoverTimer);
    hoverPlayer?.pause();
  }
  function clearHover() {
    hovered = null;
    cancelHover();
  }
  function cueFor(control) {
    // The full-size inspector sits above either a screenshot or a work.
    if (control.matches('.dossier-zoom-reset,[data-zoom-step]') && archive.querySelector('#asset-viewer[open]')) return 'hover_photo';
    return hoverCues.find(([selector])=>control.matches(selector))?.[1] ?? 'hover_key';
  }
  function trackHover(event) {
    if (!event.isTrusted || event.pointerType!=='mouse' || event.buttons || muted || screen.inert) return;
    const control = event.target.closest(interactive);
    if (control===hovered) return;
    clearTimeout(hoverTimer);
    hovered = control;
    if (!control || control.matches(':disabled,[aria-disabled="true"]')) return;
    // Ignore fly-bys. A hover may replace another hover, never a click or a page cue.
    const now = performance.now();
    const name = cueFor(control);
    // Let a fast sweep across a row of disks settle before the next tick.
    const dwell = name==='hover_disk' ? Math.max(82,lastDiskAt+260-now) : 38;
    const delay = Math.max(dwell, lastHoverAt+110-now, lastCueAt+110-now);
    hoverTimer = setTimeout(()=>{
      if (hovered!==control || muted || document.hidden || screen.inert ||
          !control.isConnected || !control.matches(':hover') ||
          control.closest('[hidden],[inert],:disabled,[aria-disabled="true"]')) return;
      prepare([name]);
      hoverPlayer?.pause();
      hoverPlayer = sounds.get(name);
      hoverPlayer.currentTime = 0;
      hoverPlayer.play().catch(()=>{}); // Autoplay may require a first click in this tab.
      lastHoverAt = performance.now();
      if (name==='hover_disk') lastDiskAt = lastHoverAt;
    },delay);
  }
  screen.addEventListener('pointermove',trackHover,{capture:true,passive:true});
  screen.addEventListener('pointerout',event=>{
    if (hovered && hovered.contains(event.target) &&
        !(event.relatedTarget instanceof Node && hovered.contains(event.relatedTarget))) {
      clearTimeout(hoverTimer);
      hovered = null;
    }
  },true);
  screen.addEventListener('pointerdown',cancelHover,true);
  screen.addEventListener('pointercancel',clearHover,true);
  window.addEventListener('blur',clearHover);
  document.addEventListener('visibilitychange',clearHover);
  archive.addEventListener('crt-view',clearHover,true);

  function play(name) {
    cancelHover();
    prepare([name]);
    playing?.pause();
    playing = sounds.get(name);
    playing.currentTime = 0;
    playing.play().catch(()=>{});
    lastCueAt = performance.now();
  }

  function refreshIcon() {
    for (const button of muteButtons) {
      button.dispatchEvent(new Event('crt-sound-change',{bubbles:true}));
    }
  }

  // Both views rasterize the same speaker glyph into their CRT signal.
  window.drawCrtSoundIcon = (target,button,x,y,size)=>{
    if (!icon.complete || !icon.naturalWidth) return;
    const tile = icon.naturalHeight;
    const offset = muted ? tile : 0;
    target.save();
    target.globalAlpha = button.matches(':hover,:focus-visible') ? .98 : muted ? .62 : .79;
    target.drawImage(icon,offset,0,tile,tile,x-size/2,y-size/2,size,size);
    target.restore();
    button.closest('[data-crt]').classList.add('crt-sound-ready');
  };
  icon.addEventListener('load',refreshIcon);
  icon.src = './assets/sound-icon.svg';
  window.zoeaBoot?.include(icon);

  function openCue(tile) {
    if (tile?.matches('.game-cartridge')) return 'open_cart';
    if (tile?.matches('.dossier-card-open')) return 'open_slide';
    if (tile?.matches('.file-tile')) return 'open_disk';
    return 'qq-open';
  }

  const interactionSounds = [...hoverSounds,'open_cart','open_slide','open_disk','enter','select','return','qq-open','qq-close','focus','expand','collapse','granted','denied','typing'];
  const dossierSounds = new Set(['expand','collapse','select']);
  for (const button of muteButtons) {
    button.addEventListener('click',()=>{
      muted = !muted;
      play(muted ? 'mute' : 'unmute');
      if (!muted) prepare(interactionSounds);
      updateMute();
      refreshIcon();
      try {
        localStorage.setItem(preference,String(muted));
      } catch {
        // Muting still applies for the current tab.
      }
    });
  }

  function playControlCue(event) {
    if (muted || event.defaultPrevented || screen.inert || (!event.isTrusted && !navigationKey)) return;
    const control = event.target.closest('button:not(:disabled),a[href]');
    if (!control || control.matches('.crt-mute,.about-contact,.preview-thumb,[data-dossier-control][aria-haspopup="dialog"],.works-lock [type="submit"]')) return;
    if (control.matches('.dossier-original,.dossier-zoom-toggle,.dossier-zoom-reset,[data-zoom-step]')) return;
    if (control.matches('dialog button') && !control.matches('.retry-access,.asset-tabs button,.asset-original')) return;
    if (event.button!==0 && !(event.button===1 && control.matches('a[href]'))) return;
    if (control.matches('.file-tile,.dossier-card-open,.dossier-resume-launch,.file-action[href^="#projects/"]')) {
      // Opening another tab leaves this tab's route unchanged.
      if (event.button===1 || event.ctrlKey || event.metaKey || event.shiftKey) play(openCue(control));
      return;
    }
    if (isDetail(currentView) && control.matches('[data-page],[data-category]')) return;
    if (control.matches('.game-cartridge')) play(openCue(control));
    else if (control.matches('.terminal')) play('enter');
    else if (control.matches('.wordmark')) play('return');
    else if (control.matches('.tool-disclosure,.dossier-group-toggle')) play(control.getAttribute('aria-expanded')==='true' ? 'collapse' : 'expand');
    else play('select');
  }
  const focusKeys = new Set(['Tab','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End']);
  window.addEventListener('keydown',event=>{
    if (!event.isTrusted || event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
    if (!focusKeys.has(event.key) && !['Enter',' ','Escape'].includes(event.key)) return;
    navigationKey = event.key;
    clearTimeout(keyReset);
    keyReset = setTimeout(()=>{navigationKey='';},0);
  },{capture:true});

  screen.addEventListener('focusin',()=>{
    if (!muted && focusKeys.has(navigationKey) && performance.now()-lastCueAt>=100) play('focus');
  });
  document.addEventListener('zoea-access-result',event=>{
    if (!muted) play(event.detail.ok ? 'granted' : 'denied');
  });
  archive.querySelector('#zoea-works-password').addEventListener('input',event=>{
    if (event.isTrusted && !muted && !screen.inert) play('typing');
  });
  archive.addEventListener('invalid',event=>{
    if (!muted && event.target.matches('#zoea-works-password')) play('denied');
  },{capture:true});
  screen.addEventListener('click',playControlCue,{capture:true});
  screen.addEventListener('auxclick',playControlCue,{capture:true});
  archive.addEventListener('crt-view',event=>{
    const previous = currentView;
    currentView = event.detail;
    if (muted || !previous || previous===currentView) return;
    if (isDetail(currentView)) play(openCue(tileFor(currentView)));
    else if (currentView!=='home' && isDetail(previous)) play('qq-open');
  },{capture:true});
  archive.addEventListener('crt-dialog-toggle',event=>{
    if (!muted) play(event.detail ? 'qq-open' : 'qq-close');
  });
  // The archive emits its state changes on its own root, including non-bubbling events.
  archive.addEventListener('dossier-action',event=>{
    if (!muted && dossierSounds.has(event.detail)) play(event.detail);
  });
  archive.addEventListener('dossier-entry-dismiss',()=>{
    if (!muted) play('collapse');
  });

  document.addEventListener('zoea-language-change',updateMute);
  updateMute();
  for (const button of muteButtons) button.hidden = false;
  prepare(['mute','unmute']);
  if (!muted) prepare(interactionSounds);
})();
