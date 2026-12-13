(() => {
  const root = document.getElementById('zoea-archive');
  const directory = root.querySelector('.works-unlocked');
  const resume = directory.querySelector('.dossier-resume-launch');
  const byline = resume.querySelector('.dossier-byline');
  const projectGrid = directory.querySelector('#dossier-student-projects');
  const profile = document.getElementById('dossier-reader');
  const profileContent = profile.querySelector('.dossier-profile-content');
  const viewer = document.getElementById('work-detail');
  const original = viewer.querySelector('.dossier-original');
  const enlarge = viewer.querySelector('.dossier-zoom-toggle');
  const film = viewer.querySelector('.dossier-film');
  const caption = viewer.querySelector('.dossier-image-caption');
  const publicButton = root.querySelector('#public-projects [data-project="dragon-girl"] .dossier-card-open');
  const publicLinks = viewer.querySelector('.file-download-group');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const dragonGirl = {
    id: 'dragon-girl',
    title: {zh:'GPT小龙娘', en:'Dragon Girl'},
    medium: {zh:'ChatGPT 智能伙伴', en:'ChatGPT Companion'},
    meta: {zh:'ZOEA · v1.0.1 · AI 辅助制作', en:'ZOEA · v1.0.1 · Created with AI assistance'},
    description: {
      zh:'白发紫瞳的像素风小龙娘，生着淡紫色龙角、一对小翅膀和微卷的尾巴。桌面版收录 9 种基础动作与 16 个注视方向，网页版保留同一套基础动作。',
      en:'A white-haired pixel-art dragon girl with violet eyes, pale purple horns, little wings, and a curled tail. The desktop sprite sheet includes 9 base animations and 16 gaze directions, while the web version retains the same 9 base animations.'
    },
    sections: [
      [{zh:'安装', en:'Installation'}, {
        zh:'桌面端请在安装指南中点击「在桌面端安装」，随后在客户端内确认导入。ChatGPT Work 网页端可下载 v1 图集，前往「设置 → 个性化 → 宠物」上传。使用前需确保账号或工作区已开启宠物功能。',
        en:'For desktop, open the installation guide, select the desktop install option, and confirm in the app. For ChatGPT Work on the web, download the v1 sprite sheet and upload it under Settings → Personalization → Pets. Requires the Pets feature to be enabled on your account or workspace.'
      }],
      [{zh:'使用许可', en:'License'}, {
        zh:'可免费下载并用于个人非商业用途，欢迎分享原发布页链接。如需转载素材、重新打包分发、发布衍生改作或用于商业用途，请先联系作者获取授权。',
        en:'Free to download for personal, non-commercial use. Sharing the original release page link is welcome. Please contact the author for permission before reposting assets, redistributing the package, publishing derivative works, or using it commercially.'
      }]
    ],
    cover: {
      width:16, height:10, caption:{zh:'默认形态 · 待机', en:'Default form · Idle'},
      source:()=>publicButton.querySelector(reducedMotion.matches ? '.dragon-girl-still' : 'img[data-strip]').src
    },
    film:{kind:'actions',duration:'00:09',source:()=>film.dataset.src}
  };
  const player = viewer.querySelector('.dossier-player');
  const download = profile.querySelector('.dossier-download');
  const base = new URL('./assets/dossier/', document.baseURI);
  const sessionName = 'zoea.private.dossier.v1';
  const resources = new Map();
  const zh = () => !document.documentElement.lang.startsWith('en');
  const copy = (chinese, english) => zh() ? chinese : english;
  const read = value => zh() ? value.zh : value.en;
  let key, dossier, viewerWork, profileWindow;
  let viewerPosition = 0;
  let gridRevision = 0, viewerRevision = 0, filmRevision = 0;

  function el(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value) node.textContent = value;
    return node;
  }

  async function fetchBytes(file) {
    const url = new URL(file, base);
    url.searchParams.set('v','university-index');
    const response = await fetch(url, {cache:'no-cache'});
    if (response.status !== 200) throw new Error('Archive unavailable');
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length < (file==='catalog.bin' ? 44 : 28)) throw new Error('Incomplete archive');
    return bytes;
  }

  function decrypt(cipherKey, bytes) {
    return crypto.subtle.decrypt({name:'AES-GCM', iv:bytes.subarray(0, 12)}, cipherKey, bytes.subarray(12));
  }

  async function activate(raw, index) {
    const candidate = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
    const decoded = JSON.parse(new TextDecoder().decode(await decrypt(candidate, index.subarray(16))));
    key = candidate;
    dossier = decoded;
    for (const toggle of directory.querySelectorAll('.dossier-group-toggle')) {
      setGroup(toggle,true);
    }
    buildIndex();
  }

  async function unlock(password) {
    const index = await fetchBytes('catalog.bin');
    const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    const raw = new Uint8Array(await crypto.subtle.deriveBits(
      {name:'PBKDF2', hash:'SHA-256', iterations:600000, salt:index.subarray(0, 16)}, material, 256));
    await activate(raw, index);
    try { sessionStorage.setItem(sessionName, btoa(String.fromCharCode(...raw))); } catch {}
    raw.fill(0);
  }

  async function restore() {
    try {
      const cached = sessionStorage.getItem(sessionName);
      if (!cached) return false;
      const raw = Uint8Array.from(atob(cached), char => char.charCodeAt(0));
      await activate(raw, await fetchBytes('catalog.bin'));
      raw.fill(0);
      return true;
    } catch {
      try { sessionStorage.removeItem(sessionName); } catch {}
      return false;
    }
  }

  function resourceURL(item) {
    if (!key || !/^[a-f0-9]{32}\.bin$/.test(item.object)) return Promise.reject(new Error('Locked'));
    if (resources.has(item.object)) return resources.get(item.object);
    const activeKey = key;
    const promise = (async () => {
      const data = await decrypt(activeKey, await fetchBytes(item.object));
      if (key !== activeKey) throw new Error('Locked');
      return URL.createObjectURL(new Blob([data], {type:item.type}));
    })();
    resources.set(item.object, promise);
    promise.catch(() => { if (resources.get(item.object) === promise) resources.delete(item.object); });
    return promise;
  }

  function frames(work) {
    const entries = [work.cover,work.hero,...(work.gallery || []),work.awardImage].filter(Boolean);
    return [...new Map(entries.map(image=>[image.object,image])).values()];
  }

  function filmFor(work,position) {
    return work && (frames(work)[position]?.film || work.film);
  }

  function notifyLayout(reveal=false) {
    root.dispatchEvent(new CustomEvent('dossier-layout',{detail:{reveal}}));
  }

  function setGroup(toggle,open) {
    toggle.setAttribute('aria-expanded',String(open));
    toggle.querySelector('.dossier-marker').textContent = open ? '▾' : '▸';
    document.getElementById(toggle.getAttribute('aria-controls')).hidden = !open;
  }

  for (const toggle of directory.querySelectorAll('.dossier-group-toggle')) {
    toggle.addEventListener('click',()=>{
      setGroup(toggle,toggle.getAttribute('aria-expanded')!=='true');
      notifyLayout(toggle.getAttribute('aria-controls')==='dossier-student-projects' && toggle.getAttribute('aria-expanded')==='true');
    });
  }

  function buildIndex() {
    const profile = dossier.profile;
    byline.textContent = read(profile.name)+' · '+(profile.cardRole ? read(profile.cardRole) : copy('三维美术','3D Artist'));
    const revision = ++gridRevision;
    projectGrid.replaceChildren();
    for (const [index,work] of dossier.projects.entries()) {
      const item = work.cardCover || frames(work)[0];
      const title = read(work.title);
      const cardEl = el('article','dossier-card');
      cardEl.dataset.project = work.id;
      const face = el('span','disk-face');

      const openBtn = el('a','dossier-card-open');
      openBtn.href = '#projects/works/private/'+String(index+1).padStart(2,'0');
      openBtn.dataset.dossierControl = '';
      openBtn.dataset.diskId = 'ST-'+String(index+1).padStart(2,'0');
      openBtn.setAttribute('aria-label',copy('查看作品','View artwork')+' · '+title+' · '+captionText(item));
      openBtn.setAttribute('aria-busy','true');

      const media = el('span','dossier-card-media');
      const copyBox = el('span','dossier-card-copy');
      const tagText = work.tag ? read(work.tag) : (work.film?.duration || '');
      const tag = el('span','dossier-card-tag',tagText);
      tag.dataset.worksText = '';
      const name = el('strong','dossier-card-name',title);
      name.dataset.worksText = '';
      const kind = el('span','dossier-card-kind',read(work.subtitle || work.medium));
      kind.dataset.worksText = '';
      copyBox.append(tag,kind);
      face.append(media,copyBox);

      const hit = el('span','dossier-surface-hit dossier-card-hit');
      hit.setAttribute('aria-hidden','true');
      openBtn.append(face,name,hit);
      cardEl.append(openBtn);

      projectGrid.append(cardEl);
      loadImage(item).then(image=>{
        if (revision!==gridRevision) return;
        openBtn.setAttribute('aria-busy','false');
        media.dataset.object = item.object;
        media.replaceChildren(image);
        notifyLayout();
      }).catch(()=>{
        if (revision!==gridRevision) return;
        openBtn.setAttribute('aria-busy','false');
        notifyLayout();
      });
    }
    notifyLayout(true);
  }

  function countText(position,total) {
    return String(position+1).padStart(2,'0')+' / '+String(total).padStart(2,'0');
  }

  function captionText(item) {
    return read(item.caption)+(item.time ? '　'+item.time : '');
  }

  async function loadImage(item) {
    const image = el('img');
    image.alt = read(item.caption);
    image.src = item.source ? item.source() : await resourceURL(item);
    await image.decode();
    return image;
  }

  function mediaLayout() {
    root.dispatchEvent(new Event('work-layout'));
  }

  function showViewerFrame() {
    const work = viewerWork;
    if (!work) return;
    const items = frames(work);
    const item = items[viewerPosition];
    if (player.hidden) viewer.style.setProperty('--art-ratio',item.width/item.height);
    enlarge.disabled = true;
    viewer.toggleAttribute('data-public',work===dragonGirl);
    viewer.querySelector('.file-spec').textContent = work===dragonGirl ? 'SPEC // v1.0.1' : 'ART // '+countText(viewerPosition,items.length);
    viewer.querySelector('.dossier-frame-count').textContent = countText(viewerPosition,items.length);
    for (const button of viewer.querySelectorAll('[data-step]')) button.disabled = items.length<2;
    viewer.querySelector('.dossier-pagination').hidden = items.length===1;
    publicLinks.hidden = work!==dragonGirl;
    const clip = filmFor(work,viewerPosition);
    caption.textContent = player.hidden ? captionText(item) : playLabel(clip);
    player.querySelector('video')?.setAttribute('aria-label',read(work.title));
    film.hidden = !clip;
    if (clip) film.textContent = player.hidden ? '▶　'+playLabel(clip) :
      film.disabled ? copy('正在载入…','Loading…') : copy('返回原图','Back to image');
    updateDetails();
    const revision = ++viewerRevision;
    original.setAttribute('aria-busy','true');
    loadImage(item).then(image=>{
      if (revision!==viewerRevision || !viewerWork) return;
      if (item.object) image.dataset.object = item.object;
      original.querySelector('img').replaceWith(image);
      original.setAttribute('aria-busy','false');
      enlarge.disabled = false;
      mediaLayout();
    }).catch(()=>{
      if (revision!==viewerRevision || !viewerWork) return;
      original.querySelector('img').removeAttribute('src');
      original.setAttribute('aria-busy','false');
      caption.textContent = copy('画面未载入，点击原图重试','Image unavailable. Select the image to retry.');
      mediaLayout();
    });
  }

  function changeFrame(step) {
    const work = viewerWork;
    if (!work) return;
    const total = frames(work).length;
    if (total<2) return;
    stopFilm();
    viewerPosition = (viewerPosition+step+total)%total;
    showViewerFrame();
    mediaLayout();
  }

  function section(title,value) {
    const box = el('section','dossier-copy');
    box.append(el('h3','',title),el('p','',value));
    return box;
  }

  function renderProfile() {
    const p = dossier.profile;
    const heading = el('div','dossier-identity');
    heading.append(el('p','dossier-path','C:\\ZOEA\\RESUME>'),el('h3','dossier-title dossier-phosphor',read(p.name)),el('p','dossier-job',p.handle+' / '+read(p.direction)));
    const contacts = el('section','dossier-copy');
    const links = el('div','dossier-contacts');
    for (const [scheme,value] of [['tel:',p.phone],['mailto:',p.email]]) {
      const a = el('a','',value);
      a.href = scheme+value;
      links.append(a);
    }
    for (const portal of root.querySelectorAll('.archive-portals a')) {
      const link = el('a','',portal.getAttribute('aria-label')+' ↗');
      link.href = portal.href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      links.append(link);
    }
    contacts.append(el('h3','',copy('联系方式与入口','Contact & links')),links);
    const years = zh() ? '（'+p.years+'）' : ' ('+p.years+')';
    if (p.software?.length) {
      const tools = el('p','dossier-software');
      tools.append(el('strong','',copy('常用软件','Software')),el('span','',p.software.join(' · ')));
      heading.append(tools);
    }
    profileContent.replaceChildren(heading,section(copy('教育背景','Education'),read(p.education)+years),
      section(copy('个人简介','Profile'),read(p.intro)));
    for (const [title,rows] of [
      [copy('核心管线','Core pipeline'),p.pipeline],
      [copy('代表作品与获奖','Selected work & awards'),p.highlights]
    ]) {
      if (!rows?.length) continue;
      const group = el('section','dossier-copy');
      const entries = el('ul','resume-entries');
      for (const row of rows) {
        const item = el('li');
        item.append(el('strong','',read(row.label)),document.createTextNode(copy('：',': ')+read(row.text)));
        entries.append(item);
      }
      group.append(el('h3','',title),entries);
      profileContent.append(group);
    }
    profileContent.append(contacts);
    profile.querySelector('.dossier-status').textContent = '';
    profile.dispatchEvent(new Event('dossier-selection'));
  }

  function updateDetails() {
    const work = viewerWork;
    const pane = viewer.querySelector('.dossier-details-copy');
    const frame = frames(work)[viewerPosition];
    const content = [el('h3','dossier-kind',read(work.medium)),el('p','dossier-meta',read(work.meta))];
    if (frame.title && read(frame.title)!==read(frame.caption)) content.push(el('h3','dossier-work-title',read(frame.title)));
    content.push(el('p','',read(work.description)));
    function addSection(heading,paragraph) {
      content.push(el('h3','',heading),el('p','',paragraph));
    }
    if (work.role) addSection(copy('我的分工','My contribution'),read(work.role));
    for (const [title,body] of work.sections || []) addSection(read(title),read(body));
    if (work.awards?.length) {
      content.push(el('h3','',copy('团队获奖','Team awards')));
      for (const award of work.awards) content.push(el('p','',read(award)));
    }
    for (const node of content) node.dataset.fileText = '';
    pane.replaceChildren(...content);
  }

  function clipLabel(clip) {
    if (clip.kind==='actions') return copy('动作预览','Play demo');
    return clip.kind==='model' ? copy('播放展示','Play study') : copy('播放短片','Play film');
  }

  function playLabel(clip) {
    return clipLabel(clip)+'　'+clip.duration;
  }

  function stopFilm() {
    ++filmRevision;
    const video = player.querySelector('video');
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    player.replaceChildren();
    player.hidden = true;
    original.hidden = false;
    film.disabled = false;
    viewer.removeAttribute('data-playing');
    const work = viewerWork;
    if (work) {
      const frame = frames(work)[viewerPosition];
      viewer.style.setProperty('--art-ratio',frame.width/frame.height);
      caption.textContent = captionText(frame);
      const clip = filmFor(work,viewerPosition);
      if (clip) film.textContent = '▶　'+playLabel(clip);
    }
  }

  async function playFilm() {
    const work = viewerWork;
    const clip = filmFor(work,viewerPosition);
    if (!clip) return;
    const revision = ++filmRevision;
    viewer.setAttribute('data-playing','');
    if (work!==dragonGirl) viewer.style.setProperty('--art-ratio',16/9);
    caption.textContent = playLabel(clip);
    original.hidden = true;
    player.hidden = false;
    const loading = el('p','dossier-player-status',copy('正在载入短片…','Loading film…'));
    loading.setAttribute('role','status');
    player.replaceChildren(loading);
    film.disabled = true;
    film.textContent = copy('正在载入…','Loading…');
    mediaLayout();
    try {
      const url = clip.source ? clip.source() : await resourceURL(clip);
      if (revision!==filmRevision || work!==viewerWork) return;
      const video = el('video');
      video.controls = true;
      video.playsInline = true;
      video.addEventListener('loadedmetadata',()=>{
        if (revision!==filmRevision || !video.videoHeight) return;
        viewer.style.setProperty('--art-ratio',video.videoWidth/video.videoHeight);
        mediaLayout();
      },{once:true});
      video.src = url;
      video.setAttribute('aria-label',read(work.title));
      player.replaceChildren(video);
      film.disabled = false;
      film.textContent = copy('返回原图','Back to image');
      mediaLayout();
      video.play().catch(()=>{});
      video.focus({preventScroll:true});
    } catch {
      if (revision!==filmRevision) return;
      stopFilm();
      film.textContent = copy('重试播放','Retry film');
      mediaLayout();
    }
  }
  film.addEventListener('click',()=>{
    if (player.hidden) playFilm();
    else { stopFilm(); mediaLayout(); }
  });

  resume.addEventListener('click',()=>{
    if (!dossier) return;
    profileWindow();
    renderProfile();
    profileContent.scrollTop = 0;
  });
  function clearWork() {
    ++viewerRevision;
    viewerWork = null;
    stopFilm();
    original.replaceChildren(el('img'));
    viewer.querySelector('.dossier-details-copy').replaceChildren();
    caption.textContent = '';
    viewer.hidden = true;
  }

  // Only resolve a numbered work against the currently unlocked catalog.
  function showWork(path) {
    const work = publicButton.hash==='#'+path ? dragonGirl :
      window.zoeaRoutes.isStudent(path) ? dossier?.projects[Number(path.split('/').pop())-1] : null;
    if (viewerWork!==work) {
      if (viewerWork) clearWork();
      if (work) {
        viewerWork = work;
        viewerPosition = 0;
        viewer.hidden = false;
        viewer.dataset.fileId = work===dragonGirl ? work.id : 'ST-'+path.split('/').pop();
        viewer.querySelector('.file-actions > a').href = work===dragonGirl ? '#projects/works' : '#projects/works/private';
        showViewerFrame();
      }
    }
    return work ? viewer : null;
  }

  reducedMotion.addEventListener('change',()=>{
    if (viewerWork===dragonGirl) showViewerFrame();
  });
  original.addEventListener('click',()=>{
    if (original.getAttribute('aria-busy')!=='true' && !original.querySelector('img').hasAttribute('src')) showViewerFrame();
  });
  for (const button of viewer.querySelectorAll('[data-step]')) button.addEventListener('click',()=>changeFrame(Number(button.dataset.step)));
  root.addEventListener('keydown',event=>{
    if (!viewerWork || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        event.target.closest('dialog') || document.fullscreenElement) return;
    if (event.key==='Escape' && !player.hidden) {
      event.preventDefault();
      if (!event.repeat) {
        stopFilm();
        mediaLayout();
        film.focus({preventScroll:true});
        root.dispatchEvent(new CustomEvent('dossier-action',{detail:'collapse'}));
      }
      return;
    }
    if (event.target.closest('video') || frames(viewerWork).length<2 ||
        (event.key!=='ArrowLeft' && event.key!=='ArrowRight')) return;
    if (!event.target.closest('.work-gallery,#zoea-heading')) return;
    event.preventDefault();
    changeFrame(event.key==='ArrowRight' ? 1 : -1);
    root.dispatchEvent(new CustomEvent('dossier-action',{detail:'select'}));
  });
  profile.addEventListener('close',()=>{
    if (profile.open) return;
    profileContent.replaceChildren();
    if (!directory.hidden && dossier && !root.hidden) resume.focus({preventScroll:true});
  });
  download.addEventListener('click',async()=>{
    const active = dossier;
    if (!active) return;
    download.disabled = true;
    try {
      const url = await resourceURL(active.pdf);
      if (dossier!==active || !profile.open) return;
      const link = el('a');
      link.href = url; link.download = active.pdf.filename;
      profile.append(link);
      link.click();
      link.remove();
    } catch { profile.querySelector('.dossier-status').textContent = copy('下载失败，请重试。','Download failed. Please retry.'); }
    finally { download.disabled = false; }
  });

  function lock() {
    ++gridRevision;
    ++viewerRevision;
    if (profile.open) profile.close();
    if (viewerWork) clearWork();
    key = dossier = null;
    byline.textContent = '';
    projectGrid.replaceChildren();
    film.textContent = '';
    for (const element of root.querySelectorAll('.dossier-frame-count,.dossier-image-caption,.dossier-details-copy,.dossier-profile-content')) element.replaceChildren();
    for (const promise of resources.values()) promise.then(url=>URL.revokeObjectURL(url)).catch(()=>{});
    resources.clear();
    try { sessionStorage.removeItem(sessionName); } catch {}
    notifyLayout();
  }
  directory.querySelector('.dossier-lock').addEventListener('click',()=>{
    lock();
    root.dispatchEvent(new Event('dossier-lock'));
  });
  root.addEventListener('crt-view',()=>{
    if (profile.open) profile.close();
  });
  document.addEventListener('zoea-language-change',()=>{
    if (dossier) buildIndex();
    if (profile.open) renderProfile();
    if (viewerWork) showViewerFrame();
  });
  window.zoeaDossier = {unlock,restore,lock,showWork,bindProfile(showProfile) { profileWindow=showProfile; }};
})();
