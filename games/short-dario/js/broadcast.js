(() => {
  "use strict";
  const {opening, art, clamp} = Dario;
  const W=480, H=270, src=art.openingBroadcast, [cw,ch]=src.cell;
  const nativeToLogical=W/cw;
  const headlines='$DARIO IPO AT $83.00 · "100% SAFE & ALIGNED"';
  function block(c,x,y,w,h,color) {
    c.fillStyle=color; c.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function star(c,x,y,r) {
    block(c,x-r,y,2*r+1,1,"#8bc7ed");block(c,x,y-r,1,2*r+1,"#a6dafa");
    block(c,x-1,y-1,3,3,"#fffbe7");
    for(const sign of [-1,1]) for(const other of [-1,1]) block(c,x+sign*2,y+other*2,1,1,"#cfeaf6");
  }
  function flashes(c,t,seed) {
    const phase=Math.floor(t*13), fade=1-(t*13%1);
    const sweep=seed*181+phase*73;
    for(let i=0;i<3;i++) {
      const x=(i%2?354:32)+(sweep+i*29)%83;
      const y=60+(sweep*3+i*31)%100;
      if(fade>.30)star(c,x,y,Math.round(2+fade*(i+2)));
    }
  }
  function drawActor(c,atlas,frame,t) {
    const sx=frame*cw;
    if(frame===2) {
      // Keep the steel desk on its fixed registration while the shoulders shake.
      const split=279, dy=Math.round(Math.sin((t-opening.laugh)*38));
      c.drawImage(atlas,sx,0,cw,split,0,dy*nativeToLogical,W,split*nativeToLogical);
      c.drawImage(atlas,sx,split,cw,ch-split,0,split*nativeToLogical,W,(ch-split)*nativeToLogical);
    } else c.drawImage(atlas,sx,0,cw,ch,0,0,W,H);
  }
  function lensSweep(c,t) {
    const u=(t-.16)/.32;
    if(u<0 || u>1)return;
    for(const [x,y] of src.raiseLenses) {
      for(let j=-3;j<=3;j++) {
        const dx=Math.round(u*12-6+j*.4);
        if(dx*dx/40+j*j/18<=1)block(c,x*nativeToLogical+dx,y*nativeToLogical+j,1,1,"#f3ffff");
      }
    }
  }
  function soundWaves(c,t) {
    const [cx,cy]=src.bellContact.map(v=>v*nativeToLogical);
    for(let i=0;i<3;i++) {
      const u=(t-opening.strike-i*.085)/.31;
      if(u<0 || u>1)continue;
      const radius=5+u*52;c.save();c.globalAlpha=1-u;
      for(let j=0;j<112;j++) {
        const a=j*Math.PI/56;
        block(c,cx+radius*Math.cos(a),cy+radius*.77*Math.sin(a),2,1,i%2?"#fff5a1":"#ffc954");
      }
      c.restore();
    }
  }
  function celebration(c,t,seed) {
    const age=t-opening.laugh, colors=["#e84c54","#5aace8","#ffc750"];
    for(let i=0;i<40;i++) {
      const flip=Math.cos(age*(8+i%6)+i);
      const x=20+(i*73+seed*91)%438+Math.sin(i+age*5)*9;
      const y=(i*37)%116-20+age*(38+(i*19)%50)+age*age*54;
      const w=Math.max(1,Math.round(Math.abs(flip)*(i%4?4:10)));
      if(i%4) {
        block(c,x,y,w,2,colors[i%3]);block(c,x+(flip<0?0:w-1),y+2,1,2,colors[i%3]);
      } else {
        block(c,x,y,w+2,5,"#325e4b");block(c,x+1,y+1,w,3,"#99cc77");
        if(w>=4)block(c,x+w/2,y+1,2,2,"#53795a");
      }
    }
  }
  function lockPosition(game) {
    const [x,y]=src.mirrorBridge.map(v=>v*W/cw);
    const start=game.ipoAim??{x:363,y:219}, u=clamp((game.intro-opening.panic)/(opening.lock-opening.panic),0,1);
    const k=(1-u)**3;
    return {x:x+(start.x-x)*k,y:y+(start.y-y)*k,r:Math.round(13+52*k)};
  }
  function reversal(arena,t) {
    const {ctx:c,titlePainter:printer}=arena, {x,y,r}=lockPosition(arena.game);
    const pulse=Math.floor((t-opening.panic)*10)%2;
    const border=pulse?"#ff7362":"#c5394a";
    for(const [xx,yy,w,h] of [[5,5,470,2],[5,263,470,2],[5,7,2,256],[473,7,2,256]])block(c,xx,yy,w,h,border);
    block(c,121,29,237,18,pulse?"#ac2839":"#852337");block(c,121,29,237,1,"#ffa78d");
    printer.type(c,"SHORT SIGNAL! · 做空开火！",240,31,14,"#fff0d5","center");
    for(const a of [-1,1])for(const b of [-1,1]) {
      block(c,x+a*r-(a>0?3:0),y+b*r,4,1,border);
      block(c,x+a*r,y+b*r-(b>0?3:0),1,4,border);
    }
    // A one-pixel keyline keeps the gameplay sight readable on warm skin and lens highlights.
    c.save();c.translate(Math.round(x*3)/3,Math.round(y*3)/3);c.scale(2,2);
    for(const side of [-1,1]) {
      const edge=side<0?-8:2;
      block(c,edge,-1,7,3,"#3a1825");block(c,-1,edge,3,7,"#3a1825");
    }
    block(c,-1,-1,3,3,"#4b1e2c");arena.reticle(0,0);c.restore();
  }
  function overlay(arena,t) {
    const {ctx:c,titlePainter:r}=arena;
    r.openingQuotes(c,(arena.game.ipoMarketStart??0)+t,t);
    block(c,7,7,151,22,"#102731");block(c,7,7,2,22,"#76bcbe");
    r.type(c,"NASDAQ MARKET LIVE",13,8,11,"#ebf6f2");
    r.type(c,"$DARIO IPO  /  OPENING AUCTION",13,19,8,"#efcb89");
    block(c,357,7,115,17,"#10232d");block(c,358,8,43,15,"#a83240");
    const red=Math.sin(t*7)>.3?"#fff3d3":"#f19489";
    block(c,362,13,3,4,red);block(c,361,14,5,2,red);
    r.type(c,"LIVE",369,9,11,"#fff1db");r.type(c,"09:30:0"+Math.floor(t),436,9,12,"#e2eff5","center");
    block(c,6,243,468,20,"#0b1d29");block(c,7,243,466,1,"#81acb4");
    c.save();c.beginPath();c.rect(87,245,383,16);c.clip();
    const advance=[...headlines].reduce((n,ch)=>n+(r.font.characters.get(ch)?.advance??6),0)+15;
    const lead=91-Math.floor(t*22)%advance;
    for(let x=lead;x<472;x+=advance)r.type(c,headlines,x,247,10,"#fff1ce");
    c.restore();block(c,8,245,74,15,"#ab3540");r.type(c,"BREAKING:",45,247,11,"#fff5e0","center");
    c.drawImage(Dario.images.broadcastBezel,0,0,W,H);
  }
  Dario.openingLockPosition=lockPosition;
  Dario.drawOpeningBroadcast = function(arena) {
    const {ctx:c,game:g,titlePainter:p}=arena, t=g.intro, frame=opening.frame(t),seed=g.ipoFlashSeed??.5;
    c.save();
    if(frame===1) {
      const force=Math.max(0,1-(t-opening.strike)/.14);
      c.translate(Math.round(Math.sin((t-opening.strike)*155+1)*3*force),Math.round(Math.cos((t-opening.strike)*127)*2*force));
    }
    c.save();
    const breath=frame===0?.012*Math.sin(Math.PI*t/opening.strike):0;
    c.translate(-W*breath/2,-H*breath/2);c.scale(1+breath,1+breath);p.opening(c,g);c.restore();
    drawActor(c,Dario.images.openingBroadcast,frame,t);
    if(frame===0 || frame===2)flashes(c,t,seed);
    if(frame===0)lensSweep(c,t);
    if(frame===1) {
      soundWaves(c,t);
      const flash=Math.max(0,1-(t-opening.strike)/.085)*.58;
      if(flash)block(c,0,0,W,H,"rgba(255,250,220,"+flash+")");
    }
    if(frame===2)celebration(c,t,seed);
    c.restore();overlay(arena,t);
    if(frame===3)reversal(arena,t);
    if(t>opening.shutter)block(c,0,0,W,H,"rgba(255,255,255,"+clamp((t-opening.shutter)/(opening.end-opening.shutter),0,1)+")");
  };
})();

