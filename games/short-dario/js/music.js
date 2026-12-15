(() => {
  "use strict";
  // Script payloads work when a folder is opened from disk as well as over HTTP.
  // The lobby loop has its own clock. It never advances the battle playlist.
  const choices=Dario.musicChoices=Object.freeze({
    cycle:"按局轮换  A / B / C", A:"A　开盘手滑", B:"B　华尔街滑步", C:"C　收盘追逐", R:"原版街机乐"
  });
  const payload=Dario.musicData=Object.create(null),loading=new Map();
  function fetchTrack(key){
    if(payload[key])return Promise.resolve(payload[key]);
    if(loading.has(key))return loading.get(key);
    const available=new Promise(resolve=>{
      const tag=document.createElement("script");
      tag.src="js/music/"+key+".js";
      tag.async=true;
      tag.fetchPriority="low";
      const complete=()=>{tag.remove();loading.delete(key);resolve(payload[key]||null);};
      tag.onload=tag.onerror=complete;
      document.head.append(tag);
    });
    loading.set(key,available);
    return available;
  }

  async function decodeTrack(ctx,key){
    const data=await fetchTrack(key);
    if(!data)throw Error("Missing track "+key);
    const bytes=Uint8Array.fromBase64 ? Uint8Array.fromBase64(data) : Uint8Array.from(atob(data),c=>c.charCodeAt(0));
    return ctx.decodeAudioData(bytes.buffer);
  }

  class MarketAudio extends Dario.ArcadeAudio {
    constructor(){
      super();
      this.choice="cycle";
      this.skillBuffers=new Map();
      this.skillMusic=null;
      this.skillCue=null;
      this.inLobby=false;
      this.menuCue=null;
      this.menuOffset=0;
      this.nextTrack=0;
      this.currentTrack=null;
      this.cachedTrack=null;
      this.buffer=null;
      this.bed=null;
      this.loadingKey=null;
      this.failedKey=null;
    }
    prepareOutput(){
      if(this.context)return;
      super.prepareOutput();
      this.context?.addEventListener("statechange",()=>this.syncLobby());
    }
    setLobby(active){
      if(this.inLobby===active)return;
      this.inLobby=active;
      if(active)this.syncLobby();
      else{
        this.stopLobby(.28);
        this.menuOffset=0;
        this.menuBuffer=null;
      }
    }
    stopLobby(fade){
      const cue=this.menuCue;
      if(!cue)return;
      this.menuCue=null;
      const now=this.context.currentTime;
      this.menuOffset=(now-cue.anchor)%payload.menuSeconds;
      cue.gain.gain.setTargetAtTime(0,now,fade/5);
      cue.source.stop(now+fade);
    }
    syncLobby(){
      if(!this.inLobby)return;
      if(!this.enabled || !this.mix.music || document.hidden){
        this.stopLobby(.04);
        return;
      }
      if(this.menuCue || this.menuLoading || this.menuUnavailable)return;
      this.prepareOutput();
      const ctx=this.context;
      if(!ctx)return;
      if(!this.menuBuffer){
        this.menuLoading=true;
        decodeTrack(ctx,"menu").then(buffer=>{
          const expected=payload.menuSeconds+2*payload.menuPad;
          if(!(Math.abs(buffer.duration-expected)<.1))throw Error("Invalid menu loop");
          // A slow download may finish after the player has already launched.
          if(!this.inLobby)return;
          // Crossfade a few milliseconds with the matching pre-roll at the
          // decoded sample rate. This also absorbs MP3 decoder padding differences.
          const start=Math.round(payload.menuPad*buffer.sampleRate);
          const end=start+Math.round(payload.menuSeconds*buffer.sampleRate);
          const width=Math.round(.025*buffer.sampleRate);
          for(let ch=0;ch<buffer.numberOfChannels;ch++){
            const samples=buffer.getChannelData(ch);
            for(let i=1;i<=width;i++){
              const w=.5+.5*Math.cos(i*Math.PI/width);
              samples[end-i]+=w*(samples[start-i]-samples[end-i]);
            }
          }
          this.menuBuffer=buffer;
        }).catch(()=>{this.menuUnavailable=true;}).finally(()=>{
          this.menuLoading=false;
          this.syncLobby();
        });
        return;
      }
      // Browsers that gate playback will notify us when a gesture resumes the context.
      if(ctx.state!=="running")return;
      const source=ctx.createBufferSource(),gain=ctx.createGain(),now=ctx.currentTime;
      source.buffer=this.menuBuffer;
      source.loop=true;
      // The MP3 contains a copy of each opposite edge outside the musical loop.
      source.loopStart=payload.menuPad;
      source.loopEnd=source.loopStart+payload.menuSeconds;
      source.connect(gain).connect(this.musicBus);
      gain.gain.value=0;
      gain.gain.setTargetAtTime(.71,now,.055);
      const cue=this.menuCue={source,gain,anchor:now-this.menuOffset};
      source.onended=()=>{
        source.disconnect();gain.disconnect();
        if(this.menuCue===cue)this.menuCue=null;
      };
      source.start(now,source.loopStart+this.menuOffset);
    }
    get upcoming(){return this.choice==="cycle"?"ABC"[this.nextTrack]:this.choice;}
    choose(option){
      if(!Object.hasOwn(choices,option))return;
      this.choice=option;
    }
    preload(){
      if(!this.enabled || !this.mix.music)return;
      const key=this.currentTrack || this.upcoming;
      if(key==="R" || key===this.cachedTrack || key===this.failedKey)return;
      if(!this.context){fetchTrack(key);return;}
      if(key===this.loadingKey)return this.trackReady;
      this.loadingKey=key;
      const load=async()=>{
        try{
          const buffer=await decodeTrack(this.context,key);
          if(Math.abs(buffer.duration-60)>.12)throw Error("Unexpected track length");
          if(this.loadingKey===key && (this.currentTrack || this.upcoming)===key){
            this.cachedTrack=key;
            this.buffer=buffer;
          }
          return buffer;
        }catch{
          if(this.loadingKey===key)this.failedKey=key;
          return null;
        }finally{
          if(this.loadingKey===key)this.loadingKey=null;
        }
      };
      this.trackReady=load();
      return this.trackReady;
    }
    unlock(){
      super.unlock();
      if(this.context && !this.skillReady){
        const clips={...Dario.skillMusic,gpt:{seconds:payload.guardSeconds,data:payload.guard}};
        this.skillReady=Promise.all(Object.entries(clips).map(async ([id,{seconds,data}])=>{
          if(!data)return;
          try{
            const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
            const buffer=await this.context.decodeAudioData(bytes.buffer);
            // Safari may include a few MP3 padding frames.
            if(Math.abs(buffer.duration-seconds)<.12){
              this.skillBuffers.set(id,{buffer,duration:Math.min(seconds,buffer.duration)});
            }
          }catch{ /* A missing clip leaves the usual battle music intact. */ }
        }));
      }
      this.preload();
    }
    beginRound(){
      this.currentTrack=this.upcoming;
      if(this.choice==="cycle")this.nextTrack=(this.nextTrack+1)%3;
      this.preload();
    }
    fadeMusic(sec=.046){
      const h=this.bed;
      if(!h)return;
      this.bed=null;
      const now=this.context.currentTime;
      h.gain.gain.cancelScheduledValues(now);
      h.gain.gain.setTargetAtTime(0,now,sec/4);
      h.source.stop(now+sec+.015);
    }
    beginSkillMusic(id,start){
      this.stopSkillMusic();
      this.skillMusic={id,start};
      this.syncSkillMusic(start);
    }
    stopSkillMusic(){
      this.skillMusic=null;
      this.fadeSkill();
    }
    fadeSkill(){
      const cue=this.skillCue;
      if(!cue)return;
      this.skillCue=null;
      const now=this.context.currentTime;
      cue.gain.gain.setTargetAtTime(0,now,.012);
      cue.source.stop(now+.05);
    }
    syncSkillMusic(time){
      const active=this.skillMusic;
      if(!active)return;
      const {id,start}=active,age=time-start,clip=this.skillBuffers.get(id);
      if(!clip)return;
      // Only successful activations set this clock. Finish each phrase once,
      // independently of the final animation frame, without changing gameplay.
      if(age<0 || time>=start+clip.duration){
        this.stopSkillMusic();return;
      }
      if(!this.enabled || !this.mix.music){this.fadeSkill();return;}
      const ctx=this.context;
      if(ctx.state!=="running")return;
      const now=ctx.currentTime;
      if(this.skillCue && Math.abs(now-this.skillCue.anchor-age)>.16)this.fadeSkill();
      if(this.skillCue)return;
      const source=ctx.createBufferSource(),gain=ctx.createGain();
      const cue=this.skillCue={id,source,gain,anchor:now-age};
      source.buffer=clip.buffer;
      source.connect(gain).connect(this.musicBus);
      gain.gain.value=0;
      // All excerpts are loudness-matched to the original GPT take.
      gain.gain.setTargetAtTime(.54,now,.009);
      source.onended=()=>{
        if(this.skillCue===cue){this.skillCue=null;this.skillMusic=null;}
        source.disconnect();gain.disconnect();
      };
      // Late decode and unmute rejoin the current phrase instead of repeating it.
      source.start(now,age,clip.duration-age);
    }
    tick(time,pressure=false){
      this.syncSkillMusic(time);
      const ctx=this.context,key=this.currentTrack;
      if(!ctx || ctx.state!=="running" || !this.enabled || !this.mix.music)return;
      if(!key || key==="R" || this.failedKey===key)return super.tick(time,pressure);
      if(this.cachedTrack!==key){this.preload();return;}
      const now=ctx.currentTime;
      if(this.bed && Math.abs(now-this.bed.anchor-time)>.18)this.fadeMusic();
      if(!this.bed){
        const source=ctx.createBufferSource(),gain=ctx.createGain();
        source.buffer=this.buffer;
        source.loop=true;
        source.loopEnd=Math.min(60,this.buffer.duration);
        source.connect(gain).connect(this.musicBus);
        gain.gain.value=0;
        const h=this.bed={source,gain,anchor:now-time,duck:null,key};
        source.onended=()=>{
          source.disconnect();gain.disconnect();
          if(this.bed===h)this.bed=null;
        };
        source.start(now,time%source.loopEnd);
      }
      const h=this.bed,duck=this.skillCue?"skill":this.voices.size>0 && this.mix.voice>0;
      if(h.duck!==duck){
        const entering=h.duck===null;
        h.duck=duck;
        h.gain.gain.setTargetAtTime(duck==="skill"?.29:duck?.55:1.01,now,entering?.011:duck?.024:.105);
      }
    }
    setEnabled(on){
      if(!on){this.fadeSkill();this.fadeMusic(.025);}
      super.setEnabled(on);
      this.syncLobby();
    }
    setMix(key,value){
      super.setMix(key,value);
      if(key==="music")this.syncLobby();
    }
    reset(){
      // Direct skips bypass the camera transition.
      this.stopLobby(.036);
      this.setLobby(false);
      this.stopSkillMusic();
      this.fadeMusic(.028);
      this.currentTrack=null;
      this.failedKey=null;
      super.reset();
    }
  }
  Dario.ArcadeAudio=MarketAudio;
})();
