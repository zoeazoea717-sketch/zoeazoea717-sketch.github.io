(() => {
  "use strict";

  const { W, H, clamp } = Dario;
  const DEG = Math.PI / 180;
  // Relative rotation of the painted cell, measured before horizontal mirroring.
  const PEN_TURN = [[-85,22],[-61,36],[-32,52],[-18,22]];
  const limitPenTurn = (view,theta) => clamp(theta,PEN_TURN[view][0]*DEG,PEN_TURN[view][1]*DEG);
  const MATCH_DURATION = 60;
  const THROW_SPEED = 1.25;
  // Give costumes their own random stream so choosing clothes never changes a battle roll.
  let outfitSeed = (Date.now() >>> 0) || 1;
  function rollOutfit() {
    outfitSeed ^= outfitSeed << 13;
    outfitSeed ^= outfitSeed >>> 17;
    outfitSeed ^= outfitSeed << 5;
    return outfitSeed < 0 ? "teal" : "classic";
  }
  const CLOSING_EDITIONS = [
    {"headline": "安全归零！", "subhead": "A社达成终极“风险出清”", "english": "ALIGNED ALL THE WAY TO ZERO", "caption": "摘牌前夜，CEO称“归零亦是安全边界”", "wire": ["尾盘买盘全线撤单，A社以 $0.00 完成史上最彻底安全对齐。", "交易所已启动摘牌，公关部重申下周将发布更安全路线图。"]},
    {"headline": "腰斩收官！", "subhead": "A社深水收盘，多头防线失守", "english": "SHORTS DOMINATE THE TAPE", "caption": "收盘钟响，CEO称“波动符合安全预期”", "wire": ["空头火力贯穿全天，A社估值惨遭腰斩，仅靠尾盘护盘险守退市红线。", "多头基金已连夜改口称“正在长期主义建仓”。"]},
    {"headline": "险守关口！", "subhead": "A社震荡收盘，空头功亏一篑", "english": "VOLATILE DRAW AT THE BELL", "caption": "面对震荡，管理层急推新安全白皮书", "wire": ["多空双方在交易日内剧烈拉锯，A社惊险守住核心估值区间。", "华尔街分析师一致给出“建议继续观望下一场发布会”。"]},
    {"headline": "空头踩踏！", "subhead": "A社逆势突破百元，融券盘爆仓", "english": "SHORT SQUEEZE ABOVE $100", "caption": "重返百元，CEO呼吁“再融一轮算力”", "wire": ["做空火力耗尽触发剧烈轧空，A社逆势站上百元关口。", "多家空头机构已悄然注销账户，市场高呼算力泡沫永不破裂。"]}
  ];
  const RATING_COPY = [
    ["强烈卖出", "STRONG SELL", "目标价 $0.00 · 彻底出清"],
    ["卖出", "SELL", "目标价 $0.01 · 买盘绝迹"],
    ["跑输大盘", "UNDERPERFORM", "目标价 $0.50 · 仅剩情怀"],
    ["跑输大盘", "UNDERPERFORM", "空头狂欢 · 护盘乏力"],
    ["中性观望", "HOLD", "估值拉锯 · 胜负未分"],
    ["强烈买入", "STRONG BUY", "空头爆仓 · 泡泡继续吹"]
  ];
  const OPEN = 83;
  const BOSS_PRICE = 136, BOSS_DEBUT = 16;
  const EPS = 1e-9;
  // Correct machine noise at cent boundaries without rounding accumulated drift each frame.
  const stable = v => Math.abs(v - decimal(v)) < EPS ? decimal(v) : v;
  const START_X = 151;
  const PLAYER_Y = 266;
  const LANDING_ZONE = Object.freeze({ top:250, foot:261, bottom:268 });
  const HEAT = Object.freeze({ chargeAt:1.61, fireAt:2.36, offAt:2.74, fade:1.2, radius:3 });
  const POPE_SEAL = Object.freeze({left:135, right:345, beamAt:.34, dropAt:.51, landAt:.72, frameTime:.12, breakTime:.48});
  const impactHalfWidth = projectile => projectile.type==="wall" ? 40 : projectile.radius+10;
  function warningHalfWidth(projectile, y) {
    return impactHalfWidth(projectile) * (1 + (y-LANDING_ZONE.foot)*.016);
  }
  const HORN_RISE = .25, HORN_FIRE = 1.05, THROW_POSE = .27, HORN_HOLD = .45, HORN_RETREAT = .28;
  const ZONE_LAYER = { far: "rearCover", mid: "midCover", near: "front", boss: "skyline", air:"skyline" };
  const POSES = {
    mid: { range:[136,344], patrolRange:[172,308], bottom: 183, cover: 152, width: 51, height: 76, lane: "mid" },
    near: { range:[88,392], patrolRange:[106,399], bottom: 215, cover: 182, width: 64, height: 96, lane: "near" },
    boss: { x:267, bottom: 170, cover: 116, width: 146, height: 122, lane: "far" }
  };
  const FOES = {
    superman: { hp:135, drop:9, escape:7, power:25 },
    safety: { hp: 30, drop: 3.5, escape: 2.5, stay: 4, zones: ["mid", "near"], attack: "ban" },
    kyc: { hp: 45, drop: 4.5, escape: 3.5, stay: 5.4, zones: ["mid", "near"], attack: "kyc" },
    shield: { hp: 75, drop: 5, escape: 3.5, stay: 5.8, zones: ["mid", "near"], attack: "wall" },
    runner: { hp: 40, drop: 6.5, escape: 5, stay: 3.4, zones: ["mid", "near"] },
    agi: { hp: 45, drop: 3.5, escape: 2.5, stay: HORN_FIRE + HORN_HOLD + HORN_RETREAT, zones: ["mid"], attack: "wave" },
    rate: { hp: 45, drop: 3.5, escape: 3, stay: 4.8, zones: ["mid", "near"], attack: "rate" },
    boss: { hp: 320, drop: 18, escape: 10, stay: 18, zones: ["boss"], attack: "boss" }
  };
  // Give the player one clear target before adding a shove, a wall and a form.
  const FIRST_WAVE = ["safety","agi","shield","kyc"];
  const OPENING_GAPS = [2.25,2.2,2.25];
  const SPAWN_POOL = ["kyc","safety","agi","shield","rate","runner"];
  const SPAWN_WEIGHTS = [
    [1.75,3,1.45,1.55,1.35,0],
    [1.65,3,1.35,1.5,1.25,1.5],
    [1.45,3.1,1.35,1.4,1.1,1.7],
    [1.4,3.3,1.2,1.35,1.1,1.8]
  ];
  const CREDIT = Object.freeze({x:4,y:67,w:114,h:21,amount:12,cost:2,delay:1.25,lock:3.5});
  const MID_CLEAR = { left:98, right:382 };
  const PATROL_SPEED = { kyc:90, shield:78, rate:94 };
  const PATROL_GAP = 38;
  const THROW_WINDUP = .19;
  // Release times in seconds. Patrols wind up before releasing. Stagger
  // still interrupts them, so surviving a hit never queues catch-up volleys.
  const ATTACK_TIMING = Object.freeze({
    safety:{first:.5,repeat:1.4}, shield:{first:.84,repeat:2.5},
    rate:{first:.75,repeat:2.25}, kyc:{first:.95,repeat:2.5},
    boss:{first:1.65,repeat:1.7}
  });
  function nextAttack(type,stage,stock,opener=false){
    const timing=ATTACK_TIMING[type];
    if(!timing)return Infinity;
    const release=opener?1.05:timing[stage];
    const urgent=stage==="repeat" && type!=="boss" && stock>=BOSS_PRICE;
    return release*(urgent ? .8 : 1)-(Dario.art[type].patrol?THROW_WINDUP:0);
  }
  const CHARGE = {
    far: { y: 121, size: 52, hitTop: 12, hitBottom: 153 },
    mid: { y: 136, size: 56, hitTop: 66, hitBottom: POSES.mid.cover },
    near: { y: 174, size: 60, hitTop: 81, hitBottom: POSES.near.cover }
  };
  const CHARGE_SECONDS = 2, CHARGE_DELAY = .08, TRAIN_LENGTH = 145;
  const KYC_APPROVAL_SECONDS = .45;
  function easeOutBack(t) {
    const q = clamp(t, 0, 1) - 1;
    return 1 + 2.35 * q ** 3 + 1.35 * q ** 2;
  }
  const RUN_FRAMES_PER_SECOND = 10;
  const ZONE_DEPTH = { air:.39, boss: .4, far: .45, mid: .68, near: .85 };
  const backgroundDepth = y => .36 + .49 * clamp((y - 58) / (207 - 58), 0, 1);
  const opening = Dario.opening = Object.freeze({
    strike:.65, laugh:1.15, panic:1.85, lock:2.25, shutter:2.66, end:2.70,
    frame(t) { return t < this.strike ? 0 : t < this.laugh ? 1 : t < this.panic ? 2 : 3; }
  });
  const INTRO_CUES = [
    [0,"ipoRaise"], [.27,"ipoCamera"], [opening.strike,"ipoBell"],
    [opening.laugh,"ipoCheer"], [1.35,"ipoClap"], [1.55,"ipoCamera"], [1.69,"ipoClap"],
    [opening.panic,"ipoAlarm"], [opening.lock,"ipoLock"], [opening.shutter,"ipoCamera"]
  ];
  const { KYC_UI } = Dario;

  const inside = (x, y, rect) => x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  const choose = items => items[Math.floor(Math.random() * items.length)];
  const decimal = value => Math.round(value * 100) / 100;
  const trajectory = (x, y, ux, uy, box) => {
    if ((!ux && (x < box.x || x > box.x + box.w)) ||
        (!uy && (y < box.y || y > box.y + box.h))) return Infinity;
    const ax = ux ? (box.x - x) / ux : -Infinity, bx = ux ? (box.x + box.w - x) / ux : Infinity;
    const ay = uy ? (box.y - y) / uy : -Infinity, by = uy ? (box.y + box.h - y) / uy : Infinity;
    const enter = Math.max(0, Math.min(ax, bx), Math.min(ay, by));
    const exit = Math.min(Math.max(ax, bx), Math.max(ay, by));
    return enter <= exit ? enter : Infinity;
  };

  // This visitor never owns a spawn slot, attack timer, escape penalty or
  // stock movement. Its draw and the two approaches use a separate random stream.
  let frogSeed=Date.now()>>>0;
  function frogRoll(){
    frogSeed=(Math.imul(1664525,frogSeed)+1013904223)>>>0;
    return frogSeed/4294967296;
  }
  const HOP=.46, REST=1.25, CALL=1.25, LEAP=.48, LAUGH_LOOP=21.44;
  // Seconds from the first laugh in the supplied clip. The opening throw-back
  // is followed by the repeated clutch / double-over / hands-on-head routine.
  const laughKeys=[
    [0,4],[.13,5],[1.60,4],[1.77,6],[2.02,7],[2.33,6],[2.51,4],[2.85,5],[3.26,4],
    [3.89,5],[4.31,4],[4.45,8],[4.82,9],[5.20,10],[5.62,9],[5.94,10],[6.15,8],
    [6.36,4],[6.93,6],[7.36,7],[7.69,6],[7.93,4],[8.71,5],[9.84,4],
    [10.04,8],[10.35,9],[10.78,10],[11.21,9],[11.57,10],[11.81,8],
    [12.06,4],[12.63,6],[12.91,7],[13.26,6],[13.54,4],[14.29,5],[15.48,4],
    [15.67,8],[16.04,9],[16.40,10],[16.86,9],[17.20,10],[17.46,8],
    [17.69,4],[18.21,6],[18.55,7],[18.94,6],[19.18,4],[19.68,5],[20.88,4],[21.20,0]
  ];

  // The call starts after 50 ms. Its two vowels are separated by the dip
  // at 0.70–0.77 s in the original track. Keep a closed pose before takeoff.
  const callMouth=[[0,0],[.043,1],[.078,2],[.447,3],[.499,1],[.696,0],[.765,1],[.798,3],[.977,1],[1.044,0]];
  const SQUAT=.11; // Fraction of a hop spent planted at each end of the arc.
  class MilkFrog {
    constructor(facing,stopX){
      this.type="milkFrog";
      this.zone="air";
      this.facing=facing;
      this.x=this.from=facing>0?-55:W+55;
      this.stopX=stopX;
      this.hops=Math.max(3,Math.round(Math.abs(this.from-stopX)/62));
      this.arrive=this.hops*HOP;
      this.laughAt=this.arrive+REST;
      this.width=POSES.boss.width;this.height=POSES.boss.height;this.cover=139;
      this.hp=this.maxHp=180;
      this.age=this.hit=this.lift=this.frame=this.mouth=0;
      this.kick=null;
      this.puff=null;
      this.dead=false;
      this.phase="hop";
    }

    defeat(audio){
      this.dead=true;
      this.phase="call";
      this.frame=11;
      this.puff=null;
      this.kick=null;
      this.callAt=this.age;
      this.callX=this.x;
      this.callLift=this.lift;
      audio.stopFrog?.();
      audio.syncFrog?.("call",0);
    }

    update(dt,audio,reduced){
      const before=this.age;
      this.age+=dt;
      if(this.kick && this.age-this.kick.at>=this.kick.duration)this.kick=null;
      if(this.puff && this.age-this.puff.at>=this.puff.duration)this.puff=null;
      this.hit=Math.max(0,this.hit-dt);
      if(this.dead){
        const t=this.age-this.callAt;
        if(t<CALL){
          this.lift=this.callLift*Math.max(0,1-(t/.19)**2);
          this.mouth=callMouth.findLast(([at])=>at<=t)[1];
          this.frame=t<CALL-.12?11:2;
          if(!reduced){
            // Rise with the two syllables, then compress before the single leap.
            const arc=(start,length)=>Math.sin(Math.PI*clamp((t-start)/length,0,1));
            this.lift+=4*arc(.05,.47)+3*arc(.765,.28)-5*arc(CALL-.12,.12);
          }
          audio.syncFrog?.("call",t);
        }else{
          const u=clamp((t-CALL)/LEAP,0,1);
          if(this.phase!=="leap"){
            this.phase="leap";
            audio.stopFrog?.();
            if(u<1){
              audio.frogStep?.("leap");
              this.puff={at:this.callAt+CALL,x:this.callX,duration:.38,kind:"leap"};
              if(!reduced)this.kick={at:this.callAt+CALL,strength:-3.3,duration:.195};
            }
          }
          this.x=this.callX+((this.facing>0?W+60:-60)-this.callX)*u;
          // Keep rising until the whole silhouette has cleared the window.
          this.lift=188*u*(2-u);
          this.frame=3;
          this.gone=u===1;
        }
        return;
      }
      if(this.age<this.laughAt){
        const hop=Math.min(this.hops,this.age/HOP);
        const u=hop%1,flight=clamp((u-SQUAT)/(1-2*SQUAT),0,1);
        // Use the actual crossing time. A slow or fast screen should get the
        // same number of impacts. Never replay a backlog after a time seek.
        const step=Math.floor(hop),launch=(step+SQUAT)*HOP;
        const landed=Math.min(this.hops,Math.floor(this.age/HOP+SQUAT));
        const contact=(landed-SQUAT)*HOP,since=this.age-contact;
        if(step<this.hops && before<launch && this.age>=launch && flight<1){
          audio.frogStep?.("hop",step);
          if(!reduced)this.kick={at:launch,strength:-1.35,duration:.108};
        }
        if(landed>0 && before<contact && since<.10){
          const final=landed===this.hops,kind=final?"settle":"land";
          audio.frogStep?.(kind,landed-1);
          this.puff={at:contact,x:this.from+(this.stopX-this.from)*landed/this.hops,duration:final?.29:.205,kind};
          if(!reduced)this.kick={at:contact,strength:final?2.75:2.15,duration:final?.165:.10};
        }
        this.x=this.from+(this.stopX-this.from)*(Math.floor(hop)+flight)/this.hops;
        this.lift=4*(reduced?20:34)*flight*(1-flight);
        if(!reduced && landed>0 && since>=0 && since<.15){
          this.lift+=since<.07?-4*Math.sin(Math.PI*since/.07):3*Math.sin(Math.PI*(since-.07)/.08);
        }
        this.phase=hop<this.hops?"hop":"rest";
        this.frame=this.hit>0?1:hop===this.hops?0:flight===0||flight===1?2:3;
        return;
      }
      this.phase="laugh";
      const elapsed=this.age-this.laughAt,t=elapsed%LAUGH_LOOP;
      this.frame=laughKeys.findLast(([at])=>at<=t)[1];
      const beats=Dario.frogBank?.beats;
      const i=Math.floor(t*25);
      this.lift=reduced||!beats ? 0 : (beats[i]*.72+beats[Math.max(0,i-1)]*.28)/118;
      audio.syncFrog?.("laugh",elapsed);
    }

    view(game){
      // The king is a bust and this sheet is a whole figure. Register the two
      // painted silhouettes at the crown and shoulders, not at the window sill.
      const {frame}=this,{milkFrog:art,boss}=Dario.art;
      const bossScale=this.height/160,scale=bossScale*boss.idleWidth/art.idleWidth;
      const crown=POSES.boss.bottom-this.height+boss.idleTop*bossScale;
      // Keep the face in the opening when tucked up or bent over.
      const offset=frame===7?-26:frame===6?-10:frame===3?-12:
        frame===1 && this.phase==="hop"?12:0;
      const {x,y}=game.project(this.x,crown+offset-this.lift,"skyline");
      const mirror=(this.facing<0)!==(frame===6||frame===7);
      return {x,y,atlas:this.type,pose:art.poses[frame],frame,mirror,
        left:x-art.cell[0]*scale/2,top:y-art.idleTop*scale,scale};
    }
  }

  class Game {
    constructor(character, audio) {
      this.character = character;
      this.audio = audio;
      this.aim = { x: 338, y: 108 };
      this.pointer = { ...this.aim };
      this.screenPointer = { ...this.aim };
      this.keys = new Set();
      this.crt = true;
      this.title = new Dario.TitleState();
      this.reset();
      this.mode = "menu";
    }

    reset() {
      this.audio.stopVoices?.();
      this.keys.clear();
      this.camX = this.camY = 0;
      this.lightMode = this.character.id==="deepseek" ? "cycle" : "day";
      this.lightClock = undefined;
      this.paused=false;
      this.lossCause=null;
      this.bossDebut=null;
      this.bossEngaged=false;
      this.bossDefeated=false;
      this.frog=null;
      this.frogAt=Infinity;
      this.frogSeen=false;
      this.player = { x: START_X, hp: this.character.maxHp, power: 0, facing: 1, step: 0, stride: 0, lean: 0, leanV: 0, weaponView: 0, recoil: 0, recoilHoldUntil: 0, cooldown: 0 };
      this.stock = OPEN;
      this.escapedCount = 0;
      this.tape = [{ t: 0, price: OPEN }];
      this.enemies = [];
      this.projectiles = [];
      this.particles = [];
      this.heatImpact = null;
      this.labels = [];
      this.beams = [];
      this.wallSparks = [];
      this.drops = [];
      this.intro = 0;
      this.nextCue = 0;
      this.time = 0;
      this.matchLimit = MATCH_DURATION;
      this.closeReason = null;
      this.resultTime = 0;
      this.stamped = false;
      this.spawnTimer = .52;
      this.bossTimer = 0;
      this.nextAirAt = 23;
      this.crashCloud = null;
      this.spawnCount = 0;
      this.lastType=null;
      this.nextFormAt=0;
      this.drySince=null;
      this.firstAid=false;
      this.creditAt=0;
      this.stats={shots:0,hits:0,criticals:0,forms:0,skills:0,credits:0,air:false};
      this.impacts=[];
      this.lastStrike=null;
      this.priceMove=null;
      this.kills = 0;
      this.combo = 0;
      this.bestCombo = 0;
      this.hurtUntil = 0;
      this.hitPoseUntil = 0;
      this.kycUntil = 0;
      this.rateUntil = 0;
      this.rateCooling = false;
      this.wallZones = [];
      this.popeBarrier = null;
      this.popeBreakAt = -Infinity;
      this.popeBreakFrame = 0;
      this.wallBreaks = [];
      this.waves = [];
      this.stampLandings = [];
      this.shieldBreaks=[];this.shieldIndex=0;this.guardAimUntil=0;
      this.ejection = null;
      this.fastUntil = 0;
      this.office = new Dario.Office(this);
      const q=this.character.quota;
      this.tokens={...q,degradation:1};
      this.refillTokens();
      this.ultimateHeld=false;
      this.ultimateHintUntil=0;
      this.priceWarUntil=0;
      this.quotaNoticeUntil=0;
      this.down = false;
      this.kyc = null;
      this.closingPhone = null;
      this.flashAt = -Infinity;
      this.sweep = null;
      this.cameo = null;
      this.cameoDeck = [];
      this.cameoQueue = [];
      this.mallets = [];
      this.shake = 0;
      this.flash = 0;
      this.skillStarted=this.skillUntil=this.jamUntil=this.refusalUntil=0;
      this.twins=null;
      this.character.init?.(this);
    }

    returnHome() {
      this.reset();
      this.title.reset();
      this.mode="menu";
      this.audio.reset();
    }

    start(marketTime = 0, character=this.character) {
      this.character=character;
      this.reset();
      this.ipoMarketStart = marketTime;
      this.ipoFlashSeed = (Date.now()%1009)/1009;
      this.ipoAim = {...this.screenPointer};
      this.frogAt=this.frogPreview ? .4 : frogRoll()<.2 ? 7.5 : Infinity;
      this.mode = "intro";
      this.audio.reset();
    }

    skipIntro() {
      if (this.mode !== "intro") return;
      this.audio.stopIntro?.();
      this.audio.beginRound?.();
      this.mode = "arena";
    }

    finish(mode, reason = "zero") {
      if(this.mode!=="arena")return;
      if(this.kyc?.step==="ban" && this.time<this.kyc.deadline && reason!=="bell")return;
      if(mode==="win"){
        this.closeReason=reason;
        this.stock=reason==="zero"?0:Math.max(.01,Math.round(this.stock*100)/100);
        const last=this.tape[this.tape.length-1];
        if(last.t!==this.time || last.price!==this.stock)this.tape.push({t:this.time,price:this.stock});
      }
      if (mode==="lose") {
        if(this.kyc?.step==="ban")this.lossCause="kyc";
        this.audio.stopVoices?.();
      }
      this.audio.stopFrog?.();
      this.frog=null;
      this.audio.stopGuest?.();
      this.mallets.length=0;
      this.audio.stopSkillMusic?.();
      this.audio.fadeMusic?.(.13);
      this.mode = mode;
      this.releaseUltimate();
      this.kyc = null;
      this.closingPhone = null;
      this.flashAt = -Infinity;
      this.down = false;
      this.keys.clear();
      this.resultTime = 0;
      if (mode === "win") this.audio.play(reason==="bell"?"closingBell":"win");
    }

    changePrice(delta, source) {
      if (this.mode !== "arena") return 0;
      const previous = this.stock;
      this.stock = Math.max(0, stable(this.stock + delta));
      this.audio.setVoicePrice?.(this.stock);
      if(delta<0)this.audio.priceDrop?.(previous,this.stock);
      const actual = decimal(this.stock - previous);
      if (actual) this.tape.push({ t: this.time, price: this.stock });
      if(source && actual)this.priceMove={at:this.time,amount:actual};
      if (source) {
        const text = (actual < 0 ? "−$" : "+$") + Math.abs(actual).toFixed(Number.isInteger(actual) ? 0 : 2);
        this.label(source.x, source.y, text, actual < 0 ? "#94ff72" : "#ff7266", 1.05);
      }
      if (this.stock === 0) this.finish("win");
      return actual;
    }

    moodSpeed() {
      if (this.stock < 20) return .7;
      if (this.stock < 50) return .8;
      return this.stock < OPEN ? .9 : 1;
    }

    get circuitBreaker() { return this.stock >= 200; }

    get timeLeft() { return Math.max(0,this.matchLimit-this.time); }

    get closingIssue() {
      const cents=Math.round(this.stock*100);
      const level=this.stock===0?0:cents<5000?1:cents<10000?2:3;
      const rating=level ? level+2 : this.time<45-EPS && this.player.hp>=2 ? 0 : this.bestCombo>=5 ? 1 : 2;
      return {...CLOSING_EDITIONS[level],level,rating,photo:level?"darioClosing":"darioCry",frame:Math.max(0,level-1)};
    }

    get tier() { return Math.floor(this.time / 30); }
    get driftPerSec() { return .22 + Math.min(this.escapedCount, 6) * .08 + this.tier * .06; }
    get enemyLimit() { return this.time >= 120 ? 7 : this.time >= 60 ? 6 : 5; }

    advanceMarket(dt) {
      const end = stable(this.time + dt);
      while (this.time < end) {
        const sample = (Math.floor(this.time * 2) + 1) / 2;
        const next = Math.min(end, sample);
        this.stock = stable(this.stock + this.driftPerSec * (next - this.time));
        this.time = next;
        if (next === sample) this.tape.push({ t: next, price: this.stock });
      }
      this.audio.setVoicePrice?.(this.stock);
    }

    hornSites(filter, facing) {
      return Dario.hornPerches.filter(perch => {
        const {zone,x,height,width,bottom}=perch, direction=x<W/2?1:-1;
        if ((filter && filter!==zone && filter!==perch.group) || (facing && facing!==direction)) return false;
        if (!this.office.available(perch.owner) || !this.siteFree(zone,x)) return false;
        return this.attackOrigin({type:"agi",zone,x,perch,height,width,top:bottom-height,facing:direction});
      });
    }

    siteFree(zone, x) {
      return this.enemies.every(e => e.zone !== zone || e.dead || e.gone || Math.abs(e.x-x)>45);
    }

    indoorSite(type) {
      const zones = FOES[type].zones;
      const first = Math.floor(Math.random()*zones.length);
      for (let i=0; i<zones.length; i++) {
        const zone = zones[(first+i)%zones.length], pose=POSES[zone];
        if (type==="runner") {
          const edges = [-29,W+29].filter(x=>this.siteFree(zone,x));
          if (edges.length) return {zone,x:choose(edges)};
          continue;
        }
        const [lo,hi]=pose.range, count=hi-lo+1, start=Math.floor(Math.random()*count);
        const direction=Math.random()<.5 ? 1 : -1;
        for (let step=0;step<count;step++) {
          const x=lo+(start+direction*step+count)%count;
          if (!this.siteFree(zone,x)) continue;
          const raised={type,zone,x,facing:x<W/2?1:-1,top:pose.bottom-pose.height,
            width:pose.width,height:pose.height};
          if (this.attackOrigin(raised)) return {zone,x};
        }
      }
      return null;
    }

    spawn(type, siteOrVariant, ambushFacing) {
      if (type==="runner" && this.stock<=OPEN || type==="boss" && this.stock<BOSS_PRICE && (this.bossDebut!==null || this.time<BOSS_DEBUT)) return null;
      if (type==="superman" || type==="boss") {
        if (this.enemies.some(e=>!e.gone && (e.type==="superman" || e.type==="boss"))) return null;
        if (type==="superman") return this.spawnFlyer(ambushFacing);
      }
      const spec = FOES[type];
      const site = type==="boss" ? {zone:"boss",x:this.frog?.stopX>W/2 ? W-POSES.boss.x : POSES.boss.x}
        : type==="safety" && siteOrVariant==="opener" ? {zone:"mid",x:this.player.x>240?184:296}
        : type==="agi" ? choose(this.hornSites(siteOrVariant,ambushFacing)) : this.indoorSite(type);
      if (!site) return null;
      const {zone,x}=site, pose=type==="agi"?site:POSES[zone], fromLeft=x<W/2;
      const hp = spec.hp;
      const enemy = {
        type, zone, lane: POSES[zone].lane, spec, baseX: x, x, groundFoot: pose.bottom, top: pose.bottom, cover: pose.cover,
        width: pose.width, height: pose.height, hp, maxHp: hp,
        age: 0, movementAge: 0, duration: spec.stay, throwAt: nextAttack(type,"first",this.stock,siteOrVariant==="opener"),
        attackCount: 0, hit: 0, taunt: 0, dead: 0, facing: fromLeft ? 1 : -1
      };
      if (Dario.art[type].tealAtlas) enemy.outfit = rollOutfit();
      if (type === "agi") {
        enemy.facing = x < W/2 ? 1 : -1;
        enemy.perch = site;
        enemy.cover = site.lip;
        enemy.throwAt = HORN_FIRE;
      }
      if (Dario.art[type].patrol) {
        const aisle = this.patrolStop(enemy, 0);
        const crossing = this.patrolStop(enemy, 1);
        enemy.route = [aisle, crossing, x];
        enemy.leg = 0;
        enemy.pause = .27;
        enemy.walkPhase = 0;
        enemy.walking = false;
        enemy.facing = Math.sign(aisle-x);
      }
      this.enemies.push(enemy);
      if (type === "boss") {
        if(this.bossDebut===null){
          this.bossDebut=this.time;
          // Keep a small lead for trading below the opening price.
          if(this.stock<OPEN)enemy.throwAt+=.35;
        }
        enemy.variant = siteOrVariant === "king" || siteOrVariant === "pope"
          ? siteOrVariant : Math.random() < .5 ? "king" : "pope";
        this.flash = .42;
        this.audio.play("alarm");
      }
      if (type==="boss") this.speak(enemy.variant==="pope" ? "boss_pope" : "boss_king");
      if (type==="runner") this.speak("bullish","sprint");
      return enemy;
    }

    speak(clip, action) {
      this.audio.perform?.("dario_"+clip, this.stock, action);
    }

    spawnWave(dt) {
      this.spawnTimer -= dt * Math.min(1.5, 1 + this.tier * .12) * (this.circuitBreaker ? 1.18 : 1);
      this.bossTimer = Math.max(0, this.bossTimer - dt);
      const active = () => this.enemies.filter(e => !e.dead && !e.gone).length;
      if (active() >= this.enemyLimit) return;
      // The first boss can also arrive on a falling market. A queued flyer waits for clear sky.
      if (!this.bossTimer && (this.bossDebut===null || this.time<this.nextAirAt) && (this.stock>=BOSS_PRICE || this.bossDebut===null && this.time>=BOSS_DEBUT)
          && this.spawn("boss")) this.bossTimer=13;
      if (active()>=this.enemyLimit) return;
      if (this.time>=this.nextAirAt) {
        const flyer=this.spawn("superman");
        if (flyer) {
          flyer.firstPass=this.nextAirAt===23;
          this.stats.air=true;
          this.nextAirAt=Infinity;
        }
      }
      if (this.spawnTimer > 0 || active() >= this.enemyLimit) return;
      let type=FIRST_WAVE[this.spawnCount];
      if (!type) {
        const tier=this.circuitBreaker?3:this.stock>=BOSS_PRICE?2:this.stock>OPEN?1:0;
        const weights=SPAWN_WEIGHTS[tier].map((weight,i)=>{
          const kind=SPAWN_POOL[i];
          if(kind==="kyc" && (this.kyc || this.time<this.nextFormAt || this.time<this.kycUntil))return 0;
          return this.lastType===kind ? weight*.25 : weight;
        });
        let ticket=Math.random()*weights.reduce((sum,w)=>sum+w,0);
        type=SPAWN_POOL[weights.findIndex(w=>(ticket-=w)<0)];
      }
      const foe=this.spawn(type,this.spawnCount===0?"opener":undefined) || this.spawn("safety");
      if(!foe){this.spawnTimer=.15;return;}
      this.lastType=foe.type;
      if(foe.type==="kyc")this.nextFormAt=this.time+6;
      const gap=OPENING_GAPS[this.spawnCount++];
      const pace=this.time<16?1.94:this.time<36?1.73:1.52;
      this.spawnTimer=gap ?? (this.stock>=BOSS_PRICE?1.16+Math.random()*.49:pace+Math.random()*.52);
    }

    patrolStop(enemy, leg) {
      if (leg === 2) return enemy.baseX;
      const fromHome = p => enemy.baseX < W/2 ? p : W-p;
      const [left,right] = POSES[enemy.zone].patrolRange;
      const preferred = enemy.zone==="near"
        ? fromHome(leg===0 ? 145+Math.random()*66 : 259+Math.random()*86)
        : fromHome(leg===0 ? 199+Math.random()*15 : 256+Math.random()*21);
      const others = this.enemies.filter(e => e !== enemy && e.zone === enemy.zone && e.route && !e.dead && !e.gone);
      let best = preferred, clearance = -1;
      for (const offset of [0,-8,8,-16,16,-24,24,-32,32,-40,40,-48,48]) {
        const x = clamp(preferred + offset, left, right);
        const gap = Math.min(...others.map(e => Math.abs(e.route[e.leg] - x)));
        if (gap >= PATROL_GAP) return x;
        if (gap > clearance) { best = x; clearance = gap; }
      }
      return best;
    }

    patrol(enemy, dt, mood) {
      enemy.walking = false;
      const stepSpeed = PATROL_SPEED[enemy.type]*mood;
      if (!enemy.returning && enemy.duration-enemy.age <= Math.abs(enemy.x-enemy.baseX)/stepSpeed + .55) {
        enemy.returning = true;
        enemy.leg = 2;
        // The last throw needs the remaining stop time on the way back.
        enemy.taunt = 0;
        enemy.pause = 0;
      }
      if (enemy.readyAt != null || enemy.attackPose > this.time || enemy.hit > 0 || enemy.taunt > 0) return;
      if (enemy.pause > 0) {
        enemy.pause = Math.max(0, enemy.pause-dt);
        return;
      }
      const distance = enemy.route[enemy.leg]-enemy.x;
      // Yield before a walking or stationary colleague, including during wind-up.
      const direction = Math.sign(distance);
      let room = Infinity;
      for (const other of this.enemies) {
        if (other === enemy || other.zone !== enemy.zone || !other.route || other.gone || other.dead) continue;
        const ahead = (other.x-enemy.x)*direction;
        if (ahead > 0) room = Math.min(room, Math.max(0,ahead-PATROL_GAP));
      }
      const travel = Math.min(Math.abs(distance), stepSpeed*dt);
      const dx = direction * Math.min(travel, room);
      if (dx) {
        enemy.x += dx;
        enemy.facing = Math.sign(dx);
        enemy.walkPhase += Math.abs(dx)/(enemy.height*.40);
        enemy.walking = true;
      }
      if (room < travel && !enemy.returning) {
        enemy.pause = .15;
        if (direction*(enemy.baseX-enemy.x) < 0) enemy.leg = 2;
        else enemy.route[enemy.leg] = clamp(enemy.x-direction*PATROL_GAP, ...POSES[enemy.zone].patrolRange);
        return;
      }
      if (Math.abs(dx) < Math.abs(distance) || enemy.returning) return;
      enemy.pause = .14 + Math.random()*.15;
      if (enemy.leg === 1 && enemy.throwAt > enemy.age + .4) {
        enemy.taunt = enemy.pause;
        enemy.tauntLine = "就这？";
        this.speak("taunt");
      }
      enemy.leg = (enemy.leg+1)%enemy.route.length;
      enemy.route[enemy.leg] = this.patrolStop(enemy, enemy.leg);
    }

    updateHornAmbush(enemy) {
      const floor = enemy.perch.bottom;
      enemy.top = floor - enemy.height * easeOutBack(enemy.age / HORN_RISE);
      if (enemy.age + 1e-9 >= enemy.throwAt) {
        const fireAt = enemy.throwAt;
        enemy.throwAt = Infinity;
        if (this.launchAttack(enemy, this.time - Math.max(0, enemy.age-fireAt))) {
          enemy.attackCount++;
          enemy.duration = fireAt + HORN_HOLD + HORN_RETREAT;
        }
      }
      const t = clamp((enemy.age - (enemy.duration-HORN_RETREAT)) / HORN_RETREAT, 0, 1);
      enemy.top += enemy.height * t*t*(3-2*t);
      if (enemy.age + 1e-9 >= enemy.duration) this.escapeEnemy(enemy);
    }

    escapeEnemy(enemy) {
      this.releasePillars(enemy);
      enemy.gone = true;
      if(enemy.type==="runner" && (this.stock>=136 || this.stock<OPEN))this.speak("bullish");
      this.speak("escape");
      this.escapedCount++;
      const x = this.enemyView(enemy).x;
      this.label(clamp(x, 49, W-49), Math.max(45, enemy.top-12), "新一轮融资！", "#ff8b78", .92);
      this.changePrice(enemy.spec.escape, { x:clamp(x,36,W-36), y:Math.max(57,enemy.top+2) });
    }

    spawnFrog(side=frogRoll()<.5?1:-1){
      if(this.frogSeen || this.mode!=="arena" || this.paused)return null;
      const flyer=this.enemies.find(e=>e.type==="superman" && !e.dead && !e.gone);
      // Use the window in front of the current rail position. Leave the roof
      // and the other window available to the two bosses and the flyer.
      const boss=this.enemies.find(e=>e.type==="boss" && !e.gone);
      const left=flyer ? flyer.stopX>W/2 : boss ? boss.x>W/2 : this.player.x<=W/2;
      const stop=left?clamp(this.player.x,149,161):clamp(this.player.x,334,339);
      this.frogSeen=true;
      this.frogAt=Infinity;
      this.frog=new MilkFrog(side,stop);
      return this.frog;
    }

    spawnFlyer(side) {
      const facing=side || (this.frog && !this.frog.dead ? (this.frog.stopX<W/2?-1:1) : Math.random()<.5 ? 1 : -1);
      const leftStop=136+Math.random()*35, baseY=56+Math.random()*9;
      const x=facing>0 ? -40 : W+40;
      const spec=FOES.superman;
      const e={type:"superman",spec,zone:"air",lane:"far",facing,x,baseX:x,baseY,top:baseY,
        stopX:facing>0 ? leftStop : W-leftStop,height:62,width:62,cover:143,
        hp:spec.hp,maxHp:spec.hp,age:0,hit:0,dead:0,phase:"enter",banCount:0,lockX:null};
      this.enemies.push(e);
      return e;
    }

    updateFlyer(e,dt) {
      if (e.dead) {
        e.dead+=dt;
        e.top=e.fallFrom+12*e.dead+142*e.dead**2;
        e.x=e.fallX+2.5*Math.sin(e.dead*28);
        if (e.top>=143) {
          e.gone=true;
          this.crashCloud={x:e.x,at:this.time};
          this.audio.play("skyCrash");
        }
        return;
      }
      const age=e.age+=dt;
      e.hit=Math.max(0,e.hit-dt);
      if (age<1.25) {
        const t=age/1.25;
        e.x=e.baseX+(e.stopX-e.baseX)*(1-(1-t)**2);
        e.top=e.baseY+5*Math.sin(t*2*Math.PI);
        return;
      }
      e.x=e.stopX;
      e.top=e.baseY+2*Math.sin((age-1.25)*3);
      // One lock per pass. The player can move away for the full charge interval.
      if (e.phase==="enter") e.phase="hover";
      if (e.phase==="hover" && age>=HEAT.chargeAt) {
        e.phase="laserCharge"; e.lockX=this.player.x;
        this.audio.play("skyCharge");
      }
      if (e.phase==="laserCharge" && age>=HEAT.fireAt) {
        e.phase="laserFire";
        this.audio.play("skyLaser");
        this.startHeatImpact(e.lockX, this.time - (age - HEAT.fireAt));
        this.shake = Math.max(this.shake, .08);
        this.projectileHit({type:"heat",toX:e.lockX,radius:HEAT.radius});
      }
      if (e.phase==="laserFire" && age>=HEAT.offAt) { e.phase="banLoop"; e.lockX=null; }
      while (e.phase==="banLoop" && e.banCount<3 && age>=3.4+1.55*e.banCount) {
        e.banCount++;
        e.throwUntil=age+.30;
        const hand=this.flyerPoint(e,Dario.art.superman.release,5);
        this.throwTo(e,"ban",this.player.x,13,1.32,this.unproject(hand.x,hand.y,"skyline"));
        this.audio.play("ban");
      }
      if (age>=7.64) {
        e.phase="leave";
        const t=clamp((age-7.64)/1.17,0,1);
        const end=e.facing>0 ? W+40 : -40;
        e.x=e.stopX+(end-e.stopX)*t*t;
        e.top+=4*Math.sin(t*Math.PI*2);
        if (t===1) this.escapeEnemy(e);
      }
    }

    startHeatImpact(x, start) {
      // Sample once per discharge. Rendering and refresh rate never consume gameplay randomness.
      const sparks = Array.from({length:9}, (_, i) => {
        const side = i % 2 ? 1 : -1;
        return {
          offset: side * Math.random() * 3,
          vx: side * (24 + Math.random() * 42),
          vy: -34 - Math.random() * 40,
          delay: Math.max(0, i - 1.75 + Math.random() * .75) * .048,
          life: .24 + Math.random() * .16
        };
      });
      this.heatImpact = {x, start, end:start + (HEAT.offAt - HEAT.fireAt), sparks};
    }

    flyerView(e,frame) {
      const art=Dario.art.superman;
      if (frame==null) {
        if (e.dead) frame=7;
        else if (e.hit>0) frame=6;
        else if (e.phase==="enter" || e.phase==="leave") frame=Math.floor(e.age*7)%2;
        else if (e.phase==="laserCharge") frame=3;
        else if (e.phase==="laserFire") frame=4;
        else frame=e.throwUntil>e.age ? 5 : 2;
      }
      const kick=e.dead?0:clamp((e.hit-.22)/.18,0,1);
      const {x,y}=this.project(e.x-e.facing*2.5*kick,e.top-1.4*kick,"skyline"), scale=e.height/art.referenceHeight;
      return {x,y,left:x-art.cell[0]*scale/2,top:y,scale,frame,mirror:e.facing<0,
        atlas:"superman",pose:art.poses[frame]};
    }

    flyerPoint(e,[u,v],frame) {
      const view=this.flyerView(e,frame);
      return {x:view.left+(view.mirror?Dario.art.superman.cell[0]-u:u)*view.scale,
        y:view.top+v*view.scale};
    }

    updateEnemy(enemy, dt) {
      if (enemy.gone) return;
      if (enemy.type==="superman") { this.updateFlyer(enemy,dt); return; }
      if (enemy.dead) {
        enemy.dead += dt;
        return;
      }
      if (enemy.chargeHitAt != null && this.time - enemy.chargeHitAt >= .32) enemy.chargeHitAt = null;
      enemy.age += dt;
      // Advance just the pending attack clock, including attacks already scheduled at $199.
      if (this.circuitBreaker && enemy.throwAt > enemy.age && Number.isFinite(enemy.throwAt)) enemy.throwAt -= dt * .18;
      enemy.hit = Math.max(0, enemy.hit - dt);
      enemy.taunt = Math.max(0, enemy.taunt - dt);
      if (enemy.type === "agi") {
        this.updateHornAmbush(enemy);
        return;
      }
      const speed = this.moodSpeed();
      const pose = POSES[enemy.zone];
      const isBoss = enemy.type === "boss";
      enemy.movementAge += dt * speed;
      const show = clamp(enemy.movementAge / (isBoss ? 1.36 : .27), 0, 1);
      const q = show - 1;
      const pop = isBoss ? 1 + q ** 3 : 1 + 2.35 * q ** 3 + 1.35 * q ** 2;
      enemy.top = pose.bottom - enemy.height * pop;
      if (enemy.variant === "pope" && !enemy.consecrated && enemy.age >= POPE_SEAL.landAt) {
        enemy.consecrated = true;
        enemy.attackPose = this.time + .52;
        this.popeBarrier = enemy;
        this.resolveRail();
        this.pillarImpact(false);
      }
      if (enemy.type === "runner") {
        const distance = 155 * speed * dt * enemy.facing;
        enemy.x += distance;
        const stride = Math.floor(enemy.movementAge * RUN_FRAMES_PER_SECOND);
        if (stride % 2 === 0 && stride !== enemy.lastFootfall && show === 1 && !enemy.hit && !enemy.taunt) {
          enemy.lastFootfall = stride;
          const life = .31;
          this.particles.push({ kind: "dust", lane: enemy.lane, x: enemy.x - enemy.facing * 16,
            y: enemy.top + enemy.height - 1, vx: -enemy.facing * 29, vy: -48, w: 1.45, life, duration: life });
        }
        if (enemy.x < -38 || enemy.x > W + 38) enemy.age = enemy.duration;
        // Slower runners still get a chance to cross the whole stage.
        if (enemy.age >= enemy.duration && enemy.x >= -38 && enemy.x <= W + 38) {
          enemy.duration += .42;
        }
      } else if (Dario.art[enemy.type].patrol) {
        this.patrol(enemy, dt, speed);
      } else if (!isBoss) {
        enemy.top += Math.sin(enemy.movementAge * 2.8) * 1.5;
      }
      if (enemy.age >= enemy.duration) {
        this.escapeEnemy(enemy);
        return;
      }
      if (enemy.spec.attack && enemy.age >= enemy.throwAt) {
        if (enemy.route) {
          if (enemy.hit || enemy.taunt || !this.attackOrigin(enemy)) {
            enemy.readyAt = null;
            enemy.attackPose = 0;
            return;
          }
          if (enemy.readyAt == null) {
            enemy.readyAt = enemy.age + THROW_WINDUP;
            enemy.attackPose = this.time + THROW_WINDUP + .08;
            return;
          }
          if (enemy.age < enemy.readyAt) return;
          enemy.readyAt = null;
        }
        if (this.launchAttack(enemy)) {
          enemy.attackCount++;
          enemy.throwAt = enemy.age + nextAttack(enemy.type,"repeat",this.stock);
        }
      }
    }

    launchAttack(enemy, at = this.time) {
      const { attack } = enemy.spec;
      const origin = this.attackOrigin(enemy);
      if (!attack || !origin) return false;
      enemy.attackPose = at + THROW_POSE;
      enemy.speakUntil = at + (attack === "wave" ? HORN_HOLD : .78);
      const aim = this.player.x;
      if (attack === "wave") {
        enemy.attackPose=at+HORN_HOLD;
        enemy.hornPose=this.stock<OPEN ? "sadAttack" : "attack";
        enemy.hornBurst={...origin,at,plane:enemy.perch.plane,height:enemy.height,rightward:enemy.facing>0,
          sourceX:enemy.x,aimX:aim,pushed:0,travel:null,stopped:false};
        this.waves.push(enemy.hornBurst);
      } else if (attack === "boss" && this.popeBarrier === enemy) {
        const stamp = enemy.attackCount % 2 === 0;
        const radius = stamp ? 48 : 65;
        const [lo,hi] = this.freeRail().find(([a,b]) => a <= aim && aim <= b);
        const left = aim < (lo+hi)/2;
        const target = stamp ? aim : left ? lo+20 : hi-20;
        // Leave at least 18 walkable pixels on the opposite side of this same span.
        const half = impactHalfWidth({radius});
        const center = left ? Math.min(target,hi-half-18) : Math.max(target,lo+half+18);
        this.throwTo(enemy,stamp ? "stamp" : "sweep",center,radius,stamp ? 1.41 : 1.33,origin);
      } else if (attack === "boss") {
        if (enemy.attackCount % 2 === 0) {
          this.throwTo(enemy, "stamp", aim, 61, 1.41, origin);
        } else {
          const center = aim < W / 2 ? 192 : 288;
          this.throwTo(enemy, "sweep", center, 95, 1.33, origin);
        }
      } else if (attack === "wall") {
        this.throwTo(enemy, "wall", aim, 29, 1.45, origin);
      } else {
        this.throwTo(enemy, attack, aim, attack === "kyc" ? 12 : 13, attack === "kyc" ? .98 : 1.04, origin);
      }
      const call = attack==="boss" ? (enemy.variant==="pope" ? "boss_pope" : "boss_king")
        : {ban:"safe",kyc:"verify",wall:"asl",rate:"limit",wave:"agi"}[attack];
      if(call)this.speak(call);
      if(attack==="boss" && enemy.attackCount%2)this.audio.play("sweep");
      this.audio.play(attack==="wave" ? "horn" : attack==="kyc" ? "kyc" : "ban");
      return true;
    }

    attackOrigin(enemy) {
      if (enemy.dead || enemy.gone) return null;
      if (!enemy.perch && enemy.zone === "mid" && (enemy.x < MID_CLEAR.left || enemy.x > MID_CLEAR.right)) return null;
      const view = this.enemyView(enemy, "attack");
      const sprite=Dario.art[view.atlas];
      const tip=sprite.hornTips?.[view.frame] || (view.pose==="sadAttack" ? sprite.sadRelease : sprite.release);
      if (enemy.variant === "pope" && tip) {
        const scale = enemy.height/160;
        return this.unproject(view.x+(tip[0]-90)*scale,view.top+tip[1]*scale,"skyline");
      }
      const xOrigin=tip ? view.left+(view.mirror?sprite.cell[0]-tip[0]:tip[0])*view.scale : view.x;
      const yOrigin=tip ? view.top+tip[1]*view.scale : view.y+enemy.height*.35;
      const origin = this.unproject(xOrigin, yOrigin, enemy.perch?.plane ?? ZONE_LAYER[enemy.zone]);
      if (enemy.perch) {
        const head=this.headbox(enemy,view);
        return head.h>=3 && origin.y+2<enemy.perch.lip ? origin : null;
      }
      const racks = Dario.rackCover[enemy.zone];
      if (racks?.length) {
        const head = this.headbox(enemy, view);
        if (head.h < 3) return null;
        const lip = this.office.bands[enemy.zone].find(b => origin.x >= b.left && origin.x <= b.right);
        if (lip && origin.y + 2 >= lip.lip) return null;
        const points = [[xOrigin,yOrigin],[head.x,head.y+head.h/2],[head.x+head.w,head.y+head.h/2]];
        if (racks.some(r => this.office.available(r.owner) && points.some(([x,y]) => {
          const p = this.unproject(x,y,r.plane);
          return p.x >= r.left-3 && p.x <= r.right+3 && p.y >= r.top-3 && p.y <= r.bottom+3;
        }))) return null;
      }
      return origin;
    }

    throwTo(enemy, type, x, radius, duration, origin = this.attackOrigin(enemy)) {
      if (!origin) return;
      const velocity = THROW_SPEED * (this.stock > OPEN ? 1.25 : 1) * Math.min(1.24, 1 + this.tier * .06);
      const depth=ZONE_DEPTH[enemy.zone], aim=this.player.x;
      const wall=type==="wall", half=impactHalfWidth({radius,type});
      let toX=wall?this.wallCenter(x):clamp(x,102,378);
      let flight=duration/velocity, dodge=0;
      if(!wall){
        // Aim into the player's own corridor, never at the inaccessible side of a wall.
        const [lo,hi]=this.currentRail();
        // Keep consecutive warnings compatible while the previous lane is still reachable.
        const last=this.projectiles.find(p=>p.dodge && p.age<p.duration);
        const room=last?.dodge===1 ? hi-aim : aim-lo;
        const right=last && room>=half+3 ? last.dodge>0 : aim<(lo+hi)/2;
        const sign=right?1:-1;
        const speed=this.warningSpeed();
        const limit=right?hi-18:lo+18;
        const edge=right?Math.min(limit,aim+speed*1.2):Math.max(limit,aim-speed*1.2);
        if(type==="stamp" || type==="sweep"){
          toX=right?Math.min(toX,edge-half):Math.max(toX,edge+half);
        }
        // Two input frames plus 200 ms reaction. The inclusive edge is still dangerous.
        const distance=Math.abs(toX-aim)>half?0:Math.max(0,half+(toX-aim)*sign+3);
        flight=Math.max(flight,.29+distance/speed);
        dodge=sign;
        for(const p of this.projectiles){
          if(!p.dodge || p.age>=p.duration)continue;
          // A later slowdown must not invalidate a previously announced route.
          if(type==="rate")flight=Math.max(flight,p.duration-p.age+.04);
          if(p.dodge!==sign){
            // Allow a reversal after the first impact, even from the far edge.
            const from=sign>0 ? lo : hi;
            flight=Math.max(flight,p.duration-p.age+.29+Math.max(0,half+3+(toX-from)*sign)/speed);
          }
        }
      }
      this.projectiles.push({
        type, pope:enemy.variant==="pope", zone:enemy.zone, fromX:origin.x, fromY:origin.y,
        toX, radius, duration:flight, age:0, depth, dodge, fixed:wall
      });
    }

    warningSpeed(){
      const limited=this.time<this.rateUntil || this.projectiles.some(p=>p.type==="rate");
      // GPT can overheat while a warning is visible.
      return this.character.moveSpeed*(limited?.5:1)*(this.character.id==="gpt"?.6:1);
    }

    currentRail(){
      const x=this.player.x;
      return this.freeRail().find(([a,b])=>a<=x && x<=b);
    }

    freeRail() {
      const [left,right] = this.popeBarrier ? [POPE_SEAL.left,POPE_SEAL.right] : [115,365];
      const spans = [];
      let cursor = left;
      for (const wall of [...this.wallZones].sort((a,b)=>a.left-b.left)) {
        if (wall.right <= cursor || wall.left >= right) continue;
        if (cursor < wall.left) spans.push([cursor,wall.left]);
        cursor = Math.max(cursor,wall.right);
      }
      if (cursor < right) spans.push([cursor,right]);
      return spans;
    }

    pillarImpact(breaking) {
      for (const x of [POPE_SEAL.left-16,POPE_SEAL.right+16]) this.scatter(x,253,18,["#fff2b6","#e6b046","#b43a32","#978989"],.48);
      this.shake = Math.max(this.shake,breaking ? .10 : .16);
      if(!breaking)this.speak("boss_pope","slam");
      this.audio.play(breaking ? "wallBreak" : "popeLand");
      if (!breaking) this.label(240,207,"区域封锁! "+(POPE_SEAL.right-POPE_SEAL.left)+" PX","#ffe29a",1.15);
    }

    releasePillars(enemy) {
      if (this.popeBarrier !== enemy) return;
      this.popeBarrier = null;
      this.popeBreakAt = this.time;
      this.popeBreakFrame = Math.floor(Math.max(0,enemy.age-POPE_SEAL.landAt)/POPE_SEAL.frameTime)%4;
      this.pillarImpact(true);
    }

    moveOnRail(delta) {
      const p=this.player, start=p.x;
      const span=this.freeRail().find(([lo,hi])=>lo<=start && start<=hi);
      if (span) p.x=clamp(start+delta,...span);
      return p.x-start;
    }

    playerDrawX() {
      if (!this.ejection) return this.player.x;
      const t=clamp((this.time-this.ejection.at)/.16,0,1);
      return this.player.x+this.ejection.offset*(1-t)**2;
    }

    wallCenter(x) {
      // Anchor edge walls to the rail before drawing their first warning.
      const lo=this.popeBarrier?135:115,hi=480-lo;
      if(x<lo+100)return 155;
      if(x>hi-100)return 325;
      return x;
    }

    landWall(toX,fixed=false) {
      const left=(fixed?toX:this.wallCenter(toX))-40;
      const x=this.player.x;
      // If a new wall cuts the indicated escape route, it shatters on impact.
      if(this.projectiles.some(p=>{
        if(!p.dodge || p.age>=p.duration)return false;
        const end=p.toX+p.dodge*(impactHalfWidth(p)+3);
        return left<Math.max(x,end) && left+80>Math.min(x,end);
      }) || this.enemies.some(e=>e.phase==="laserCharge")){
        this.breakWall({left,right:left+80},this.time);
        return;
      }
      this.wallZones.push({left,right:left+80,until:this.time+4});
      this.resolveRail();
      this.scatter(left+40,259,14,["#bb783a","#e8ba67","#f8dc94"],.8);
      if(this.wallZones.some(z=>z.left===left))this.label(left+40,224,"区域封锁!","#f1c578",.85);
      this.shake=Math.max(this.shake,.10);
    }

    resolveRail() {
      const survivable = spans => {
        if(!spans.length || spans.some(([lo,hi])=>hi-lo<60))return false;
        // Never cut across an announced dodge. Pillars and walls can overlap.
        const airborne=this.projectiles.filter(p=>p.type!=="wall" && p.duration>p.age);
        if(this.enemies.some(e=>e.phase==="laserCharge"))return false;
        return spans.every(([lo,hi])=>airborne.every(p=>{
          const half=impactHalfWidth(p), x=this.player.x;
          return Math.max(p.toX-lo,hi-p.toX)>=half+(p.pope?16:3) &&
            (x<lo || x>hi || p.toX+half<x || p.toX-half>x ||
              (p.toX<x ? hi-p.toX : p.toX-lo)>half);
        }));
      };
      let free=this.freeRail();
      while (this.wallZones.length && !survivable(free)) {
        this.breakWall(this.wallZones.shift(),this.time);
        free=this.freeRail();
      }
      const p=this.player;
      if (!free.some(([lo,hi])=>lo<=p.x && p.x<=hi)) {
        const visual=this.playerDrawX();
        p.x=free.flat().reduce((a,b)=>Math.abs(a-p.x)<=Math.abs(b-p.x) ? a : b);
        this.ejection={at:this.time,offset:visual-p.x};
      }
    }

    breakWall(zone,at) {
      this.wallBreaks.push({left:zone.left,right:zone.right,at});
      this.audio.play("wallBreak");
    }

    updateTrack() {
      if(this.shieldBreaks.length)this.shieldBreaks=this.shieldBreaks.filter(s=>this.time-s.at<.62);
      this.stampLandings=this.stampLandings.filter(s=>this.time-s.at<.18);
      this.wallZones=this.wallZones.filter(zone=>{
        if (this.time<zone.until) return true;
        this.breakWall(zone,zone.until);
        return false;
      });
      this.wallBreaks=this.wallBreaks.filter(effect=>this.time-effect.at<.36);
      if (this.ejection && this.time>=this.ejection.at+.16) this.ejection=null;
      for (const wave of this.waves) {
        const elapsed=this.time-wave.at;
        if (elapsed<.135 || wave.stopped) continue;
        if (wave.travel===null) {
          const distance=Math.abs(this.player.x-wave.sourceX);
          wave.travel=(wave.rightward?1:-1)*(32+88*clamp(1-distance/260,0,1));
          this.scatter(this.player.x,260,10,["#c6ac8a","#e3ceb0","#978775"],.65);
          this.label(this.player.x,199,"音波击退!","#ffca73",.73);
          this.shake=Math.max(this.shake,.10);
        }
        const t=clamp((elapsed-.135)/.28,0,1);
        const target=wave.travel*(1-(1-t)**3), delta=target-wave.pushed;
        // A horn may help a dodge, but cannot undo it or push someone back into a warning.
        if(this.projectiles.some(p=>p.dodge && p.age<p.duration && delta*p.dodge<0) ||
           this.enemies.some(e=>e.phase==="laserCharge" && (this.player.x-e.lockX)*delta<=0)){
          wave.stopped=true;
          continue;
        }
        const applied=this.moveOnRail(delta);
        wave.stopped=Math.abs(applied-delta)>1e-7 || t===1;
        wave.pushed+=applied;
      }
      this.waves=this.waves.filter(w=>this.time-w.at<.48);
    }

    projectileHit(projectile) {
      const player = this.player;
      if (projectile.type==="wall") { this.landWall(projectile.toX,projectile.fixed); return; }
      if(projectile.type==="stamp")this.audio.play("impactStamp");
      if (projectile.type==="stamp")this.speak(projectile.pope?"boss_pope":"boss_king","slam");
      if (projectile.type==="ban" || projectile.type==="stamp") {
        this.stampLandings.push({x:projectile.toX,at:this.time,big:projectile.type==="stamp",pope:projectile.type==="stamp" && projectile.pope===true});
        this.scatter(projectile.toX,261,7,["#aa332b","#f65b46","#ffb175"],.68);
        this.shake=Math.max(this.shake,.065);
      }
      const half = impactHalfWidth(projectile);
      if (player.x < projectile.toX-half || player.x > projectile.toX+half) return;
      if (!this.character.allowImpact(this, projectile)) return;
      if (projectile.type==="rate") {
        if (!this.rateCooling) player.cooldown*=2;
        this.rateCooling=true;
        this.rateUntil=this.time+3.5;
        this.label(player.x,198,"429 · 移速攻速减半","#e7aeff",.95);
        return;
      }
      if (this.time<this.hurtUntil) return;
      if (projectile.type==="kyc") {
        if (!this.kyc && this.time>=this.kycUntil) this.openKyc();
        return;
      }
      player.hp = Math.max(0, player.hp - 1);
      this.combo = 0;
      this.hurtUntil = this.time + .82;
      this.hitPoseUntil = this.time + .24;
      this.shake = .23;
      this.flash = .22;
      this.audio.play("hurt");
      this.label(77, 219, "−1 HP", "#ff8a7a", .78,9,"hurt");
      if (player.hp === 0) {this.lossCause=projectile.type;this.finish("lose");}
    }

    get inKnightArmor() {
      return this.character.id==="gpt" && this.time<this.skillUntil;
    }

    bodyPose() {
      const p = this.player;
      if (this.time < this.hitPoseUntil) return this.hitPoseUntil-this.time > .12 ? 14 : 15;
      if (p.stride) {
        const phase = Math.floor(p.step) % 8;
        return 4 + (p.stride === p.facing ? phase : 7-phase);
      }
      // The armored brace frames turn away from the target. Keep the
      // sightline steady for the whole burst, including the gaps between shots.
      if (this.inKnightArmor) {
        const blink=!this.down && p.recoil<.1 && this.time%3.2<.1;
        return blink?2:0;
      }
      if (this.time < p.recoilHoldUntil) return Math.floor(this.time * this.character.rig.idleFps) % 4;
      if (p.recoil > .55) return 12;
      if (p.recoil > .22) return 13;
      return Math.floor(this.time * this.character.rig.idleFps) % 4;
    }

    animateRig(dt, movement) {
      const p = this.player;
      const blend = 1 - Math.exp(-dt * 8.5);
      this.camX += (clamp((this.pointer.x / W * 2 - 1) * .83 + (p.x-W/2)/(W/2)*.17,-1,1)-this.camX)*blend;
      this.camY += (clamp(this.pointer.y/H*2-1,-1,1)*.84-this.camY)*blend;
      // A damped spring lets the mantle settle and briefly rebound on a stop.
      p.leanV += ((movement * this.character.rig.lean - p.lean) * 180 - p.leanV * 16) * dt;
      p.lean += p.leanV * dt;
    }

    shoulder({pose=this.bodyPose(), neckX=this.playerDrawX(), lean=this.player.lean, facing=this.player.facing}={}) {
      const {size,shoulders}=this.character.rig;
      const [cx,cy]=shoulders[pose], cell=Dario.art[this.character.body].cell[0];
      const top=PLAYER_Y-size; // The painted boots and crown carry the bounce.
      const cos=Math.cos(lean), sin=Math.sin(lean);
      const lx=facing*(cx/cell-.5)*size, ly=(cy/cell-1)*size;
      // Mirroring swaps the shoulder, but the centre of the waist stays put.
      const waistY=top+size+ly*cos;
      return {x:neckX+lx*cos-ly*sin, y:top+size+lx*sin+ly*cos, waistY,top,neckX,size};
    }

    // Elevation tracks the mouse continuously. Only change perspective once the
    // hands start to slip behind the shoulder. Each pair has its own dead band.
    penView(aim, shoulder) {
      const reach=this.player.facing*(aim.x-shoulder.x);
      if (reach<0) return 3;
      const elevation=Math.atan2(Math.max(0,shoulder.y-aim.y),reach)/DEG;
      const up=[77,81,85], down=[74,78,82];
      let view=this.player.weaponView;
      while(view<3 && elevation>=up[view])view++;
      while(view>0 && elevation<=down[view-1])view--;
      return view;
    }

    pointFromNib(rig,aim,x,y) {
      const reg=this.character.weaponViews[rig.view];
      const dir=Math.atan2(aim.y-y,(aim.x-x)*rig.facing);
      const bore=Math.atan2(reg.muzzle[1]-reg.bore[1],reg.muzzle[0]-reg.bore[0]);
      const theta=limitPenTurn(rig.view,dir-bore), dx=(reg.muzzle[0]-reg.pivot[0])/3,dy=(reg.muzzle[1]-reg.pivot[1])/3;
      const range=Math.hypot(aim.x-x,aim.y-y);
      return Object.assign(rig,{x:x-rig.facing*(dx*Math.cos(theta)-dy*Math.sin(theta)),
        y:y-dx*Math.sin(theta)-dy*Math.cos(theta),theta,muzzleX:x,muzzleY:y,
        ux:range ? (aim.x-x)/range : rig.facing*Math.cos(dir),
        uy:range ? (aim.y-y)/range : Math.sin(dir)});
    }

    // Within the player silhouette the cursor can lie between the projected
    // muzzle and the camera. Keep the waist grip and ease to a forward sight.
    sightTarget(target,shoulder) {
      const dx=target.x-shoulder.neckX, dy=target.y-PLAYER_Y;
      const localX=this.player.facing*(dx*Math.cos(this.player.lean)+dy*Math.sin(this.player.lean));
      const feet=clamp((target.y-195)/38,0,1);
      const edge=clamp((15+50*feet-Math.abs(localX))/(11+25*feet),0,1);
      const depth=Math.max(0,target.y-Math.max(shoulder.y-49,shoulder.top+39));
      if(!depth || !edge)return target;
      const lift=edge*edge*(3-2*edge)*depth;
      return {x:target.x,y:target.y-lift};
    }

    // The visible character and its shadow must sample the same pose.
    playerRig() {
      const held=this.kyc?.heldPose;
      if (held) {
        const shoulder=this.shoulder();
        return {...held, ...shoulder, turn:held.turn, x:shoulder.x+held.dx, y:shoulder.y+held.dy,
          pose:this.bodyPose(), lean:this.player.lean};
      }
      // The tracer is a snapshot, not a latch on the live character. Holding
      // fire or strafing never freezes the hand, lean, stride or facing.
      const rig=this.aimRig();
      // Keep tracking the real target behind the front-facing shield pose.
      // Both the player and the shadow use this rig, including at centre aim.
      if(this.inKnightArmor){
        rig.guardIdle=!this.down && !this.keys.size && !this.player.stride &&
          this.player.recoil<.1 && this.time>=this.guardAimUntil;
      }
      return rig;
    }

    aimRig(target=this.aim) {
      const shoulder=this.shoulder(), aim=this.sightTarget(target,shoulder);
      const rig=this.waistPose(aim,shoulder);
      if(aim!==target){
        const dx=target.x-rig.muzzleX,dy=target.y-rig.muzzleY;
        const range=Math.hypot(dx,dy);
        if(range){rig.ux=dx/range;rig.uy=dy/range;}
        rig.nearAim=true;
      }
      rig.turn=this.turnPose(rig,target);
      return rig;
    }

    // Face the window as the sight crosses the spine. The exact rear exposure
    // is common to both directions, even if the pointer jitters over the seam.
    turnBand(target,neckX){
      const top=PLAYER_Y-this.character.rig.size;
      const half=clamp(15+(top+60-target.y)*.17,15,44);
      const limits=[half,half*.70,half*.36],distance=Math.abs(target.x-neckX);
      // At a yaw boundary, an unsteady pointer must travel back through
      // a three-pixel band before the artwork changes back. No time filter
      // is applied to the cursor, to the actual aim, or to left/right input.
      let band=this.player.turnBand??-1;
      while(band<2 && distance<limits[band+1]-1.5)band++;
      while(band>=0 && distance>=limits[band]+1.5)band--;
      return band;
    }
    turnPose(rig,target) {
      const p=this.player;
      if(rig.pose>=14)return -1;
      const band=this.turnBand(target,rig.neckX);
      if(band!==2)return band;
      // Rear frame 3 is a raised boot, reserved for a real stride in armor.
      if(this.inKnightArmor && !p.stride)return 2;
      return (p.stride ? p.step%4<2 : this.time>=p.recoilHoldUntil && p.recoil>.6) ? 3 : 2;
    }

    waistPose(aim,shoulder) {
      const pose=this.bodyPose(),facing=this.player.facing;
      let view=this.penView(aim,shoulder);
      const dx=(aim.x-shoulder.x)*facing, rise=shoulder.y-aim.y;
      const reach=Math.hypot(dx,Math.max(0,rise));
      const elevation=Math.atan2(Math.max(0,rise),dx)/DEG;
      const side=this.weaponPose(aim,shoulder,pose,0);
      if(view===0 && reach>=52 && elevation<=53)return side;
      // A continuous arm arc replaces the two short pull-outs before the old
      // sprite changes. Its projection is independent of the chosen exposure.
      // Knight plates change how soon the held prop disappears behind the body.
      const armor=this.inKnightArmor;
      const bias=(armor?this.character.plateBias:this.character.rig.turnBias)[pose];
      const arc=clamp((elevation-53)/36,0,1);
      let t=arc/(arc+(1-arc)*bias);
      t=t*t*(3-2*t);
      const waistRise=shoulder.waistY-aim.y;
      const bankX=(PLAYER_Y-shoulder.waistY)*Math.tan(this.player.lean)*clamp(waistRise/39,0,1);
      const inset=clamp((aim.x-shoulder.neckX)*facing*.2,0,5);
      const centre=(shoulder.neckX-aim.x+bankX)*facing+inset;
      const waistX=aim.x+facing*Math.min(centre,Math.max(0,waistRise)*Math.tan(18*DEG));
      const toward=(aim.x-waistX)*facing, distance=Math.hypot(toward,waistRise);
      const pitch=clamp(Math.atan2(-waistRise,toward),-108*DEG,0);
      const length=Math.min(39,Math.max(0,distance-3));
      const centreX=waistX+facing*length*Math.cos(pitch);
      const centreY=shoulder.waistY+length*Math.sin(pitch);
      // A cursor inside arm's reach uses the same waist pivot. Shorten
      // the projected reach continuously so a live target stays ahead of the nib.
      const close=clamp((52-reach)/18,0,1);
      const mix=t+(1-t)*close*close*(3-2*close);
      // Ease the grip under the collar as the perspective turns. The
      // raised visor and the rounded whale have different silhouettes.
      const insetArc=clamp((elevation-68)/10,0,1);
      const relax=clamp((90-elevation)/9,0,1);
      const depth=armor?this.character.plateInset[pose]:this.character.id==="deepseek"?7.3:0;
      const tuck=depth*insetArc*insetArc*(3-2*insetArc)*relax*relax*(3-2*relax)*(1-close);
      const nibX=side.muzzleX+(centreX-side.muzzleX)*mix-facing*tuck;
      const nibY=side.muzzleY+(centreY-side.muzzleY)*mix;
      // At arm's length the photographed perspective follows the outgoing ray.
      // The same point is used on either side of a cel change.
      const direction=Math.atan2(aim.y-nibY,(aim.x-nibX)*facing)/DEG;
      if(view===3 && direction>-68)view=2;
      return this.pointFromNib({...side,view},aim,nibX,nibY);
    }

    weaponPose(aim,shoulder,pose,view) {
      const p=this.player, spec=this.character, reg=spec.weaponViews[view];
      const {width,height}=spec.weaponSize, [cw,ch]=Dario.art[spec.weapon].cell;
      const facing=p.facing, scale=width/cw;
      const vx=(reg.muzzle[0]-reg.pivot[0])*scale, vy=(reg.muzzle[1]-reg.pivot[1])*height/ch;
      const bore=Math.atan2(reg.muzzle[1]-reg.bore[1],reg.muzzle[0]-reg.bore[0]);
      let x,y,theta,muzzleX,muzzleY;

      const kick=p.recoil*1.6*clamp(1-(p.recoilHoldUntil-this.time)/.04,0,1);
      x=Math.round((shoulder.x+facing*(reg.mount[0]-kick*Math.cos(bore)))*3)/3;
      y=Math.round((shoulder.y+reg.mount[1]-kick*Math.sin(bore))*3)/3;
      const dx=(aim.x-x)*facing,dy=aim.y-y;
      const lateral=-vx*Math.sin(bore)+vy*Math.cos(bore);
      const angle=Math.atan2(dy,dx)-Math.asin(clamp(lateral/Math.max(1e-9,Math.hypot(dx,dy)),-1,1))-bore;
      theta=limitPenTurn(view,angle);
      muzzleX=x+facing*(vx*Math.cos(theta)-vy*Math.sin(theta));
      muzzleY=y+vx*Math.sin(theta)+vy*Math.cos(theta);
      const range=Math.hypot(aim.x-muzzleX,aim.y-muzzleY);
      return {x,y,theta,facing,view,width,height,muzzleX,muzzleY,lean:p.lean,pose,nearAim:false,
        top:shoulder.top,neckX:shoulder.neckX,size:shoulder.size,
        ux:range?(aim.x-muzzleX)/range:facing*Math.cos(bore+theta),
        uy:range?(aim.y-muzzleY)/range:Math.sin(bore+theta)};
    }

    project(x,y,layer) {
      return Dario.project(x,y,Dario.scenePlanes[layer],this.camX,this.camY);
    }

    planeMatrix(layer) { return Dario.planeMatrix(Dario.scenePlanes[layer],this.camX,this.camY); }

    unproject(x, y, layer) {
      const m = this.planeMatrix(layer), worldY = (y-m.y)/m.scale;
      return { x:(x-m.x-m.shear*worldY)/m.scale, y:worldY };
    }

    coverY(enemy) {
      if (enemy.perch) return this.project(enemy.x,enemy.perch.lip,enemy.perch.plane).y;
      const bands = this.office.bands[enemy.zone];
      const lip = bands ? (bands.find(b => b.left <= enemy.x && enemy.x <= b.right)?.lip ?? H) : (enemy.cover ?? H);
      return this.project(enemy.x,lip,ZONE_LAYER[enemy.zone]).y;
    }

    enemyView(enemy, poseOverride) {
      if (enemy.type==="milkFrog") return enemy.view(this);
      if (enemy.type==="superman") return this.flyerView(enemy);
      let pose = "idle";
      if (enemy.dead > .25) pose = "collapse";
      else if (enemy.dead) pose = "cry";
      else if (enemy.type === "agi" && enemy.attackPose > this.time) pose = "attack";
      else if (enemy.hit > 0) pose = "cry";
      else if (enemy.taunt > 0) pose = "taunt";
      else if (enemy.attackPose > this.time) pose = "attack";
      else if (this.stock < OPEN) pose = "sad";
      if (poseOverride) pose = poseOverride;
      if (!poseOverride && enemy.type==="agi" && enemy.hornPose && !enemy.dead) pose=enemy.hornPose;
      if ((poseOverride || !enemy.hornPose) && pose === "attack" && this.stock < OPEN && Dario.art[enemy.type].poses.includes("sadAttack")) pose = "sadAttack";
      let baseAtlas = enemy.type;
      if (enemy.type === "boss") {
        baseAtlas = enemy.variant === "pope" ? "bossPope" : "boss";
        if (pose === "sad" || pose === "taunt") baseAtlas += "Expression";
      }
      const atlas = enemy.outfit === "teal" ? Dario.art[baseAtlas].tealAtlas ?? baseAtlas : baseAtlas;
      const beat = Math.floor((this.time + (enemy.age || 0) * .1) * 10) + Math.abs(Math.round(enemy.baseX ?? enemy.x));
      const plane = enemy.perch?.plane ?? ZONE_LAYER[enemy.zone];
      const ground = Dario.coverBands[enemy.zone];
      const planeScale = ground ? this.planeMatrix(plane).scale : 1;
      // An upright billboard inherits the position of its feet on the same floor as its desk.
      const height = enemy.height * planeScale;
      let {x,y} = this.project(enemy.x, ground ? enemy.top+enemy.height : enemy.top, plane);
      if (ground) y -= height;
      if (enemy.chargeHitAt != null && enemy.type !== "agi") {
        const t = Math.max(0, this.time - enemy.chargeHitAt);
        if (enemy.dead) {
          x += 145 * t;
          y += -138 * t + 110 * t * t;
        } else if (t < .32) {
          const kick = Math.sin(Math.PI * t / .32);
          x += kick * 8;
          y -= kick * 5;
        }
      } else if (enemy.type === "agi" && enemy.dead) {
        const buried = Math.max(0,y+height-this.coverY(enemy)-12*planeScale);
        y -= Math.min(height*.23,buried)*Math.sin(Math.PI*clamp(enemy.dead/.51,0,1));
      } else if (pose === "sad" && this.stock < 20) {
        const step = beat % 14;
        x += step === 1 ? -1 : step === 2 ? 1 : 0;
        y += step === 1 || step === 2 ? 2 : 1;
      } else if (pose === "taunt") {
        x += Math.round(2 * Math.sin((.8 - enemy.taunt) * 28));
      } else if (pose === "cry") {
        const age = enemy.dead || (.4 - enemy.hit);
        const kick = Math.max(0, 1 - age / .17);
        x += Math.round((enemy.facing || 1) * Math.cos(age * 72) * kick * 2);
        y -= Math.round(kick * 2);
      }
      const spec = Dario.art[atlas];
      const mirror = Boolean(spec.directional && enemy.facing < 0);
      let frame = spec.poses.indexOf(pose);
      if (pose==="idle" || pose==="sad") {
        if (spec.patrol && enemy.walkPhase!=null && enemy.walking !== false) {
          frame=spec.poses.indexOf(pose==="sad"?"sadWalk0":"walk0")+Math.floor(enemy.walkPhase*4)%4;
          // Both passing steps lift the torso; rendering and hit tests use this same view.
          y-=1.3*planeScale*(1-Math.cos(enemy.walkPhase*4*Math.PI))*.5;
        } else if (enemy.type==="runner" && enemy.movementAge!=null) {
          frame=spec.poses.indexOf("run0")+Math.floor(enemy.movementAge*RUN_FRAMES_PER_SECOND)%4;
        }
      }
      const cell = spec?.boxes?.[frame];
      const scale = cell ? height / cell.referenceHeight : 1;
      const left = x - (cell ? 64 * scale : enemy.width / 2);
      const top = cell ? y + height - 188 * scale : y;
      return { x, y, atlas, pose, mirror, beat, frame, left, top, scale };
    }

    frameBox(enemy, view, box, bottom=this.coverY(enemy)) {
      const scale = view.scale;
      const [left, top, width, height] = box;
      const x = view.left + (view.mirror ? Dario.art[view.atlas].cell[0] - left - width : left) * scale;
      const y = view.top + top * scale;
      return { x, y, w: width * scale,
        h: Math.max(0, Math.min(y + height * scale, bottom) - y) };
    }

    bossHitbox(enemy, view, index) {
      const [left, top, width, height] = Dario.art[view.atlas].hitBoxes[view.frame][index];
      // The boss billboard uses uniform height and a centered 180×160 cell.
      const scale = enemy.height / 160;
      const x = view.x + (left - 90) * scale;
      const y = view.top + top * scale;
      return { x, y, w: width * scale,
        h: Math.max(0, Math.min(y + height * scale, this.coverY(enemy)) - y) };
    }

    hurtbox(enemy, view = this.enemyView(enemy)) {
      if (enemy.type === "boss") return this.bossHitbox(enemy, view, 1);
      const cell = Dario.art[view.atlas]?.boxes?.[view.frame];
      if (cell) return this.frameBox(enemy, view, cell.body);
      const top = view.y + enemy.height * .07;
      const bottom = Math.min(this.coverY(enemy), view.y + enemy.height * .92);
      const width = enemy.width * .66;
      return { x: view.x - width / 2, y: top, w: width, h: Math.max(0, bottom - top) };
    }

    headbox(enemy, view = this.enemyView(enemy)) {
      if (enemy.type === "boss") return this.bossHitbox(enemy, view, 0);
      const cell = Dario.art[view.atlas]?.boxes?.[view.frame];
      if (cell) return this.frameBox(enemy, view, cell.head);
      const top = view.y + enemy.height * .028;
      const width = enemy.width * .32;
      const height = enemy.height * .21;
      return { x: view.x - width / 2, y: top, w: width, h: Math.max(0, Math.min(height, this.coverY(enemy) - top)) };
    }

    refillTokens() {
      const t=this.tokens;
      if(t.kind==="api")t.balance=t.balanceMax;
      else {t.weekly=t.weeklyMax;t.fiveHour=t.fiveHourMax;t.progress=0;}
    }

    // Independent of the pointer. Releasing fire must never cancel the skill
    // or leave a paid trigger held after it expires.
    get freeBurst() {
      return this.character.id==="deepseek" && this.mode==="arena" && this.time+EPS<this.skillUntil;
    }

    get firing() {
      return this.down || this.freeBurst;
    }

    hasTokens() {
      const t=this.tokens;
      return t.kind==="api" ? t.balance>0 : t.weekly>0 && t.fiveHour>0;
    }

    // Five-hour quotas still refresh from live racks. Only a permanent
    // lockout offers a small, opt-in trade against the current quote.
    get needsCredit() {
      if(this.freeBurst)return false;
      const t=this.tokens;
      return t.kind==="api"?t.balance<=0:t.weekly<=0 || (!this.office.live && t.fiveHour<=0);
    }
    get creditWait() {
      if(!this.needsCredit || this.drySince===null)return Infinity;
      return Math.max(0,Math.max(this.drySince+CREDIT.delay,this.creditAt)-this.time);
    }
    buyCredit() {
      if(this.paused || this.mode!=="arena" || this.kyc || this.closingPhone || this.creditWait>EPS)return false;
      const t=this.tokens;
      if(t.kind==="api")t.balance=CREDIT.amount;
      else {
        t.weekly=Math.max(t.weekly,CREDIT.amount);
        t.fiveHour=Math.max(t.fiveHour,CREDIT.amount);
      }
      this.drySince=null;
      this.creditAt=this.time+CREDIT.lock;
      this.stats.credits++;
      this.labels=this.labels.filter(l=>l.group!=="quota");
      this.quotaNoticeUntil=0;
      this.audio.play("ok");
      this.changePrice(CREDIT.cost,{x:74,y:57});
      return true;
    }

    get tokenCost() {
      if(this.freeBurst)return 0;
      const t=this.tokens;
      return t.shotCost*t.degradation*(this.time<this.priceWarUntil?.40:1);
    }

    spendTokens() {
      if(this.freeBurst)return true;
      const t=this.tokens, api=t.kind==="api";
      if(!this.hasTokens()){
        if(this.time>=this.quotaNoticeUntil && (!this.needsCredit || this.creditWait>.6)){
          this.audio.play(api || t.weekly<=0?"reject":"emptyToken");
          const why=api?"API 余额用尽 · E 补仓":t.weekly<=0?"周额度归零 · E 补仓":
            !this.office.live?"机柜全毁 · 5H 停刷":"5H 限额耗尽 · 等待刷新";
          this.label(239,66,this.touch?why.replace("E 补仓","点补仓"):why,"#ff9b8a",.85,9,"quota");
          this.quotaNoticeUntil=this.time+.7;
        }
        return false;
      }
      // Honour the last fractional trigger. Normalise discounts to avoid phantom shots.
      const cost=this.tokenCost;
      const debit=(value,amount)=>Math.max(0,Math.round((value-amount)*1e6)/1e6);
      if(api)t.balance=debit(t.balance,cost);
      else {
        const spent=Math.min(t.weekly,t.fiveHour,cost);
        t.weekly=debit(t.weekly,spent);
        t.fiveHour=debit(t.fiveHour,spent);
      }
      return true;
    }

    fire() {
      if (this.kyc || this.mode !== "arena" || this.paused || this.time<this.jamUntil || !this.spendTokens()) return false;
      // Sample the barrel at release. Recoil starts after the ray leaves the nib.
      this.syncAim();
      this.stats.shots++;
      this.trigger={hit:false,critical:false};
      this.character.fire(this, this.aimRig());
      if(this.trigger.hit)this.stats.hits++;
      if(this.trigger.critical)this.stats.criticals++;
      this.trigger=null;
      return true;
    }

    fireBeam(rig,angles=[0]) {
      const ch=this.character, player=this.player;
      const speed=(this.time<this.fastUntil?2:1)*(this.time<this.rateUntil?.5:1)*(ch.rate?.(this)??1);
      player.cooldown=ch.fireInterval/speed;
      player.recoil=1;player.recoilHoldUntil=this.time+.04;
      this.audio.play(ch.id==="claude"?"shot":"shot_"+ch.id);
      const dx=this.aim.x-rig.muzzleX,dy=this.aim.y-rig.muzzleY;
      for(const a of angles){
        if(this.mode!=="arena")break;
        const aim=a ? {x:rig.muzzleX+dx*Math.cos(a)-dy*Math.sin(a),
          y:rig.muzzleY+dx*Math.sin(a)+dy*Math.cos(a)} : this.aim;
        this.traceBeam(rig,aim,a===0);
      }
    }

    assistShot(m,amount){
      const candidates=this.enemies.filter(e=>!e.dead && !e.gone && e.age>=.16)
        .map(e=>({e,h:this.headbox(e)})).filter(({h})=>h.h>=3 && h.x+h.w>0 && h.x<W);
      if(!candidates.length)return false;
      candidates.sort((a,b)=>Math.abs(a.e.x-m.x)-Math.abs(b.e.x-m.x));
      const {e,h}=candidates[0],x=h.x+h.w/2,y=h.y+h.h/2;
      this.beams.push({muzzleX:m.x,muzzleY:m.y,endX:x,endY:y,icon:2,duration:.18,life:.18,
        flashDuration:0,colors:this.character.beam,assist:true});
      this.damageEnemy(e,amount*(e.type==="shield"?.4:1),false,{x,y});
      this.audio.play("satellite");
      return true;
    }

    traceBeam(rig,aim,central){
      const {muzzleX,muzzleY}=rig, dx=aim.x-muzzleX,dy=aim.y-muzzleY;
      const range=Math.hypot(dx,dy),ux=range?dx/range:rig.ux,uy=range?dy/range:rig.uy;
      const piercing=this.character.piercing,flashDuration=central?.04:0;
      // Balance hits on enemies separately from breakable office scenery.
      const {shotDamage:damagePerHit,sceneryDamage}=this.character;
      const hits = [];
      const at=t=>({x:muzzleX+ux*t,y:muzzleY+uy*t});
      for (const enemy of this.enemies) {
        if (enemy.dead || enemy.gone || enemy.age < .09) continue;
        const view = this.enemyView(enemy);
        const body = this.hurtbox(enemy, view);
        const head = this.headbox(enemy, view);
        if (enemy.type==="superman") {
          // Intersect open window rectangles first. Opaque mullions and the
          // hanging ticker must never create invisible, shootable hitboxes.
          const shooter=(box,pane)=>{
            const x=Math.max(box.x,pane.x), y=Math.max(box.y,pane.y);
            const w=Math.min(box.x+box.w,pane.x+pane.w)-x, h=Math.min(box.y+box.h,pane.y+pane.h)-y;
            return w>0 && h>0 ? trajectory(muzzleX,muzzleY,ux,uy,{x,y,w,h}) : Infinity;
          };
          let first=null;
          for (const owner of this.office.panes) {
            const glass=this.office.byOwner.get(owner), pane=this.office.bounds(glass);
            const ht=shooter(head,pane), bt=shooter(body,pane);
            const critical=Number.isFinite(ht) && (ht<=range+1e-7 || piercing && !inside(aim.x,aim.y,body));
            const contact=critical ? ht : bt;
            if (!Number.isFinite(contact) || !piercing && contact>range+1e-7) continue;
            if (!first || contact<first.contact) first={enemy,glass,critical,contact,entry:contact,
              cover:this.office.at(at(contact),.06)};
          }
          if (first) hits.push(first);
          continue;
        }
        const bodyEntry = body.h > 0 ? trajectory(muzzleX, muzzleY, ux, uy, body) : Infinity;
        let headEntry = head.h > 0 ? trajectory(muzzleX, muzzleY, ux, uy, head) : Infinity;
        const depth=enemy.perch ? enemy.perch.owner.z-.001 :
          Dario.SCENE_PROPS.find(p=>p.kind==="units" && p.lane===enemy.zone)?.z;
        const cell=Dario.art[view.atlas].boxes?.[view.frame];
        const full=cell ? this.frameBox(enemy,view,cell.body,Infinity) : body;
        const aimedBody=inside(aim.x,aim.y,full);
        const aimedCover=aimedBody ? this.office.at(aim,depth) : null;
        // A ray can enter a partially covered head at its hidden edge and
        // reappear inside the same head. Walk to the exit of each solid cover.
        while(Number.isFinite(headEntry)){
          const point=at(headEntry), cover=this.office.at(point,depth);
          if(!cover)break;
          const box=this.office.bounds(cover);
          const tx=ux ? ((ux>0?box.x+box.w:box.x)-muzzleX)/ux : Infinity;
          const ty=uy ? ((uy>0?box.y+box.h:box.y)-muzzleY)/uy : Infinity;
          headEntry=Math.max(headEntry,Math.min(tx,ty))+1e-6;
          const next=at(headEntry);
          if(!inside(next.x,next.y,head))headEntry=Infinity;
        }
        // A deliberate torso hit on the pope stops the critical test at the cursor.
        // Claude's piercing ray may otherwise cross his face beyond the clicked robe.
        const throughHead=piercing && !aimedCover && !(enemy.variant==="pope" && aimedBody);
        const critical=Number.isFinite(headEntry) && (headEntry<=range+1e-7 || throughHead);
        if(aimedCover && !critical){
          hits.push({cover:aimedCover,entry:range,contact:range});
          continue;
        }
        // At a side edge the exposed torso may extend beyond the cover band
        // containing the actor's centre. Resolve an actual click at its own X.
        let bodyContact=bodyEntry;
        if(aimedBody && !aimedCover && !enemy.perch && cell){
          const layer=ZONE_LAYER[enemy.zone],world=this.unproject(aim.x,aim.y,layer);
          const band=this.office.bands[enemy.zone]?.find(b=>b.left<=world.x && world.x<=b.right);
          if(!band || world.y<band.lip)bodyContact=Math.min(bodyEntry,range);
        }
        const contact=critical ? headEntry : bodyContact;
        if(!Number.isFinite(contact) || (!piercing && contact>range+1e-7))continue;
        const cover=critical?null:this.office.at(aimedBody?aim:at(bodyContact),depth);
        hits.push({enemy,cover,entry:Math.min(bodyEntry,contact),contact,critical});
      }
      // Only deliberate shots through visible glass count. A piercing round
      // aimed at someone in the office must not silence a distant bystander.
      const frog=this.frog;
      if(frog && !frog.dead){
        const view=frog.view(this),critical=inside(aim.x,aim.y,this.headbox(frog,view));
        if(critical || inside(aim.x,aim.y,this.hurtbox(frog,view))){
          const glass=this.office.panes.map(p=>this.office.byOwner.get(p))
            .find(s=>inside(aim.x,aim.y,this.office.bounds(s)));
          if(glass && this.aboveRoof(aim))hits.push({enemy:frog,glass,critical,contact:range,entry:range,cover:this.office.at(aim,.06)});
        }
      }
      hits.sort((a,b)=>a.entry-b.entry);
      let lastContact=0,struck=0,stop=null;
      for(const hit of hits){
        const {enemy,contact,critical,cover}=hit;
        const point={x:muzzleX+ux*contact,y:muzzleY+uy*contact};
        if(cover){this.office.hit(cover,sceneryDamage,point);stop=point;break;}
        if(hit.glass?.hp>0)this.office.hit(hit.glass,sceneryDamage,point);
        const armor=enemy.type==="shield" && !piercing ? this.character.shieldMultiplier??.4 : 1;
        const damage=damagePerHit*(critical?1.5:1)*armor;
        this.damageEnemy(enemy,damage,critical,point);
        lastContact=Math.max(lastContact,contact);struck++;
        if(!piercing || this.mode!=="arena")break;
      }
      if(!struck && !stop){
        const target=this.office.at(aim);
        if(target){this.office.hit(target,sceneryDamage,aim);stop=aim;}
      }
      if (!struck && !stop && central) {
        this.wallSparks.push({ x: aim.x, y: aim.y, depth: backgroundDepth(aim.y), age: 0 });
        const target = this.enemies.filter(enemy => !enemy.dead && !enemy.gone && enemy.age > .16).sort(
          (a, b) => Math.abs(this.enemyView(a).x - aim.x) - Math.abs(this.enemyView(b).x - aim.x)
        )[0];
        if (target && !target.taunt) {
          target.taunt = .8;
          this.speak("taunt",target.type === "boss" ? "bossTaunt" : undefined);
          target.tauntLine = choose(["Miss~", "就这？"]);
        }
      }
      const tail = !stop && struck === 1 && piercing ? 15 : 0;
      const distance = stop ? Math.hypot(stop.x-muzzleX,stop.y-muzzleY) : struck ? lastContact + tail : range;
      const duration = .125;
      this.beams.push({ ...rig, ux, uy, icon:this.character.icon, length: distance, duration, flashDuration,
        endX: stop ? stop.x : struck ? muzzleX + ux * distance : aim.x,
        endY: stop ? stop.y : struck ? muzzleY + uy * distance : aim.y,
        tailLength: tail,
        life: duration, economy:this.time<this.priceWarUntil, colors: this.character.beam });
      if(this.time<this.priceWarUntil)this.scatter(muzzleX,muzzleY,7,["#ffda56","#ffed9a","#fffbd4"],.28);
      if(central)this.scatter(rig.muzzleX, rig.muzzleY, 5, ["#fff6c5", "#ff9f30", "#c75421"], .19);
    }

    roofY(x){
      const u=Math.floor((x+9)*960/498);
      const ridge=Dario.art.roof.ridge.findLast(([start])=>start<=u);
      return ridge ? ridge[1]*274/540-2 : -Infinity;
    }

    aboveRoof(point){
      const {x,y}=this.unproject(point.x,point.y,"skyline");
      return y<this.roofY(x) && !(point.y<58 && point.x>=180 && point.x<=298);
    }

    damageEnemy(enemy, amount, critical = false, impactPoint = null) {
      if (enemy.dead || enemy.gone || this.mode !== "arena") return;
      const before = this.enemyView(enemy);
      enemy.hp -= amount;
      enemy.hit = .4;
      if(this.trigger){
        this.trigger.hit=true;
        this.trigger.critical ||= critical;
        this.trigger.kill ||= enemy.hp<=0;
        this.lastStrike={at:this.time,critical:this.trigger.critical,kill:this.trigger.kill};
      }
      if(impactPoint && (!enemy.lastGleam || this.time-enemy.lastGleam.at>.05)){
        const gleam={x:impactPoint.x,y:impactPoint.y,at:this.time,critical};
        enemy.lastGleam=gleam;
        this.impacts.push(gleam);
      }
      enemy.impactPoint = impactPoint && { ...impactPoint, dx: impactPoint.x - before.x, dy: impactPoint.y - before.y };
      const x = before.x;
      const y = Math.max(48, before.y + enemy.height * .3);
      this.scatter(impactPoint?.x ?? x, impactPoint?.y ?? y, critical ? 18 : 10,
        ["#fff8df", "#ffcb54", "#151f26", "#63cefb", "#fff"], .53, ZONE_DEPTH[enemy.zone]);
      if (critical) {
        const head = this.headbox(enemy);
        this.label(x, Math.max(8, head.y - 14), "CRIT!", "#ffe36a", .72,9,"critical",enemy);
        this.audio.play("crit");
      } else this.audio.play("hit");
      if(enemy.type==="milkFrog"){
        enemy.hit=.62;
        if(enemy.phase!=="laugh")enemy.frame=1;
        if(enemy.hp<=0){
          enemy.hp=0;
          this.kills++;
          enemy.defeat(this.audio);
        }
        return;
      }
      if (enemy.hp > 0) { this.speak("hurt", critical ? "critical" : "normal"); return; }
      enemy.dead = .001;
      this.releasePillars(enemy);
      this.kills++;
      if(enemy.type==="boss")this.bossDefeated=true;
      this.combo++;
      this.bestCombo = Math.max(this.combo, this.bestCombo);
      this.player.power = Math.min(100, this.player.power + (enemy.spec.power ?? (enemy.type === "boss" ? 35 : 14)));
      if (enemy.type==="superman") {
        if (enemy.phase==="laserFire" && this.heatImpact)
          this.heatImpact.end = Math.min(this.heatImpact.end, this.time);
        enemy.phase="fall"; enemy.fallFrom=enemy.top; enemy.fallX=enemy.x;
        enemy.lockX=null;
        if(enemy.firstPass && this.time<49) this.nextAirAt=Math.max(43,this.time+6);
        this.speak("ipo_panic","fall");
        this.audio.play("skyFall");
      }
      // The first recovery still has to be picked up. It does not revive
      // a lost round or interfere with the existing runner roll.
      const firstAid=!this.firstAid && this.player.hp===1 && !this.drops.some(d=>d.kind==="hp");
      if(firstAid)this.firstAid=true;
      if (firstAid || enemy.type==="boss" || enemy.type==="superman") {
        this.drops.push({x:clamp(x,105,375),y:clamp(y+21,78,152),expires:this.time+4.5,
          kind:this.player.hp<this.character.maxHp?"hp":"power"});
      }
      if (!firstAid && enemy.type === "runner" && Math.random() < .35) {
        this.drops.push({ x, y: Math.min(y + 16, 187), expires: this.time + 3.7, kind: choose(["hp", "power"]) });
      }
      const fall=enemy.spec.drop*this.character.shortMultiplier;
      if(enemy.type!=="superman")this.audio.perform?.("dario_ko",Math.max(0,stable(this.stock-fall)));
      this.audio.play("kill");

      this.changePrice(-fall, { x, y: y - 8 });
      if (this.mode === "arena" && this.combo > 0 && this.combo % 5 === 0) this.reward();
    }

    reward() {
      if (!this.character.guests?.length)return;
      if (!this.cameoDeck.length) this.cameoDeck = [...this.character.guests];
      const i = Math.floor(Math.random() * this.cameoDeck.length);
      const reward = this.cameoDeck.splice(i, 1)[0];
      const guest={...reward,start:this.time,side:Math.random()<.5?-1:1,climaxPlayed:false};
      // Buffs activate immediately. KZG waits for his turn and finishes his line first.
      if(this.cameo)this.cameoQueue.push(guest);
      else this.cameo=guest;
      this.audio.play("reward");
      if (reward.key === "tibo") {
        const t=this.tokens;
        this.refillTokens();
        if(t.kind==="api")guest.detail="API 余额满 · 不耐用";
        t.degradation=t.degradation===1 ? 1.25 : 1.5;
        t.resetAt=this.time;
        this.labels=this.labels.filter(label=>label.group!=="quota");
        this.quotaNoticeUntil=0;
        this.label(this.player.x,158,t.kind==="api"?"API 余额刷满 · Token 不耐用！":"双额度刷满 · Token 不耐用！","#ffa4cb",1.2);
      } else if (reward.key === "altman") {
        const repaired=this.office.repair();
        if(repaired){
          const p=repaired.s.owner,at=this.project(p.x,p.foot-p.height,p.plane);
          const text=repaired.revived?"GPU 集群已扩容":"GPU 满血修复";
          guest.detail=text;
          this.label(at.x,at.y-7,text,"#ffe195",1.15);
        }else{
          this.fastUntil=this.time+5;this.changePrice(-5,{x:240,y:66});
          guest.detail="射速 ×2 · 股价 −$5";
        }
      } else if(reward.key==="liang"){
        this.priceWarUntil=this.time+8;
        this.label(this.player.x,158,"开启价格战 · 消耗 −60%","#ffe179",1.2);
      }
    }

    updateCameo() {
      while(this.cameo){
        const guest=this.cameo,age=this.time-guest.start;
        const timing=Dario.art[guest.key].edgeGrip.timing || Dario.cameoTiming;
        if(guest.key==="kzg"){
          if(!guest.spoken && age+EPS>=timing.action){
            guest.spoken=true;
            if(age<timing.drop)this.audio.play("kzgCall");
          }
          if(!guest.dropped && age+EPS>=timing.drop){
            guest.dropped=true;
            this.mallets.push({target:null,side:guest.side});
          }
        }
        if(age+EPS<timing.end)break;
        this.cameo=this.cameoQueue.shift() || null;
        if(this.cameo)this.cameo.start=guest.start+timing.end;
      }
      const guest=this.cameo;
      if(!guest || guest.key==="kzg" || guest.climaxPlayed || this.time<guest.start+Dario.cameoTiming.climax)return;
      guest.climaxPlayed=true;
      if(guest.key==="liang"){
        this.audio.play("liangTransform");
        this.shake=Math.max(this.shake,.13);
      }else if(guest.key==="altman")this.audio.play("fingerSnap");
      else if(guest.key==="tibo")this.audio.play("resetClick");
    }

    collectDrop(x, y) {
      const index = this.drops.findIndex(drop => Math.abs(x - drop.x) <= 12 && Math.abs(y - drop.y) <= 11);
      if (index === -1) return false;
      const drop=this.drops[index], hp=drop.kind==="hp", key=hp?"hp":"power";
      const gain=Math.min(hp?1:33,(hp?this.character.maxHp:100)-this.player[key]);
      // A full pickup cannot absorb a click meant for a visible opponent.
      if(gain<=0 && this.enemies.some(e=>!e.dead && !e.gone && e.age>=.09 &&
        (inside(x,y,this.headbox(e)) || inside(x,y,this.hurtbox(e)))))return false;
      if(gain>0){
        this.drops.splice(index,1);
        this.player[key]+=gain;
        this.audio.play("ok");
      }
      this.label(drop.x,drop.y-5,gain ? "+"+gain+(hp?" HP":"% ULT") : hp?"HP MAX":"ULT MAX","#f7db80",.85);
      return true;
    }

    get ultimateActive() {
      return !!this.sweep || this.time<this.skillUntil;
    }

    releaseUltimate() {
      this.ultimateHeld=false;
    }

    activateUltimate(hold=false) {
      if(this.mode!=="arena" || this.kyc || this.paused)return false;
      if(this.ultimateActive || this.player.power<100){
        this.ultimateHintUntil=this.time+1.25;
        // A held key may bridge the last kill. Never chain into a second skill.
        if(hold && !this.ultimateActive)this.ultimateHeld=true;
        return false;
      }
      this.releaseUltimate();
      this.ultimateHintUntil=0;
      this.player.power = 0;
      this.stats.skills++;
      this.skillStarted=this.time;
      this.audio.play("ultimate");
      this.character.ultimate(this);
      this.audio.beginSkillMusic?.(this.character.id,this.time);
      return true;
    }

    updateMallets() {
      // Each reward is one strike. Never spend one on an empty lane, a corpse
      // or a target that left during the downswing. The frog is a separate cameo.
      const m=this.mallets[0];
      if(!m)return;
      const {fall,rebound}=Dario.kzgTiming;
      if(m.hitAt!=null){
        if(this.time-m.hitAt>=rebound)this.mallets.shift();
        return;
      }
      const candidates=this.enemies.filter(e=>{
        if(e.gone || e.dead || e.hp<=0 || e.type==="milkFrog")return false;
        const h=this.headbox(e);
        return h.h>2 && h.x+h.w/2>=0 && h.x+h.w/2<W && h.y+h.h>0 && h.y<H;
      });
      if(!candidates.includes(m.target)){
        m.target=candidates.length?choose(candidates):null;
        if(!m.target)return;
        m.start=this.time;
        this.audio.play("kzgSwing");
      }
      const head=this.headbox(m.target);
      m.x=head.x+head.w/2;
      m.y=head.y+Math.min(5,head.h*.32);
      if(this.time-m.start+EPS<fall)return;
      m.hitAt=this.time;
      this.audio.play("kzgBonk");
      if(!this.reduced)this.shake=Math.max(this.shake,.12);
      this.damageEnemy(m.target,m.target.hp,false,{x:m.x,y:m.y});
    }

    beginSweep({ lanes, damageToBoss, sprite }) {
      const runners = lanes.map((lane, index) => ({
        ...CHARGE[lane], lane, delay: index * CHARGE_DELAY, x: -32, age: -1, nextDust: 0
      }));
      this.sweep = { start: this.time, runners, damageToBoss, sprite, struck: new Set() };
    }

    chargeDust(runner) {
      for (const behind of [runner.size * .32, 27 + Math.random() * 94]) {
        const x = runner.x - behind;
        if (x < -5 || x > W + 5) continue;
        const life = .32 + Math.random() * .17;
        this.particles.push({ kind: "dust", lane: runner.lane, x, y: runner.y + runner.size * .29,
          vx: -29 - Math.random() * 36, vy: -12 - Math.random() * 13,
          w: 2 + Math.random() * 3, life, duration: life });
      }
    }

    chargeImpact(enemy, runner, point) {
      enemy.chargeHitAt = this.time;
      this.shake = Math.max(this.shake, .23);
      this.audio.play("chargeCrash");
      this.wallSparks.push({ x: point.x, y: point.y, fromY: runner.y, age: 0, depth: 1.75 });
      this.scatter(point.x, point.y, 17, ["#ffcb54", "#fff8df", "#fff", "#ff8838"], .38);
      const origin = this.unproject(point.x, point.y, ZONE_LAYER[runner.lane]);
      for (const text of ["0", "1", "{}"]) {
        this.particles.push({ kind: "code", text, lane: runner.lane,
          x: origin.x, y: origin.y,
          vx: Math.random()*98-23, vy: -32-Math.random()*56, life: .37 });
      }
      this.label(point.x, Math.max(13, point.y - 12), enemy.type === "boss" ? "404!" : "CRASH!", "#ffe082", .45, 13);
      this.damageEnemy(enemy, enemy.type === "boss" ? this.sweep.damageToBoss : Infinity, false, point);
    }

    updateSweep() {
      const sweep = this.sweep;
      if (!sweep) return;
      for (const runner of sweep.runners) {
        const age = this.time - sweep.start - runner.delay;
        runner.age = age;
        if (age < 0) continue;
        const previous = runner.x;
        runner.x = -32 + age * (W + 32) / CHARGE_SECONDS;
        const plane = ZONE_LAYER[runner.lane], front = this.project(runner.x,runner.y,plane);
        const lead = this.project(runner.x+runner.size*.46,runner.y,plane).x;
        const tail = this.project(previous-TRAIN_LENGTH,runner.y,plane).x;
        const top = this.project(0,runner.hitTop,plane).y, bottom = this.project(0,runner.hitBottom,plane).y;
        if (age >= runner.nextDust) {
          runner.nextDust = age + .065;
          this.chargeDust(runner);
        }
        for (const enemy of this.enemies) {
          if (enemy.lane !== runner.lane || enemy.dead || enemy.gone || sweep.struck.has(enemy)) continue;
          const view = this.enemyView(enemy);
          const head = this.headbox(enemy, view), body = this.hurtbox(enemy, view);
          const box = [head, body].find(b => b.h > 0 && b.y <= bottom && b.y+b.h >= top);
          if (!box) continue;
          // Test the occupied length of the train as well as its leading edge
          // so an enemy emerging into the passing columns can still be struck.
          if (box.x > lead || box.x + box.w < tail) continue;
          const point = { x: clamp(front.x, box.x, box.x + box.w), y: clamp(front.y, box.y, box.y + box.h) };
          sweep.struck.add(enemy);
          this.chargeImpact(enemy, runner, point);
          if (this.mode !== "arena") return;
        }
      }
      if (sweep.runners.every(runner => runner.x - TRAIN_LENGTH > W)) this.sweep = null;
    }

    openKyc(count) {
      if(this.character.id==="gpt" && this.time<this.skillUntil)return;
      // Keep the entry angle and grip relative to the animated shoulder, never a screen point.
      const rig=this.playerRig(), origin=this.shoulder(rig);
      const {theta,view,facing,width,height,turn}=rig;
      const heldPose={theta,view,facing,width,height,turn,dx:rig.x-origin.x,dy:rig.y-origin.y};
      this.player.facing=facing;
      this.closingPhone = null;
      this.kyc = { ...Dario.kycRules.round(this.character.kycProfile,count), heldPose, openedAt:this.time, review:false, reviewPending:Math.random()<this.character.kycReviewChance };
      this.down = false;
      this.releaseUltimate();
      this.ultimateHintUntil=0;
      this.stats.forms++;
      this.speak("verify");
      this.audio.play("kyc");
    }

    syncAim() {
      this.aim.x=clamp(this.pointer.x,0,W-1);
      this.aim.y=clamp(this.pointer.y,0,H-1);
      const dx=this.aim.x-this.player.x;
      if (!this.kyc && Math.abs(dx)>=2) this.player.facing=dx<0 ? -1 : 1;
      const shoulder=this.shoulder();
      this.player.weaponView=this.penView(this.sightTarget(this.aim,shoulder),shoulder);
      this.player.turnBand=this.turnBand(this.aim,shoulder.neckX);
    }

    phoneProgress() {
      const k=this.kyc || this.closingPhone;
      if (!k) return 0;
      const t=clamp((this.time-(this.kyc?k.openedAt:k.closedAt))/.22,0,1);
      const eased=t*t*(3-2*t);
      return this.kyc?eased:1-eased;
    }

    battleViewport() {
      const scale=1-(1-300/W)*this.phoneProgress();
      return {x:0,y:H*(1-scale)/2,scale};
    }

    phoneOffset() {
      const k=this.kyc || this.closingPhone;
      const age=k ? this.time-k.lastSnap : Infinity;
      const recoil=k?.note && age>=0 && age<.24 ? 3*(1-age/.24)*Math.sin(age*95) : 0;
      return Math.round(((1-this.phoneProgress())*(KYC_UI.width+6)+recoil)*3)/3;
    }

    cardPoint(x,y) { return {x:x-this.phoneOffset(),y}; }

    pointerMove(x,y) {
      // Repeated coordinates (including viewport remaps) are not fresh input.
      if(this.inKnightArmor && !this.paused &&
         (x!==this.screenPointer.x || y!==this.screenPointer.y)){
        this.guardAimUntil=Math.min(this.skillUntil,this.time+.2);
      }
      Object.assign(this.screenPointer,{x,y});
      const view=this.battleViewport();
      if ((!this.kyc && !this.closingPhone) || x<view.scale*W) {
        this.pointer.x=clamp((x-view.x)/view.scale,0,W-1);
        this.pointer.y=clamp((y-view.y)/view.scale,0,H-1);
      }
      if (this.mode === "arena" && !this.kyc) this.syncAim();
      const k=this.kyc, drag=k?.drag;
      if(k?.faceDrag) {
        const point=this.cardPoint(x,y);
        const dx=clamp(point.x-k.faceDrag.x,-67,67);
        const dy=clamp(point.y-k.faceDrag.y,-45,45);
        const distance=Math.hypot(dx/13,dy/15);
        // The release radius is larger than the acquisition radius to absorb hand jitter.
        const locked=distance <= (k.locked ? 1.28 : 1);
        const pull=clamp((distance-.65)/.75,0,1);
        k.offset.x=dx*pull;
        k.offset.y=dy*pull;
        if(locked&&!k.locked)this.audio.play("lock");
        k.locked=locked;
      }
      if (drag) {
        const point=this.cardPoint(x,y);
        if(Math.hypot(point.x-drag.fromX,point.y-drag.fromY)>4)drag.tap=false;
        const box=KYC_UI.cardClip;
        drag.card.x=clamp(point.x-drag.dx,box.x,box.x+box.w-KYC_UI.cardW-1);
        drag.card.y=clamp(point.y-drag.dy,box.y,box.y+box.h-KYC_UI.cardH-2);
      }
    }

    pointerStart(x,y,button) {
      if(this.paused)return null;
      this.pointerMove(x,y);
      if (this.mode==="intro" && button===0) {this.skipIntro();return "click";}
      if (this.mode!=="arena") return null;
      const k=this.kyc;
      if (!k && this.closingPhone && (x>=W*this.battleViewport().scale || y<this.battleViewport().y || y>H-this.battleViewport().y)) return null;
      if (button===2) {if (!k) this.activateUltimate(); return "click";}
      if (button!==0) return null;
      if (!k) {
        if(inside(this.pointer.x,this.pointer.y,CREDIT) && this.buyCredit())return "click";
        if(this.collectDrop(this.pointer.x,this.pointer.y))return "click";
        this.down=true;
        if (!this.player.cooldown) this.fire();
        return "fire";
      }
      ({x,y}=this.cardPoint(x,y));
      if (x<KYC_UI.left) return null;
      if (k.step==="drag" && inside(x,y,KYC_UI.cardClip)) {
        const card=k.cards.findLast(c=>inside(x,y,{x:c.x,y:c.y,w:KYC_UI.cardW,h:KYC_UI.cardH}));
        if(card) {card.returning=null;k.drag={card,dx:x-card.x,dy:y-card.y,tap:card.settled,fromX:x,fromY:y};return "drag";}
      } else if(k.step==="snap") {
        const direction=inside(x,y,KYC_UI.prev)?-1:inside(x,y,KYC_UI.next)?1:0;
        if(direction) {
          k.subject=(k.subject+direction+Dario.kycRules.pool.length)%Dario.kycRules.pool.length;
          k.switchDirection=direction;
          k.switchUntil=this.time+.14;
          k.note="";
          this.audio.play("cameraSwitch");
          return "click";
        }
        if(Dario.kycRules.onShutter(x,y)) this.snapKyc();
        else if(inside(x,y,KYC_UI.camera)) {
          const dx=x-KYC_UI.center.x-k.offset.x, dy=y-KYC_UI.center.y-k.offset.y;
          if(Math.abs(dx)<=KYC_UI.portraitSize*.43 && Math.abs(dy)<=KYC_UI.portraitSize*.52) {
            k.faceDrag={x:x-k.offset.x,y:y-k.offset.y};return "drag";
          }
        }
      }
      return "click";
    }

    cancelCard() {
      const k=this.kyc;
      if(k)k.faceDrag=null;
      if(k?.drag) {
        const c=k.drag.card;
        c.returning={x:c.x,y:c.y,age:0};
        c.settled=false;
        k.drag=null;
      }
    }

    pointerEnd(x,y) {
      this.pointerMove(x,y);
      this.down=false;
      const k=this.kyc;
      if(k)k.faceDrag=null;
      if(!k?.drag) return;
      const c=k.drag.card, point=this.cardPoint(x,y);
      if(!k.drag.tap && !inside(point.x,point.y,KYC_UI.upload) && !inside(c.x+KYC_UI.cardW/2,c.y+KYC_UI.cardH/2,KYC_UI.upload)) {
        this.cancelCard();return;
      }
      const error=Dario.kycRules.inspect(c,k.profile);
      if(error) {
        k.note=error;k.errorUntil=this.time+.55;this.cancelCard();this.audio.play("bad");return;
      }
      k.drag=null;k.step="snap";k.note="";k.expressionTime=Math.max(.75,.8/(this.character.kycSpeed || 1));this.audio.play("ok");
    }

    snapKyc() {
      const k=this.kyc;
      if(this.paused||!k||k.step!=="snap"||this.time<k.wait)return;
      const rules=Dario.kycRules;
      k.lastSnap=this.flashAt=this.time;
      this.audio.play("shutter");
      const status=rules.captureStatus(k);
      const error={position:"请拖动人物对准！",identity:"身份不匹配！",
        expression:k.expression===1?"请正视镜头！":"请勿做鬼脸！"}[status];
      if(error){
        k.attempts--;
        k.note=error;k.wait=this.time+.35;k.errorUntil=this.time+.72;
        this.audio.play("reject");
        if(k.attempts===0) {
          k.faceDrag=null;
          k.step=Math.random()<.30?"ban":"retry";
          k.deadline=this.time+.60;
          this.audio.play("alarm");
        }
        return;
      }
      k.faceDrag=null;k.step="approved";k.approvedAt=this.time;k.note="";this.audio.play("ok");
    }

    updateKyc(dt) {
      const k=this.kyc;
      if(this.closingPhone){
        if(this.time-this.closingPhone.closedAt>=.22)this.closingPhone=null;
        this.pointerMove(this.screenPointer.x,this.screenPointer.y);
      }
      if(!k)return;
      if(k.step==="ban" || k.step==="retry") {
        if(this.time>=k.deadline) {
          if(k.step==="ban")this.finish("lose");
          else Object.assign(k,Dario.kycRules.round(k.profile));
        }
        return;
      }
      if(k.errorUntil && this.time > k.errorUntil+.55) { k.note=""; k.errorUntil=0; }
      if(k.step==="drag"){
        for(const card of k.cards){
          if(card===k.drag?.card||card.settled)continue;
          if(card.returning){
            const start=card.returning;
            start.age+=dt;
            const t=clamp(start.age/.29,0,1),p=1-(1-t)**3;
            card.x=start.x+(card.homeX-start.x)*p;
            card.y=start.y+(card.homeY-start.y)*p;
            if(t===1){card.returning=null;card.settled=true;}
            continue;
          }
          card.vy+=690*dt;card.y+=card.vy*dt;
          if(card.y>=card.homeY){card.y=card.homeY;card.vy*=-.25;if(Math.abs(card.vy)<18)card.settled=true;}
        }
        return;
      }
      if(k.step==="approved") {
        if(this.time<k.approvedAt+KYC_APPROVAL_SECONDS)return;
        if(k.reviewPending&&!k.review){
          Object.assign(k,Dario.kycRules.round(k.profile),{review:true,note:"风控二次复核"});
        }else{
          this.closingPhone={...k,closedAt:this.time};this.kyc=null;this.hurtUntil=this.time+1;this.kycUntil=this.time+5;
          this.label(this.player.x,195,"确认不是达里奥","#9aff9d",.9);
        }
        return;
      }
      k.expressionTime-=dt;
      if(k.expressionTime<=0){
        // Give the player a readable smile between randomly chosen outtakes.
        k.expression=k.expression===0?(Math.random()<.5?1:2):0;
        const speed = this.character.kycSpeed || 1;
        const interval = k.expression===0 ? 1.15+Math.random()*.4 : .65+Math.random()*.35;
        k.expressionTime = k.expression===0 ? Math.max(.75,interval/speed) : interval/speed;
      }
    }

    scatter(x, y, count, colors, life, depth = 1) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const speed = (27 + Math.random() * 90) * depth;
        this.particles.push({ x, y, depth, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
          life: life * (.5 + Math.random() * .5), color: choose(colors), w: 1 + Math.floor(Math.random() * 4) });
      }
    }

    label(x, y, text, color, life, size = 9, group = null, target = null) {
      this.labels.push({ x, y, text, color, life, size, group, target });
    }

    animate(dt) {
      if(this.crashCloud && this.time-this.crashCloud.at>=1.05)this.crashCloud=null;
      this.shake = Math.max(0, this.shake - dt);
      this.flash = Math.max(0, this.flash - dt);
      for (const particle of this.particles) {
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.vy += 112 * dt;
        particle.life -= dt;
      }
      for (const label of this.labels) { label.y -= 12 * dt; label.life -= dt; }
      for (const beam of this.beams) beam.life -= dt;
      for (const spark of this.wallSparks) spark.age += dt;
      this.wallSparks = this.wallSparks.filter(spark => spark.age < .2);
      this.particles = this.particles.filter(particle => particle.life > 0);
      this.labels = this.labels.filter(label => label.life > 0);
      this.beams = this.beams.filter(beam => beam.life > 0);
      this.impacts=this.impacts.filter(mark=>this.time-mark.at<.19);
      this.drops = this.drops.filter(drop => drop.expires > this.time);
    }

    update(dt) {
      if(this.paused)return;
      if (this.mode === "menu") { this.title.update(dt,this); return; }
      if (this.mode === "intro") {
        this.intro = Math.min(opening.end, this.intro + dt);
        while (this.nextCue < INTRO_CUES.length && this.intro + 1e-9 >= INTRO_CUES[this.nextCue][0]) {
          const cue=INTRO_CUES[this.nextCue++][1];
          if(cue==="ipoCheer")this.speak("ipo_panic","cheer");
          if(cue==="ipoLock")this.speak("ipo_panic","lock");
          this.audio.play(cue);
        }
        if (this.intro >= opening.end - 1e-9) {
          this.skipIntro();
          this.flashAt = this.time;
        }
        return;
      }
      this.animate(dt);
      if (this.mode !== "arena") {
        const previous = this.resultTime;
        this.resultTime += dt;
        if (this.mode === "win" && previous < .35 && this.resultTime >= .35) {
          this.shake = .16;
          this.audio.play("paperSlap");
        }
        if ((this.mode === "win" || this.mode === "lose") && !this.stamped && this.resultTime >= .5) {
          this.stamped = true;
          this.shake = this.mode === "win" ? .10 : .34;
          this.audio.play(this.mode === "win" ? "inkStamp" : "stamp");
        }
        return;
      }
      // Process simultaneous events in a fixed order. Stop just short of the bell,
      // then settle the final fraction of drift only. Never fire at 60.000 s.
      const bell=dt>=this.timeLeft-EPS;
      let remaining=bell ? Math.max(0,this.timeLeft-1e-7) : dt;
      do {
        if(remaining<=EPS)break;
        let slice=remaining;
        const split=delay=>{if(delay>EPS && delay<slice)slice=delay;};
        if(this.firing && !this.kyc)split(this.player.cooldown);
        if(this.character.id==="gemini" && !this.kyc){
          for(const m of this.twins)split((m.hp ? m.fireAt : m.respawnAt)-this.time);
        }
        split(this.skillUntil-this.time);
        split(this.rateUntil-this.time);
        split(this.jamUntil-this.time);
        if(this.kyc)split(this.kyc.deadline-this.time);
        for(const shot of this.projectiles)split(shot.duration-shot.age);
        for(const e of this.enemies){
          if(e.dead||e.gone)continue;
          if(e.phase==="laserCharge")split(HEAT.fireAt-e.age);
          else if(e.type!=="runner")split(e.duration-e.age);
        }
        this.stepArena(slice);
        remaining-=slice;
      }while(this.mode==="arena");
      if(bell && this.mode==="arena"){
        this.advanceMarket(this.timeLeft);
        this.time=this.matchLimit;
        this.finish(this.kyc?.step==="ban" || this.player.hp<=0 ? "lose":"win","bell");
      }
    }

    stepArena(dt) {
      const previousLeft=this.timeLeft;
      this.advanceMarket(dt);
      if (this.heatImpact && this.time >= this.heatImpact.end + HEAT.fade) this.heatImpact = null;
      for(let second=5;second>=1;second--){
        if(previousLeft>second && this.timeLeft<=second)this.audio.play("countdownTick");
      }
      this.updateCameo();
      this.office.update(dt);
      if(this.time>=this.frogAt && !this.kyc && !this.closingPhone)this.spawnFrog();
      if(this.frog){
        this.frog.update(dt,this.audio,this.reduced);
        if(this.frog.gone)this.frog=null;
      }
      this.drySince=this.needsCredit ? this.drySince??this.time : null;
      this.audio.tick(this.time,this.enemies.some(e=>e.type==="boss"&&!e.dead));
      const wasJammed=this.time-dt<this.jamUntil-EPS;
      this.character.update(this, dt);
      if(this.mode!=="arena")return;
      this.updateKyc(dt);
      if(this.mode!=="arena")return;
      const player = this.player;
      const slowedTime=clamp(this.rateUntil-(this.time-dt),0,dt);
      if (this.rateCooling && this.time>=this.rateUntil) {
        this.rateCooling=false;
        player.cooldown=Math.max(0,player.cooldown-slowedTime)*.5;
        player.cooldown=Math.max(0,player.cooldown-(dt-slowedTime));
      } else player.cooldown=Math.max(0,player.cooldown-dt);
      if(player.cooldown<EPS)player.cooldown=0;
      const recoilTime = clamp(this.time - player.recoilHoldUntil, 0, dt);
      player.recoil *= Math.exp(-recoilTime*16);
      if(player.recoil<.001) player.recoil=0;
      const movement=Number(this.keys.has("Right"))-Number(this.keys.has("Left"));
      this.updateTrack();
      const strideTime=(dt-.5*slowedTime)*(wasJammed?.6:1);
      const walked=this.moveOnRail(movement*this.character.moveSpeed*strideTime);
      player.stride=walked ? movement : 0;
      player.step=walked ? player.step+strideTime*this.character.rig.runFps : 0;
      this.animateRig(dt,movement);
      if(!this.kyc) {
        this.syncAim();
        if(this.firing&&!player.cooldown)this.fire();
      }

      if (this.mode !== "arena") return;
      const inFlight=this.projectiles.length;
      this.spawnWave(dt);
      for (const enemy of this.enemies) {
        this.updateEnemy(enemy,dt);
        if(enemy.type==="boss" && enemy.age>.1 && this.headbox(enemy).h>3)this.bossEngaged=true;
        if(this.mode!=="arena")return;
      }
      this.enemies = this.enemies.filter(enemy => !enemy.gone && (enemy.type==="superman" || enemy.dead < .51));
      this.updateSweep();
      if (this.mode !== "arena") return;
      this.updateMallets();
      if (this.mode !== "arena") return;
      for (const projectile of this.projectiles.slice(0,inFlight)) {
        projectile.age += dt;
        if (projectile.age < projectile.duration-EPS) continue;
        projectile.age=projectile.duration;
        this.projectileHit(projectile);
        if (this.mode !== "arena") break;
      }
      this.projectiles = this.projectiles.filter(projectile => projectile.age < projectile.duration);
      if(this.ultimateHeld && this.player.power>=100)this.activateUltimate();
    }
  }

  Object.assign(Dario, { Game, LAUGH_LOOP, CREDIT, POPE_SEAL, MATCH_DURATION, CLOSING_EDITIONS, RATING_COPY, LANDING_ZONE, HEAT, impactHalfWidth, warningHalfWidth, KYC_UI, OPEN_PRICE: OPEN, START_X, ZONE_DEPTH, ZONE_LAYER, easeOutBack });
})();
