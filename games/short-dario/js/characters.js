(() => {
  "use strict";

  const characters = new Map();
  const standardMoveSpeed = 120;
  // Local game units. A fan, a piercing hit and a miss each cost one trigger.
  const quota=shotCost=>Object.freeze({kind:"quota",weeklyMax:100,fiveHourMax:25,shotCost});
  const guests=[
    {key:"tibo",name:"TIBO",text:"一键重置！",detail:"双额度满 · 不耐用"},
    {key:"altman",name:"山姆 奥特曼",text:"摇来投资！",detail:"敲指扩容"},
    {key:"kzg",name:"神秘KZG",text:"克劳德，你丫的！",detail:"随机一锤 · 首领也能击倒"},
    {key:"liang",name:"梁文锋",text:"开启价格战！",detail:"价格战 · 消耗 −60%"}
  ];
  const sharedBehavior = {
    guests,
    update() {},
    allowImpact() { return true; }
  };

  Dario.characters = {
    register(definition) { characters.set(definition.id, Object.freeze(Object.assign({}, sharedBehavior, definition))); },
    get(id) { return characters.get(id); },
    get all() { return Array.from(characters.values()); }
  };

  Dario.characters.register({
    id: "claude",
    name: "CLAUDE",
    displayName: "Claude 娘",
    maxHp: 2, accent:"#ffa761",
    tips:[["穿刺钢笔","穿透打击 · 暴击高伤"],["双额度","周 100 / 5H 25"]],
    moveSpeed: standardMoveSpeed * 1.3,
    fireInterval: 0.43,
    shotDamage: 30, sceneryDamage: 45,
    quota:quota(2),
    piercing: true,
    shortMultiplier: 1.2,
    kycSpeed: 1.3,
    kycReviewChance: 0.45,
    body: "claudeBody",
    portrait: "claudePortrait",
    kycProfile: "claude",
    rig: { size: 140, idleFps: 3.6, runFps: 11, lean: .10, turnBias:[1.05,1.05,1.05,1.05,2.4,2.4,2.4,2.4,2.4,2.4,2.4,2.4,1.1,1.05,1.15,1], shoulders: [[274,234],[274,234],[274,235],[274,234],[285,243],[282,252],[282,238],[285,238],[284,244],[282,252],[285,238],[283,238],[284,234],[278,234],[287,239],[279,234]] },
    weapon: "claudePen",
    // Cell-local grip, nib and a second painted point along the pen barrel.
    weaponViews: [
      {pivot:[47,117], muzzle:[174.5,81.5], baseAngle:0, bore:[142.5,81.5], mount:[0,0]},
      {pivot:[61,120], muzzle:[166.5,27.5], baseAngle:-29, bore:[132.5,46.5], mount:[-1,0]},
      {pivot:[84,125], muzzle:[140.5,1.5], baseAngle:-62, bore:[120.5,38.5], mount:[0,0]},
      {pivot:[91,125], muzzle:[119,3.5], baseAngle:-90, bore:[119,34.5], mount:[0,0]}
    ],
    weaponSize: { width: 60, height: 50 },
    beam: { core: "#fff6ce", main: "#ffa444", edge: "#b64a16" },
    fire(game, rig) { game.fireBeam(rig); },
    ultimateName: "cod 横扫",
    ultimate(game) {
      game.beginSweep({ lanes: ["far", "mid", "near"], damageToBoss: 80, sprite: "octo" });
    }
  });

  const views=(rows)=>rows.map(([px,py,mx,my,bx,by])=>({
    pivot:[px,py],muzzle:[mx,my],bore:[bx,by],baseAngle:Math.atan2(my-by,mx-bx)*180/Math.PI,mount:[0,0]
  }));
  function register(id,name,params){
    const {shoulders,turnBias,...spec}=params;
    Dario.characters.register({
      id,name:name.toUpperCase(),displayName:name+" 娘",maxHp:3,moveSpeed:standardMoveSpeed,
      shortMultiplier:1,kycSpeed:1,kycReviewChance:0,kycProfile:id,body:id+"Body",
      weapon:id+"Pen",portrait:id+"Portrait",weaponSize:{width:60,height:50},
      rig:{size:140,idleFps:3.6,runFps:11,lean:.09,shoulders,turnBias},
      init(g){g.skillUntil=0;},
      fire(g,rig){g.fireBeam(rig);},...spec
    });
  }

  register("gpt","GPT",{
    accent:"#91dcff",icon:0,quota:quota(.6),fireInterval:.155,shotDamage:13,sceneryDamage:16,shieldMultiplier:.6,
    beam:{core:"#efffff",main:"#5edfff",edge:"#1762b8"},
    tips:[["蓝色 Token","周 / 5H · 连射 +35%"],["污染","停火降温 · 满条停射 2.5s"]],
    // Extra grip inset in game pixels at steep elevation, per knight pose.
    plateInset:[0,2.6,0,2.6,0,0,0,0,0,0,0,0,4.5,2,1,0],
    plateBias:[.43,.43,.43,.43,1.35,1.25,1.2,1.3,1.25,1.4,1.2,1.25,.4,.6,.6,.5],
    turnBias:[0.55,0.55,0.55,0.55,1.35,1.25,1.2,1.3,1.25,1.4,1.2,1.25,0.5,0.5,0.6,0.5],
    shoulders:[[289,233],[288,233],[291,234],[289,233],[305,239],[299,248],[299,237],[296,237],[307,239],[306,248],[299,237],[298,237],[304,232],[292,235],[308,236],[295,234]],
    weaponViews:views([[46,115,174.5,85,144.5,85],[58,112,174.5,17.5,142.5,34.5],[81,119,140.5,3.5,118.5,40.5],[93,120,109,3.5,109,36.5]]),
    init(g){g.skillUntil=0;g.pollution=0;g.jamUntil=0;g.burst=0;g.quiet=0;g.nextBabble=0;},
    update(g,dt){
      if(g.time<g.skillUntil){g.pollution=0;return;}
      if(g.jamUntil){
        if(g.time+1e-9>=g.jamUntil){g.jamUntil=g.pollution=0;}
        else if(g.time>=g.nextBabble){
          g.nextBabble=g.time+.72;g.audio.play("babble");
        }
        return;
      }
      if(g.down && !g.kyc && g.hasTokens()){
        g.quiet=0;g.burst=Math.min(2,g.burst+dt);
        g.pollution=Math.min(100,g.pollution+28*dt);
        if(g.pollution>=100-1e-7){
          g.jamUntil=g.time+2.5;g.burst=0;g.nextBabble=g.time+.72;g.audio.play("babble");
        }
      }else{
        g.quiet+=dt;
        if(g.quiet>=.3){
          g.burst=0;
          g.pollution=Math.max(0,g.pollution-35*Math.min(dt,g.quiet-.3));
        }
      }
    },
    rate(g){return g.time<g.skillUntil?1.35:1+.35*g.burst/2;},
    allowImpact(g){
      if(g.time>=g.skillUntil)return true;
      // Each actual block gets a separate animation, even on the same tick.
      g.shieldBreaks.push({at:g.time,x:g.playerDrawX(),slot:g.shieldIndex++%3});
      g.refusalUntil=g.time+1.05;
      g.audio.play("shieldBreak");return false;
    },
    ultimateName:"防御性对话姿态",
    ultimate(g){
      g.shieldIndex=0;
      g.skillUntil=g.time+5;g.jamUntil=g.pollution=g.burst=g.quiet=0;
      g.rateCooling=false;g.rateUntil=g.time;g.player.cooldown=0;
      g.audio.play("defense");
    }
  });

  register("deepseek","DeepSeek",{
    quota:Object.freeze({kind:"api",balanceMax:100,shotCost:1.5}),
    accent:"#80ccff",icon:1,moveSpeed:144,fireInterval:.51,shotDamage:10,sceneryDamage:14,
    beam:{core:"#fffef0",main:"#bde4ff",edge:"#254181"},
    tips:[["饭团喷子","五粒一发 · API 计费"],["昼夜钟","白天 −25% · 夜间 +45%"]],
    turnBias:[0.73,0.70,0.76,0.73,1.03,1.24,1.51,1,1.06,1.33,1.18,0.97,0.67,0.79,0.88,0.82],
    shoulders:[[272,231],[271,231],[271,232],[271,231],[276,238],[269,248],[264,233],[270,233],[269,238],[264,248],[275,233],[270,233],[272,233],[273,232],[272,236],[274,232]],
    weaponViews:views([[48,110,158.5,76.5,129.5,76.5],[58,111,157.5,44.5,130.5,63.5],[74,116,144.5,29.5,123.5,64.5],[94,116,116.5,3.5,116.5,35.5]]),
    init(g){g.skillUntil=0;g.night=false;g.lightClock=0;},
    update(g){
      const night=g.night;
      g.lightClock=g.time;
      const phase=(g.lightClock+1e-9)%15;
      g.night=phase>=3.75 && phase<11.25;
      if(night!==g.night)g.audio.play(g.night?"night":"day");
    },
    rate(g){return g.freeBurst?this.fireInterval/.14:g.night?1.45:.75;},
    fire(g,rig){g.fireBeam(rig,[-.24,-.12,0,.12,.24]);},
    ultimateName:"梁文“峰、谷”模式",
    ultimate(g){
      g.skillUntil=g.time+4;
      g.player.cooldown=0;
      g.labels=g.labels.filter(l=>l.group!=="quota");
      g.quotaNoticeUntil=0;
      g.audio.play("openSource");
      g.fire();
    }
  });

  const models=["H","He","Li","Be","B","C","N","O","F","Ne"];
  register("gemini","Gemini",{
    accent:"#ceafff",icon:2,quota:quota(1.2),fireInterval:.27,shotDamage:14,sceneryDamage:21,
    beam:{core:"#fff7d4",main:"#e690ff",edge:"#6041af"},
    tips:[["脉冲星芒","周 / 5H · 双猫协射"],["元素双猫","各挡一次 · 八秒刷新"]],
    turnBias:[0.85,0.85,0.85,0.85,1.9,1.9,2,2,1.9,2,2,2,0.73,0.92,0.94,0.95],
    shoulders:[[278,232],[278,232],[278,233],[278,232],[296,242],[291,253],[290,238],[295,237],[294,242],[283,253],[284,238],[291,237],[280,232],[291,231],[285,240],[293,232]],
    weaponViews:views([[47,117,174.5,89.5,143.5,89.5],[58,115,174.5,23.5,139.5,42.5],[77,116,140.5,3.5,119.5,36.5],[96,117,106.5,3.5,106.5,34.5]]),
    init(g){
      g.skillUntil=0;
      g.twins=[0,1].map(i=>({i,model:i,hp:1,respawnAt:0,fireAt:1.2,castAt:-1,x:0,y:0}));
      this.update(g);
    },
    update(g){
      const giant=g.time<g.skillUntil;
      for(const m of g.twins){
        const phase=g.time*2.35+Math.PI*m.i;
        // Separate flight lanes keep both cats and the heroine's profile readable.
        const orbit=(giant?84:70)+3*Math.cos(phase);
        m.x=g.playerDrawX()+(m.i?orbit:-orbit);
        // Float beside the waist, below the lane of enemy faces.
        m.y=184+4*Math.sin(phase);
        if(!m.hp && g.time+1e-9>=m.respawnAt){
          m.hp=giant?2:1;m.model+=2;m.fireAt=g.time+(giant?.6:1.2);g.audio.play("release");
        }
        m.name=models[(m.model+Math.floor(g.time/4)*2)%models.length];
        if(!giant && m.hp>1)m.hp=1;
        if(m.hp && g.time+1e-9>=m.fireAt && !g.kyc && g.mode==="arena"){
          if(g.assistShot(m,giant?14:7)){
            m.castAt=g.time;m.fireAt=g.time+(giant?.6:1.2);
          }
        }
      }
    },
    allowImpact(g,p){
      if(!["stamp","sweep","heat","ban"].includes(p.type)||g.time<g.hurtUntil)return true;
      const m=g.twins.filter(t=>t.hp).sort((a,b)=>Math.abs(a.x-p.toX)-Math.abs(b.x-p.toX))[0];
      if(!m)return true;
      if(!--m.hp)m.respawnAt=g.time+8;
      g.label(m.x,m.y-14,m.name+" BLOCK","#ffe698",.7);
      g.audio.play("parry");return false;
    },
    ultimateName:"子代理猫猫群",
    ultimate(g){
      g.skillUntil=g.time+6;
      for(const m of g.twins){
        if(!m.hp)m.model+=2;
        m.hp=2;m.respawnAt=0;m.fireAt=g.time+.01;
      }
      g.audio.play("overclock");
    }
  });
})();
