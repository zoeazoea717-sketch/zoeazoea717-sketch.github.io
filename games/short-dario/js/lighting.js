(() => {
  "use strict";
  const {W,H,art,images,clamp}=Dario;
  const modes=Object.freeze({day:0,dusk:.25,night:.5,dawn:.75});
  const period=15;
  // Window and lamp strengths are independent; the receiver uses the stronger
  // value where daylight and contact shadows meet.
  const stops=[
    {shearX:.53,scaleY:.31,castAlpha:.33,contactAlpha:.24,lampDepth:.045,lampSpread:.024,lampWidth:.96,castColor:0x16283f,skyColor:0xaacfeb,skyAlpha:0,ambientAlpha:0},
    {shearX:.92,scaleY:.45,castAlpha:.43,contactAlpha:.22,lampDepth:.060,lampSpread:.035,lampWidth:.98,castColor:0x38273f,skyColor:0xce895c,skyAlpha:.26,ambientAlpha:.14},
    {shearX:-.19,scaleY:.11,castAlpha:.13,contactAlpha:.49,lampDepth:.136,lampSpread:.23,lampWidth:1.04,castColor:0x111b38,skyColor:0x182c59,skyAlpha:.52,ambientAlpha:.31},
    {shearX:-.79,scaleY:.38,castAlpha:.34,contactAlpha:.28,lampDepth:.078,lampSpread:.095,lampWidth:1,castColor:0x343153,skyColor:0xa7b1dc,skyAlpha:.23,ambientAlpha:.15}
  ];
  const wrap=v=>((v%1)+1)%1;
  const mix=(a,b,t)=>a+(b-a)*t;
  function color(a,b,t){
    return "#"+[16,8,0].map(n=>Math.round(mix(a>>n&255,b>>n&255,t)).toString(16).padStart(2,"0")).join("");
  }
  function phaseAt(mode="day",seconds=0) {
    if(typeof mode==="number")return wrap(mode);
    return mode==="cycle"?wrap(seconds/period):modes[mode]??modes.day;
  }
  function getLightState(phase=0,seconds=0){
    phase=phaseAt(phase,seconds);
    const position=phase*4, i=Math.floor(position), a=stops[i],b=stops[(i+1)%4];
    const u=position-i,t=u*u*(3-2*u),state={phase};
    for(const key of Object.keys(a)){
      state[key]=key==="castColor" || key==="skyColor"?color(a[key],b[key],t):mix(a[key],b[key],t);
    }
    return state;
  }
  function surface(w,h) {
    const cv=document.createElement("canvas");cv.width=Math.ceil(w);cv.height=Math.ceil(h);
    const c=cv.getContext("2d");c.imageSmoothingEnabled=false;return c;
  }
  function white(c){
    c.globalCompositeOperation="copy";c.fillStyle="#fff";c.fillRect(0,0,c.canvas.width,c.canvas.height);
    c.globalCompositeOperation="darken";
  }
  const physical=n=>Math.round(n*3)/3;
  const props=Dario.SCENE_PROPS.filter(p=>p.kind==="prop");
  const planes=["rearCover","midCover","front"];
  const byPlane=planes.map(key=>props.filter(p=>p.plane===key));
  const footOf=rig=>rig.top+rig.size*403/420;
  function boxOfProp(p) {
    const meta=art[p.asset],h=p.height/(meta.panelRatio??1);
    const w=physical(h*meta.cell[0]/meta.cell[1]);
    return {x:physical(p.x-w/2),y:physical(p.foot-h),w,h};
  }
  function lightFor(game) {return getLightState(phaseAt(game.lightMode,game.lightClock??game.time));}

  // White is neutral. Opaque grey stamps are combined with min(), so overlapping
  // casters never compound opacity (including a silhouette cast by both lamps).
  class ShadowLayer {
    constructor(){
      this.floor=surface(W,H);this.planes=planes.map(()=>({ctx:surface(W+40,H+12),key:""}));
      this.inks=new Map();this.playerMask=surface(204,158);this.shards=surface(195,95);
      this.aisle=surface(W,H-144);this.transient=surface(204,158);this.perchMask=surface(96,7);
    }
    ink(s,weight){
      const level=Math.round(clamp(weight,0,1)*32);
      const key=s.key+"|"+s.frame+"|"+level;
      if(!s.volatile && this.inks.has(key))return this.inks.get(key);
      const image=s.image??images[s.asset], frames=s.frames??art[s.asset].frames;
      const cw=image.width/frames,ch=image.height;
      const ratio=Math.min(1,550/cw,175/ch),w=Math.ceil(cw*ratio),h=Math.ceil(ch*ratio);
      const c=s.volatile?this.transient:surface(w,h);
      if(s.volatile && (c.canvas.width!==w || c.canvas.height!==h)){
        c.canvas.width=w;c.canvas.height=h;c.imageSmoothingEnabled=false;
      }
      c.globalCompositeOperation="copy";c.drawImage(image,(s.frame??0)*cw,0,cw,ch,0,0,w,h);
      c.globalCompositeOperation="source-in";
      const grey=255-Math.round(255*level/32);
      c.fillStyle="rgb("+grey+" "+grey+" "+grey+")";c.fillRect(0,0,w,h);
      c.globalCompositeOperation="destination-over";c.fillStyle="#fff";c.fillRect(0,0,w,h);
      c.globalCompositeOperation="source-over";
      if(!s.volatile){
        if(this.inks.size>=384)this.inks.delete(this.inks.keys().next().value);
        this.inks.set(key,c.canvas);
      }
      return c.canvas;
    }
    // B(x) is the ground line. For a pixel at y, project height B(x)-y
    // towards the receiver. The inclined footing of each cathedral wing uses
    // this same affine projection with a nonzero slope.
    project(c,s,shear,depth,weight,widthFactor=1,slope=0,intercept=s.foot){
      if(weight<=.015)return;
      const img=this.ink(s,weight),center=s.x+s.w/2;
      c.save();
      c.transform(widthFactor+shear*slope,(1+depth)*slope,-shear,-depth,
        (1-widthFactor)*center+shear*intercept,(1+depth)*intercept);
      if(s.clipFoot!==undefined){
        c.beginPath();c.rect(s.x-1,s.y-1,s.w+2,Math.max(0,s.clipFoot-s.y+1));c.clip();
      }
      if(s.tilt){c.translate(center,s.y+s.h/2);c.rotate(s.tilt);c.translate(-center,-s.y-s.h/2);}
      if(s.mirror){c.translate(2*center,0);c.scale(-1,1);}
      if(s.slice){
        const [u,v]=s.slice;
        c.drawImage(img,u*img.width,0,(v-u)*img.width,img.height,s.x+u*s.w,s.y,(v-u)*s.w,s.h);
      }else c.drawImage(img,s.x,s.y,s.w,s.h);
      c.restore();
    }
    cast(c,s,light){
      const max=Math.max(light.castAlpha,light.contactAlpha);
      const strength=s.strength??1, span=s.h,center=s.x+s.w/2;
      // Foreshorten shadows at the front edge so the entire projected upper
      // silhouette can fall on the last strip of visible floor.
      const depth=s.fore?Math.min(light.scaleY,Math.max(.055,(H-s.foot)/span)):light.scaleY;
      const slope=s.slope??0, base=s.intercept??s.foot;
      this.project(c,s,light.shearX,depth,strength*light.castAlpha/max,1,slope,base);
      for(const lamp of [134,346]){
        const dx=(center-lamp)/230,near=Math.max(.64,1-Math.abs(dx)*.32);
        this.project(c,s,dx*light.lampSpread,Math.min(depth,light.lampDepth),
          strength*near*light.contactAlpha/max,light.lampWidth,slope,base);
      }
    }
    staticPlane(index,l,game,frames){
      const entry=this.planes[index],group=byPlane[index];
      const states=group.map(p=>{
        const st=game.office.byOwner.get(p),override=Object.hasOwn(frames,p.asset);
        return {p,frame:override?frames[p.asset]:st.frame,offset:override?0:Math.round(st.offset),
          hidden:!override && st.phase==="hidden"};
      });
      const key=[l.phase,...states.map(s=>s.hidden?"-":s.frame+"/"+s.offset)].join("|");
      if(key===entry.key)return entry.ctx.canvas;
      const c=entry.ctx;white(c);c.save();c.translate(20,5);
      for(const {p,frame,offset,hidden} of states){
        if(hidden)continue;
        const box=boxOfProp(p);
        if(offset>=box.h)continue;
        this.cast(c,{...box,y:box.y+offset,foot:p.foot,clipFoot:p.foot,key:p.asset,asset:p.asset,
          frame,mirror:p.mirror,fore:p.plane==="front"},l);
      }
      c.restore();entry.key=key;return c.canvas;
    }
    clip(c,top,bottom=H){
      c.beginPath();c.rect(0,Math.ceil(top),W,Math.max(0,bottom-Math.ceil(top)));c.clip();
    }
    actor(c,r,e,l){
      const g=r.game;
      if(e.perch || e.zone==="air" || e.zone==="boss" || e.gone)return;
      const v=g.enemyView(e), [w,h]=art[v.atlas].cell;
      const foot=g.project(e.x,e.groundFoot??(e.top+e.height),Dario.ZONE_LAYER[e.zone]).y;
      const lift=Math.max(0,foot-(v.top+188*v.scale))+
        (e.type==="runner" && [7,9].includes(v.frame)?2:0);
      const fade=1-clamp(((e.dead||0)-.25)/.26,0,1);
      // The middle aisle ends at y=183, half a unit before the counter.
      // Project across the visible floor toward the back of the aisle.
      // Keep the actual ground anchor when a stride lifts the sprite.
      const s={key:v.atlas,asset:v.atlas,frame:v.frame,mirror:v.mirror,
        x:v.left,y:v.top,w:w*v.scale,h:h*v.scale,foot:foot+.7,clipFoot:foot};
      const strength=fade/(1+lift/32);
      const side=clamp((W/2-e.x)/60,-1,1);
      this.project(c,s,l.shearX*.48+side*.47,-Math.min(.205,l.scaleY*.58),strength*l.castAlpha/.48);
      // The overhead lamps keep a dense contact at the shoes, even in the
      // existing shade of the side desks. Use the same pose as the long cast.
      this.project(c,s,side*.115,-.094,
        strength*(.74+l.contactAlpha*.5),1.41);
    }
    player(c,r,l){
      const rig=r.game.playerRig();
      const x=Math.round(rig.neckX)-102,y=Math.floor(rig.top)-7, p=this.playerMask;
      p.clearRect(0,0,204,158);p.save();p.translate(-x,-y);
      const old=r.ctx;
      try{r.ctx=p;r.weapon(rig);r.body(rig);}finally{r.ctx=old;p.restore();}
      this.cast(c,{key:"player",image:p.canvas,frames:1,frame:0,volatile:true,
        x,y,w:204,h:158,foot:footOf(rig),fore:true},l);
    }
    walls(c,r,l){
      const g=r.game;
      for(const z of g.wallZones){
        const step=clamp(Math.floor((4-(z.until-g.time)+.000001)/.04),0,3);
        this.cast(c,{asset:"wallZone",key:"wallZone"+step,image:step<3?r.openingWall(step):images.wallZone,
          frames:1,frame:0,x:z.left,y:218,w:z.right-z.left,h:44,foot:262,fore:true},l);
      }
      for(const z of g.wallBreaks){
        const frame=clamp(Math.floor((g.time-z.at)/.09),0,3);
        this.cast(c,{asset:"wallBreak",key:"wallBreak",frame,x:z.left,y:218,w:z.right-z.left,h:44,
          foot:262,fore:true,strength:1-frame*.16},l);
      }
    }
    pillars(c,r,l){
      const g=r.game, seal=Dario.POPE_SEAL, boss=g.popeBarrier ||
        g.enemies.find(e=>e.variant==="pope" && !e.consecrated && !e.dead && !e.gone && e.age>=seal.beamAt);
      const age=g.time-g.popeBreakAt;
      if((!boss && age>=seal.breakTime) || (boss && boss.age<seal.dropAt))return;
      const fall=boss?clamp((boss.age-seal.dropAt)/(seal.landAt-seal.dropAt),0,1):1;
      if(fall<=0)return;
      let img=r.pillarTexture(), count=4, w=img.width/count/art.popeBarrier.density, h=88;
      let frame=boss?Math.floor(Math.max(0,boss.age-seal.landAt)/seal.frameTime)%4:g.popeBreakFrame;
      if(!boss){
        const p=this.shards,old=r.ctx;p.clearRect(0,0,p.canvas.width,p.canvas.height);
        p.save();p.translate(0,-(H-95));
        try{r.ctx=p;r.shatterPillar(frame,age,true);}finally{r.ctx=old;p.restore();}
        img=p.canvas;count=1;frame=0;w=img.width;h=img.height;
      }
      const lift=1-fall*fall, edge=127, rearY=225.5+g.planeMatrix("front").y;
      const far=240+(edge-240)*(rearY-140)/(H-140);
      const slope=(rearY-H)/(far-edge);
      for(const mirror of [false,true]){
        const x=mirror?W-w+8*lift:-8*lift;
        const s={key:"pope"+Math.round(g.planeMatrix("front").y*1.5),image:img,frames:count,frame,mirror,
          volatile:!boss,x,y:H-h-51*lift,w,h,foot:H,fore:true,strength:boss?fall:1-age/seal.breakTime};
        this.cast(c,{...s,slice:[0,edge/w]},l);
        this.cast(c,{...s,slice:[edge/w,1],slope:mirror?-slope:slope,
          intercept:mirror?H+(W-edge)*slope:H-edge*slope},l);
      }
    }
    flying(c,r,l){
      for(const p of r.game.projectiles){
        const t=clamp(p.age/p.duration,0,1),pose=r.flightPose(p,t);
        const high=Math.sin(Math.PI*t),scale=.48+.52*t*t;
        const w=pose.width*scale,h=pose.height*scale;
        const foot=229+(Dario.LANDING_ZONE.foot-229)*t;
        this.cast(c,{key:pose.key,asset:pose.key,frame:0,x:pose.x-w/2,y:foot-h-high*12,
          w,h,foot,tilt:pose.tilt,fore:true,strength:.23+.77*t*t},l);
      }
    }
    drops(c,r,l){
      for(const d of r.game.drops){
        const img=r.panelTile(15,13);
        const foot=Math.max(146,d.y+10);
        this.cast(c,{key:"drop",image:img,frames:1,frame:0,x:d.x-7,y:foot-15,w:16,h:15,foot},l);
      }
    }
    draw(r,show,frames,withForeground,l){
      const g=r.game, c=this.floor;white(c);
      const indoor=Math.max(144,144+g.planeMatrix("room").y);
      const front=Math.max(225.5,225.5+g.planeMatrix("front").y);
      for(let i=0;i<planes.length;i++){
        const m=g.planeMatrix(planes[i]);
        c.save();this.clip(c,i===2?front:indoor,i===2?H:Math.ceil(front));
        c.drawImage(this.staticPlane(i,l,g,frames),Math.round(m.x)-20,Math.round(m.y)-5);c.restore();
      }
      c.save();this.clip(c,indoor,Math.ceil(front));
      if(withForeground)this.drops(c,r,l);
      c.restore();
      if(withForeground){
        c.save();this.clip(c,front);this.walls(c,r,l);
        // The seal artwork is anchored to the screen even during impact shake.
        const transform=r.ctx.getTransform();
        c.save();c.translate(-Math.round(transform.e/(transform.a||1)),-Math.round(transform.f/(transform.d||1)));
        this.pillars(c,r,l);c.restore();
        this.player(c,r,l);this.flying(c,r,l);c.restore();
      }
      c.globalCompositeOperation="screen";c.fillStyle=l.castColor;c.fillRect(0,0,W,H);
      c.globalCompositeOperation="source-over";
      const ctx=r.ctx;ctx.save();ctx.globalCompositeOperation="multiply";
      ctx.globalAlpha=Math.max(l.castAlpha,l.contactAlpha);ctx.drawImage(c.canvas,0,0,W,H);ctx.restore();
      // Desk shadows can cover the entire aisle. Composite all walking actors
      // once on a separate strip so the desk mask cannot erase their contact.
      if(show.some(e=>!e.gone && !e.perch && (e.zone==="mid" || e.zone==="near"))){
        const a=this.aisle;white(a);a.save();a.translate(0,-144);
        this.clip(a,indoor,Math.ceil(front));
        for(const e of show)this.actor(a,r,e,l);
        a.restore();
        a.globalCompositeOperation="screen";a.fillStyle=l.castColor;a.fillRect(0,0,W,a.canvas.height);
        a.globalCompositeOperation="source-over";
        ctx.save();ctx.globalCompositeOperation="multiply";ctx.globalAlpha=.56;
        ctx.drawImage(a.canvas,0,144);ctx.restore();
      }
    }
    perch(r,e,owner,l){
      const g=r.game, v=g.enemyView(e), p=g.project(owner.x,owner.foot-owner.height,owner.plane);
      const w=Math.round(v.scale*art[v.atlas].cell[0]),left=Math.round(v.left),top=Math.ceil(p.y),c=this.perchMask;
      c.clearRect(0,0,96,7);
      const artCell=art[v.atlas].cell, lip=(p.y-v.top)/v.scale;
      if(lip<=0 || (!e.perch && lip>artCell[1]) || (e.chargeHitAt!=null && e.dead))return;
      const row=clamp(Math.floor(lip)-19,0,artCell[1]-20);
      c.save();if(v.mirror){c.translate(w,0);c.scale(-1,1);}
      c.drawImage(images[v.atlas],v.frame*artCell[0],row,artCell[0],20,0,0,w,4);c.restore();
      // Intersect the contact strip with the real top of its owner. No ink may
      // escape into transparent corners of the rack or onto the window glass.
      const box=boxOfProp(owner),m=g.planeMatrix(owner.plane),meta=art[owner.asset],state=g.office.byOwner.get(owner);
      c.globalCompositeOperation="destination-in";
      c.save();c.translate(box.x+m.x-left,box.y+m.y-top);
      if(owner.mirror){c.translate(box.w,0);c.scale(-1,1);}
      c.drawImage(images[owner.asset],state.frame*meta.cell[0],0,...meta.cell,0,0,box.w,box.h);
      c.restore();
      c.globalCompositeOperation="source-in";c.fillStyle=l.castColor;c.fillRect(0,0,96,7);
      c.globalCompositeOperation="source-over";
      const dst=r.ctx;dst.save();dst.globalAlpha=(.37+l.contactAlpha*.42)*(1-clamp(((e.dead||0)-.25)/.26,0,1));dst.drawImage(c.canvas,left,top);dst.restore();
    }
  }
  Dario.lighting=Object.freeze({modes,period,phaseAt,getLightState,lightFor,boxOfProp,ShadowLayer});
})();

