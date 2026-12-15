(() => {
  "use strict";

// Random order within each batch. Exclude the previous take even at a batch boundary.
class TakeDeck {
  constructor(keys) {
    this.keys=keys.slice();
    this.left=[];
    this.last=null;
  }
  pick() {
    const choices=this.left.length?this.left:this.keys;
    const pool=choices.length>1?choices.filter(v=>v!==this.last):choices;
    const rand=globalThis.crypto?.getRandomValues ? globalThis.crypto.getRandomValues(new Uint32Array(1))[0]/4294967296 : Math.random();
    return pool[Math.floor(rand*pool.length)];
  }
  commit(take) {
    if(!this.left.length)this.left=this.keys.slice();
    const i=this.left.indexOf(take);
    if(i<0)throw Error('Invalid audio take');
    this.left.splice(i,1);
    return this.last=take;
  }
  next() {return this.commit(this.pick())}
}

  const pools = {
    dario_hurt: [1,2,3,4], dario_ko: [1,2,3,4],
    dario_laugh: [1,2,3,4,5], dario_fart: [1,2,3,4,5]
  };
  const MASTER=.70;
  // Preserve ordinary dynamics. Bend only the loudest stacked transients
  // smoothly into the available headroom before going to the speakers.
  const ceiling=Float32Array.from({length:4097},(_,i)=>{
    const x=i/2048-1;
    return Math.abs(x)<=.68?x:Math.sign(x)*(.68+.28*Math.tanh((Math.abs(x)-.68)/.28));
  });
  const proudLaugh = /^dario_laugh_[1-4]$/;

  // The original calibration page loads its own 35-clip bank. The player
  // loads floor-bank.js so approved takes keep their recorded pitch and length.
  class ArcadeAudio {
    constructor() {
      this.enabled = true;
      this.mix={music:.8,voice:1,fx:1};
      this.introVoices = new Set();
      this.voices = new Set();
      this.samples = new Map();
      this.lastVoice = new Map();
      this.voiceDecks = new Map();
      this.safeDeck = new TakeDeck(["dario_safe","dario_safe_B","dario_safe_C"]);
      this.fxPools = new Map();
      this.shortFX = new Set();
      this.frogSounds=new Set();
      this.panicPlayed = false;
      this.nextVoice = 0;
      this.voiceEpoch = 0;
      this.nextFart = 0;
      this.comedy = null;
      this.nextBeat = 0;
      this.step = 0;
    }

    prepareOutput() {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      if (!this.context) {
        try { this.context = new Context(); } catch { return; }
        this.output = this.context.createGain();
        this.output.gain.value = this.enabled ? MASTER : 0;
        const limiter=this.context.createWaveShaper();
        limiter.curve=ceiling;
        this.output.connect(limiter).connect(this.context.destination);
        for(const name of ["music","fx"]){
          const bus=this[name+"Bus"]=this.context.createGain();
          bus.gain.value=this.mix[name];bus.connect(this.output);
        }
        this.voiceBus = this.context.createGain();
        this.voiceBus.gain.value = .88*this.mix.voice;
        this.voiceBus.connect(this.output);
        this.darioBus=this.context.createGain();
        this.darioBus.connect(this.voiceBus);
      }
    }

    unlock() {
      this.prepareOutput();
      if(!this.context)return;
      if(!this.voiceReady){
        if(Dario.kzgVoice){
          const bytes=Uint8Array.from(atob(Dario.kzgVoice),c=>c.charCodeAt(0));
          this.kzgReady=this.context.decodeAudioData(bytes.buffer).then(clip=>this.kzgClip=clip).catch(()=>null);
        }
        this.comedyBus = this.context.createGain();
        this.comedyBus.gain.value = .88 * 1.15*this.mix.fx;
        this.comedyBus.connect(this.output);
        const decode=()=>Promise.all([this.loadVoices(),this.loadArcadeFX()]).then(([n])=>n);
        this.voiceReady=Dario.bankReady?Dario.bankReady.then(decode):decode();
        const sampleRate = this.context.sampleRate;
        this.noise = this.context.createBuffer(1, Math.floor(sampleRate * .28), sampleRate);
        const data = this.noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      this.resumeIfNeeded();
      if(Dario.frogBank && !this.frogReady){
        this.frogClips={};
        const {laugh,call}=Dario.frogBank;
        const clips={laugh,call,...Dario.frogSteps};
        this.frogReady=Promise.all(Object.entries(clips).map(async ([key,encoded])=>{
          const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
          this.frogClips[key]=await this.context.decodeAudioData(bytes.buffer);
        })).then(()=>true).catch(()=>false);
      }
    }

    resumeIfNeeded() {
      const ctx = this.context;
      if (this.enabled && (ctx?.state === "suspended" || ctx?.state === "interrupted")) {
        return ctx.resume().catch(() => {});
      }
    }

    setMix(key,amount) {
      if(!Object.hasOwn(this.mix,key))return;
      const value=this.mix[key]=Math.max(0,Math.min(1,amount));
      if(!this.context)return;
      this[key+"Bus"].gain.setTargetAtTime((key==="voice"?.88:1)*value,this.context.currentTime,.018);
      if(key==="fx")this.comedyBus.gain.setTargetAtTime(.88*1.15*value,this.context.currentTime,.018);
    }

    setEnabled(enabled) {
      this.enabled = enabled;
      if (!enabled) {
        this.stopVoices();
        for(const source of this.shortFX)source.stop();
        this.shortFX.clear();
      }
      if (this.output) this.output.gain.setTargetAtTime(enabled ? MASTER : 0, this.context.currentTime, .018);
    }

    async loadArcadeFX() {
      const ctx=this.context;
      for (const [kind, data] of Object.entries(Dario.arcadeSamples||{})) {
        try {
          const buffers=await Promise.all(data.map(b64=>ctx.decodeAudioData(Uint8Array.from(atob(b64),c=>c.charCodeAt(0)).buffer)));
          this.fxPools.set(kind,{buffers,order:new TakeDeck(buffers.map((_,i)=>i)),next:0});
        } catch { /* use the original synthesized cue when decoding fails */ }
      }
    }

    playSample(kind) {
      const pool=this.fxPools.get(kind),ctx=this.context;
      if(!pool||!this.enabled||ctx?.state!=="running"||this.mix.fx===0)return false;
      // One hit transient for simultaneous impacts.
      if(ctx.currentTime<pool.next)return true;
      const source=ctx.createBufferSource(),volume=ctx.createGain();
      source.buffer=pool.buffers[pool.order.next()];
      volume.gain.value=(kind==="hit" ? .40 : .35)*(this.voices.size ? .71 : 1);
      source.connect(volume).connect(this.fxBus);
      this.shortFX.add(source);
      source.onended=()=>{ this.shortFX.delete(source);source.disconnect();volume.disconnect(); };
      source.start(ctx.currentTime);
      pool.next=ctx.currentTime+(kind==="hit" ? .038 : .012);
      return true;
    }

    priceDrop(previous,stock) {
      if(previous>=20 && stock>0 && stock<20 && !this.panicPlayed && ![...this.voices].some(v=>v.priority>=1)) {
        this.panicPlayed=this.voice("dario_panic",stock,"drop",{priority:1});
      }
    }

    async loadVoices() {
      await Promise.all(Object.entries(Dario.voiceBank || {}).map(async ([id,clip])=>{
        try {
          const bytes = Uint8Array.from(atob(clip.wav), ch => ch.charCodeAt(0));
          this.samples.set(id, await this.context.decodeAudioData(bytes.buffer));
        } catch {
          // A damaged or unsupported sample leaves its original synth cue available.
        }
      }));
      return this.samples.size;
    }

    perform(id, stock = 83, action) {
      if (!this.enabled || this.context?.state !== "running") return false;
      const sad = stock < 83;
      // Only a confirmed departure can trigger a gag. Audition buttons
      // use voice() directly and remain independent of live game events.
      const escape=id==="dario_escape";
      const killed=id==="dario_ko" || id==="dario_ipo_panic" && action==="fall";
      const accent=(escape || killed) && this.mix.fx>0 && this.context.currentTime>=this.nextFart &&
        Math.random()<(escape?.12:.16) && this.playComedy("dario_fart",false,escape?[1,4]:[2,3,5]);
      if(escape || id.startsWith("dario_fart"))return !!accent;

      let laughs, chance = 0, priority = 0;
      if (id === "dario_taunt") {
        laughs = action === "bossTaunt" ? [4] : stock >= 136 ? [2,3] : [1,2,3];
        chance = sad ? .30 : .58;
        priority = action === "bossTaunt" ? 1 : 0;
      } else if (action === "sprint" || action === "cheer") {
        laughs = [2,3]; chance = sad ? .12 : .32; priority = action === "cheer" ? 2 : 0;
      } else if (action === "slam") {
        laughs = [4]; chance = sad ? .12 : .32; priority = 1;
      }
      if (laughs && Math.random() < chance && this.voice("dario_laugh",stock,action,{allowed:sad ? [5] : laughs,priority})) return true;
      return this.voice(id,stock,action) || Boolean(accent);
    }

    playComedy(eventId, audition, allowed) {
      const ctx = this.context;
      if (!this.enabled || ctx?.state !== "running") return false;
      const now = ctx.currentTime;
      if (!audition && (this.comedy || now < this.nextFart)) return false;
      const id = eventId === "dario_fart" ? this.nextVariant(eventId,allowed) : eventId;
      if (!this.samples.has(id)) return false;
      if (audition) this.stopVoices();
      const source = ctx.createBufferSource();
      source.buffer = this.samples.get(id);
      if(id==="dario_fart_5"){
        const trim=ctx.createGain();trim.gain.value=1.85;
        source.connect(trim).connect(this.comedyBus);
      }else source.connect(this.comedyBus);
      const record = {id,source,startAt:now};
      this.comedy = record;
      source.onended = () => {
        if (this.comedy === record) this.comedy = null;
        source.disconnect();
      };
      source.start(now);
      if (!audition) this.nextFart = now + 4;
      return true;
    }

    static moodTint(stock) { return stock < 83 ? -3.8 : stock >= 136 ? 2.8 : 0; }

    static moodRate(stock) {
      return 2 ** ((stock < 83 ? -2.2 : stock >= 136 ? 1.6 : 0) / 12);
    }

    setVoicePrice(stock, audition = false) {
      const mood = ArcadeAudio.moodRate(stock);
      if (!audition && mood === this.voiceMood) return;
      if (!audition) this.voiceMood = mood;
      for (const v of this.voices) {
        if (v.audition !== audition) continue;
        if (stock < 83 && proudLaugh.test(v.id)) { this.stopVoice(v); continue; }
        if (!v.followsPrice) continue;
        v.tint.gain.setTargetAtTime(v.color + ArcadeAudio.moodTint(stock), this.context.currentTime, .024);
        v.source.playbackRate.setTargetAtTime(mood * v.base, this.context.currentTime, .024);
      }
    }

    stopVoice(v) {
      this.voices.delete(v);
      v.source.onended = null;
      v.source.stop();
      v.source.disconnect();
      v.tint.disconnect();
    }

    stopGuest() {
      if(!this.guestSource)return;
      const source=this.guestSource;
      this.guestSource=null;
      source.onended=null;source.stop();source.disconnect();
      this.darioBus.gain.setTargetAtTime(1,this.context.currentTime,.035);
    }

    guestCall() {
      const ctx=this.context;
      if(!this.enabled || ctx?.state!=="running" || !this.mix.voice || !this.kzgClip)return;
      this.stopGuest();
      const source=this.guestSource=ctx.createBufferSource();
      source.buffer=this.kzgClip;
      source.connect(this.voiceBus);
      this.darioBus.gain.setTargetAtTime(.22,ctx.currentTime,.02);
      source.onended=()=>{
        source.disconnect();
        if(this.guestSource!==source)return;
        this.guestSource=null;
        this.darioBus.gain.setTargetAtTime(1,ctx.currentTime,.035);
      };
      source.start();
    }

    stopVoices() {
      this.stopGuest();
      this.stopFrog();
      this.voiceEpoch++;
      for (const v of this.voices) this.stopVoice(v);
      if (this.comedy) {
        const {source} = this.comedy;
        this.comedy = null;
        source.onended = null;
        source.stop();
        source.disconnect();
      }
      this.nextVoice = 0;
      this.lastVoice.clear();
      this.nextFart = 0;
    }

    // One short sample per animation edge. Never restart a step after a mute.
    frogStep(key,index=0){
      const ctx=this.context,clip=this.frogClips?.[key];
      if(!clip || !this.enabled || !this.mix.fx || ctx?.state!=="running")return;
      const source=ctx.createBufferSource(),gain=ctx.createGain();
      source.buffer=clip;
      if(key==="hop" || key==="land")source.playbackRate.value=[.94,1.055,.985,1.085][index%4];
      gain.gain.value=key==="leap"?1.2:key==="settle"?1.08:key==="hop"?.94:1;
      source.connect(gain).connect(this.fxBus);
      this.frogSounds.add(source);
      source.onended=()=>{this.frogSounds.delete(source);source.disconnect();gain.disconnect();};
      source.start(ctx.currentTime);
    }

    stopFrog(){
      for(const source of this.frogSounds)source.stop(this.context.currentTime);
      this.frogSounds.clear();
      const cue=this.frogCue;
      if(!cue)return;
      this.frogCue=null;
      const now=this.context.currentTime;
      cue.gain.gain.cancelScheduledValues(now);
      cue.gain.gain.setTargetAtTime(0,now,.006);
      cue.source.stop(now+.032);
    }

    // A dedicated loop on the effects bus, independent of the quote-dependent
    // voice pitch and random comedy pool. Age comes from the running match.
    syncFrog(key,age){
      const ctx=this.context,buffer=this.frogClips?.[key],loop=key==="laugh";
      if(!this.enabled || !this.mix.fx || !buffer || (!loop && age>=buffer.duration)){
        this.stopFrog();return;
      }
      if(ctx.state!=="running")return;
      const now=ctx.currentTime;
      if(this.frogCue && (this.frogCue.key!==key || Math.abs(now-this.frogCue.anchor-age)>.15))this.stopFrog();
      if(this.frogCue)return;
      const source=ctx.createBufferSource(),gain=ctx.createGain();
      const cue=this.frogCue={source,gain,key,anchor:now-age};
      source.buffer=buffer;source.loop=loop;
      source.loopEnd=Math.min(buffer.duration,Dario.LAUGH_LOOP);
      source.connect(gain).connect(this.fxBus);
      const level=t=>.29+.92*(1-Math.exp(-t/13));
      gain.gain.setValueAtTime(0,now);
      gain.gain.linearRampToValueAtTime(loop?level(age):.87,now+.012);
      if(loop)gain.gain.setTargetAtTime(1.21,now+.012,13);
      source.onended=()=>{
        if(this.frogCue===cue)this.frogCue=null;
        source.disconnect();gain.disconnect();
      };
      source.start(now,loop?age%source.loopEnd:age);
    }

    nextVariant(pool, allowed = pools[pool]) {
      let deck = this.voiceDecks.get(pool);
      if (!deck) {
        deck = {remaining:[], last:null};
        this.voiceDecks.set(pool,deck);
      }
      const available = allowed.map(i=>pool+"_"+i).filter(id=>this.samples.has(id));
      if (!available.length) return null;
      const alternatives = available.filter(id=>id !== deck.last);
      const eligible = alternatives.length ? alternatives : available;
      let index = deck.remaining.findIndex(id=>eligible.includes(id));
      if (index < 0) {
        deck.remaining = pools[pool].map(i=>pool+"_"+i).filter(id=>this.samples.has(id));
        for (let i=deck.remaining.length-1; i>0; i--) {
          const j = Math.floor(Math.random()*(i+1));
          [deck.remaining[i],deck.remaining[j]] = [deck.remaining[j],deck.remaining[i]];
        }
        index = deck.remaining.findIndex(id=>eligible.includes(id));
      }
      [deck.last] = deck.remaining.splice(index,1);
      return deck.last;
    }

    voice(eventId, stock = 83, action = "normal", options = {}) {
      const ctx = this.context;
      const audition = action === "audition";
      if (eventId === "dario_fart" || /^dario_fart_[1-5]$/.test(eventId)) {
        return this.playComedy(eventId,audition,options.allowed);
      }
      const pooled = Boolean(pools[eventId]);
      const sadId = eventId+"_sad";
      if (stock < 83 && this.samples.has(sadId)) eventId = sadId;
      if (stock < 83 && proudLaugh.test(eventId)) eventId = "dario_laugh_5";
      if (!this.enabled || ctx?.state !== "running" || (!pooled && !this.samples.has(eventId))) return false;
      const now = ctx.currentTime;
      const boss = eventId.startsWith("dario_boss_"), broadcast = eventId === "dario_ipo_panic";
      const priority = audition ? 3 : broadcast ? 2 : boss ? 1 : options.priority || 0;
      if (audition) this.stopVoices();
      if (!priority && now < this.nextVoice) return false;
      if ([...this.voices].some(v=>v.priority > priority)) return false;
      if (!audition && now < (this.lastVoice.get(eventId) ?? 0)) return false;
      const victims = priority ? [...this.voices].filter(v=>v.priority < priority || v.eventId === eventId) : [];
      if (this.voices.size - victims.length >= 2) return false;
      let allowed = options.allowed;
      if (eventId === "dario_laugh") {
        if (stock < 83) allowed = [5];
        else if (!audition && !allowed) allowed = [1,2,3,4];
      }
      const cycle=eventId==="dario_safe" && !!Dario.voiceBank[eventId]?.studio && !audition;
      if(this.mix.voice===0)return false;
      if(!audition && Dario.voiceBank[eventId]?.studio &&
        [...this.voices].some(v=>v.eventId===eventId))return false;
      if(cycle&&!this.safeDeck.keys.every(k=>this.samples.has(k)))return false;
      const id = cycle ? this.safeDeck.pick() : pooled ? this.nextVariant(eventId,allowed) : eventId;
      if (!id) return false;
      for (const v of victims) this.stopVoice(v);
      const buffer = this.samples.get(id), clip = Dario.voiceBank[id], source = ctx.createBufferSource();
      source.buffer = buffer;
      const followsPrice = !clip.studio && (audition || (!boss && !broadcast));
      if (followsPrice) this.setVoicePrice(stock, audition);
      const vary = !clip.studio && (!audition || pooled);
      const base = (vary ? .94 + Math.random()*.12 : 1) * (action === "critical" ? 1.19 : 1);
      const tint = ctx.createBiquadFilter();
      tint.type = "highshelf";
      tint.frequency.value = 2700;
      const color = vary ? (Math.random()*2-1)*1.5 : 0;
      tint.gain.value = color + (followsPrice ? ArcadeAudio.moodTint(stock) : 0);
      if (action === "critical") {
        source.detune.setValueAtTime(0,now);
        source.detune.linearRampToValueAtTime(60,now+.045);
        source.detune.linearRampToValueAtTime(0,now+.14);
      }
      const rate = base * (followsPrice ? ArcadeAudio.moodRate(stock) : 1);
      source.playbackRate.setValueAtTime(rate, now);
      let offset = 0, duration = buffer.duration;
      if (broadcast && !audition) {
        const split = clip.split;
        if (action === "cheer") duration = split;
        else if (action === "lock") { offset = split; duration -= split; }
        else if (action === "fall") {
          source.playbackRate.setValueAtTime(rate * 1.34, now);
          source.playbackRate.exponentialRampToValueAtTime(rate * .48, now + duration * .9);
        }
      }
      const v = {source,tint,id,eventId,priority,base,color,followsPrice,audition,startAt:now};
      source.connect(tint);
      tint.connect(this.darioBus);
      source.onended = () => {
        this.voices.delete(v);
        source.disconnect();
        tint.disconnect();
      };
      this.voices.add(v);
      source.start(now, offset, duration);
      this.nextVoice = now + .46;
      if(cycle)this.safeDeck.commit(id);
      this.lastVoice.set(eventId, now + (broadcast ? .20 : boss ? 1.25 : .82));
      return true;
    }

    tone(frequency, length, shape = "square", volume = .09, target = frequency, delay = 0, bus = this.fxBus) {
      if (!this.enabled || !this.context || this.context.state !== "running") return;
      const time = this.context.currentTime + delay;
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = shape;
      oscillator.frequency.setValueAtTime(frequency, time);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, target), time + length);
      gain.gain.setValueAtTime(.0001, time);
      gain.gain.linearRampToValueAtTime(volume, time + .005);
      gain.gain.exponentialRampToValueAtTime(.0001, time + length);
      oscillator.connect(gain).connect(bus);
      this.trackIntro(oscillator);
      oscillator.start(time);
      oscillator.stop(time + length + .015);
    }

    burst(length, frequency, volume = .14, delay = 0) {
      if (!this.enabled || !this.context || this.context.state !== "running") return;
      const time = this.context.currentTime + delay;
      const source = this.context.createBufferSource();
      const filter = this.context.createBiquadFilter();
      const gain = this.context.createGain();
      source.buffer = this.noise;
      filter.type = "bandpass";
      filter.frequency.value = frequency;
      gain.gain.setValueAtTime(volume, time);
      gain.gain.exponentialRampToValueAtTime(.0001, time + length);
      source.connect(filter).connect(gain).connect(this.fxBus);
      this.trackIntro(source);
      source.start(time);
      source.stop(time + length);
    }

    trackIntro(node) {
      if (!this.playingIntroCue) return;
      this.introVoices.add(node);
      node.onended = () => this.introVoices.delete(node);
    }

    stopIntro() {
      this.stopVoices();
      for (const node of this.introVoices) node.stop();
      this.introVoices.clear();
    }

    play(event) {
      if(["shot","shot_gpt","shot_deepseek","shot_gemini"].includes(event)&&this.playSample("shoot"))return;
      if(event==="hit"&&this.playSample("hit"))return;
      if(event==="crit")this.playSample("hit");
      if(event==="win" && this.samples.has("dario_ouch"))this.voice("dario_ouch",0,"zero",{priority:3});
      this.playingIntroCue = event.startsWith("ipo");
      switch (event) {
        case "ipoRaise":
          this.burst(.026,3400,.25); this.tone(280,.32,"triangle",.11,560); break;
        case "ipoCamera":
          this.burst(.025,3200,.30); this.tone(870,.033,"triangle",.12,170,.025); break;
        case "ipoBell":
          this.burst(.062,1700,.30);
          for (const [hz,duration,volume] of [[183,.96,.34],[463,.71,.23],[906,.48,.17],[1476,.27,.12]]) {
            this.tone(hz,duration,"sine",volume,hz*.995);
          }
          break;
        case "ipoCheer":
          this.burst(.27,1230,.37); this.tone(470,.27,"triangle",.12,790);
          this.tone(610,.29,"sine",.10,880,.045); break;
        case "ipoClap":
          this.burst(.085,1750,.52); this.tone(180,.045,"triangle",.13,80); break;
        case "ipoAlarm":
          this.tone(460,.13,"square",.11,690); this.tone(690,.14,"square",.11,410,.15); break;
        case "ipoLock":
          this.burst(.022,3300,.26); this.tone(1396,.062,"triangle",.20,880); break;
        case "menuHover": this.tone(710,.035,"triangle",.08,880); break;
        case "menuStep": this.tone(560,.075,"triangle",.09,950); break;
        case "menuOpen": this.tone(440,.12,"square",.055,880); this.tone(1108,.22,"sine",.11,880,.09); break;
        case "menuLock": this.tone(195,.12,"triangle",.12,123); break;
        case "skyCharge":
          this.tone(220,.72,"triangle",.13,1180);
          this.tone(440,.60,"sine",.08,1760,.09); break;
        case "skyLaser":
          this.tone(920,.36,"sawtooth",.16,165);
          this.burst(.11,1850,.22); break;
        case "skyFall":
          this.tone(1650,.78,"sine",.18,145); break;
        case "skyCrash":
          this.burst(.14,430,.22); this.tone(91,.22,"triangle",.24,33); break;
        case "countdownTick":
          this.tone(1280,.055,"triangle",.12,840);
          break;
        case "closingBell":
          this.tone(392,.85,"triangle",.29);
          this.tone(1176,.56,"sine",.15);
          this.tone(1960,.31,"sine",.08);
          this.tone(587.3,.62,"triangle",.16,587.3,.15);
          break;
        case "bell":
          this.tone(523, .48, "triangle", .26);
          this.tone(1569, .32, "sine", .13);
          this.tone(2088, .23, "sine", .09);
          break;
        case "kzgCall":this.guestCall();break;
        case "kzgSwing":
          this.tone(960,.23,"sine",.06,190,.10);break;
        case "kzgBonk":
          this.burst(.068,1450,.32);
          this.tone(188,.17,"triangle",.36,48);
          this.tone(430,.12,"sine",.23,890,.018);
          this.tone(890,.15,"sine",.15,270,.13);break;
        case "fingerSnap":
          this.tone(1568,.2,"sine",.09,1568,.08);
          this.burst(.025,3600,.58);this.tone(560,.045,"triangle",.20,180);
          break;
        case "liangTransform":
          this.tone(196,.43,"triangle",.12,784,.07);
          this.tone(190,.24,"sawtooth",.19,56);this.burst(.10,950,.22);
          this.tone(700,.16,"triangle",.12,1200,.045);
          break;
        case "resetClick":
          this.tone(494,.11,"triangle",.15,987,.06);
          this.burst(.032,1650,.27);this.tone(250,.075,"square",.11,105);
          break;
        case "clap":
          this.burst(.125, 1800, .62);
          this.tone(145, .065, "triangle", .16, 65);
          break;
        case "alarm":
          this.tone(410, .19, "square", .17, 670);
          this.tone(670, .28, "square", .17, 360, .19);
          break;
        case "shot_gpt":
          this.tone(870,.075,"triangle",.15,190);this.tone(1450,.045,"sine",.065,690,.012);break;
        case "shot_deepseek":
          this.burst(.09,720,.19);[180,243,330].forEach((n,i)=>this.tone(n,.085,"triangle",.15,n*1.8,.032*i));break;
        case "shot_gemini":
          this.tone(1046,.11,"sine",.13,523);this.tone(1568,.1,"triangle",.09,784,.035);break;
        case "satellite":this.tone(1397,.09,"triangle",.055,1976);break;
        case "release":this.tone(650,.18,"triangle",.1,1300);break;
        case "babble":
          [233,155,220,110].forEach((n,i)=>this.tone(n,.13,"square",.075,n*1.45,i*.115));break;
        case "shieldBreak":
          this.tone(760,.16,"triangle",.19,1480);
          this.burst(.085,3750,.16,.17);
          this.tone(2030,.12,"triangle",.10,1040,.18);
          this.tone(2770,.09,"triangle",.06,1800,.21);break;
        case "parry":this.tone(880,.14,"triangle",.24,1760);this.burst(.045,2400,.1);break;
        case "day":case "night":
          this.tone(event==="day"?988:659,.35,"sine",.09,event==="day"?1318:493);break;
        case "defense":this.tone(220,.65,"triangle",.18,880);this.tone(330,.65,"sine",.15,1320);break;
        case "openSource":this.burst(.25,550,.2);this.tone(523,.4,"triangle",.22,65);break;
        case "overclock":
          [523,659,784,988,1046,1568].forEach((n,i)=>this.tone(n,.25,"sine",.18,n,i*.075));break;
        case "impactStamp":this.burst(.075,610,.2);this.tone(125,.23,"triangle",.3,34);break;
        case "sweep":this.tone(140,.46,"sawtooth",.07,680);break;
        case "shot":
          this.tone(1390,.095,"sawtooth",.15,155);
          this.tone(1760,.125,"triangle",.11,880,.025);
          this.burst(.065, 1200, .18);
          break;
        case "hit": this.burst(.028,1560,.075);this.tone(142,.09,"triangle",.16,60);break;
        case "chargeCrash":
          this.burst(.13,830,.34);this.tone(740,.12,"triangle",.12,1480,.024);
          this.tone(150, .19, "sawtooth", .24, 36);
          this.tone(62, .15, "triangle", .25, 27, .035);
          break;
        case "crit": this.tone(620, .16, "square", .14, 1080); break;
        case "kill":
          this.tone(528, .10, "square", .09, 410);
          this.tone(246, .11, "triangle", .13, 199, .07);
          break;
        case "hurt":
          this.burst(.18,430,.30);this.tone(147,.24,"triangle",.16,55,.06);
          this.tone(220, .23, "sawtooth", .15, 62);
          break;
        case "rackBlast":
          this.tone(74,.57,"triangle",.12,32);
          this.burst(.36,620,.50);this.tone(118,.38,"sawtooth",.24,32);
          this.burst(.10,2700,.22);break;
        case "deskHit":
          this.burst(.055,3900,.20);this.tone(1650,.09,"triangle",.10,530);break;
        case "fileBreak":
          this.burst(.11,950,.25);this.tone(280,.12,"triangle",.18,82);
          this.burst(.17,3600,.13);break;
        case "deskBreak":
          this.burst(.13,4100,.31);this.tone(2300,.13,"triangle",.15,470);
          this.tone(670,.16,"square",.09,110,.04);break;
        case "glassBreak":
          this.burst(.07,4600,.27);this.tone(2350,.13,"triangle",.12,990);
          this.tone(3100,.065,"triangle",.08,1800,.045);break;
        case "panelLift":
          this.tone(95,.39,"sawtooth",.11,260);this.burst(.09,550,.17);break;
        case "metalHit":
          this.burst(.045,2000,.16);this.tone(390,.08,"triangle",.11,170);break;
        case "emptyToken":
          this.tone(210,.055,"square",.10,125);break;
        case "popeLand":
          this.burst(.14,850,.34);
          this.tone(135,.25,"triangle",.30,43);
          this.tone(530,.20,"sine",.12,260,.035);
          break;
        case "wallBreak":
          this.burst(.075,2600,.32);
          this.tone(920,.07,"triangle",.18,310);
          this.tone(1420,.09,"triangle",.09,550,.048);
          break;
        case "horn":
          this.tone(212,.41,"sawtooth",.10,154);
          this.tone(425,.31,"triangle",.11,305,.018);
          this.burst(.09,1150,.08);
          break;
        case "ban": this.tone(260, .17, "triangle", .13, 104); break;
        case "kyc": this.tone(490, .21, "square", .16, 744); break;
        case "cameraSwitch": this.tone(730,.045,"triangle",.15,1040); break;
        case "shutter":
          this.burst(.027, 3300, .32);
          this.tone(1640,.023,"square",.12,450);
          this.tone(780,.045,"triangle",.31,115,.048);
          break;
        case "reject":
          this.tone(154,.14,"sawtooth",.22,95,.085);
          this.tone(122,.16,"square",.13,76,.235);
          break;
        case "lock": this.tone(950, .055, "sine", .18); break;
        case "bad": this.tone(133, .17, "square", .15, 100); break;
        case "ok": case "reward":
          [392, 523, 659, 784].forEach((note, i) => this.tone(note, .15, "square", .11, note, i * .0625));
          break;
        case "ultimate":
          [262, 330, 392, 523, 784].forEach((note, i) => this.tone(note, .29, "sawtooth", .11, note, i * .072));
          break;
        case "win":
          [392, 523, 659, 784, 1047].forEach((note, i) => this.tone(note, .37, "square", .13, note, i * .12));
          break;
        case "paperSlap":
          this.burst(.095, 1860, .32);
          this.tone(94, .10, "triangle", .21, 43);
          break;
        case "inkStamp":
          this.burst(.045, 940, .22);
          this.tone(133, .085, "triangle", .20, 56);
          break;
        case "stamp":
          this.burst(.25, 220, .56);
          this.tone(123, .31, "sawtooth", .24, 30);
          break;
      }
      this.playingIntroCue = false;
    }

    tick(time,pressure=false) {
      // Lock the sequencer to the match clock and schedule the next attack a beat fraction ahead.
      const grid=.225;
      if(time+.055<this.nextBeat)return;
      this.step=Math.max(this.step,Math.floor(time/grid));
      const i=this.step++,bar=Math.floor(i/8)%8,pos=i%8;
      const root=[98,116.54,87.31,130.81,98,146.83,116.54,87.31][bar];
      const seq=[
        [12,null,19,17,null,15,12,null],[12,15,null,19,22,null,19,null],
        [19,null,15,14,12,null,10,12],[12,null,19,null,24,22,19,null],
        [12,24,22,null,19,null,15,17],[12,null,17,19,null,17,15,null],
        [19,15,12,null,19,20,22,19],[24,null,22,19,17,15,14,null]
      ];
      const delay=Math.max(0,i*grid-time),dim=(this.voices.size?.65:1)*(this.skillCue?.35:1);
      const note=(f,duration,type,level,to=f,offset=0)=>this.tone(f,duration,type,level*dim,to,delay+offset,this.musicBus);
      const f=root*(pos===3?1.5:pos===6?2:1);
      note(f,.2,"triangle",.105);
      const lead=seq[bar][pos];
      if(lead!=null)note(196*2**(lead/12),.125,"square",.032);
      if(!(pos%4))note(126,.17,"sine",.095,42);
      if(pos%4===2)note(321,.07,"triangle",.045,142);
      if(pressure || time>48)note(f*4,.05,"triangle",.046,f*6,.1125);
      this.nextBeat=this.step*grid;
    }

    reset() {
      this.stopIntro();
      for(const node of this.shortFX)node.stop();
      this.shortFX.clear();
      for(const p of this.fxPools.values())p.next=0;
      this.panicPlayed=false;
      this.nextBeat=0;this.step=0;
    }
  }

  Dario.ArcadeAudio = ArcadeAudio;
})();
