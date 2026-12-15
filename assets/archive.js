(() => {
  const root = document.getElementById('zoea-archive');
  const geometry = window.crtGeometry;
  const find = selector => root.querySelector(selector);
  const canvas = find('.crt-signal');
  const display = find('.display');
  window.createCrt(root,{pointerSurface:display});
  const ctx = canvas.getContext('2d');
  const list = find('.list');
  const heading = find('#zoea-heading');
  const panel = find('.crt-panel');
  const aboutContent = find('.about-content');
  const worksLock = find('.works-lock');
  const worksReady = find('.works-unlocked');
  const worksPassword = find('#zoea-works-password');
  const worksStatus = find('#zoea-works-access-status');
  const errorWindow = find('.access-error');
  const retryButton = find('.retry-access');
  const worksDirectory = find('.works-directory');
  const privateToggle = find('[data-group="private"]');
  const privateBody = find('#private-archive');
  let privateExpanded = false;
  let worksUnlocked = false, checkingPassword = false;
  let worksError;
  const toolDirectory = find('.tools-directory');
  const gamesDirectory = find('.games-directory');
  const disclosures = [...root.querySelectorAll('.tool-disclosure')];
  const fileTiles = [...root.querySelectorAll('.file-tile')];
  const widestShelf = Math.max(...[...toolDirectory.querySelectorAll('.file-grid')].map(grid=>grid.childElementCount));
  const fileDetails = new Map([...root.querySelectorAll('.file-properties[data-file-id]')]
    .map(detail=>[detail.dataset.fileId ?? 'film-scan-helper',detail]));
  const fileIcons = [...root.querySelectorAll('.file-icon')];
  const paintedIcons = new WeakSet();
  const assetViewer = find('#asset-viewer');
  const qqDialog = find('#zoea-qq');
  const qqButton = find('[aria-controls="zoea-qq"]');
  const contactImages = [...root.querySelectorAll('.archive-portals img, .about-contact img')];
  const qqGlass = qqDialog.querySelector('.qq-glass');
  const qqCode = qqDialog.querySelector('.qq-code');
  const qqSource = qqCode.querySelector('.crt-signal');
  const controlSelector = 'header a, header button, .list button, .about-contact, .tool-disclosure, .file-source, .file-tile, .file-action, .preview-thumb, .dossier-picture, [data-dossier-control]';
  let controls = [];
  const soundButton = find('.crt-mute');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  let current = 'project';
  let selected = 0;
  let openFile = null, workPath = null, workScroll = 0;
  const {isDetail,isPrivateDetail,tileFor,tileLabel} = window.zoeaRoutes;
  const limit = n => Math.max(0,Math.min(1,n));
  const soft = n => Math.exp(-n*n);
  function grain(x,y) {
    const value = Math.sin(x*127.1+y*311.7)*43758.5453;
    return value-Math.floor(value);
  }

  const sourceLayer = document.createElement('canvas');
  const diffuseLayer = document.createElement('canvas');
  const haloLayer = document.createElement('canvas');
  const titleLayer = document.createElement('canvas');
  const labelsLayer = document.createElement('canvas');
  const sourceCtx = sourceLayer.getContext('2d');
  const diffuseCtx = diffuseLayer.getContext('2d');
  const haloCtx = haloLayer.getContext('2d');
  const titleCtx = titleLayer.getContext('2d',{willReadFrequently:true});
  const labelsCtx = labelsLayer.getContext('2d');
  // Body text keeps connected strokes. Display lettering has a more distinct
  // phosphor core and a warm bloom, including at rest between sweeps.
  function makeTextPattern(ink,base) {
    const cell = document.createElement('canvas');
    cell.width = cell.height = 2;
    const pen = cell.getContext('2d');
    pen.fillStyle = ink;
    pen.globalAlpha = base;
    pen.fillRect(0,0,2,2);
    pen.globalAlpha = 1;
    pen.fillRect(0,0,1,1);
    return labelsCtx.createPattern(cell,'repeat');
  }
  const textPhosphor = makeTextPattern('#f00',.82);
  const titlePhosphor = makeTextPattern('#ffe4e4',.69);
  const graphemes = new Intl.Segmenter();
  let refreshLabels;
  let labelLayout;
  // Cache document geometry once per layout. Scrolling moves this sheet behind fixed CRT glass.
  let offsetY = 0, bleed = 0;
  // Position of the cached signal in document space, independent of the glass.
  let sheet, headingStamp;
  const coverAnimations = new Map();

  function paintCardImage({image,imageBox,open}) {
    const x=imageBox.left+1, y=imageBox.top+1;
    // Keep the glass sweep between the mount's lead-in and its latch.
    const t=limit((mediaState(open).value-.14)/.68);
    const light=t*t*(3-2*t);
    const animation = coverAnimations.get(image);
    const sheet = animation?.strip.naturalWidth ? animation.strip : image;
    const frames = sheet === animation?.strip ? animation.durations.length : 1;
    const width = imageBox.width-2, height = imageBox.height-2;
    if (width<=0 || height<=0) return;
    labelsCtx.save();
    labelsCtx.globalAlpha = 1;
    labelsCtx.fillStyle = '#100b08';
    labelsCtx.fillRect(x,y,width,height);
    const lamp=labelsCtx.createRadialGradient(x+width/2,y+height*.47,0,x+width/2,y+height*.47,width*.64);
    lamp.addColorStop(0,'rgba(255,137,102,'+(.17+.14*light)+')');
    lamp.addColorStop(.69,'rgba(236,106,69,'+(.05+.05*light)+')');
    lamp.addColorStop(1,'rgba(220,80,45,0)');
    labelsCtx.fillStyle=lamp;
    labelsCtx.fillRect(x,y,width,height);
    if (sheet?.complete && sheet.naturalWidth) {
      const cellWidth = sheet.naturalWidth/frames;
      const scale = Math.max(width/cellWidth,height/sheet.naturalHeight);
      const sw = width/scale, sh = height/scale;
      const start = frames>1 ? animation.frame*cellWidth : 0;
      labelsCtx.filter = 'grayscale(1) brightness(.55)';
      labelsCtx.drawImage(sheet,start+(cellWidth-sw)/2,(sheet.naturalHeight-sh)/2,sw,sh,
        x,y,width,height);
    }
    // The reflection is redrawn with the sprite, including the partial-frame path.
    const at=x+width*(.08+.84*light);
    const gloss=labelsCtx.createLinearGradient(at-width*.27,y,at+width*.19,y+height*.35);
    gloss.addColorStop(0,'rgba(255,231,211,0)');
    gloss.addColorStop(.36,'rgba(255,231,211,.085)');
    gloss.addColorStop(.38,'rgba(255,231,211,.018)');
    gloss.addColorStop(.46,'rgba(255,231,211,.018)');
    gloss.addColorStop(.48,'rgba(255,231,211,.12)');
    gloss.addColorStop(1,'rgba(255,231,211,0)');
    labelsCtx.filter='none';
    labelsCtx.fillStyle=gloss;
    labelsCtx.fillRect(x,y,width,height);
    labelsCtx.restore();
  }

  // Canvas samples only the default frame of a GIF. Advance the matching sprite strip
  // at its authored frame times, updating just the card interior in the cached labels.
  if (root.crtLive) for (const image of worksDirectory.querySelectorAll('img[data-strip]')) {
    const durations = image.dataset.frameMs.split(',').map(Number);
    const animation = {strip:new Image(),durations,frame:0};
    coverAnimations.set(image,animation);
    let timer;
    function update() {
      clearTimeout(timer);
      if (root.hidden || document.hidden || root.querySelector('dialog[open]')) return;
      const card = labelLayout?.cardLayouts.find(item=>item.image===image);
      if (!card || !animation.strip.naturalWidth) return;
      const top = card.imageBox.top-(sheet?.top ?? -offsetY);
      if (top >= (sheet?.height ?? display.clientHeight+2*bleed)-bleed || top+card.imageBox.height <= -bleed) return;
      if (reduced.matches) animation.frame = 0;
      paintCardImage(card);
      root.crtLive.invalidate();
      if (!reduced.matches) timer = setTimeout(()=>{
        animation.frame = (animation.frame+1)%durations.length;
        update();
      },durations[animation.frame]);
    }
    animation.update = update;
    animation.strip.onload = update;
    animation.strip.src = image.dataset.strip;
    window.zoeaBoot?.include(animation.strip);
    document.addEventListener('visibilitychange',update);
    reduced.addEventListener('change',update);
    root.addEventListener('close',update,true);
  }

  function updateHitAreas(w,h) {
    tilt.layout();
    const aspect = w/h;
    const areas = [];
    for (const [control,box] of labelLayout.focusBoxes) {
      // In the 2D fallback only these controls have their labels drawn onto the glass.
      if (!root.crtLive && !control.matches('header .wordmark, header nav button, .list button')) continue;
      const left = box.left, top = box.top+offsetY;
      const hit = control.querySelector('.dossier-surface-hit');
      if (!box.width || !box.height || top>h+bleed || top+box.height < -bleed) {
        control.style.transform = '';
        if (hit) hit.style.display = 'none';
        continue;
      }
      if (hit) hit.style.removeProperty('display');
      function source(x,y) {
          const nx = 2*x/w-1, ny = 2*y/h-1;
          return [nx,ny,nx*.5*aspect,ny*.5];
      }
      const corners = [source(left,top),source(left+box.width,top),source(left,top+box.height),source(left+box.width,top+box.height)];
      const outline = [];
      if (hit) {
        // Full-width rows and the artwork can bow well beyond their four corner points.
        const across = Math.ceil(box.width/70), down = Math.ceil(box.height/70);
        for (let i=0;i<across;i++) outline.push(source(left+box.width*i/across,top));
        for (let i=0;i<down;i++) outline.push(source(left+box.width,top+box.height*i/down));
        for (let i=across;i>0;i--) outline.push(source(left+box.width*i/across,top+box.height));
        for (let i=down;i>0;i--) outline.push(source(left,top+box.height*i/down));
      }
      control.style.transformOrigin = '0 0';
      areas.push({control,left,top,width:box.width,height:box.height,corners,hit,outline});
    }

    const thumbnails = areas.filter(({control})=>control.matches('.preview-thumb,.dossier-picture'));
    let previousFront;
    root.crtLive?.setPanelMediaUpdater(thumbnails.length ? (solid,clear)=>{
      if (clear===previousFront) return;
      previousFront = clear;
      for (const {control,left,width} of thumbnails) {
        const end = clear*w-left;
        const start = solid*w-left;
        if (end<=0 || start>=width) {
          control.style.clipPath = end<=0 ? 'inset(0 100% 0 0)' : '';
          control.style.maskImage = '';
        } else {
          control.style.clipPath = 'inset(0 '+Math.max(0,width-end)+'px 0 0)';
          control.style.maskImage = 'linear-gradient(90deg, black '+start+'px, transparent '+end+'px)';
        }
      }
    } : null);

    let lastX, lastY, lastBend;
    function projectAreas(x,y,bend,now) {
      const changed=root.crtLive && tilt.step(now,offsetY);
      const steady=bend===lastBend && Math.abs(x-lastX)<.0003 && Math.abs(y-lastY)<.0003;
      if (!changed && steady) return;
      lastX = x;
      lastY = y;
      lastBend = bend;
      // Forward projection of the same tilted plane the CRT shader samples.
      const sx = Math.sin(y*.063), cx = Math.cos(y*.063);
      const sy = Math.sin(-x*.080), cy = Math.cos(-x*.080);
      for (const {control,left,top,width,height,corners,hit,outline} of areas) {
        const disk=tilt.plane(control);
        const face=disk && labelLayout.faces.get(control);
        function project([nx,ny,u,v]) {
          if (face && (ny+1)*h/2-top<=face.height+.1) {
            const cx=face.left+face.width/2, cy=face.top+offsetY+face.height/2;
            const dx=(nx+1)*w/2-cx, dy=(ny+1)*h/2-cy;
            const depth=1+disk.g*dx+disk.h*dy;
            nx=2*(cx+(disk.a*dx+disk.b*dy)/depth)/w-1;
            ny=2*(cy+(disk.b*dx+disk.d*dy)/depth)/h-1;
            u=nx*.5*aspect;
            v=ny*.5;
          }
          const depth = 2.3-sy*u+cy*sx*v;
          const flatX = 2.3*(cy*u+sy*sx*v)/(depth*aspect);
          const flatY = 2.3*cx*v/depth;
          let px = nx, py = ny;
          for (let i=0;i<5;i++) {
            const curvedX = geometry.glassX(px,py,bend);
            const curvedY = geometry.glassY(px,py,bend);
            px += 2*(flatX-curvedX);
            py += 2*(flatY-curvedY);
          }
          return {x:(px+1)*w/2-left,y:(py+1)*h/2-top};
        }
        if (hit) {
          const points = outline.map(project);
          const xs = points.map(point=>point.x), ys = points.map(point=>point.y);
          const l = Math.min(...xs), t = Math.min(...ys);
          Object.assign(hit.style,{left:l+'px',top:t+'px',width:(Math.max(...xs)-l)+'px',height:(Math.max(...ys)-t)+'px',
            clipPath:'polygon('+points.map(p=>(p.x-l).toFixed(2)+'px '+(p.y-t).toFixed(2)+'px').join(',')+')'});
          continue;
        }
        const [a,b,c,d] = corners.map(project);
        // Map the native focus and pointer area to all four projected corners.
        const bx = b.x-d.x, by = b.y-d.y, cxEdge = c.x-d.x, cyEdge = c.y-d.y;
        const ex = a.x-b.x-c.x+d.x, ey = a.y-b.y-c.y+d.y;
        const determinant = bx*cyEdge-by*cxEdge;
        const gx = (ex*cyEdge-ey*cxEdge)/determinant;
        const gy = (bx*ey-by*ex)/determinant;
        control.style.transform = `matrix3d(${[
          (b.x*(1+gx)-a.x)/width,(b.y*(1+gx)-a.y)/width,0,gx/width,
          (c.x*(1+gy)-a.x)/height,(c.y*(1+gy)-a.y)/height,0,gy/height,
          0,0,1,0,a.x,a.y,0,1
        ].join(',')})`;
      }
    }
    if (root.crtLive) root.crtLive.setHitAreaUpdater(projectAreas);
    else projectAreas(0,0,geometry.bend);
  }
  const tone = Array.from({length:1024},(_,index)=>{
    const light = index/1023;
    return [
      6+328*Math.pow(light,.79),
      4+269*Math.pow(light,1.05),
      3+209*Math.pow(light,1.51)
    ];
  });

  function drawSignal(width,height,scale,live=false) {
    for (const layer of live ? [sourceLayer] : [sourceLayer,diffuseLayer,haloLayer]) {
      if (layer.width !== width || layer.height !== height) {
        layer.width = width;
        layer.height = height;
      }
    }
    sourceCtx.clearRect(0,0,width,height);
    drawHeading(width,height,scale);
    sourceCtx.drawImage(labelsLayer,0,0);
    if (live) return sourceLayer;
    diffuseCtx.filter = 'blur('+1.8*scale+'px)';
    diffuseCtx.globalCompositeOperation = 'copy';
    diffuseCtx.drawImage(sourceLayer,0,0);
    haloCtx.filter = 'blur('+6*scale+'px)';
    haloCtx.globalCompositeOperation = 'copy';
    haloCtx.drawImage(sourceLayer,0,0);
    return [sourceLayer,diffuseLayer,haloLayer];
  }

  function measureLabels() {
    const screen = root.getBoundingClientRect();
    const range = document.createRange();
    function measureLines(text,justify=false) {
      const lines = [];
      let line, top = -Infinity;
      for (const {segment,index} of graphemes.segment(text.data)) {
        range.setStart(text,index);
        range.setEnd(text,index+segment.length);
        const box = range.getBoundingClientRect();
        if (box.top !== top) {
          top = box.top;
          line = {text:'',left:box.left-screen.left,middle:top+box.height*.5-screen.top,glyphs:justify ? [] : null};
          lines.push(line);
        }
        line.text += segment;
        if (justify && segment.trim()) line.glyphs.push({segment,left:box.left-screen.left});
      }
      return lines;
    }
    const layout = [];
    for (const label of root.querySelectorAll('.wordmark, nav button, .prompt, .about-content :is(h2,p), .list button, [data-file-text], [data-works-text]')) {
      if (label.closest('dialog') || !label.getClientRects().length) continue;
      if (!root.crtLive && (aboutContent.contains(label) || label.matches('[data-file-text],[data-works-text]'))) continue;
      const text = label.firstChild;
      if (text?.nodeType !== Node.TEXT_NODE) continue;
      const {fontWeight,fontSize,fontFamily,textAlign} = getComputedStyle(label);
      const justify = textAlign==='justify' && label.matches('.file-description p');
      const lines = measureLines(text,justify);
      const box = label.getBoundingClientRect();
      layout.push({label,lines,fontWeight,fontSize,fontFamily,left:box.left-screen.left,bottom:box.bottom-screen.top,width:box.width});
    }
    function measureBox(element) {
      const box = element.getBoundingClientRect();
      return {left:box.left-screen.left,top:box.top-screen.top,width:box.width,height:box.height};
    }
    function measureIcon(icon) {
      const {left,top,width,height} = measureBox(icon);
      return {x:left+width/2,y:top+height/2,width,height};
    }
    const file = openFile && !openFile.hidden ? openFile : null;
    const divider = file?.querySelector('.file-divider');
    const example = file?.querySelector('.asset-example');
    const faces=new Map();
    for (const control of root.querySelectorAll(diskSelector)) {
      const face=control.querySelector('.disk-face');
      if (!face?.getClientRects().length) continue;
      const box={...measureBox(face),serial:control.dataset.diskId};
      if (control.matches('.game-cartridge')) box.cartridge=[...face.querySelectorAll('img')];
      faces.set(control,box);
    }
    const emptySlots = [];
    for (const grid of root.querySelectorAll('.file-grid, .dossier-card-grid')) {
      if (!grid.getClientRects().length || grid.closest('[hidden]')) continue;
      const colTrack = getComputedStyle(grid).gridTemplateColumns.trim();
      const colSizes = colTrack ? colTrack.split(/\s+/).map(parseFloat).filter(n=>n>0) : [];
      const cols = colSizes.length;
      const items = [...grid.children].filter(child=>child.getClientRects().length);
      if (cols > 1 && items.length > 0 && items.length < cols) {
        const gBox = measureBox(grid);
        const firstBox = measureBox(items[0].querySelector('.disk-face'));
        const gap = parseFloat(getComputedStyle(grid).columnGap) || 0;
        const padLeft = parseFloat(getComputedStyle(grid).paddingLeft) || 0;
        const centerY = firstBox.top + firstBox.height / 2;
        let cursorX = gBox.left + padLeft;
        for (let c = 0; c < cols; c++) {
          const w = colSizes[c];
          if (c >= items.length) {
            emptySlots.push({grid,cx: cursorX + w / 2, cy: centerY, w, h: firstBox.height});
          }
          cursorX += w + gap;
        }
      }
    }
    const aboutRules = aboutContent.hidden ? [] : [...aboutContent.querySelectorAll('.about-copy > section')]
      .filter(sec=>sec.getClientRects().length)
      .map(sec=>{
        const b = measureBox(sec);
        return {left: b.left, top: b.top - 11, width: b.width};
      });
    const cardLayouts = [...worksDirectory.querySelectorAll('.dossier-card')]
      .filter(card=>card.dataset.project && card.getClientRects().length)
      .map(card=>({
        box:faces.get(card.querySelector('.dossier-card-open')),
        imageBox:measureBox(card.querySelector('.dossier-card-media')),
        image:card.querySelector('img'),
        open:card.querySelector('.dossier-card-open')
      }));
    const shelf = find('#dossier-student-projects');
    const bay = find('.dossier-bay');
    const formatCount = (n, singular, plural) => String(n).padStart(2,'0')+' '+(n===1 ? singular : plural);
    const publicCount = root.querySelectorAll('#public-projects .dossier-card').length;
    return {layout,faces,cardLayouts,emptySlots,aboutRules,panel:measureBox(panel),heading:{...measureBox(heading),lines:measureLines(heading.firstChild)},shelfBox:shelf.getClientRects().length ? measureBox(shelf) : null, bay:bay.getClientRects().length ? measureBox(bay) : null,
      engravings:[...worksDirectory.querySelectorAll('.dossier-metal')].filter(mark=>mark.getClientRects().length)
        .map(mark=>({box:measureBox(mark), horizontal:mark.classList.contains('cassette-grip')})),
      dossierBars:[...worksReady.querySelectorAll('.dossier-resume-launch,.dossier-lock,.dossier-group-toggle')]
        .filter(button=>button.getClientRects().length).map(button=>({
          button,bar:measureBox(button),box:measureBox(button.closest('.dossier-group') || button)
        })),
      example:example ? measureBox(example) : null,
      soundIcon:measureIcon(soundButton.querySelector('.crt-mute-icon')),
      contactIcons:contactImages.filter(img=>img.getClientRects().length).map(img=>({img,box:measureIcon(img)})),
      files:fileIcons.filter(icon=>icon.getClientRects().length)
        .map(icon=>({icon,tile:icon.closest('.file-tile'),...measureIcon(icon)})),
      tiles:[...faces].filter(([tile,face])=>face.cartridge || tile.matches('.file-tile'))
        .map(([tile,face])=>({tile,...face})),
      focusBoxes:new Map(controls.filter(control=>control.getClientRects().length).map(control=>[control,measureBox(control)])),
      staticWindows:[...root.querySelectorAll('.public-works-bar')]
        .filter(bar=>!bar.closest('dialog') && bar.getClientRects().length)
        .map(bar=>({box:measureBox(bar.parentElement),bar:measureBox(bar),status:gamesDirectory.contains(bar)
          ? formatCount(gamesDirectory.querySelectorAll('.game-cartridge[href]').length,'GAME','GAMES')
          : formatCount(publicCount,'ENTRY','ENTRIES')})),
      groups:disclosures.filter(button=>button.getClientRects().length).map(button=>{
        const targetId = button.getAttribute('aria-controls');
        const groupGrid = targetId ? document.getElementById(targetId) : null;
        let status = '';
        if (button===privateToggle) status = worksUnlocked ? 'UNLOCKED' : 'LOCKED // AES';
        else if (groupGrid) status = formatCount(groupGrid.querySelectorAll('.file-tile').length,'ITEM','ITEMS');
        return {button,box:measureBox(button.closest('section')),bar:measureBox(button.parentElement),status};
      }),
      properties:file ? {
        box:measureBox(file),bar:measureBox(file.querySelector('.file-bar')),
        footer:measureBox(file.querySelector('.file-actions')),
        divider:divider ? measureBox(divider) : null
      } : null,
      actions:file ? [...file.querySelectorAll('.file-action')].filter(action=>action.getClientRects().length).map(action=>({action,...measureBox(action)})) : []
    };
  }

  const diskSelector='.file-tile,.dossier-card-open,.game-cartridge';
  const tilt=window.zoeaDiskette.tiltController(root,diskSelector,reduced,control=>labelLayout?.faces.get(control));
  // The three media share the frame loop and projection.
  const transitions=new Map();
  const atRest={value:0,target:0}, energized={value:1,target:1};
  const hoverable=matchMedia('(any-hover: hover)');
  let mediaFrame=0, tappedCartridge, tapTimer;
  function mediaActive(control) {
    if (control.matches('.game-cartridge') && !hoverable.matches) {
      return control===tappedCartridge || control.matches(':focus-visible');
    }
    return control.matches(':hover,:focus-visible');
  }
  function mediaState(control) {
    return transitions.get(control) ?? (mediaActive(control) ? energized : atRest);
  }
  function drawFallbackDisks() {
    for (const card of labelLayout.cardLayouts) {
      window.zoeaDiskette.fallback(card.open,{...card.box,imageBox:card.imageBox},mediaState(card.open));
    }
    for (const box of labelLayout.tiles) {
      window.zoeaDiskette.fallback(box.tile,box,mediaState(box.tile));
    }
  }
  function animateMedium(control,replay=false) {
    const target=replay || mediaActive(control) ? 1 : 0;
    const state=transitions.get(control);
    if (!replay && target===state?.target) return;
    const start=replay ? 0 : state?.value ?? 1-target;
    const cartridge=control.matches('.game-cartridge');
    const slide=control.matches('.dossier-card-open');
    const duration=target ? (slide ? 760 : cartridge ? 720 : 420) : (slide || cartridge ? 280 : 235);
    transitions.set(control,{target,value:start,start,time:performance.now(),duration,staged:cartridge || slide});
    if (!mediaFrame) mediaFrame=requestAnimationFrame(animateMedia);
  }
  function animateMedia(now) {
    mediaFrame=0;
    if (root.hidden) { transitions.clear(); return; }
    for (const [control,state] of transitions) {
      const t=reduced.matches ? 1 : limit((now-state.time)/state.duration);
      // The cartridge and slide ease each moving part on its own time interval.
      const progress=state.staged ? t : t*t*(3-2*t);
      state.value=state.start+(state.target-state.start)*progress;
      if (t===1 || !control.isConnected) transitions.delete(control);
    }
    if (root.crtLive) {
      refreshLabels?.();
      root.crtLive.invalidate();
    } else if (labelLayout) drawFallbackDisks();
    if (transitions.size) mediaFrame=requestAnimationFrame(animateMedia);
  }

  function drawLabels(width,height) {
    if (labelsLayer.width!==width || labelsLayer.height!==height) {
      labelsLayer.width = width;
      labelsLayer.height = height;
    }
    labelsCtx.resetTransform();
    labelsCtx.clearRect(0,0,width,height);
    labelsCtx.globalAlpha = 1;
    const scaleX = width/display.clientWidth;
    const scaleY = height/(sheet?.height ?? display.clientHeight+2*bleed);
    const origin = sheet ? -sheet.top : offsetY;
    labelsCtx.setTransform(scaleX,0,0,scaleY,0,(origin+bleed)*scaleY);
    const {layout,cardLayouts,emptySlots,aboutRules,dossierBars,bay,engravings,soundIcon,contactIcons,tiles,groups,properties,files,actions,example,focusBoxes,staticWindows} = labelLayout ?? measureLabels();
    for (const {icon,width} of files) paintFileIcon(icon,width,Math.max(1,scaleX));
    if (root.crtLive) {
      const highlighted = control=>control.matches(':hover,:focus-visible');
      labelsCtx.strokeStyle = '#ff58ff';
      function outline({left,top,width,height},alpha) {
        labelsCtx.globalAlpha = alpha;
        labelsCtx.strokeRect(left,top,width,height);
      }
      function drawCorners({left,top,width,height},arm,thick,alpha) {
        labelsCtx.fillStyle = '#f00';
        labelsCtx.globalAlpha = alpha;
        for (const dx of [1,-1]) {
          for (const dy of [1,-1]) {
            const x = dx>0 ? left : left+width;
            const y = dy>0 ? top : top+height;
            labelsCtx.fillRect(x,y,dx*arm,dy*thick);
            labelsCtx.fillRect(x,y+dy*thick,dx*thick,dy*(arm-thick));
          }
        }
      }
      function drawWindow(box,bar,hasBody,lit,status='') {
        outline(box,lit ? .76 : .42);
        const wash = labelsCtx.createLinearGradient(bar.left,bar.top,bar.left+bar.width,bar.top);
        // Blue in excess of green marks the glass rails for specular highlights.
        wash.addColorStop(0,lit ? 'rgba(255,88,255,.196)' : 'rgba(255,88,255,.125)');
        wash.addColorStop(.55,lit ? 'rgba(255,88,255,.141)' : 'rgba(255,88,255,.081)');
        wash.addColorStop(1,lit ? 'rgba(255,88,255,.085)' : 'rgba(255,88,255,.042)');
        labelsCtx.globalAlpha = 1;
        labelsCtx.fillStyle = wash;
        labelsCtx.fillRect(bar.left,bar.top,bar.width,bar.height);
        // The curved lip catches the sweep first, before the inset lines.
        labelsCtx.fillStyle = '#ff58ff';
        labelsCtx.globalAlpha = lit ? .62 : .34;
        labelsCtx.fillRect(bar.left+1,bar.top+.5,bar.width-2,1);
        labelsCtx.globalAlpha = lit ? .074 : .047;
        for (let y = bar.top + 2; y < bar.top + bar.height - 1; y += geometry.raster) {
          labelsCtx.fillRect(bar.left + 1, y, bar.width - 2, 1);
        }
        if (lit) {
          labelsCtx.globalAlpha = .88;
          labelsCtx.fillRect(bar.left + 2, bar.top + bar.height*.26, 2, bar.height*.48);
        }
        if (hasBody) {
          labelsCtx.globalAlpha = lit ? .66 : .42;
          labelsCtx.fillRect(bar.left,bar.top+bar.height-.5,bar.width,1);
        }
        // Etched rail: five minor divisions per major tick, with clear zones for
        // the translated title and the counter at either end.
        if (bar.width>590 && bar.height<80) {
          labelsCtx.save();
          labelsCtx.fillStyle='#ff58ff';
          const step=10;
          const count=Math.floor(Math.min(180,bar.width*.17)/step);
          const x0=bar.left+bar.width-150-count*step;
          for(let i=0;i<=count;i++) {
            const major=(count-i)%5===0;
            const length=major ? 7 : 3;
            labelsCtx.globalAlpha=major ? .47 : .25;
            labelsCtx.fillRect(x0+i*step,bar.top+bar.height-length-2,1,length);
          }
          labelsCtx.restore();
        }
        if (status && bar.width >= 380) {
          labelsCtx.save();
          labelsCtx.font = '700 '+Math.max(12,Math.min(16,bar.height*.22))+'px Consolas, "Courier New", monospace';
          labelsCtx.textAlign = 'right';
          labelsCtx.textBaseline = 'middle';
          labelsCtx.fillStyle = '#f00';
          const right=bar.left+bar.width-Math.min(18,bar.width*.03);
          const mid=bar.top+bar.height*.5;
          labelsCtx.globalAlpha = lit ? .78 : .56;
          labelsCtx.fillText(status,right,mid);
          if (bar.width>590 && !status.includes('LOCKED')) {
            const total=Number.parseInt(status,10);
            const x=right-labelsCtx.measureText(status).width-13;
            for(let i=0;i<Math.min(8,total);i++) {
              labelsCtx.globalAlpha=lit ? .78 : .48;
              labelsCtx.fillRect(x-i*5-2,mid-4,2.5,8);
            }
          }
          labelsCtx.restore();
        }
      }
      for (const {button,box,bar,status} of groups) {
        drawWindow(box,bar,button.getAttribute('aria-expanded')==='true',highlighted(button),status);
      }
      for (const {box,bar,status} of staticWindows) drawWindow(box,bar,true,false,status);
      for (const {button,bar,box} of dossierBars) {
        if (button.classList.contains('dossier-lock')) outline(bar,highlighted(button) ? .65 : .35);
        else drawWindow(box,bar,button.getAttribute('aria-expanded')==='true',highlighted(button));
      }
      // Subtle oscilloscope registration crosshairs for unoccupied desktop grid slots.
      if (emptySlots.length) {
        labelsCtx.fillStyle = '#f00';
        for (const {cx,cy,w,h} of emptySlots) {
          const half = 4;
          labelsCtx.globalAlpha = .145;
          labelsCtx.fillRect(cx - half, cy - .5, half * 2, 1);
          labelsCtx.fillRect(cx - .5, cy - half, 1, half * 2);
          const insetX = Math.min(w * .36, 48);
          const insetY = Math.min(h * .36, 40);
          labelsCtx.globalAlpha = .073;
          for (const sx of [-1, 1]) {
            for (const sy of [-1, 1]) {
              labelsCtx.fillRect(cx + sx * insetX, cy + sy * insetY, -sx * 4, 1);
              labelsCtx.fillRect(cx + sx * insetX, cy + sy * insetY, 1, -sy * 4);
            }
          }
        }
      }
      // Quiet architectural divider rules between About sections.
      if (aboutRules.length) {
        labelsCtx.fillStyle = '#f00';
        for (const {left,top,width} of aboutRules) {
          labelsCtx.globalAlpha = .18;
          labelsCtx.fillRect(left + 10, top, Math.max(0, width - 10), 1);
          labelsCtx.globalAlpha = .34;
          labelsCtx.fillRect(left, top - .5, 4, 2);
        }
      }
      if (bay) {
        labelsCtx.save();
        labelsCtx.fillStyle = '#f00';
        labelsCtx.globalAlpha = .018;
        labelsCtx.fillRect(bay.left+2,bay.top+4,bay.width-4,bay.height-6);
        labelsCtx.setLineDash([4,4]);
        outline(bay,.55);
        labelsCtx.restore();
        labelsCtx.fillStyle = '#f00';
        labelsCtx.globalAlpha = .28;
        labelsCtx.fillRect(bay.left+3,bay.top+bay.height-2,bay.width-6,1);
      }
      for (const card of cardLayouts) {
        const {box,imageBox,open}=card;
        if (box.top+origin+bleed>height/scaleY || box.top+box.height+origin < -bleed) continue;
        window.zoeaDiskette.draw(labelsCtx,{...box,imageBox},mediaState(open));
        paintCardImage(card);
      }
      // The fallback stripes use the same mark boxes, pitch and stroke widths.
      labelsCtx.fillStyle = '#f00';
      labelsCtx.globalAlpha = .68;
      for (const {box,horizontal} of engravings) {
        if (horizontal) {
          for (let y=0;y<box.height;y+=3) labelsCtx.fillRect(box.left,box.top+y,box.width,1);
        } else {
          for (let x=0;x<box.width;x+=4) labelsCtx.fillRect(box.left+x,box.top,Math.min(2,box.width-x),box.height);
        }
      }
      // Two shutters can be moving at once, but their diagrams share a single readout.
      let previewDisk, previewPhase=0;
      for (const disk of tiles) {
        const state=mediaState(disk.tile);
        window.zoeaDiskette.draw(labelsCtx,disk,state);
        if (disk.cartridge) continue;
        const phase=state.value;
        if (phase>previewPhase || (phase===1 && disk.tile.matches(':hover'))) {
          previewDisk=disk;
          previewPhase=phase;
        }
      }
      if (previewDisk) drawInstrument(previewDisk,previewPhase,emptySlots);
      if (properties) {
        const {box,bar,footer,divider} = properties;
        drawWindow(box,bar,true,false);
        labelsCtx.globalAlpha = .26;
        labelsCtx.fillRect(box.left,footer.top-.5,box.width,1);
        if (divider) {
          labelsCtx.globalAlpha = .19;
          labelsCtx.fillRect(divider.left,divider.top,divider.width,divider.height);
        }
        for (const {action,...box} of actions) {
          const lit = highlighted(action);
          const primary = action.matches('.file-download');
          if (lit) {
            labelsCtx.fillStyle = '#f00';
            labelsCtx.globalAlpha = .09;
            labelsCtx.fillRect(box.left,box.top,box.width,box.height);
          }
          outline(box,lit ? .88 : primary ? .49 : .24);
          if (primary || lit) drawCorners(box,8,1.5,lit ? 1 : .73);
        }
      }
      for (const {icon,tile,x,y,width,height} of files) {
        labelsCtx.globalAlpha = tile && highlighted(tile) ? 1 : .92;
        labelsCtx.drawImage(icon,x-width/2,y-height/2,width,height);
      }
      const focusBox = focusBoxes.get(document.activeElement);
      if (focusBox && document.documentElement.dataset.input==='keyboard') {
        labelsCtx.save();
        labelsCtx.lineWidth = 1.5;
        labelsCtx.setLineDash([3,3]);
        labelsCtx.strokeStyle = '#fff';
        const {left,top,width,height} = focusBox;
        outline({left:left+2,top:top+2,width:width-4,height:height-4},1);
        labelsCtx.restore();
      }
      if (example) {
        labelsCtx.globalAlpha = .18;
        labelsCtx.fillStyle = '#f00';
        labelsCtx.fillRect(example.left,example.top,example.width,1);
        labelsCtx.fillRect(example.left,example.top+example.height-1,example.width,1);
      }
    }
    for (const {label,lines,fontWeight,fontSize,fontFamily,left,bottom,width:boxWidth} of layout) {
      const active = Boolean(label.closest('[aria-pressed="true"]'))
        || label.getAttribute('aria-current') === 'page';
      labelsCtx.font = fontWeight+' '+fontSize+' '+fontFamily;
      labelsCtx.textBaseline = 'middle';
      const fileText = label.matches('[data-file-text],[data-works-text]');
      const headingInk = label.matches('h2,h3,.resume-entries dt,.file-bar [data-i18n],.tool-disclosure,.dossier-group-toggle,.file-download');
      const auxiliary = label.matches('.prompt,.file-spec,.file-summary dt,figcaption,.dossier-meta,.dossier-image-caption,.dossier-frame-count,.dossier-card-kind,.disk-brief > :last-child,.dossier-lock,.dossier-byline,.dossier-bay-status,.dossier-empty');
      const luminous = active || headingInk || label.matches('.file-name,.wordmark,.dossier-card-name');
      const caption=label.matches('.file-name,.dossier-card-name');
      labelsCtx.fillStyle = luminous ? titlePhosphor : fileText ? textPhosphor : '#ff4242';
      labelsCtx.globalAlpha = auxiliary ? .61 : luminous ? .93 : .80;
      const highlighted = label.matches(':focus-visible,a:hover,button:hover') ||
        label.closest(diskSelector)?.matches(':hover,:focus-visible');
      if (highlighted) {
        // The selected filename is printed on glass, not on the shielded insert.
        // Use a small underscore instead of blooming the strokes into each other.
        if (caption && lines.length) {
          labelsCtx.fillStyle='#ff6060';
          labelsCtx.globalAlpha=.65;
          labelsCtx.fillRect(left+boxWidth*.30,bottom+1,boxWidth*.40,1);
        }
        labelsCtx.globalAlpha = caption ? .88 : 1;
        labelsCtx.fillStyle = caption ? '#ff6565' : fileText ? textPhosphor : '#fff';
        labelsCtx.shadowColor = '#fff';
        labelsCtx.shadowBlur = fileText ? 0 : 1.1*scaleX;
      }

      for (const [index,line] of lines.entries()) {
        if (label.classList.contains('dossier-card-name') && parseFloat(fontSize)>=18) {
          drawCardTitle(line,labelsCtx.font,parseFloat(fontSize),scaleX);
          continue;
        }
        if (index===lines.length-1 && active && label.matches('.list button')) {
          labelsCtx.fillText('>',line.left-labelsCtx.measureText('> ').width,line.middle);
        }
        if (line.glyphs) {
          for (const {segment,left} of line.glyphs) labelsCtx.fillText(segment,left,line.middle);
        } else {
          labelsCtx.fillText(line.text,line.left,line.middle);
        }
      }
      if (lines.length && (active || highlighted) && label.matches('nav button, .list button, .file-source')) {
        labelsCtx.fillRect(left,bottom-2,boxWidth,highlighted ? 1.5 : 1);
      }
      labelsCtx.shadowBlur = 0;
    }
    if (root.crtLive && soundIcon.width) {
      window.drawCrtSoundIcon(labelsCtx,soundButton,soundIcon.x,soundIcon.y,soundIcon.width);
    }
    if (root.crtLive) for (const {img,box:{x,y,width:w,height:h}} of contactIcons) {
      if (!w || !img.complete || !img.naturalWidth) continue;
      const control = img.parentElement;
      const lit = control.matches(':hover,:focus-visible');
      if (control.matches('.about-contact') && lit) {
        const padX = 11, padY = 9;
        const b = {left:x-w/2-padX,top:y-h/2-padY,width:w+padX*2,height:h+padY*2};
        labelsCtx.fillStyle = '#fff';
        labelsCtx.globalAlpha = .78;
        for (const dx of [1,-1]) {
          for (const dy of [1,-1]) {
            const cx = dx>0 ? b.left : b.left+b.width;
            const cy = dy>0 ? b.top : b.top+b.height;
            labelsCtx.fillRect(cx,cy,dx*6,dy*1.5);
            labelsCtx.fillRect(cx,cy,dx*1.5,dy*6);
          }
        }
      }
      labelsCtx.globalAlpha = lit ? .99 : .84;
      labelsCtx.drawImage(control.matches('.archive-portals a') ? window.crtIconMask(img) : img,x-w/2,y-h/2,w,h);
      control.classList.add('crt-icon-ready');
    }
  }

  function drawPhosphorDots(target,pixels,width,height,pitch,x,y) {
    for (let row=0;row<height;row+=pitch) {
      for (let col=0;col<width;col+=pitch) {
        const alpha = pixels[(Math.floor(row)*width+Math.floor(col))*4+3]/255;
        if (alpha<.25) continue;
        const strength = alpha*(.63+.27*grain(col,row));
        target.fillStyle = 'rgba(255,255,255,'+strength+')';
        target.fillRect(x+col,y+row,pitch*.85,pitch*.78);
      }
    }
  }

  const titleStamps = new Map();
  function drawCardTitle(line,font,size,scale) {
    // Rasterize the same phosphor cells as the archive heading, cached per title and size.
    const id = [line.text,font,scale].join('|');
    let cells = titleStamps.get(id);
    if (!cells) {
      const mask = document.createElement('canvas');
      const pen = mask.getContext('2d',{willReadFrequently:true});
      mask.width = Math.ceil((labelsCtx.measureText(line.text).width+5)*scale);
      mask.height = Math.ceil(size*1.55*scale);
      pen.scale(scale,scale);
      pen.font = font; pen.fillStyle = '#fff'; pen.textBaseline = 'middle';
      pen.fillText(line.text,1,mask.height/(2*scale));
      cells = document.createElement('canvas');
      cells.width = mask.width; cells.height = mask.height;
      const pitch = Math.max(1.38, Math.min(2.05, size / 11.5)) * scale;
      drawPhosphorDots(cells.getContext('2d'),pen.getImageData(0,0,mask.width,mask.height).data,mask.width,mask.height,pitch,0,0);
      titleStamps.set(id,cells);
    }
    labelsCtx.drawImage(cells,line.left-1,line.middle-cells.height/(2*scale),cells.width/scale,cells.height/scale);
  }

  // The dossier's native HTML text uses the same phosphor cell as the CRT canvas.
  const dossierCell = document.createElement('canvas');
  dossierCell.width = dossierCell.height = 41;
  drawPhosphorDots(dossierCell.getContext('2d'),new Uint8ClampedArray(41*41*4).fill(255),41,41,2.05,0,0);
  root.style.setProperty('--dossier-phosphor-mask','url('+dossierCell.toDataURL()+')');

  function filmPerforations(count,pitch,width,height,top) {
    const path = new Path2D();
    const left = (68-(count-1)*pitch-width)/2;
    const bottom = 68-top-height;
    for (let i=0;i<count;i++) {
      const x = left+i*pitch;
      path.rect(x,top,width,height);
      path.rect(x,bottom,width,height);
    }
    return path;
  }
  const iconPerforations = filmPerforations(6,8,4,4,16);
  const artworkPerforations = filmPerforations(10,5.6,3.2,3,17);

  function paintFilmIcon() {
    titleCtx.strokeRect(5,12,58,44);
    titleCtx.strokeRect(10,24,22,20);
    titleCtx.strokeRect(36,24,22,20);
    titleCtx.fill(iconPerforations);
    titleCtx.fillRect(14,28,4,4);
    titleCtx.fillRect(22,36,6,4);
    titleCtx.fillRect(40,36,8,4);
    titleCtx.fillRect(48,32,6,8);
  }

  function paintGwentIcon() {
    for (const [x,y,angle] of [[18,36,-.29],[50,36,.29],[34,32,0]]) {
      titleCtx.save();
      titleCtx.translate(x,y);
      titleCtx.rotate(angle);
      titleCtx.clearRect(-11,-18,22,36);
      titleCtx.strokeRect(-11,-18,22,36);
      titleCtx.strokeRect(-7,-9,14,17);
      titleCtx.fillRect(-7,-14,4,2);
      titleCtx.fillRect(2,12,5,2);
      titleCtx.restore();
    }
    // Sword on the face of the foremost card.
    titleCtx.beginPath();
    titleCtx.moveTo(29,37);
    titleCtx.lineTo(38,28);
    titleCtx.moveTo(29,32);
    titleCtx.lineTo(34,37);
    titleCtx.stroke();
  }

  function paintFilmArtwork() {
    const film = titleCtx;
    const base = film.createLinearGradient(4,14,64,54);
    base.addColorStop(0,'rgba(255,255,255,.64)');
    base.addColorStop(1,'rgba(255,255,255,.22)');
    film.fillStyle = 'rgba(255,255,255,.64)';
    film.fillRect(4,14,60,8);
    film.fillRect(4,46,60,8);
    film.fillStyle = base;
    film.fillRect(4,22,60,24);
    film.lineWidth = 1;
    film.strokeStyle = 'rgba(255,255,255,.88)';
    film.strokeRect(4,14,60,40);
    for (const [x,reversed] of [[8,false],[36,true]]) {
      film.clearRect(x,23,24,21);
      film.save();
      film.beginPath();
      film.rect(x,23,24,21);
      film.clip();
      const exposure = film.createLinearGradient(x,23,x,44);
      exposure.addColorStop(0,reversed ? 'rgba(255,255,255,.15)' : 'rgba(255,255,255,.56)');
      exposure.addColorStop(1,reversed ? 'rgba(255,255,255,.36)' : 'rgba(255,255,255,.21)');
      film.fillStyle = exposure;
      film.fillRect(x,23,24,21);
      film.fillStyle = reversed ? 'rgba(255,255,255,.72)' : 'rgba(255,255,255,.80)';
      film.beginPath();
      film.moveTo(x,39);
      film.lineTo(x+7,29);
      film.lineTo(x+13,37);
      film.lineTo(x+18,32);
      film.lineTo(x+24,39);
      film.lineTo(x+24,44);
      film.lineTo(x,44);
      film.closePath();
      if (!reversed) film.globalCompositeOperation = 'destination-out';
      film.fill();
      film.beginPath();
      film.arc(x+18,27.5,2.2,0,Math.PI*2);
      film.globalCompositeOperation = reversed ? 'destination-out' : 'source-over';
      film.fillStyle = reversed ? '#fff' : 'rgba(255,255,255,.72)';
      film.fill();
      film.restore();
      film.strokeStyle = 'rgba(255,255,255,.72)';
      film.strokeRect(x,23,24,21);
    }
  }

  function paintGwentArtwork() {
    const card = titleCtx;
    for (const [x,y,angle,front] of [[18.5,35,-.30,false],[49.5,35,.30,false],[34,32,0,true]]) {
      card.save();
      card.translate(x,y);
      card.rotate(angle);
      card.clearRect(-12,-19,24,38);
      const paper = card.createLinearGradient(-12,-18,12,19);
      paper.addColorStop(0,front ? 'rgba(255,255,255,.46)' : 'rgba(255,255,255,.27)');
      paper.addColorStop(1,'rgba(255,255,255,.13)');
      card.fillStyle = paper;
      card.fillRect(-12,-19,24,38);
      card.lineWidth = 1.35;
      card.strokeStyle = front ? '#fff' : 'rgba(255,255,255,.70)';
      card.strokeRect(-12,-19,24,38);
      card.lineWidth = .85;
      card.strokeRect(-8,-10,16,22);
      card.fillStyle = 'rgba(255,255,255,.64)';
      card.fillRect(-8,-15,4.5,1.6);
      card.fillRect(3.5,14,4.5,1.6);
      if (front) {
        card.fillStyle = 'rgba(255,255,255,.29)';
        card.beginPath();
        card.moveTo(0,-8);
        card.lineTo(5.8,-5);
        card.lineTo(5,3.5);
        card.lineTo(0,9);
        card.lineTo(-5,3.5);
        card.lineTo(-5.8,-5);
        card.closePath();
        card.fill();
        card.lineWidth = 1.65;
        card.beginPath();
        card.moveTo(-3.8,5.5);
        card.lineTo(4,-4.8);
        card.moveTo(-3.9,1.4);
        card.lineTo(.1,4.7);
        card.stroke();
      } else {
        const side = Math.sign(angle)*4;
        card.strokeStyle = 'rgba(255,255,255,.58)';
        card.beginPath();
        card.moveTo(side,-5);
        card.lineTo(side+3,-.5);
        card.lineTo(side,4);
        card.lineTo(side-3,-.5);
        card.closePath();
        card.stroke();
      }
      card.restore();
    }
  }

  function drawArtworkCharacters(target,pixels,size,width,cellWidth=6.3) {
    const characters = ['','.',':','=','+','x+','2x','25','57','7#'];
    const pitch = size/Math.max(32,Math.round(width/cellWidth));
    const rowPitch = pitch*1.16;
    target.textAlign = 'center';
    target.textBaseline = 'middle';
    target.font = '700 '+pitch*1.38+'px Consolas, monospace';
    for (let y=rowPitch*.5;y<size;y+=rowPitch) {
      for (let x=pitch*.5;x<size;x+=pitch) {
        const center = (Math.floor(y)*size+Math.floor(x))*4+3;
        const offset = Math.max(1,Math.floor(pitch*.25));
        const light = (pixels[center]*2+pixels[center-offset*4]+pixels[center+offset*4])/1020;
        if (light<.07) continue;
        const variation = grain(x/pitch,y/rowPitch);
        const index = Math.round(limit(light+(variation-.5)*.16)*(characters.length-1));
        if (!index) continue;
        const choices = characters[index];
        target.globalAlpha = Math.min(1,.20+light*1.08);
        target.fillText(choices[Math.floor(variation*choices.length)],x,y);
      }
    }
    target.globalAlpha = 1;
  }

  function paintDownloaderIcon(artwork) {
    titleCtx.strokeRect(5,10,58,47);
    titleCtx.beginPath();
    titleCtx.moveTo(5,20);
    titleCtx.lineTo(63,20);
    titleCtx.moveTo(34,25);
    titleCtx.lineTo(34,43);
    titleCtx.moveTo(25,35);
    titleCtx.lineTo(34,44);
    titleCtx.lineTo(43,35);
    titleCtx.moveTo(20,44);
    titleCtx.lineTo(20,50);
    titleCtx.lineTo(48,50);
    titleCtx.lineTo(48,44);
    titleCtx.stroke();
    for (const x of [10,15,20]) titleCtx.fillRect(x,14,2,2);
    if (artwork) {
      titleCtx.lineWidth = .7;
      titleCtx.strokeRect(25,13,32,4);
      titleCtx.strokeRect(8,23,52,31);
      titleCtx.globalAlpha = .36;
      for (let y=27;y<48;y+=3) {
        titleCtx.fillRect(12,y,5,0.8);
        titleCtx.fillRect(51,y,5,0.8);
      }
      titleCtx.globalAlpha = 1;
    }
  }

  function paintShellExIcon(artwork) {
    const pen = titleCtx;
    const shell = new Path2D();
    shell.roundRect(18.5,5,31,58,15.5);
    const rightButton = new Path2D('M36.3 7.4 A13.4 13.4 0 0 1 47.4 20.5 V29.6 Q42.4 31.3 36.3 31.7 Z');
    pen.save();
    pen.lineCap = 'round';
    pen.lineJoin = 'round';
    if (artwork) {
      const palm = pen.createRadialGradient(34,42,1,34,42,25);
      palm.addColorStop(0,'rgba(255,255,255,.08)');
      palm.addColorStop(.74,'rgba(255,255,255,.18)');
      palm.addColorStop(1,'rgba(255,255,255,.34)');
      pen.fillStyle = palm;
      pen.fill(shell);
    }
    const keyLight = pen.createLinearGradient(36,31,49,10);
    keyLight.addColorStop(0,'rgba(255,255,255,.30)');
    keyLight.addColorStop(1,'rgba(255,255,255,.72)');
    pen.fillStyle = keyLight;
    pen.fill(rightButton);
    pen.lineWidth = artwork ? 1.05 : 2;
    pen.stroke(shell);
    pen.stroke(new Path2D('M18.5 31.1 Q34 36.1 49.5 31.1 M34 5.6 V11 M34 26 V33.6'));

    const wheel = new Path2D();
    wheel.roundRect(31.25,12,5.5,12.6,2.75);
    pen.save();
    pen.clip(wheel);
    pen.clearRect(31,11.5,6,14);
    pen.restore();
    pen.stroke(wheel);
    if (artwork) {
      pen.lineWidth = .72;
      for (const y of [15.6,18.3,21]) {
        pen.stroke(new Path2D('M32.6 '+y+' h2.8'));
      }
      pen.strokeStyle = 'rgba(255,255,255,.50)';
      pen.stroke(new Path2D('M20.6 36.8 V47.5 Q20.6 51.3 22.2 54 M47.4 36.8 V47.5 Q47.4 51.3 45.8 54 M24.1 56.5 A13.4 13.4 0 0 0 43.9 56.5'));
    }
    pen.restore();
  }

  function paintFileIcon(icon,width,density) {
    const size = Math.max(1,Math.ceil(width*density));
    if (icon.width===size && paintedIcons.has(icon)) return;
    icon.width = icon.height = size;
    titleLayer.width = titleLayer.height = size;
    const unit = size/68;
    titleCtx.setTransform(unit,0,0,unit,0,0);
    titleCtx.strokeStyle = '#fff';
    titleCtx.fillStyle = '#fff';
    titleCtx.lineWidth = 2;
    const gwent = icon.dataset.icon==='gwent';
    const artwork = icon.classList.contains('file-art');
    if (icon.dataset.icon==='shellex') paintShellExIcon(artwork);
    else if (icon.dataset.icon==='downloader') paintDownloaderIcon(artwork);
    else if (artwork) {
      if (gwent) paintGwentArtwork();
      else paintFilmArtwork();
    } else if (gwent) paintGwentIcon();
    else paintFilmIcon();
    const {data} = titleCtx.getImageData(0,0,size,size);
    const target = icon.getContext('2d');
    if (artwork) {
      target.fillStyle = '#fff';
      if (icon.dataset.icon==='shellex') {
        // A faint continuous signal under the finer glyphs keeps the wheel and seams legible.
        target.globalAlpha = .18;
        target.drawImage(titleLayer,0,0);
        target.globalAlpha = 1;
        drawArtworkCharacters(target,data,size,width,3.8);
      } else {
        drawArtworkCharacters(target,data,size,width);
      }
      if (icon.dataset.icon==='film') {
        // Punch through the final glyphs so cell size cannot shift or bridge a hole.
        target.save();
        target.scale(unit,unit);
        target.globalCompositeOperation = 'destination-out';
        target.fill(artworkPerforations);
        target.restore();
      }
    } else {
      drawPhosphorDots(target,data,size,size,2*density,0,0);
    }
    paintedIcons.add(icon);
  }

  const diagramIcons = new Map();
  function drawInstrument({tile},phase,slots) {
    const blank=slots.filter(slot=>slot.grid===tile.parentElement);
    // Use the same right-hand slot in MOD and Programs, even in a four-column window.
    const columns=blank.length+tile.parentElement.childElementCount;
    const slotsWide=Math.min(3,columns-widestShelf);
    if (slotsWide<1) return;
    const type=tile.querySelector('[data-icon]').dataset.icon;
    let icon=diagramIcons.get(type);
    if (!icon) {
      icon=document.createElement('canvas');
      icon.className='file-art';
      icon.dataset.icon=type;
      paintFileIcon(icon,174,2);
      diagramIcons.set(type,icon);
    }
    const detail=fileDetails.get(tile.hash.split('/').pop());
    const version=detail?.querySelector('[data-i18n="fileVersion"] + dd')?.textContent.trim().split(/[\s（(]/)[0];
    const last=blank.at(-1);
    const w=Math.min(last.w*slotsWide-20,460);
    window.zoeaDiskette.diagram(labelsCtx,icon,phase,last.cx+last.w*.5-10-w,last.cy,w,last.h,version);
  }

  function drawHeading(width,height,scale) {
    const box = labelLayout.heading;
    const origin = sheet ? -sheet.top : offsetY;
    if (box.top+box.height+origin < -bleed) return;
    const x = box.left*width/display.clientWidth;
    const y = (box.top+origin+bleed)*height/(sheet?.height ?? display.clientHeight+2*bleed);
    if (headingStamp) {
      sourceCtx.drawImage(headingStamp,Math.round(x),Math.round(y));
      return;
    }
    const style = getComputedStyle(heading);
    titleLayer.width = Math.ceil(box.width*scale)+4;
    titleLayer.height = Math.ceil(box.height*scale)+4;
    titleCtx.font = style.fontWeight+' '+parseFloat(style.fontSize)*scale+'px '+style.fontFamily;
    titleCtx.textBaseline = 'middle';
    titleCtx.fillStyle = '#fff';
    for (const line of box.lines) {
      titleCtx.fillText(line.text,(line.left-box.left)*scale,(line.middle-box.top)*scale);
    }
    const text = titleCtx.getImageData(0,0,titleLayer.width,titleLayer.height).data;
    const pitch = Math.max(1.5,Math.min(2.05,parseFloat(style.fontSize)/22)*scale);
    headingStamp=document.createElement('canvas');
    headingStamp.width=titleLayer.width;
    headingStamp.height=titleLayer.height;
    drawPhosphorDots(headingStamp.getContext('2d'),text,titleLayer.width,titleLayer.height,pitch,0,0);
    sourceCtx.drawImage(headingStamp,Math.round(x),Math.round(y));
  }

  const intro = find('.intro');
  let lastLayoutSize;
  const layoutSize = () => [display.clientWidth,display.clientHeight,intro.offsetWidth,intro.offsetHeight].join('/');
  function render() {
    if (!display.clientWidth || !display.clientHeight) return;
    lastLayoutSize = layoutSize();
    controls = [...root.querySelectorAll(controlSelector)].filter(control=>!control.closest('dialog'));
    for (const control of controls) control.style.transform = '';
    if (!root.crtLive) for (const face of root.querySelectorAll('.disk-face')) face.style.transform='';
    sheet=headingStamp=null;
    titleStamps.clear();
    labelLayout = measureLabels();
    paintViewport();
  }

  function viewportBounds(box) {
    if (!box) return null;
    const w = display.clientWidth, h = display.clientHeight;
    return [box.left/w,(box.top+offsetY)/h,(box.left+box.width)/w,(box.top+offsetY+box.height)/h];
  }

  function paintViewport() {
    const w = display.clientWidth, h = display.clientHeight;
    if (w<2 || h<2 || !labelLayout) return;
    const screen = display.getBoundingClientRect();
    offsetY = root.getBoundingClientRect().top-screen.top;
    // Curvature and tilt can bring content outside the flat viewport onto the visible glass.
    bleed = Math.ceil(.1*h+.04*w);
    updateHitAreas(w,h);
    if (root.crtLive) {
      const scroll=-offsetY;
      const outside=!sheet || sheet.w!==w || sheet.h!==h ||
        scroll<sheet.top-1 || scroll>sheet.top+sheet.extra+1;
      if (outside) {
        // Keep a bounded band around the viewport, including curved overscan.
        // Short details fit once. Long documents move the band in chunks.
        const range=Math.max(0,root.offsetHeight-h);
        const extra=Math.min(range,Math.ceil(h*.95));
        const top=Math.max(0,Math.min(range-extra,Math.round(scroll-extra/2)));
        const captureHeight=h+extra+2*bleed;
        const scale=Math.min(Math.max(1,devicePixelRatio || 1),2.5,Math.sqrt(8700000/(w*captureHeight)),8192/captureHeight);
        const width=Math.round(w*scale),height=Math.round(captureHeight*scale);
        sheet={top,extra,height:captureHeight,w,h};
        refreshLabels=()=>drawLabels(width,height);
        refreshLabels();
        root.crtLive.setScene(()=>drawSignal(width,height,scale,true),false);
        for (const animation of coverAnimations.values()) animation.update();
      }
      root.crtLive.setSignalY(h/sheet.height,(bleed+scroll-sheet.top)/sheet.height);
      root.crtLive.setArtworkBounds([0,0,0,0]);
      root.crtLive.setPanel(viewportBounds(labelLayout.panel));
      root.crtLive.present(performance.now());
      root.classList.add('crt-ready');
    } else {
      drawFallbackDisks();
      renderFallback(w,h);
    }
  }

  function renderFallback(w,h) {
    const bend = geometry.bend;
    const scale = Math.min(Math.max(devicePixelRatio || 1,1.25),1.6,1400/w,1050/h);
    const width = Math.round(w*scale), height = Math.round(h*scale);
    if (canvas.width!==width || canvas.height!==height) {
      canvas.width = width;
      canvas.height = height;
    }
    const first = -offsetY-bleed, last = h-offsetY+bleed;
    const title = labelLayout.heading;
    if ((title.top>last || title.top+title.height<first) && !labelLayout.layout.some(
      label=>label.bottom>=first && label.lines[0]?.middle-parseFloat(label.fontSize)<=last
    )) {
      ctx.clearRect(0,0,width,height);
      return;
    }
    const padding = Math.round(bleed*scale), captureHeight = height+2*padding;
    drawLabels(width,captureHeight);
    const [source,diffuse,halo] = drawSignal(width,captureHeight,scale)
      .map(layer=>layer.getContext('2d').getImageData(0,0,width,captureHeight).data);
    const pixels = ctx.createImageData(width,height);
    const pitch = Math.max(2.25,geometry.raster*scale);
    for (let y=0;y<height;y++) {
      const dy = 2*(y+.5)/height-1;
      for (let x=0;x<width;x++) {
        const dx = 2*(x+.5)/width-1;
        const radius = dx*dx+dy*dy;
        const u = (geometry.blend(dx,dx*(1+.044*dy*dy+.022*dx*dx)*.96,bend)+1)*width/2-.5;
        const v = (geometry.blend(dy,dy*(1+.061*dx*dx+.018*dy*dy)*.96,bend)+1)*height/2-.5;
        const sx = Math.max(0,Math.min(width-1.001,u));
        const sy = Math.max(0,Math.min(captureHeight-1.001,v+padding));
        const col = Math.floor(sx), row = Math.floor(sy);
        const fx = sx-col, fy = sy-row, stride = width*4;
        const p = (row*width+col)*4+3;
        const top = source[p]*(1-fx)+source[p+4]*fx;
        const bottom = source[p+stride]*(1-fx)+source[p+stride+4]*fx;
        const sharp = (top*(1-fy)+bottom*fy)/255;
        const bloom = diffuse[p]/255;
        if (!sharp && !bloom && !halo[p]) continue;
        const edge = .045+.16*limit((radius-.25)/1.4);
        const emission = sharp*(1-edge)+bloom*edge;
        const phase = v/pitch-Math.round(v/pitch);
        const beam = .42+.58*soft(phase/(.20+.20*Math.sqrt(emission)));
        const vignette = Math.max(.56,1-.075*radius-.068*radius*radius);
        const signalLight = emission*beam + bloom*.44 + halo[p]/255*.29;
        const value = limit(signalLight*vignette);
        const color = tone[Math.round(value*1023)];
        const alpha = Math.min(255,color[0]-6);
        const normalize = 255/Math.max(1,alpha);
        const i = 4*(y*width+x);
        pixels.data[i] = (color[0]-6)*normalize;
        pixels.data[i+1] = (color[1]-4)*normalize;
        pixels.data[i+2] = (color[2]-3)*normalize;
        pixels.data[i+3] = alpha;
      }
    }
    ctx.putImageData(pixels,0,0);
    root.classList.add('crt-ready');
  }

  function updateContent() {
    const about = current==='about';
    const category = list.children[selected];
    const categoryId = category.dataset.category;
    const works = !about && categoryId==='works';
    if (works) openFile = window.zoeaDossier.showWork(workPath);
    const file = about ? null : openFile;
    const path = categoryId.toUpperCase();
    const {text} = window.zoeaLocale;
    const tile = file && tileFor(works ? workPath : 'projects/tools/'+file.dataset.fileId);
    const label = about ? text('aboutHeading','关于 ZOEA') : tile ? tileLabel(tile) : category.textContent;
    if (tile) file.querySelector('.file-stamp').textContent = tile.dataset.diskId;
    if (file && !works) {
      const version = file.querySelector('[data-i18n="fileVersion"] + dd')?.textContent.trim();
      file.querySelector('.file-spec').textContent = version ? 'SPEC // '+version.split(/[\s（(]/)[0] : 'SPEC';
    }
    heading.textContent = label;
    find('#zoea-directory').textContent = about ? 'C:\\ZOEA\\ABOUT>' :
      'C:\\ZOEA\\PROJECTS\\'+path+(file ? '\\'+(file.dataset.fileId ?? 'film-scan-helper').toUpperCase() : '')+'>';
    root.dataset.view = current;
    root.toggleAttribute('data-file-open',Boolean(file));
    aboutContent.hidden = !about;
    list.hidden = about;
    worksDirectory.hidden = !works || Boolean(file);
    const privateOpen = !worksDirectory.hidden && privateExpanded;
    worksLock.hidden = !privateOpen || worksUnlocked;
    worksReady.hidden = !privateOpen || !worksUnlocked;
    if (worksLock.hidden) {
      window.zoeaEntry?.hide();
      worksPassword.value = '';
      worksError = null;
    }
    updateWorksStatus();
    toolDirectory.hidden = about || Boolean(file) || categoryId!=='tools';
    gamesDirectory.hidden = about || Boolean(file) || categoryId!=='games';
    for (const button of disclosures) {
      if (button===privateToggle) {
        privateBody.hidden = worksReady.hidden;
        if (worksUnlocked) {
          button.removeAttribute('aria-haspopup');
          button.setAttribute('aria-controls','private-archive');
          button.setAttribute('aria-expanded',String(privateExpanded));
          button.textContent = (privateExpanded ? '▾ ' : '▸ ')+text('privateArchive','个人档案');
        } else {
          button.removeAttribute('aria-expanded');
          button.setAttribute('aria-haspopup','dialog');
          button.setAttribute('aria-controls','dossier-entry');
          button.textContent = text('privateArchiveLocked','[LOCKED] 个人档案');
        }
        continue;
      }
      const expanded = button.getAttribute('aria-expanded')==='true';
      const groupName = button.dataset.group==='mod' ? 'MOD' : text('programs','程序');
      button.textContent = (expanded ? '▾ ' : '▸ ')+groupName;
      document.getElementById(button.getAttribute('aria-controls')).hidden = !expanded;
    }
    for (const detail of fileDetails.values()) detail.hidden = detail!==file;
    canvas.setAttribute('aria-label',label);
    [...list.children].forEach((button,i)=>button.setAttribute('aria-pressed',String(!about && i===selected)));
    root.querySelectorAll('[data-page]').forEach(button=>{
      if (button.dataset.page===current) button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    });
    render();
  }

  function updateWorksStatus() {
    const {text} = window.zoeaLocale;
    errorWindow.hidden = !worksError;
    worksStatus.textContent = worksError ? text(...worksError) : '';
    worksPassword.setAttribute('aria-invalid',String(Boolean(worksError)));
  }

  function showAccessError(key,description) {
    worksError = [key,description];
    updateWorksStatus();
    retryButton.focus();
    document.dispatchEvent(new CustomEvent('zoea-access-result',{detail:{ok:false}}));
  }
  function retryAccess() {
    worksError = null;
    updateWorksStatus();
    worksPassword.focus();
    worksPassword.select();
  }
  retryButton.addEventListener('click',retryAccess);
  worksLock.addEventListener('keydown',event=>{
    if (event.key==='Escape' && worksError && !event.isComposing) {
      event.preventDefault();
      retryAccess();
    }
  });
  worksPassword.addEventListener('input',()=>{
    if (!worksError) return;
    worksError = null;
    updateWorksStatus();
  });
  worksLock.addEventListener('submit',async event=>{
    event.preventDefault();
    if (checkingPassword || worksLock.hidden) return;
    if (!worksPassword.value) {
      showAccessError('worksMissing','请输入访问密码。');
      return;
    }
    checkingPassword = true;
    try {
      if (!window.crypto?.subtle) {
        showAccessError('worksPasswordUnavailable','请通过 HTTPS 打开网站后再试。');
        return;
      }
      await window.zoeaDossier.unlock(worksPassword.value);
      if (worksLock.hidden) { window.zoeaDossier.lock(); return; }
      worksUnlocked = true;
      updateContent();
      find(openFile ? '#zoea-heading' : '.dossier-resume-launch').focus({preventScroll:true});
      document.dispatchEvent(new CustomEvent('zoea-access-result',{detail:{ok:true}}));
      refreshPanel();
    } catch (error) {
      if (worksLock.hidden) return;
      if (error.name==='OperationError') showAccessError('worksIncorrect','密码不正确，请重试。');
      else showAccessError('worksArchiveUnavailable','档案暂时未能载入，请重试。');
    } finally {
      checkingPassword = false;
    }
  });

  let panelAnimation;
  function refreshPanel() {
    if (root.crtLive) {
      root.crtLive.refreshPanel();
    } else if (!reduced.matches) {
      panelAnimation?.cancel();
      panelAnimation = panel.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],
        {duration:geometry.panelWriteMs,easing:'cubic-bezier(.22,1,.36,1)'});
    }
  }

  let qqDisplayInitialized = false;
  function initializeQqDisplay() {
    if (qqDisplayInitialized || !qqDialog.open || !qqSource.naturalWidth) return;
    qqDisplayInitialized = true;
    window.createCrt(qqCode,{closeup:true});
    if (!qqCode.crtLive) return;
    const signal = document.createElement('canvas');
    const target = signal.getContext('2d',{willReadFrequently:true});
    qqCode.crtLive.setScene(()=>{
      const cssSize = qqCode.clientWidth;
      const density = Math.min(Math.max(1,devicePixelRatio),2.5);
      const size = Math.round(cssSize*density);
      if (signal.width===size && signal.height===size) return signal;
      signal.width = signal.height = size;
      target.drawImage(qqSource,0,0,size,size);
      const {data} = target.getImageData(0,0,size,size);
      target.clearRect(0,0,size,size);
      // A steady core keeps the modules readable between the moving scanlines.
      target.globalAlpha = .9;
      target.drawImage(qqSource,0,0,size,size);
      target.globalAlpha = 1;
      drawPhosphorDots(target,data,size,size,2.05*density,0,0);
      return signal;
    },false);
    new ResizeObserver(()=>qqCode.crtLive.invalidate()).observe(qqCode);
  }
  qqSource.addEventListener('load',initializeQqDisplay);

  function bindGlassTilt(dialog, surface, tiltScale, isClosing=()=>false) {
    let pointerFrame = 0;
    function setTilt(x,y) {
      const gain = geometry.tilt*tiltScale;
      surface.style.setProperty('--dialog-tilt-x',`${-y*4.2*gain}deg`);
      surface.style.setProperty('--dialog-tilt-y',`${x*5.1*gain}deg`);
      surface.style.setProperty('--preview-light-x',`${50+x*39}%`);
      surface.style.setProperty('--preview-light-y',`${50+y*39}%`);
    }
    function resetTilt() {
      cancelAnimationFrame(pointerFrame);
      setTilt(0,0);
    }
    dialog.addEventListener('pointermove',event=>{
      if (isClosing() || reduced.matches || event.pointerType==='touch') return;
      cancelAnimationFrame(pointerFrame);
      const {clientX,clientY} = event;
      pointerFrame = requestAnimationFrame(()=>{
        // The native dialog stays flat while the single surface inside tilts.
        const box = dialog.getBoundingClientRect();
        setTilt(2*limit((clientX-box.left)/box.width)-1,2*limit((clientY-box.top)/box.height)-1);
      });
    },{passive:true});
    dialog.addEventListener('pointerleave',resetTilt);
    reduced.addEventListener('change',resetTilt);
    geometry.compactTouch.addEventListener('change',resetTilt);
    return {resetTilt,cancelTilt:()=>cancelAnimationFrame(pointerFrame)};
  }

  function bindPreview(dialog, surface, openers, tiltScale, afterOpen) {
    let closing;
    const glass = bindGlassTilt(dialog,surface,tiltScale,()=>Boolean(closing));
    function reset() {
      closing?.cancel();
      closing = null;
      glass.resetTilt();
    }
    function cue(open) {
      root.dispatchEvent(new CustomEvent('crt-dialog-toggle',{bubbles:true,detail:open}));
    }

    function dismiss(event) {
      event.preventDefault();
      if (!dialog.open || closing) return;
      glass.cancelTilt();
      cue(false);
      if (reduced.matches) {
        dialog.close();
        return;
      }
      closing = surface.animate([
        {clipPath:getComputedStyle(surface).clipPath,filter:'brightness(1)',opacity:1},
        {clipPath:'inset(49.3% 0)',filter:'brightness(2.3)',opacity:1,offset:.68},
        {clipPath:'inset(49.9% 46%)',filter:'brightness(2.5)',opacity:0}
      ],{duration:155*geometry.durationScale,easing:'ease-in',fill:'forwards'});
      closing.finished.then(()=>dialog.close(),()=>{});
    }
    function open() {
      if (dialog.open) return;
      reset();
      dialog.showModal();
      surface.scrollTop = 0;
      afterOpen?.();
      cue(true);
    }
    for (const opener of openers) opener.addEventListener('click',open);
    dialog.addEventListener('submit',dismiss);
    dialog.addEventListener('cancel',dismiss);
    dialog.addEventListener('click',event=>{
      if (event.target===dialog) dismiss(event);
    });
    dialog.addEventListener('close',()=>{
      if (!dialog.open) reset();
    });
    return open;
  }
  bindPreview(qqDialog,qqGlass,[qqButton],1,initializeQqDisplay);
  const entryWindow = find('#dossier-entry');
  const entryGlass = entryWindow?.querySelector('.preview-glass');
  if (entryGlass) {
    const entryTilt = bindGlassTilt(entryWindow,entryGlass,.72);
    entryWindow.addEventListener('close',entryTilt.resetTilt);
  }
  const inspector = find('#dossier-zoom');
  window.bindDossierCurve(inspector,.36);
  const inspectorTilt = bindGlassTilt(inspector,inspector.querySelector('.preview-glass'),.24);
  inspector.addEventListener('close',inspectorTilt.resetTilt);
  root.addEventListener('work-layout',()=>{
    if (workPath && !root.hidden && openFile) render();
  });
  const assetPanel = assetViewer.querySelector('.asset-viewport');
  const assetPhoto = new Image();
  const assetTabs = assetViewer.querySelector('.asset-tabs');
  const originalButton = assetViewer.querySelector('.asset-original');
  assetPanel.querySelector('.asset-enlarge').prepend(assetPhoto);
  let assetFigures = [], activeAsset = 0;

  function selectAsset(index) {
    activeAsset = index;
    const source = assetFigures[index].querySelector('img');
    assetViewer.querySelector('.asset-counter').textContent =
      [index+1,assetFigures.length].map(n=>String(n).padStart(2,'0')).join(' / ');
    assetViewer.querySelector('.asset-dimensions').textContent =
      source.getAttribute('width')+' × '+source.getAttribute('height')+' px';
    assetPhoto.alt = source.alt;
    assetPhoto.src = source.currentSrc || source.src;
    assetPanel.setAttribute('aria-labelledby',assetTabs.children[index].id);
    assetPanel.style.setProperty('--photo-ratio',source.getAttribute('width')/source.getAttribute('height'));
    for (const [i,tab] of Array.from(assetTabs.children).entries()) {
      tab.setAttribute('aria-selected',String(i===index));
      tab.tabIndex = i===index ? 0 : -1;
    }
  }

  function updateAssetLabels() {
    const {viewerKey,viewerTitle} = assetFigures[0].closest('.asset-example').dataset;
    assetViewer.querySelector('h2').textContent = window.zoeaLocale.text(viewerKey,viewerTitle);
    assetFigures.forEach((figure,i)=>{
      const number = String(i+1).padStart(2,'0');
      assetTabs.children[i].textContent = '['+number+'] '+figure.querySelector('figcaption').textContent;
    });
    selectAsset(activeAsset);
  }

  originalButton.addEventListener('click',()=>{
    const original = assetViewer.toggleAttribute('data-original');
    originalButton.setAttribute('aria-pressed',String(original));
  });
  assetViewer.addEventListener('keydown',event=>{
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const count = assetFigures.length;
    let next;
    switch (event.key) {
      case 'ArrowLeft': next = (activeAsset+count-1)%count; break;
      case 'ArrowRight': next = (activeAsset+1)%count; break;
      case 'Home': next = 0; break;
      case 'End': next = count-1; break;
      default: return;
    }
    event.preventDefault();
    selectAsset(next);
    assetTabs.children[next].focus({preventScroll:true});
  });
  document.addEventListener('zoea-language-change',()=>{
    if (assetViewer.open) updateAssetLabels();
  });
  // Use the same measured curvature and projected controls as the artwork window.
  window.bindDossierCurve(assetViewer,.34);
  const openAssetViewer = bindPreview(assetViewer,assetViewer.querySelector('.asset-glass'),[],.38);
  for (const opener of root.querySelectorAll('.preview-thumb')) {
    opener.addEventListener('click',()=>{
      assetViewer.querySelector('.media-serial').textContent=opener.closest('.file-properties').querySelector('.file-stamp').textContent;
      assetFigures = [...opener.closest('.asset-example').querySelectorAll('figure')];
      activeAsset = assetFigures.indexOf(opener.closest('figure'));
      assetTabs.replaceChildren(...assetFigures.map((figure,i)=>{
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.id = 'asset-tab-'+(i+1);
        tab.setAttribute('role','tab');
        tab.setAttribute('aria-controls',assetPanel.id);
        tab.addEventListener('click',()=>selectAsset(i));
        return tab;
      }));
      assetViewer.removeAttribute('data-original');
      originalButton.setAttribute('aria-pressed','false');
      updateAssetLabels();
      openAssetViewer();
    });
  }

  root.addEventListener('crt-view',event=>{
    if (assetViewer.open && event.detail!=='projects/tools/'+openFile?.dataset.fileId) assetViewer.close();
    if (event.detail!=='about' && qqDialog.open) {
      qqDialog.close();
    }
    const path = event.detail;
    const [,category,fileId] = path.split('/');
    const previous = current, previousCategory = selected, previousFile = openFile, previousWork = workPath;
    const privateRoute = path==='projects/works/private' || isPrivateDetail(path);
    workPath = category==='works' && isDetail(path) ? path : null;
    if (!workPath && previousWork) window.zoeaDossier.showWork(null);
    if (privateRoute) privateExpanded = true;
    else if (!worksUnlocked) privateExpanded = false;
    if (path==='home') { window.zoeaEntry?.hide(); openFile = null; return; }
    current = path==='about' ? 'about' : 'project';
    if (category) selected = [...list.children].findIndex(button=>button.dataset.category===category);
    openFile = category==='tools' ? fileDetails.get(fileId) ?? null : null;
    if (openFile && category==='tools') {
      const tile = fileTiles.find(link=>link.hash==='#'+event.detail);
      const group = tile?.closest('.file-grid');
      disclosures.find(button=>button.getAttribute('aria-controls')===group?.id)?.setAttribute('aria-expanded','true');
    }
    if (workPath && !previousWork) workScroll = window.scrollY;
    const returning = previousWork && !workPath && category==='works';
    if (!returning && (previousFile!==openFile || previousWork!==workPath)) window.scrollTo(0,0);
    updateContent();
    if (returning) {
      window.scrollTo(0,workScroll);
      paintViewport();
      tileFor(previousWork)?.focus({preventScroll:true});
    }
    if (privateRoute && !worksUnlocked) {
      const prompt = ()=>{
        if (!root.hidden && !worksLock.hidden && !worksUnlocked) window.zoeaEntry?.show();
      };
      if (window.zoeaBoot) document.addEventListener('zoea-ready',prompt,{once:true});
      else prompt();
    }
    const changed = previous!==current || previousCategory!==selected || previousFile!==openFile || previousWork!==workPath;
    if (changed && root.crtEntryTime?.(performance.now()) < 0) refreshPanel();
  });
  for (const button of disclosures) {
    button.addEventListener('click',()=>{
      if (button===privateToggle) privateExpanded = !privateExpanded;
      else button.setAttribute('aria-expanded',String(button.getAttribute('aria-expanded')!=='true'));
      updateContent();
      if (button===privateToggle && !worksLock.hidden) window.zoeaEntry?.show();
    });
  }
  document.addEventListener('zoea-language-change',updateContent);
  root.addEventListener('dossier-lock',()=>{
    sheet=headingStamp=null;
    titleStamps.clear();
    worksUnlocked = false;
    updateContent();
    if (!worksLock.hidden) window.zoeaEntry?.show();
    worksPassword.focus();
  });
  root.addEventListener('dossier-entry-dismiss',()=>{
    privateExpanded = false;
    if (isPrivateDetail(workPath)) location.replace('#projects/works');
    updateContent();
    privateToggle.focus({preventScroll:true});
  });
  window.zoeaDossier.restore().then(restored=>{
    if (!restored || worksUnlocked) return;
    worksUnlocked = true;
    updateContent();
  });
  let dossierRenderFrame = 0, revealCard = false;
  root.addEventListener('dossier-layout',event=>{
    revealCard ||= event.detail.reveal;
    if (dossierRenderFrame) return;
    dossierRenderFrame = requestAnimationFrame(()=>{
      dossierRenderFrame = 0;
      const reveal = revealCard;
      revealCard = false;
      if (worksReady.hidden || root.hidden || !worksReady.getClientRects().length) return;
      render();
      if (reveal && root.crtLive && labelLayout?.shelfBox) {
        root.crtLive.refreshPanel(()=>viewportBounds(labelLayout.shelfBox));
      }
    });
  });
  document.addEventListener('zoea-input-change',()=>{
    find('.key-guide').hidden = document.documentElement.dataset.input!=='keyboard';
    if (!root.hidden) render();
  });
  root.querySelectorAll('[data-page]').forEach(button=>{
    button.addEventListener('click',()=>{location.hash=button.dataset.page==='about' ? 'about' : 'projects';});
  });
  [...list.children].forEach(button=>{
    button.addEventListener('click',()=>{
      location.hash='projects/'+button.dataset.category;
    });
  });
  // Keep the power-up visible on touch without delaying native link activation.
  gamesDirectory.addEventListener('click',event=>{
    const control=event.target.closest('.game-cartridge');
    if (!control) return;
    if (!hoverable.matches) {
      clearTimeout(tapTimer);
      tappedCartridge=control;
      tapTimer=setTimeout(()=>{
        tappedCartridge=null;
        if (!gamesDirectory.hidden) animateMedium(control);
      },1350);
    }
    animateMedium(control,true);
  });
  function updateLabelHighlight(event) {
    if (root.hidden || !event.target.closest(controlSelector)) return;
    const disk=event.target.closest(diskSelector);
    if (disk && !(event.relatedTarget instanceof Node && disk.contains(event.relatedTarget)) &&
        !(event.pointerType==='touch' && disk.matches('.game-cartridge'))) {
      animateMedium(disk);
    }
    if (!root.crtLive) return;
    refreshLabels?.();
    root.crtLive.invalidate();
  }
  for (const event of ['focusin','focusout','pointerover','pointerout','crt-sound-change']) {
    root.addEventListener(event,updateLabelHighlight);
  }
  for (const img of contactImages) img.addEventListener('load',updateLabelHighlight);
  for (const img of gamesDirectory.querySelectorAll('.disk-face img')) {
    img.addEventListener('load',()=>{
      if (root.hidden || gamesDirectory.hidden || !labelLayout) return;
      if (!root.crtLive) return drawFallbackDisks();
      refreshLabels?.();
      root.crtLive.invalidate();
    });
  }
  geometry.fullscreen.addEventListener('change',render);
  document.addEventListener('fullscreenchange',render);
  // Opening a directory measures it synchronously. Skip the duplicate observer
  // delivery, but retain later resizes from fonts, media or the viewport.
  const layoutObserver = new ResizeObserver(()=>{
    if (!root.hidden && layoutSize()!==lastLayoutSize) render();
  });
  layoutObserver.observe(display);
  layoutObserver.observe(intro);
  // Document scroll events are coalesced by the browser before paint.
  window.addEventListener('scroll',paintViewport,{passive:true});
  if (!root.crtLive) geometry.compactTouch.addEventListener('change',render);

})();
