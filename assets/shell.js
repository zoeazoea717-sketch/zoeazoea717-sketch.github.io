(() => {
  const background = document.getElementById('crt-backplane');
  const streamLayer = document.getElementById('crt-streams');
  const glass = document.getElementById('crt-screen');
  const home = document.getElementById('zoea-monitor');
  const archive = document.getElementById('zoea-archive');
  const geometry = window.crtGeometry;
  const fileTiles = new Map([...archive.querySelectorAll('.file-tile,.dossier-card-open,.dossier-resume-launch')].map(tile=>[tile.hash.slice(1),tile]));
  const projectRoutes = new Set(['projects','projects/works','projects/works/private','projects/tools','projects/games']);
  // Student links only contain a shelf number. The actual cards exist after unlocking.
  const isStudent = path=>/^projects\/works\/private\/(?:0[1-9]|[1-9]\d+)$/.test(path);
  const isDetail = path=>fileTiles.has(path) || isStudent(path);
  const tileFor = path=>isStudent(path) ? archive.querySelector('.dossier-card-open[href="#'+path+'"]') : fileTiles.get(path);
  const isPrivateDetail = path=>isStudent(path) || path==='projects/works/private/resume';
  const tileLabel = tile=>tile.querySelector('.file-name,.dossier-card-name,[data-i18n="resume"]').textContent.trim();
  window.zoeaRoutes = {isStudent,isDetail,isPrivateDetail,tileFor,tileLabel};
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ctx = background.getContext('2d');
  const flowCtx = streamLayer.getContext('2d');
  const phosphor = document.createElement('canvas');
  const phosphorCtx = phosphor.getContext('2d');
  const dots = [], streams = [];
  // Excite the existing phosphor lattice near the cursor, without another
  // full-screen buffer or a per-cell search during pointer movement.
  const glint = document.createElement('canvas');
  const glintCtx = glint.getContext('2d');
  const mouse = {x:0,y:0,inside:false,intensity:0};
  let falloff;
  window.addEventListener('pointermove',event=>{
    mouse.inside=event.pointerType==='mouse' && !reduced.matches;
    mouse.x=event.clientX;
    mouse.y=event.clientY;
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>{mouse.inside=false;});
  window.addEventListener('blur',()=>{mouse.inside=false;});
  const symbols = '01235+:.';
  const glyphs = document.createElement('canvas');
  const glyphCtx = glyphs.getContext('2d');
  const openFields = new Set();
  const pixelScale = () => Math.min(devicePixelRatio || 1,2);
  let width = 0, height = 0, scale = 1, bend = 1;
  let lastPaint = -Infinity;
  let frame = 0, current, requestedView, revision = 0, effect;
  let poweringOff = false;
  let duration = 1;
  let entryStart = null, entryFrame = 0;
  let returnStart = null, returnFrame = 0;
  const entryHandoff = 182, entryInteractive = 405, entryEnd = 460;
  const returnHandoff = 152, returnInteractive = 330, returnEnd = 385;
  home.crtEntryTime = archive.crtEntryTime = now => entryStart === null ? -1 : (now-entryStart)/geometry.durationScale;
  home.crtReturnTime = archive.crtReturnTime = now => returnStart === null ? -1 : (now-returnStart)/geometry.durationScale;
  const screenPower = () => {
    if (!effect || effect.playState==='finished') return poweringOff ? 0 : 1;
    const progress = Math.min(1,Math.max(0,(effect.currentTime ?? 0)/duration));
    return poweringOff ? 1-progress**1.7 : 1-(1-progress)**2.6;
  };
  home.crtPower = archive.crtPower = screenPower;
  const noise = (x,y) => {
    const value = Math.sin(x*127.1+y*311.7)*43758.5453;
    return value-Math.floor(value);
  };

  function project(x,y) {
    const nx = 2*x/width-1, ny = 2*y/height-1;
    return [
      x-(.044*ny*ny+.022*nx*nx-.04)*nx*width/2*bend,
      y-(.061*nx*nx+.018*ny*ny-.04)*ny*height/2*bend
    ];
  }

  function resize() {
    width = background.clientWidth;
    height = background.clientHeight;
    bend = geometry.bend;
    scale = pixelScale();
    if (!width || !height) return;
    streamLayer.width = background.width = Math.round(width*scale);
    streamLayer.height = background.height = Math.round(height*scale);
    lastPaint = -Infinity;
    const radius = Math.round(Math.min(174,width*.14)*scale);
    glint.width=glint.height=2*radius;
    falloff=glintCtx.createRadialGradient(radius,radius,0,radius,radius,radius);
    falloff.addColorStop(0,'#fff');
    falloff.addColorStop(.5,'#ffffff75');
    falloff.addColorStop(1,'#ffffff00');
    const cellPitch = width < 420 ? 4.2 : 5.5;
    const rowPitch = cellPitch*1.15;
    dots.length = 0;
    streams.length = 0;

    // Both the resting field and the breathing points use this same little emitter.
    const size = Math.ceil(3*scale);
    phosphor.width = phosphor.height = size;
    const core = phosphorCtx.createRadialGradient(size/2,size/2,0,size/2,size/2,size/2);
    core.addColorStop(0,'#ffe4ac');
    core.addColorStop(.33,'#ffb460ef');
    core.addColorStop(.48,'#ff99495c');
    core.addColorStop(1,'#ff792300');
    phosphorCtx.fillStyle = core;
    phosphorCtx.fillRect(0,0,size,size);

    // The rear canvas is the cache. Only the transparent front layer changes.
    // Keep the lattice aligned while letting darker gaps and small clusters show
    // through. Isolated double strikes echo the original period / colon texture.
    for (let y=rowPitch/2;y<height;y+=rowPitch) {
      const lowerGlow = Math.exp(-((y/height-.78)**2)/.14);
      for (let x=cellPitch/2;x<width;x+=cellPitch) {
        const seed = noise(x,y);
        const patch = Math.sin(x*.031+y*.014)*Math.cos(y*.047-x*.008);
        const strength = seed+.125*patch+.175*lowerGlow;
        if (strength<.28) continue;
        const [px,py] = project(x,y);
        const left = Math.round(px*scale-size/2), top = Math.round(py*scale-size/2);
        const bright = Math.min(1,Math.max(0,(strength-.41)*1.63));
        ctx.globalAlpha = .035+.39*bright;
        ctx.drawImage(phosphor,left,top);
        if (strength>1.045) {
          ctx.globalAlpha = .24;
          ctx.drawImage(phosphor,left,top-Math.round(.39*rowPitch*scale));
        }
        if (seed>.93 && noise(x+11,y)>.36) {
          dots.push({left,top,phase:seed*453,rate:.86+noise(x,y+9)*2.35});
        }
      }
    }
    ctx.globalAlpha = 1;
    for (const vertical of [true,false]) {
      const across = vertical ? cellPitch : rowPitch;
      const step = vertical ? 10 : 14;
      const count = (vertical ? width : height)/across;
      for (let index=5;index<count;index+=step) {
        const seed = noise(index,vertical ? 41 : 73);
        const lane = (index+.5)*across;
        const spacing = vertical ? rowPitch : cellPitch;
        const span = (vertical ? height : width)/spacing;
        const cells = [];
        for (let i=0;i<span;i++) {
          const position = (i+.5)*spacing;
          const [x,y] = vertical ? project(lane,position) : project(position,lane);
          cells.push({x:Math.round(x*scale),y:Math.round(y*scale),glyph:Math.floor(noise(i,lane)*symbols.length)});
        }
        streams.push({
          vertical, cells, span, seed, speed:(vertical ? 5.8 : 7.6)+seed*5, length:13+Math.floor(seed*15)
        });
      }
    }
    // The illuminated cells move, but each cell's glyph and projection are fixed.
    const tile = Math.ceil(cellPitch*scale)*2;
    glyphs.width = tile*symbols.length;
    glyphs.height = tile;
    glyphCtx.fillStyle = '#ffc489';
    glyphCtx.font = '700 '+cellPitch*1.32*scale+'px Consolas, monospace';
    glyphCtx.textAlign = 'center';
    glyphCtx.textBaseline = 'middle';
    for (let i=0;i<symbols.length;i++) glyphCtx.fillText(symbols[i],(i+.5)*tile,tile/2);
    schedule();
  }

  function draw(now) {
    frame = 0;
    if (!reduced.matches && now-lastPaint<32) {
      schedule();
      return;
    }
    lastPaint = now;
    flowCtx.clearRect(0,0,streamLayer.width,streamLayer.height);
    if (reduced.matches) { paintPopupFields(); return; }
    const t = now/(1000*geometry.durationScale);
    mouse.intensity+=((mouse.inside && !openFields.size ? .74 : 0)-mouse.intensity)*.24;
    if (mouse.intensity>.01) {
      const size=glint.width;
      const x=Math.round(mouse.x*scale)-size/2, y=Math.round(mouse.y*scale)-size/2;
      glintCtx.globalCompositeOperation='copy';
      glintCtx.drawImage(background,x,y,size,size,0,0,size,size);
      glintCtx.globalCompositeOperation='destination-in';
      glintCtx.fillStyle=falloff;
      glintCtx.fillRect(0,0,size,size);
      flowCtx.globalAlpha=mouse.intensity;
      flowCtx.drawImage(glint,x,y);
    }
    for (const {left,top,phase,rate} of dots) {
      const beat = .5+.5*Math.sin(t*rate+phase);
      if (beat<.3) continue;
      flowCtx.globalAlpha = .62*beat**4;
      flowCtx.drawImage(phosphor,left,top);
    }

    // Travel along the dot lattice. A head fades up in place, then recedes to a dot.
    const tile = glyphs.height;
    for (const {vertical,cells,span,seed,speed,length} of streams) {
      const cycle = (span+length)*(1.05+.28*seed);
      const head = (seed*cycle+t*speed)%cycle;
      if (head>span+length) continue;
      const direction = Math.sin(t*.92+seed*2.1+(vertical ? 0 : Math.PI));
      const gain = (.83+.17*direction)*(.84+.16*seed);
      for (let i=0;i<=length;i++) {
        const cell = Math.floor(head)-i;
        if (cell<0 || cell>=cells.length) continue;
        const {x,y,glyph} = cells[cell];
        const age = head-cell;
        const fade = Math.min(1,age*2.3)*Math.max(0,1-age/length)**1.67;
        flowCtx.globalAlpha = gain*fade*(age<1.6 ? .96 : .49+.15*seed);
        flowCtx.drawImage(glyphs,glyph*tile,0,tile,tile,x-tile/2,y-tile/2,tile,tile);
      }
    }
    flowCtx.globalAlpha = 1;
    paintPopupFields();
    schedule();
  }

  // Copy the same frame at native density. A tall sheet may extend past the viewport.
  function paintPopupFields() {
    if (!background.width || !background.height) return;
    for (const canvas of openFields) {
      const w = canvas.width, h = canvas.height;
      if (!w || !h) continue;
      const x = Math.round((w-background.width)/2);
      const y = Math.round((h-background.height)/2);
      const pen = canvas.getContext('2d');
      pen.clearRect(0,0,w,h);
      pen.drawImage(background,x,y);
      if (!reduced.matches) pen.drawImage(streamLayer,x,y);
    }
  }

  const fieldSizes = new ResizeObserver(entries=>{
    // A deep link can open the password dialog before the screen's first resize.
    const density = pixelScale();
    for (const {target:canvas,contentRect} of entries) {
      if (!openFields.has(canvas)) continue;
      const w = Math.round(contentRect.width*density), h = Math.round(contentRect.height*density);
      if (canvas.width!==w) canvas.width = w;
      if (canvas.height!==h) canvas.height = h;
    }
    schedule();
  });
  function syncPopupField(dialog) {
    const surface = dialog.querySelector('[data-popup-surface]');
    if (!surface) return;
    let canvas = surface.querySelector(':scope > .popup-field');
    if (dialog.open) {
      if (!canvas) {
        canvas = document.createElement('canvas');
        canvas.className = 'popup-field';
        canvas.setAttribute('aria-hidden','true');
        surface.prepend(canvas);
      }
      openFields.add(canvas);
      fieldSizes.observe(canvas);
      schedule();
    } else if (canvas) {
      fieldSizes.unobserve(canvas);
      openFields.delete(canvas);
    }
  }
  new MutationObserver(records=>{
    for (const {target} of records) if (target.matches('dialog.preview-dialog')) syncPopupField(target);
  }).observe(archive,{subtree:true,attributes:true,attributeFilter:['open']});
  archive.querySelectorAll('dialog.preview-dialog[open]').forEach(syncPopupField);

  function schedule() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
  }
  new ResizeObserver(resize).observe(background);
  function watchDensity() {
    matchMedia('(resolution: '+devicePixelRatio+'dppx)').addEventListener('change',()=>{
      resize();
      for (const canvas of openFields) {
        fieldSizes.unobserve(canvas);
        fieldSizes.observe(canvas);
      }
      watchDensity();
    },{once:true});
  }
  watchDensity();
  geometry.compactTouch.addEventListener('change',resize);
  geometry.narrowPortrait?.addEventListener('change',resize);
  document.addEventListener('visibilitychange',schedule);
  reduced.addEventListener('change',schedule);

  function cancelTransition() {
    revision++;
    cancelAnimationFrame(entryFrame);
    entryFrame = 0;
    entryStart = null;
    cancelAnimationFrame(returnFrame);
    returnFrame = 0;
    returnStart = null;
    effect?.cancel();
    effect = null;
    poweringOff = false;
    glass.inert = false;
    glass.classList.remove('crt-powering');
  }

  function returnHome(change, focus) {
    returnStart = performance.now();
    glass.inert = true;
    let handedOff = false, interactive = false;
    function advance(now) {
      const time = archive.crtReturnTime(now);
      if (!handedOff && (time>=returnHandoff || reduced.matches)) {
        handedOff = true;
        change();
        home.crtLive?.present(now);
      }
      if (!interactive && (time>=returnInteractive || reduced.matches)) {
        interactive = true;
        glass.inert = false;
        focus();
      }
      if (time>=returnEnd || reduced.matches) {
        returnStart = null;
        returnFrame = 0;
        return;
      }
      returnFrame = requestAnimationFrame(advance);
    }
    returnFrame = requestAnimationFrame(advance);
  }

  function enterArchive(change, focus) {
    entryStart = performance.now();
    glass.inert = true;
    let handedOff = false, interactive = false;
    function advance(now) {
      const time = home.crtEntryTime(now);
      if (!handedOff && (time>=entryHandoff || reduced.matches)) {
        handedOff = true;
        change();
        archive.crtLive.present(now);
      }
      if (!interactive && (time>=entryInteractive || reduced.matches)) {
        interactive = true;
        glass.inert = false;
        focus();
      }
      if (time>=entryEnd || reduced.matches) {
        entryStart = null;
        entryFrame = 0;
        return;
      }
      entryFrame = requestAnimationFrame(advance);
    }
    entryFrame = requestAnimationFrame(advance);
  }

  function powerCycle(change,close) {
    const ticket = revision;
    function animate(on) {
      poweringOff = !on;
      duration = (on ? 420 : 330)*geometry.durationScale;
      const view = current==='home' ? home : archive;
      const live = view.classList.contains('crt-live-ready');
      const full = {opacity:1,clipPath:'inset(0)'};
      const beam = {opacity:.94,clipPath:live ? 'inset(0)' : 'inset(49% 10% 49% 10%)'};
      const dot = {opacity:0,clipPath:live ? 'inset(0)' : 'inset(49.7% 49% 49.7% 49%)'};
      glass.classList.add('crt-powering');
      return glass.animate(on ? [dot,{...beam,offset:.32},full] : [full,{...beam,offset:.78},dot],
        {duration,easing:on ? 'cubic-bezier(.22,1,.36,1)' : 'cubic-bezier(.55,0,1,.45)',fill:on ? 'none' : 'forwards'});
    }
    async function cycle() {
      if (close && !reduced.matches) {
        glass.inert = true;
        effect = animate(false);
        try { await effect.finished; } catch { return; }
      }
      if (ticket!==revision) return;
      change();
      glass.inert = false;
      effect?.cancel();
      if (!reduced.matches) {
        effect = animate(true);
        effect.finished.then(()=>{
          if (ticket===revision) glass.classList.remove('crt-powering');
        },()=>{});
        if (!close) {
          background.animate([{opacity:0},{opacity:.28,offset:.26},{opacity:1}],
            {duration:430*geometry.durationScale,easing:'ease-out'});
          streamLayer.animate([{opacity:0},{opacity:.28,offset:.26},{opacity:1}],
            {duration:430*geometry.durationScale,easing:'ease-out'});
        }
      } else {
        poweringOff = false;
        glass.classList.remove('crt-powering');
      }
    }
    cycle();
  }

  function updateTitle() {
    const {text} = window.zoeaLocale;
    const tile = tileFor(current);
    document.title = current==='home' ? 'ZOEA' :
      current==='about' ? text('about','关于')+' · ZOEA' :
      current==='projects/games' ? text('games','游戏')+' · ZOEA' :
      tile ? tileLabel(tile)+' · ZOEA' : text('portfolioTitle','作品目录 · ZOEA');
  }

  function switchView(view) {
    if (view===requestedView) return;
    requestedView = view;
    const previous = current;
    const active = document.activeElement;
    const moveFocus = document.documentElement.dataset.input==='keyboard' || active?.matches(':focus-visible');
    cancelTransition();
    if (view===previous) return;
    function focus() {
      if (!previous || !moveFocus) return;
      if (view!=='home' && view!=='about' && active.matches('[data-category]')) return;
      const previousTile = tileFor(previous);
      const target = view==='home' ? home.querySelector('.terminal') :
        isDetail(view) ? archive.querySelector('#zoea-heading') :
        previousTile && previousTile.getClientRects().length ? previousTile :
        archive.querySelector('[aria-current="page"]');
      target?.focus({preventScroll:true});
      if (target && moveFocus) {
        const box = target.getBoundingClientRect();
        if (box.top<0 || box.bottom>innerHeight) target.scrollIntoView({block:'nearest'});
      }
    }
    const change = ()=>{
      current = view;
      const surface = view==='home' ? 'home' : view==='about' || isDetail(view) ? 'reading' : 'directory';
      document.documentElement.dataset.surface = surface;
      home.hidden = view!=='home';
      archive.hidden = view==='home';
      home.dispatchEvent(new Event('crt-view'));
      archive.dispatchEvent(new CustomEvent('crt-view',{detail:view}));
      updateTitle();
    };
    if (previous==='home' && view!=='home' && !reduced.matches && home.crtLive && archive.crtLive) {
      enterArchive(change,focus);
      return;
    }
    if (previous && previous!=='home' && view==='home' && !reduced.matches && home.crtLive && archive.crtLive) {
      returnHome(change,focus);
      return;
    }
    function changeAndFocus() {
      change();
      queueMicrotask(focus);
    }
    if (previous && previous!=='home' && view!=='home') changeAndFocus();
    else powerCycle(changeAndFocus,Boolean(previous));
  }

  const legacyRoutes = new Map([
    ['projects/plugins','projects/tools'],
    ['projects/mod','projects/tools'],
    ['projects/plugins/demo','projects/tools/film-scan-helper'],
    ['projects/plugins/film-scan-helper','projects/tools/film-scan-helper'],
    ['projects/mod/gwent-finder','projects/tools/gwent-finder']
  ]);
  function syncView() {
    let path = location.hash.slice(1);
    if (legacyRoutes.has(path)) {
      path = legacyRoutes.get(path);
      history.replaceState(history.state,'','#'+path);
    }
    switchView(projectRoutes.has(path) || isDetail(path) || path==='about' ? path : 'home');
  }
  document.addEventListener('zoea-language-change',()=>queueMicrotask(updateTitle));
  archive.addEventListener('dossier-layout',()=>{ if (isStudent(current)) updateTitle(); });
  // The archive registers its view listener in the same deferred script batch.
  document.addEventListener('DOMContentLoaded',async ()=>{
    const boot = window.zoeaBoot;
    try {
      if (boot && !await boot.prepare()) return;
      window.addEventListener('hashchange',syncView);
      syncView();
      await boot?.reveal();
    } catch (error) {
      boot?.fail();
      throw error;
    }
  },{once:true});
})();
