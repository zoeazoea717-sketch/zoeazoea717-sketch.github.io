(() => {
  "use strict";

  const health = {
    serverFar:270, serverMid:270, partitionFar:90, partitionMid:90, frontCounter:135,
    officeDesk:90, podiumCenter:90, fileCabinet:90, windowDamage:150
  };
  const periods = [Infinity, 12, 8.5, 6.5, 5];
  const rack = item => item.asset === "serverFar" || item.asset === "serverMid";
  const divider = item => item.asset === "partitionMid" || item.asset === "partitionFar";
  const collapse = .45, absence = 6, rise = .45;
  const clamp = Dario.clamp;

  const materials = {
    glass: ["needle","shard","diamond","sliver","glint"],
    desk: ["key","wire","case","shard","arc","chip","paper"],
    chips: ["cloth","strip","note","paper","dust"],
    metal: ["spark","arc","steel","rivet","smoke"],
    files: ["steel","strip","paper","note","rivet"],
    deskBurst: ["arc","key","shard","wire","case","charred"],
    fileBurst: ["rivet","spark","steel","strip","paper"],
    podium: ["steel","strip","rivet","dust","flake"],
    blast: ["spark","ember","arc","steel","rivet"]
  };
  const between = (min,max) => min+Math.random()*(max-min);
  const pick = values => values[Math.floor(Math.random()*values.length)];
  const drifting = new Set(["note","paper","dust","smoke"]);

  function makeFragments(kind, major, ceramic) {
    const blast=kind==="blast";
    const count=kind==="fileBurst"?Math.floor(between(5,8)):blast?Math.floor(between(26,35)):major?Math.floor(between(16,23)):Math.floor(between(8,13));
    const pool=materials[kind];
    // Include a sample of each material, then mix the rest of the burst independently.
    const shapes=pool.slice();
    if(ceramic)shapes.push("ceramic");
    if(blast){
      shapes.push("smoke","armor");
      if(Math.random()<.35)shapes.push("armor");
    }
    while(shapes.length<count)shapes.push(blast && Math.random()<.53?"spark":pick(pool));
    for(let i=shapes.length-1;i>0;i--){
      const j=Math.floor(between(0,i+1));
      [shapes[i],shapes[j]]=[shapes[j],shapes[i]];
    }
    const direction=between(-Math.PI,-.05);
    const spread=between(1.7,2.95), force=between(.83,1.22);
    return shapes.map(shape=>{
      const angle=direction+between(-spread,spread), speed=between(45,137)*force;
      const light=drifting.has(shape);
      const vx=Math.cos(angle)*speed*(light?.68:1);
      let vy=Math.sin(angle)*speed*.82-22, gravity=between(135,255);
      if(shape==="smoke"){vy=-between(22,53);gravity=between(9,20);}
      const delay=between(0,.016);
      const end=blast?between(.75,.95):between(.42,.62);
      const size=shape==="armor" && Math.random()<.45?4:
        Math.round((Math.random()<.35?between(1.5,2.1):between(2.1,3.2))*10)/10;
      return {shape,size,vx,vy,gravity,drag:between(.45,light?2.1:1.35),
        spin:between(4,15)*(Math.random()<.5?-1:1),phase:between(0,Math.PI*2),
        flutter:light?between(.35,1.7):0,tone:Math.floor(between(0,3)),delay,life:end-delay};
    });
  }

  const paperKinds=["report","envelope","yellowTab","blueTab","pinkTab"];
  function flyingDocuments() {
    const count=Math.floor(between(16,23));
    const pages=Array.from({length:count},(_,i)=>{
      const delay=between(0,.055);
      return {shape:i<paperKinds.length?paperKinds[i]:pick(paperKinds),size:between(3.1,5.6),
        vx:between(-72,72),vy:-between(48,101),drag:between(1.15,2.0),gravity:between(99,156),
        flutter:between(2.1,5.1),spin:between(3.6,8.3)*(Math.random()<.5?-1:1),
        phase:between(0,2*Math.PI),tone:Math.floor(between(0,3)),delay,life:between(1,1.4-delay)};
    });
    return pages;
  }

  function fragmentPosition(event, part, age) {
    // Analytic solution of v' = gravity - drag*v, independent of display frame rate.
    const travel=-Math.expm1(-part.drag*age)/part.drag;
    return {x:event.x+part.vx*travel+part.flutter*(Math.sin(part.phase+age*9)-Math.sin(part.phase)),
      y:event.y+part.vy*travel+part.gravity*(age-travel)/part.drag};
  }

  class Office {
    constructor(game) {
      this.game = game;
      this.byOwner = new Map();
      this.panes = Dario.windowPanes.map(([x,y,w,h],pane) =>
        ({asset:"windowDamage", pane, x:x+w/2, foot:y+h, height:h, width:w, plane:"room", z:.19}));
      for (const owner of [...Dario.SCENE_PROPS.filter(p=>p.kind==="prop"), ...this.panes]) {
        const maxHp=health[owner.asset];
        this.byOwner.set(owner,{owner,maxHp,hp:maxHp,frame:owner.asset==="windowDamage"?-1:0,
          phase:"standing",offset:0,brokenAt:0});
      }
      this.racks = [...this.byOwner.values()].filter(s=>rack(s.owner));
      this.events = [];
      this.bands = Dario.coverBands;
    }

    get live() { return this.racks.filter(s=>s.hp>0).length; }
    get period() { return periods[this.live]; }

    rebuildCover() {
      this.bands = Dario.coverBandsFor(owner=>{
        const s=this.byOwner.get(owner);
        if (s.phase==="hidden" || rack(owner) && !s.hp) return Infinity;
        return s.offset;
      });
    }

    available(owner) {
      const s=this.byOwner.get(owner);
      return s.hp>0 && s.phase==="standing";
    }

    bounds(s) {
      const p=s.owner, game=this.game;
      const width=p.width ?? p.height*Dario.art[p.asset].cell[0]/
        (Dario.art[p.asset].cell[1]*(Dario.art[p.asset].panelRatio ?? 1));
      const top=game.project(p.x-width/2,p.foot-p.height+s.offset,p.plane);
      return {x:top.x,y:top.y,w:width,h:Math.max(0,p.height-s.offset)};
    }

    at(point, enemyZ=null) {
      let best=null;
      for (const s of this.byOwner.values()) {
        const p=s.owner;
        if (!s.hp || (best && p.z<=best.owner.z)) continue;
        if (enemyZ!=null && (p.z<=enemyZ || !(rack(p)||divider(p)))) continue;
        const b=this.bounds(s);
        const u=(point.x-b.x)/b.w, v=(point.y-b.y)/(p.height || 1);
        if(u<0 || u>1 || point.y>b.y+b.h)continue;
        if(v<0){
          // The cup and binders have their own hit regions above the
          // 154px structural panel. They never extend the solid cover band.
          if(p.asset!=="partitionMid" || enemyZ!=null || v < -42/154)continue;
          const x=u*535,y=42+v*154;
          const boxes=s.frame===0 ? [[430,22,458,42],[463,17,519,42]] :
            [[378,22,413,42],[415,24,519,42]];
          if(!boxes.some(([l,t,r,b])=>x>=l && x<=r && y>=t && y<=b))continue;
        }
        if(p.asset==="officeDesk" || p.asset==="fileCabinet"){
          const [cw,ch]=Dario.art[p.asset].cell;
          const x=(p.mirror?1-u:u)*cw,y=v*ch;
          if(p.asset==="officeDesk"){
            // Monitor, neck, tabletop and the open space between the feet.
            if(x<6 || x>=154 || y<53 && (x<31 || x>=132) ||
               y>=53 && y<58 && (x<64 || x>92) ||
               y>=58 && y<70 && x<7+(70-y)*1.6 ||
               y>=137 && x>23 && x<85)continue;
          }else{
            const left=s.frame===0?7:12;
            if(y<29 || x<left || x>=left+105)continue;
          }
        }
        if(p.asset==="podiumCenter" && v<.26 && (u<.48 || u>.83 || v<.035))continue;
        best=s;
      }
      return best;
    }

    event(kind,s,point,major=false) {
      const p=s.owner, g=this.game;
      const pos=point ? g.unproject(point.x,point.y,p.plane) : {x:p.x,y:p.foot-p.height*.55};
      const center=kind==="blast" || kind==="fileBurst" || kind==="deskBurst"
        ? {x:p.x,y:p.foot-p.height*(kind==="fileBurst"?.6:.55)} : pos;
      const event={...center,contact:pos,plane:p.plane,owner:p,kind,at:g.time,major};
      if(materials[kind]){
        const ceramic=p.asset==="partitionMid" && pos.y<p.foot-p.height;
        event.fragments=makeFragments(kind,major,ceramic);
        if(kind==="fileBurst")event.pages=flyingDocuments();
        const particles=event.pages || event.fragments;
        event.duration=Math.max(...particles.map(part=>part.delay+part.life));
      }else{
        const repair=kind==="repair";
        event.duration=repair?1.1:.58;
        event.motes=Array.from({length:repair?18:20},()=>({
          angle:between(0,2*Math.PI),speed:between(8,26),offset:repair?0:between(-12,12)
        }));
      }
      this.events.push(event);
    }

    hit(s,damage,point) {
      if (!s || s.hp<=0 || damage<=0) return;
      const g=this.game, p=s.owner, key=p.asset;
      const previous=s.frame;
      s.hp=Math.max(0,s.hp-damage);
      const f=s.hp/s.maxHp;
      let effect="metal", sound="metalHit";
      if (rack(p)) {
        s.frame=!s.hp?3:f<=1/3?2:f<=2/3?1:0;
        if (!s.hp) {
          effect="blast";sound="rackBlast";g.shake=Math.max(g.shake,.42);
          const t=g.tokens;
          if(t.kind==="quota") {
            t.weekly=this.live ? Math.max(0,t.weekly-t.weeklyMax/4) : 0;
            t.fiveHour=Math.min(t.fiveHour,t.weekly);
            if(!this.live) {t.progress=0;g.label(240,58,"算力集群全毁 · 周额度归零！","#ff7977",1.4,9,"quota");}
          }
          this.rebuildCover();
        }
      } else if(divider(p)) {
        s.frame=f>.5?0:s.hp?1:2;
        effect="chips";
        if(!s.hp) {s.phase="breaking";s.brokenAt=g.time;sound="wallBreak";this.rebuildCover();}
      } else if(key==="windowDamage") {
        s.frame=f>2/3?0:f>1/3?1:2;
        effect="glass";sound="glassBreak";
      } else if(key==="officeDesk" || key==="fileCabinet") {
        const isDesk=key==="officeDesk";
        s.frame=f>.5?0:s.hp?1:2;
        effect=isDesk?"desk":"files";
        sound=isDesk?"deskHit":"metalHit";
        if(!s.hp){
          s.phase="breaking";s.brokenAt=g.time;
          effect=isDesk?"deskBurst":"fileBurst";sound=isDesk?"deskBreak":"fileBreak";
          g.shake=Math.max(g.shake,isDesk?.14:.11);
        }
      } else if(key==="podiumCenter"){
        effect="podium";s.frame=f>.5?0:s.hp?1:2;
      } else {
        effect="chips";s.frame=Number(f<=.4);
      }
      this.event(effect,s,point,!s.hp || key==="windowDamage" && previous<2 && s.frame===2);
      g.audio.play(sound);
      if(!s.hp && (rack(p)||divider(p))){
        for(const e of g.enemies.filter(e=>e.perch?.owner===p && !e.dead && !e.gone)){
          g.damageEnemy(e,45,false);
          if(!e.dead) e.gone=true;
        }
      }
    }

    repair() {
      const dead=this.racks.filter(s=>!s.hp);
      const pool=dead.length?dead:this.racks.filter(s=>s.hp<s.maxHp);
      if(!pool.length)return null;
      const s=pool[Math.floor(Math.random()*pool.length)];
      s.frame=0;s.hp=s.maxHp;
      this.rebuildCover();
      this.event("repair",s);
      return {s,revived:dead.length>0};
    }

    update(dt) {
      const g=this.game;
      this.events=this.events.filter(e=>g.time-e.at<e.duration);
      let moved=false;
      for(const s of this.byOwner.values()){
        if(s.phase==="standing")continue;
        const age=g.time-s.brokenAt;
        if(age<collapse)continue;
        if(age<collapse+absence){
          if(s.phase!=="hidden"){s.phase="hidden";moved=true;}
          continue;
        }
        if(s.phase!=="rising"){
          s.phase="rising";s.hp=s.maxHp;s.frame=0;
          this.event("lift",s,g.project(s.owner.x,s.owner.foot,s.owner.plane));
          g.audio.play("panelLift");
        }
        const t=clamp((age-collapse-absence)/rise,0,1);
        s.offset=s.owner.height*(1-Dario.easeOutBack(t));
        if(t>=1){s.phase="standing";s.offset=0;}
        moved=true;
      }
      if(moved)this.rebuildCover();
      const t=g.tokens, period=this.period;
      if(t.kind==="quota" && Number.isFinite(period)){
        t.progress+=dt/period;
        if(t.progress>=1-1e-10){t.progress=Math.max(0,t.progress-Math.floor(t.progress+1e-10));t.fiveHour=Math.min(t.fiveHourMax,t.weekly);}
      }
    }
  }
  Dario.fragmentPosition=fragmentPosition;
  Dario.Office=Office;
})();
