(() => {
  "use strict";

  // The sample bank is deferred after the UI. Unlock Web Audio in the
  // original gesture even if samples are still on their way.
  const {t}=DarioLocale;
  const bank=document.getElementById("floor-samples");
  if(bank && !Dario.voiceBank)Dario.bankReady=new Promise(resolve=>{
    bank.addEventListener("load",()=>resolve(true),{once:true});
    bank.addEventListener("error",()=>resolve(false),{once:true});
  });
  const game = new Dario.Game(Dario.characters.get("claude"), new Dario.ArcadeAudio());
  game.frogPreview=location.hash==="#frog";
  const canvas = document.getElementById("arena");
  const cabinet = canvas.closest(".cabinet");
  const page = document.querySelector(".arcade");
  const marker = document.getElementById("aim-marker");
  const renderer = new Dario.ArenaRenderer(canvas, game, marker);
  const intro = document.getElementById("intro");
  const home = document.getElementById("home");
  const actions = document.getElementById("title-actions");
  let ready=false,lobbyReady=false,pendingStart=null;
  const restart = document.getElementById("restart");
  const skip = document.getElementById("skip");
  const sound = document.getElementById("sound");
  const crt = document.getElementById("crt");
  const panel = new Dario.TitlePanel(game, refreshButtons);
  const movement = { KeyA: "Left", ArrowLeft: "Left", KeyD: "Right", ArrowRight: "Right" };
  const input = new Set();
  let activePointer = null;
  let lastMouse = null;
  let displayScale = 1;
  let pauseOnEntry=false;

  canvas.tabIndex = -1;
  const id=name=>document.getElementById(name),pausePanel=id("pause-panel");
  const touchPad=id("touch-pad"),touchAction=id("touch-action");
  const touchMoves=new Map();
  let touchMode=window.matchMedia?.("(pointer: coarse)")?.matches || false;
  let touchHold=null;
  const prefsKey="dario.preferences.v1", recordKey="dario.scores.v1";
  const read=key=>{try{return JSON.parse(localStorage.getItem(key))||{};}catch{return {};}};
  const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}};
  const prefs=read(prefsKey),guide=id("guide"),ledger=id("ledger");
  function records(){
    const scores={},raw=read(recordKey);
    for(const {id} of Dario.characters.all){
      const {combo,fastest}=raw[id]||{};
      scores[id]={combo:Number.isSafeInteger(combo)&&combo>0?combo:0,
        fastest:Number.isFinite(fastest)&&fastest>0&&fastest<=60?fastest:null};
    }
    return scores;
  }
  const savedRole=Dario.characters.all.findIndex(r=>r.id===prefs.role);
  game.title.slot=Math.max(0,savedRole);
  game.title.scores=records();
  let guideMouse=null,guideLaunch=false,hideGuide=prefs.hideGuide===true;
  const reduced=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches??false;
  game.reduced=prefs.reduced??reduced;
  game.title.motion=prefs.motion??!reduced;
  game.title.warp=prefs.warp??!reduced;
  game.crt=prefs.crt??true;
  game.audio.choose(prefs.musicChoice);
  game.audio.setEnabled(prefs.enabled??true);
  for(const key of Object.keys(game.audio.mix))if(Number.isFinite(prefs[key]))game.audio.setMix(key,prefs[key]);
  game.savePreferences=()=>write(prefsKey,{...game.audio.mix,musicChoice:game.audio.choice,enabled:game.audio.enabled,crt:game.crt,reduced:game.reduced,
    motion:game.title.motion,warp:game.title.warp,role:game.title.selected.id,hideGuide});

  function report(){
    const scores=records(),key=game.character.id,score=scores[key]||{};
    const best=game.closeReason==="zero" && (!score.fastest || game.time<score.fastest);
    if(best)score.fastest=game.time;
    score.combo=Math.max(score.combo||0,game.bestCombo);
    scores[key]=score;game.title.scores=scores;const saved=write(recordKey,scores);
    const hints={
      kyc:"自拍三次失败后触发随机封号。选"+(key==="deepseek"?"橙假发伪装照":"本人")+"，正面微笑、绿框锁定再拍。",
      heat:"热视线击中。红眼锁定时离开脚下标记。",
      ban:"BAN 印章耗尽生命。看到落点就横移，核验时也能躲。",
      stamp:"巨章耗尽生命。瞄准 Boss 前先离开红色预警。",
      sweep:"横扫耗尽生命。预警出现就往没有红线的一端移动。"
    };
    const outcome=game.mode==="lose"?hints[game.lossCause]||"生命耗尽。左右移动避开地面预警。":
      game.closeReason==="zero"?(best?"刷新归零纪录！":"归零通关！"):
      "到钟仍有正价。本局漏掉 "+game.escapedCount+" 个目标，优先拦住高涨幅的跑者。";
    const record=game.character.name+" · 最佳连杀 "+score.combo+(score.fastest?" · 最快归零 "+score.fastest.toFixed(2)+"s":"");
    const stats=game.stats;
    id("summary").textContent=t(outcome+"　"+record);
    id("ledger-info").textContent=t(game.character.displayName+"　/　"+game.time.toFixed(2)+" 秒");
    id("ledger-price").textContent=t("$"+game.stock.toFixed(2));
    id("ledger-outcome").textContent=t(game.mode==="lose"?"账号停用":game.closeReason==="zero"?(best?"刷新归零纪录":"归零通关"):"到钟收盘");
    id("ledger-outcome").style.color=game.mode==="lose"?"#ffa589":game.closeReason==="zero"?"#9af4cc":"#ffce77";
    const counts=[
      ["击倒",game.kills],["最高连杀",game.bestCombo],["逃脱",game.escapedCount],
      ["射击命中",stats.hits+" / "+stats.shots],["命中率",stats.shots?Math.round(stats.hits*100/stats.shots)+"%":"—"],["暴击",stats.criticals],
      ["大招",stats.skills],["核验",stats.forms],["补仓",stats.credits]
    ];
    const table=id("ledger-stats");
    table.replaceChildren();
    for(const [label,value] of counts){
      const pair=document.createElement("div"),name=document.createElement("dt"),amount=document.createElement("dd");
      name.textContent=t(label);amount.textContent=value;
      pair.append(name,amount);table.append(pair);
    }
    id("ledger-tip").textContent=t(game.closeReason==="zero"?
      (stats.shots?"命中率按开火次数计算。贯穿和散射一次最多计一次命中，梁文“峰、谷”模式计入命中率，双猫和章鱼另计。":"本局没有开火。"):outcome);
    id("ledger-record").textContent=t(record+(saved?"":"　·　浏览器未保存纪录"));
  }
  id("details").onclick=()=>{ledger.showModal();id("ledger-restart").focus({preventScroll:true});};
  id("ledger-x").onclick=()=>ledger.close();
  id("ledger-home").onclick=()=>{ledger.close();home.click();};
  id("ledger-restart").onclick=()=>{ledger.close();start();};

  // A background tab may finish loading or complete its broadcast before
  // focus returns. Hold the new round at time zero in that case.
  function loseFocus(){
    if(game.mode==="intro" || game.title.launch!==null || pendingStart!==null)pauseOnEntry=true;
    pause();
  }
  function pause(){
    clearInput();
    if(game.mode!=="arena" || game.paused)return;
    game.paused=true;refreshButtons();
  }
  function unpause(){
    pauseOnEntry=false;
    clearInput();game.paused=false;game.audio.unlock();
    if(pausePanel.open)pausePanel.close();
    canvas.focus({preventScroll:true});refreshButtons();
  }
  id("pause").onclick=pause;
  pausePanel.addEventListener("cancel",e=>{e.preventDefault();unpause();});
  id("resume").onclick=unpause;
  id("leave").onclick=()=>{game.returnHome();unpause();};
  id("retry-round").onclick=()=>{start();unpause();};

  function showGuide(launch=false){
    if(!lobbyReady || pendingStart!==null || guide.open || panel.box.open || game.title.launch!==null)return;
    if(game.mode!=="menu" && game.mode!=="arena")return;
    if(game.mode==="arena" && !game.paused)pause();
    guideMouse=launch?lastMouse:null;
    clearInput();
    guideLaunch=launch;
    if(game.mode==="menu"){
      game.title.modal="guide";
      game.audio.play("menuStep");
    }
    const role=game.mode==="menu"?game.title.selected:game.character;
    if(touchMode){
      id("fire-key").textContent=t("按住");
      id("fire-help").textContent=t("按住目标连射，滑动瞄准。");
      id("walk-keys").innerHTML=t("<kbd>←</kbd> <kbd>→</kbd>");
      id("ult-key").textContent=t("大招");
      id("ult-help").textContent=t("击倒对手蓄能，点下方金色按钮释放。");
    }
    id("guide-name").textContent=t(role.displayName);
    id("role-tip").style.setProperty("--accent",role.accent);
    const ctx=id("guide-face").getContext("2d");
    ctx.clearRect(0,0,96,96);
    ctx.drawImage(Dario.images[role.portrait],0,0,96,96,0,0,96,96);
    id("guide-tip").textContent=t({
      claude:"钢笔能贯穿。把对手排成一线，省下周额度。",
      gpt:"停火降污染。开大换上骑士甲，清空污染并免伤 5 秒。",
      deepseek:"开大自动连射 4 秒，移准星就行。余额为零也能用。",
      gemini:"双猫能协射、挡伤。开大召回双猫，变大变凶 6 秒。"
    }[role.id]);
    id("guide-kyc").textContent=t((role.id==="deepseek"?"选橙假发、手写 Claude、美国旗。":"选本人、原印姓名、美国旗。")+(touchMode?"拖动对准绿框，正面微笑时点拍照。":"拖动对准绿框，正面微笑时按空格。"));
    id("hide-guide").checked=launch || hideGuide;
    id("guide-skip").hidden=!launch;
    id("guide-x").title=t(launch?"跳过说明和开场":"关闭说明");
    id("guide-x").setAttribute("aria-label",id("guide-x").title);
    id("guide-go").innerHTML=t(launch?"开盘 <kbd>Enter</kbd>":"知道了 <kbd>Enter</kbd>");
    guide.showModal();
    id("guide-go").focus({preventScroll:true});
    refreshButtons();
  }
  function finishGuide(skipOpening){
    if(!guide.open)return;
    hideGuide=id("hide-guide").checked;
    game.savePreferences();
    guide.close();
    clearInput();
    if(guideLaunch)rememberMouse(guideMouse);
    guideMouse=null;
    game.title.modal=null;
    if(guideLaunch){
      requestStart(skipOpening);
    }
    if(game.paused)id("resume").focus({preventScroll:true});
    else canvas.focus({preventScroll:true});
    refreshButtons();
  }
  guide.addEventListener("pointermove",event=>{
    if(guideLaunch && event.pointerType==="mouse"){
      const {clientX,clientY,pointerType}=event;
      guideMouse={clientX,clientY,pointerType};
    }
  });
  guide.addEventListener("cancel",e=>{e.preventDefault();finishGuide(true);});
  id("guide-skip").onclick=id("guide-x").onclick=()=>finishGuide(true);
  id("guide-go").onclick=()=>finishGuide(false);
  id("help").onclick=id("pause-guide").onclick=()=>showGuide();

  const fullscreen=id("fullscreen");
  let immersive=false;
  const nativeFull=()=>document.fullscreenElement===page || document.webkitFullscreenElement===page;
  function fit() {
    const full=immersive || nativeFull();
    game.touch=game.title.touch=touchMode;
    page.classList.toggle("touch",touchMode);
    // On orientation changes innerWidth may still include the previous stage's
    // overflow. Read the layout viewport to avoid locking a portrait phone
    // to a scaled-down landscape layout.
    // A desktop resize can briefly show the previous (taller) arena's
    // scrollbar. Include that transient gutter in the available width.
    const vw=touchMode?(document.documentElement.clientWidth||window.innerWidth):window.innerWidth;
    const vh=document.documentElement.clientHeight||window.innerHeight;
    const tight=vw<720 || vh<510;
    const rail=touchMode?Math.min(72,Math.max(52,Math.round(vh*.13)))+8:full?0:tight?43:64;
    page.style.setProperty("--touch-height",Math.max(44,rail-12)+"px");
    const gutter=full?0:tight?8:24;
    const available=Math.min(vw-gutter,(vh-rail)*16/9);
    const width=Math.max(16,Math.floor(available/16)*16);
    page.classList.toggle("immersive",full);
    document.body.classList.toggle("expanded",full);
    fullscreen.setAttribute("aria-pressed",String(full));
    fullscreen.innerHTML=t(full?"退出全屏 <kbd>F</kbd>":"全屏 <kbd>F</kbd>");
    page.style.width=width+"px";
    page.style.setProperty("--view-width",width+"px");
    // Let the thumb controls reach into the unused sides on wide phones.
    // The picture, pointer mapping and native full-screen mode stay identical.
    const reach=touchMode && tight?Math.max(0,Math.min(92,(vw-width)/2-24)):0;
    page.style.setProperty("--pad-reach",reach+"px");
    displayScale=width/Dario.W;
    remapMouse();
  }
  async function toggleFull(){
    const request=page.requestFullscreen || page.webkitRequestFullscreen;
    try{
      if(nativeFull())await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else if(immersive || !request)immersive=!immersive;
      else await request.call(page);
    }catch{immersive=!nativeFull();}
    fit();
    canvas.focus({preventScroll:true});
  }
  for(const name of ["fullscreenchange","webkitfullscreenchange"])document.addEventListener(name,fit);
  fullscreen.onclick=toggleFull;

  function setHidden(element, hidden) {
    if (element.hidden !== hidden) element.hidden = hidden;
  }

  function refreshButtons() {
    const mode = game.mode;
    if(mode==="arena" && pauseOnEntry && !game.paused){
      pauseOnEntry=false;clearInput();game.paused=true;
    }
    const inLobby=lobbyReady && mode==="menu" && game.title.launch===null;
    game.audio.setLobby(inLobby);
    const showActions = inLobby && !game.title.modal;
    const ended = mode === "win" || mode === "lose";
    setHidden(id("pause"),mode!=="arena"||game.paused);
    setHidden(id("language"),!lobbyReady || mode!=="menu" || game.title.launch!==null || pendingStart!==null);
    setHidden(id("help"),!lobbyReady || !["menu","arena"].includes(mode) || game.title.launch!==null);
    if(game.paused && !pausePanel.open){
      clearInput();
      game.audio.context?.suspend?.().catch(()=>{});
      id("pause-time").textContent=t("$"+game.stock.toFixed(2)+"  /  剩余 "+Math.ceil(game.timeLeft)+" 秒");
      id("pause-help").textContent=t(game.kyc?"核验时仍可左右移动躲避。先完成证件核验，再等绿框亮起、正面微笑时拍照。":
        game.character.displayName+"　"+game.kills+" 次击倒　"+game.bestCombo+" 连杀　·　大招 "+Math.floor(game.player.power)+"%");
      pausePanel.showModal();
    }
    if(ended && id("summary").hidden)report();
    setHidden(id("summary"),!ended);
    page.classList.toggle("results",ended);
    page.classList.toggle("lobby",mode==="menu");
    page.classList.toggle("playing",mode==="arena");
    if(touchMode)refreshTouch(mode);
    id("fullscreen").hidden=touchMode && typeof page.requestFullscreen!=="function" && typeof page.webkitRequestFullscreen!=="function";
    cabinet.classList.toggle("calm",game.reduced);
    setHidden(intro, ready);
    setHidden(actions, !showActions);
    setHidden(id("result-actions"),!ended);
    setHidden(home, !ended);
    cabinet.classList.toggle("in-menu",lobbyReady && mode==="menu");
    const cursor = mode === "menu" && Dario.titleClickable(game.title.hover) ? "pointer" : "";
    if (canvas.style.cursor !== cursor) canvas.style.cursor = cursor;
    if(sound.getAttribute("aria-pressed")!==String(game.audio.enabled))toggle(sound,"声音",game.audio.enabled);
    if(crt.getAttribute("aria-pressed")!==String(game.crt))toggle(crt,"CRT",game.crt);
    setHidden(restart, !ended);
    setHidden(skip, mode !== "intro");
    cabinet.classList.toggle("in-kyc", Boolean(game.kyc));
    cabinet.classList.toggle("in-arena", mode === "arena" && !game.kyc);
  }

  function requestStart(skipOpening){
    if(ready){
      if(skipOpening)start();
      else game.title.activate("open",game.audio);
      return;
    }
    pendingStart=skipOpening;
    game.title.modal="loading";
    intro.classList.remove("compact");
    id("cancel-load").hidden=false;
    id("cancel-load").focus({preventScroll:true});
    refreshButtons();
  }
  function cancelStart(){
    pendingStart=null;
    game.title.modal=null;
    intro.classList.add("compact");
    id("cancel-load").hidden=true;
    canvas.focus({preventScroll:true});
    refreshButtons();
  }
  id("cancel-load").onclick=cancelStart;

  function start() {
    if (!ready) return;
    game.audio.unlock();
    const mouse=lastMouse;
    clearInput();
    rememberMouse(mouse);
    game.start(game.title.time,game.title.selected);
    game.title.reset();
    game.skipIntro();
    refreshButtons();
    canvas.focus();
  }

  function rememberMouse(mouse) {
    if (Boolean(mouse) !== Boolean(lastMouse)) cabinet.classList.toggle("has-mouse", Boolean(mouse));
    lastMouse = mouse;
  }

  function position({ clientX, clientY, pointerType }) {
    const box = canvas.getBoundingClientRect();
    const x = (clientX - box.left) * Dario.W / box.width;
    const y = (clientY - box.top) * Dario.H / box.height;
    const inside = x >= 0 && x < Dario.W && y >= 0 && y < Dario.H;
    rememberMouse(pointerType === "mouse" && inside ? { clientX, clientY, pointerType } : null);
    return { x, y, inside };
  }

  // Move the separate marker immediately, even between two battle frames.
  function moveMarker() {
    // KYC uses the full screen, even as the battle viewport shrinks behind it.
    const { x, y } = game.kyc || game.closingPhone ? game.screenPointer : game.aim;
    marker.style.transform = `translate3d(${x * displayScale}px, ${y * displayScale}px, 0) translate(-50%, -50%)`;
  }

  function remapMouse() {
    if (game.mode !== "arena") return;
    if (lastMouse) {
      const { x, y, inside } = position(lastMouse);
      if (inside) game.pointerMove(x, y);
    }
    moveMarker();
  }

  function cancelPointer() {
    const id = activePointer;
    activePointer = null;
    game.down = false;
    game.cancelCard();
    if (id !== null && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
  }

  function clearInput() {
    input.clear();
    touchMoves.clear();touchHold=null;
    for(const control of touchPad.querySelectorAll(".pressed"))control.classList.remove("pressed");
    game.releaseUltimate();
    game.keys.clear();
    rememberMouse(null);
    cancelPointer();
  }

  function setMovement() {
    game.keys.clear();
    for (const code of input) game.keys.add(movement[code]);
    const directions=new Set(touchMoves.values());
    for(const side of directions)game.keys.add(side);
    id("walk-left").classList.toggle("pressed",directions.has("Left"));
    id("walk-right").classList.toggle("pressed",directions.has("Right"));
  }

  function refreshTouch(mode){
    const k=game.kyc;
    setHidden(touchPad,mode!=="arena");
    const status=k?.step==="snap"?Dario.kycRules.captureStatus(k):null;
    const hint=t(k?({position:"拖动头像对齐",identity:"切换到正确身份",expression:"等正面微笑",ready:"已对准，点拍照"}[status]||
      (k.step==="drag"?"点选正确证件":k.step==="approved"?"核验通过":"核验中")):"按住画面瞄准连射");
    if(id("touch-hint").textContent!==hint)id("touch-hint").textContent=hint;
    const action=t(k?(k.step==="approved"?"通过":k.step==="drag"?"选证件":"拍照"):game.ultimateActive?"发动中":game.player.power>=100?"大招":"大招 "+Math.floor(game.player.power)+"%");
    if(touchAction.textContent!==action){
      touchAction.textContent=action;
      touchAction.setAttribute("aria-label",action);
    }
    touchAction.disabled=Boolean(k && k.step!=="snap");
    touchAction.classList.toggle("charged",k?status==="ready":game.player.power>=100 && !game.ultimateActive);
  }
  function touchStart(event,side){
    if(game.paused || game.mode!=="arena" || event.button!==0)return;
    event.preventDefault();
    const b=event.currentTarget;
    b.setPointerCapture(event.pointerId);
    b.classList.add("pressed");
    if(side){
      touchMoves.set(event.pointerId,side);
      setMovement();
    }else if(game.kyc){
      if(game.kyc.step==="snap")game.snapKyc();
    }else if(touchHold===null){
      touchHold=event.pointerId;
      game.activateUltimate(true);
    }
  }
  function slideDirection(event){
    const side=touchMoves.get(event.pointerId);
    if(!side || game.paused || game.mode!=="arena")return;
    // Keep capture on the original button. Crossing the gap swaps direction
    // without lifting the thumb or interrupting the other hand's aim.
    const other=id(side==="Left"?"walk-right":"walk-left").getBoundingClientRect();
    if(event.clientX<other.left || event.clientX>other.right ||
       event.clientY<other.top-14 || event.clientY>other.bottom+14)return;
    touchMoves.set(event.pointerId,side==="Left"?"Right":"Left");
    setMovement();
  }
  function touchEnd(event){
    if(touchMoves.delete(event.pointerId))setMovement();
    if(touchHold===event.pointerId){touchHold=null;game.releaseUltimate();}
    if(event.currentTarget===touchAction)touchAction.classList.remove("pressed");
  }
  for(const [b,side] of [[id("walk-left"),"Left"],[id("walk-right"),"Right"],[touchAction,null]]){
    b.addEventListener("pointerdown",e=>touchStart(e,side));
    if(side)b.addEventListener("pointermove",slideDirection);
    for(const name of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(name,touchEnd);
    b.addEventListener("contextmenu",e=>e.preventDefault());
  }
  id("touch-pause").onclick=pause;
  document.addEventListener("pointerdown",e=>{
    if(!touchMode && e.pointerType==="touch"){
      touchMode=true;fit();refreshButtons();
    }
  },true);

  function toggle(button, label, enabled) {
    button.setAttribute("aria-pressed", String(enabled));
    button.textContent = t(label + (enabled ? " 开" : " 关"));
  }

  function titleAction(id) {
    if(!lobbyReady || pendingStart!==null || game.mode!=="menu")return;
    game.audio.unlock();
    if(id==="guide" || (id==="open" && !hideGuide)){
      if(game.title.launch===null && !game.title.modal)showGuide(id==="open");
      return;
    }
    const before=game.title.slot;
    if(id==="open"){
      if(game.title.launch===null && !game.title.modal)requestStart(false);
    }else game.title.activate(id,game.audio);
    if(game.title.slot!==before)game.savePreferences();
    if(game.title.modal && !panel.box.open)panel.open(game.title.modal);
    refreshButtons();
  }
  actions.addEventListener("click",event=>titleAction(event.target.dataset.title));
  home.addEventListener("click",()=>{clearInput();game.returnHome();refreshButtons();canvas.focus();});
  document.getElementById("retry").addEventListener("click",()=>location.reload());
  function leaveCanvas(event) {
    if (game.mode === "menu") game.title.point(null, game.audio);
    if (event.pointerType !== "mouse") return;
    rememberMouse(null);
    if (activePointer === event.pointerId && !canvas.hasPointerCapture(event.pointerId)) cancelPointer();
  }
  canvas.addEventListener("pointerleave", leaveCanvas);
  canvas.addEventListener("pointerenter", event => {
    if (game.kyc && event.pointerType === "mouse" && activePointer === null) {
      const { x, y } = position(event);
      game.pointerMove(x, y);
      moveMarker();
    }
  });
  restart.addEventListener("click", start);
  skip.addEventListener("click", () => { game.skipIntro(); refreshButtons(); canvas.focus(); });
  sound.addEventListener("click", () => {
    game.audio.setEnabled(!game.audio.enabled);
    if (game.audio.enabled) game.audio.unlock();
    toggle(sound, "声音", game.audio.enabled);
  });
  crt.addEventListener("click", () => { game.crt = !game.crt; toggle(crt, "CRT", game.crt); });
  canvas.addEventListener("contextmenu", event => event.preventDefault());
  canvas.addEventListener("pointermove", event => {
    if (activePointer !== null && event.pointerId !== activePointer) return;
    const { x, y } = position(event);
    if (event.pointerType === "mouse" && !game.kyc && (x < 0 || x >= Dario.W || y < 0 || y >= Dario.H)) {
      leaveCanvas(event);
      return;
    }
    // With multiple mouse buttons, intermediate presses/releases arrive as pointermove.
    if (event.pointerType === "mouse" && game.mode === "arena" && event.buttons) {
      if (event.button === 0 && !(event.buttons & 1) && activePointer === event.pointerId) {
        endPointer(event);
        return;
      }
      const both = (event.buttons & 3) === 3;
      if (both && ((event.button === 0 && activePointer === null) ||
                   (event.button === 2 && !game.kyc))) {
        startPointer(event);
        return;
      }
    }
    if (game.mode === "menu") {
      game.title.point({ x, y }, game.audio);
      return;
    }
    game.pointerMove(x, y);
    if (game.mode === "arena") moveMarker();
  });
  function startPointer(event) {
    if (event.button !== 0 && event.button !== 2) return;
    if (activePointer !== null && activePointer !== event.pointerId) return;
    event.preventDefault();
    game.audio.unlock();
    if (document.activeElement !== canvas) canvas.focus({ preventScroll: true });
    const { x, y } = position(event);
    if(game.mode==="menu"){
      if(event.button===0)titleAction(game.title.hit(x,y));
      return;
    }
    const action = game.pointerStart(x, y, event.button);
    if (game.mode === "arena") moveMarker();
    if (action === "drag" || action === "fire") {
      activePointer = event.pointerId;
      // Only an actual KYC drag needs to follow the mouse beyond the canvas.
      if (action === "drag" || event.pointerType !== "mouse") canvas.setPointerCapture(event.pointerId);
    }
  }
  function endPointer(event) {
    if (activePointer !== event.pointerId) return;
    const { x, y } = position(event);
    activePointer = null;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    if (game.mode === "arena") {
      game.pointerEnd(x, y);
      moveMarker();
    }
  }
  canvas.addEventListener("pointerdown", startPointer);
  canvas.addEventListener("pointerup", endPointer);
  function pointerCanceled(event) {
    if (activePointer === event.pointerId) cancelPointer();
  }
  canvas.addEventListener("pointercancel", pointerCanceled);
  canvas.addEventListener("lostpointercapture", pointerCanceled);
  for(const control of [sound,crt])control.addEventListener("click",e=>{
    game.savePreferences();
    if(e.detail && game.mode==="arena")canvas.focus({preventScroll:true});
  });
  const uiClicks=new Set(["details","ledger-x","ledger-home","ledger-restart","fullscreen","sound","crt","resume","retry-round","leave","home","restart","skip","cancel-load","guide-x","guide-skip","dialog-close"]);
  document.addEventListener("click",event=>{
    const button=event.target.closest?.("button");
    if(!button || !uiClicks.has(button.id) || !game.audio.enabled || game.paused)return;
    game.audio.play("menuStep");
  });
  // Some browsers require a genuine gesture even for music on the title screen.
  // Include taps on the HUD and keyboard navigation, not only canvas interactions.
  function resumeLobby(){
    const audio=game.audio;
    if(!audio.inLobby || !audio.enabled || document.hidden)return;
    if(!audio.context)audio.prepareOutput();
    if(audio.context?.state!=="running")audio.resumeIfNeeded();
  }
  for(const event of ["pointerdown","pointerup","keydown","click"]){
    window.addEventListener(event,resumeLobby,{capture:true,passive:true});
  }
  window.addEventListener("blur",loseFocus);
  window.addEventListener("focus",()=>{if(!document.hidden && !game.paused)pauseOnEntry=false;});
  window.addEventListener("resize", fit);
  window.addEventListener("scroll", remapMouse, { passive: true });
  // Some WebKit keyboard layouts omit code or use the legacy Spacebar value.
  const keyCode=event=>{
    if(event.code==="Space" || event.key===" " || event.key==="Spacebar" ||
       event.key==="Space" || event.keyCode===32)return "Space";
    return event.code || ({a:"KeyA",d:"KeyD",r:"KeyR",t:"KeyT",n:"KeyN"}[event.key?.toLowerCase()] || event.key);
  };
  window.addEventListener("keydown", event => {
    if(pendingStart!==null){
      if(event.key==="Escape"){event.preventDefault();cancelStart();}
      return;
    }
    if(ledger.open){
      if(event.code==="KeyR" && !event.ctrlKey && !event.metaKey && !event.altKey && !event.repeat && !event.isComposing)id("ledger-restart").click();
      return;
    }
    if(guide.open || panel.box.open || game.paused || event.defaultPrevented || event.isComposing || event.keyCode===229 ||
       event.altKey || event.ctrlKey || event.metaKey ||
       event.target.closest?.("input,textarea,select,[contenteditable=true]"))return;
    const code=keyCode(event);
    if(code==="KeyF" || (code==="Escape" && immersive)){
      event.preventDefault();if(!event.repeat)toggleFull();return;
    }
    if(code==="KeyT" && game.mode==="arena"){event.preventDefault();if(!event.repeat)showGuide();return;}
    if(code==="Escape" && game.mode==="arena"){
      event.preventDefault();if(!event.repeat)pause();return;
    }
    if (!event.repeat && (game.mode === "arena" || game.mode === "intro") &&
        (movement[code] || ["Escape", "Space", "Enter", "NumpadEnter"].includes(code))) {
      game.audio.resumeIfNeeded();
    }
    if (game.mode === "intro" && ["Escape","Space","Enter","NumpadEnter"].includes(code)) {
      event.preventDefault(); game.skipIntro(); refreshButtons(); canvas.focus(); return;
    }
    if(game.mode==="menu"){
      if(!lobbyReady || panel.box.open || event.altKey || event.ctrlKey || event.metaKey)return;
      if(event.target.closest?.("button,a") && (code==="Space" || code==="Enter"))return;
      const choice=code==="KeyT"?"guide":/^Digit[1-4]$/.test(code)?"role"+code.slice(-1):movement[code]==="Left"?"prev":movement[code]==="Right"?"next":
        ["Enter","NumpadEnter","Space"].includes(code)?"open":null;
      if(choice){event.preventDefault();if(!event.repeat)titleAction(choice);}
      return;
    }
    if (game.kyc && (code === "Space" || code === "Enter" || code === "NumpadEnter")) {
      event.preventDefault();
      if (game.kyc.step === "snap" && !event.repeat) game.snapKyc();
      return;
    }
    if(code==="KeyN" && game.mode==="arena" && !game.kyc && !game.closingPhone){
      event.preventDefault();
      if(!event.repeat){game.audio.unlock();game.spawnFrog();}
      return;
    }
    if(code==="KeyE" && game.mode==="arena"){
      event.preventDefault();if(!event.repeat)game.buyCredit();return;
    }
    if (movement[code] && game.mode === "arena") {
      event.preventDefault();
      input.add(code);
      setMovement();
    } else if (code === "Space" && game.mode === "arena") {
      // Battle owns Space even when a settings button retained focus. Enter
      // still activates the focused control. Native menus and dialogs keep Space.
      event.preventDefault();
      if (!event.repeat) game.activateUltimate(true);
    } else if (code === "KeyR" && (game.mode === "win" || game.mode === "lose")) {
      event.preventDefault();
      if(!event.repeat)start();
    }
  });
  window.addEventListener("keyup", event => {
    const code=keyCode(event);
    if(code==="Space")game.releaseUltimate();
    if (!movement[code]) return;
    input.delete(code);
    setMovement();
  });
  document.addEventListener("visibilitychange", () => {
    game.audio.syncLobby();
    if (document.hidden)loseFocus();
    else if(!game.paused)game.audio.resumeIfNeeded();
  });

  function failed(message){
    lobbyReady=ready=false;
    game.audio.setLobby(false);
    pendingStart=null;
    intro.classList.remove("compact");
    intro.hidden=false;
    id("cancel-load").hidden=true;
    id("load-status").textContent=t(message);
    id("retry").hidden=false;
  }
  function openLobby(){
    fit();
    lobbyReady=true;
    performance.mark("dario-lobby");
    intro.classList.add("compact");
    id("load-status").textContent=t("战场载入中");
    refreshButtons();
    let previous=performance.now(),wasAiming=false;
    function step(now) {
      const dt=Math.max(0,Math.min((now-previous)/1000,.05));
      previous=now;
      if(!lobbyReady)return;
      if(!game.paused){
        game.update(dt);
        const aiming=game.mode==="arena" && !game.kyc;
        if(wasAiming && !aiming && activePointer!==null)cancelPointer();
        if(aiming!==wasAiming)remapMouse();
        wasAiming=aiming;
        renderer.render();
        refreshButtons();
      }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  fit();
  Dario.loadArt((n,total)=>{id("load-meter").value=Math.round(n*100/total);},openLobby).then(missing=>{
    if(missing.length){failed("素材未载入："+missing.join("、"));return;}
    ready=true;
    performance.mark("dario-ready");
    game.audio.preload();
    if(game.title.modal==="codex")panel.catalog();
    if(pendingStart!==null){
      const skipOpening=pendingStart;
      cancelStart();
      requestStart(skipOpening);
    }
    refreshButtons();
  }).catch(()=>failed("交易大厅载入失败，请重试。"));
})();
