(() => {
  "use strict";
  const W=480,H=270, SCALE=3, clamp=Dario.clamp;
  const PW=W*SCALE, PH=H*SCALE;
  const [main,side]=Dario.titlePanes;
  const tapeWidth=side.x+side.w-main.x;
  const ink="#091b28", mint="#a8e3d7", gold="#ffdb8a", green="#88e3aa", red="#ff8e82";
  function canvas(w,h,read=false,scale=SCALE){
    const el=document.createElement("canvas");el.width=w*scale;el.height=h*scale;
    const ctx=el.getContext("2d",{willReadFrequently:read});ctx.imageSmoothingEnabled=false;
    ctx.setTransform(scale,0,0,scale,0,0);
    return ctx;
  }
  function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);}
  function panel(c,x,y,w,h,face,light,dark){
    rect(c,x,y,w,h,dark);rect(c,x,y,w-1,h-1,light);rect(c,x+1,y+1,w-2,h-2,face);
  }
  function sprite(c,id,n,x,y){
    const img=Dario.images[id],spec=Dario.art[id];
    if(!img)return;
    const w=img.naturalWidth/spec.frames,h=img.naturalHeight;
    c.drawImage(img,n*w,0,w,h,x,y,W,H);
  }
  // A repeatable market tape independent of the combat RNG and quotas.
  function closeAt(i){
    if(i===0)return 83;
    return 83.035+.039*Math.sin(i*.63)+.027*Math.sin(i*1.79)+.015*Math.sin(i*.139);
  }
  class TitleRenderer {
    constructor(font){
      this.font=font;
      this.stage=canvas(W,H);
      this.market=canvas(382,72,true);
      this.hologram=canvas(W,144);
      this.openingBoard=canvas(W,H);
      this.textCache=new Map();
    }
    type(c,s,x,y,h,color,align="left",max=Infinity){
      s=globalThis.DarioLocale?.t(String(s))??String(s);
      const key=color+"|"+s;
      let buf=this.textCache.get(key);
      if(!buf){
        const width=[...s].reduce((n,ch)=>n+(this.font.characters.get(ch)?.advance??6),0);
        const q=canvas(Math.max(width,1),12,false,1);
        this.font.draw(q,s,0,[...s].some(ch=>(this.font.characters.get(ch)?.advance??6)>6)?0:2,12,color);
        buf=q.canvas;
        if(this.textCache.size>900)this.textCache.clear();
        this.textCache.set(key,buf);
      }
      // Keep every dot in a glyph the same physical size, even in a tight label.
      const transform=c.getTransform(), scale=transform.a;
      const dot=Math.max(1,Math.min(Math.round(h*transform.d/12),Math.floor(max*scale/buf.width)));
      const width=buf.width*dot;
      const left=Math.round(transform.e+x*scale-(align==="center"?width/2:align==="right"?width:0));
      c.save();c.resetTransform();
      c.drawImage(buf,left,Math.round(transform.f+y*transform.d),width,12*dot);
      c.restore();
    }
    chart(c,t,x,y,w,h,quote=closeAt){
      rect(c,x,y,w,h,"#08282e");
      for(let j=0;j<5;j++)rect(c,x,y+Math.floor(h*j/5),w,1,"#13393e");
      const spacing=w>300?9:7,offset=Math.floor(t*13),last=Math.floor(offset/spacing);
      const toY=p=>Math.round(y+h*.47-(p-83.035)*h*4.4);
      c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
      let previous;
      for(let j=0;j<=Math.ceil(w/spacing)+1;j++){
        const i=last+j,xx=Math.round(x+j*spacing-offset%spacing),open=quote(i),close=quote(i+1);
        const a=toY(open),b=toY(close),col=close>=open?green:red;
        rect(c,xx+2,Math.min(a,b)-3,1,Math.abs(b-a)+8,col);
        rect(c,xx,Math.min(a,b),5,Math.max(2,Math.abs(a-b)),col);
        const volume=2+Math.round(Math.abs(Math.sin(i*4.17))*h*.12);
        rect(c,xx,y+h-volume,4,volume,close>=open?"#457f70":"#915555");
        const mean=toY((quote(i-2)+open+close)/3);
        if(previous){c.strokeStyle="#bc9957";c.beginPath();c.moveTo(xx-spacing+.5,previous+.5);c.lineTo(xx+.5,mean+.5);c.stroke();}
        previous=mean;
      }
      c.restore();
    }
    brand(c){
      if(globalThis.DarioLocale?.en){
        for(const [text,y,h,face,shadow] of [["THE BIG SHORT",7,25,gold,"#803c25"],["SHORT DARIO",39,22,"#fb9271","#662537"]]){
          this.type(c,text,88,y+3,h,shadow,"center",159);
          this.type(c,text,87,y,h,face,"center",159);
        }
        return;
      }
      // The ticker is slightly wider per unit than it is tall. Compensate here,
      // with a common center for the main title and the five-character subtitle.
      const {titleMark,wordmark}=Dario.images;
      if(titleMark)c.drawImage(titleMark,30,1,114,40);
      if(wordmark)c.drawImage(wordmark,36,41,102,30);
    }
    texture(c,t,state,click=false){
      this.chart(c,t,0,0,260,72);
      rect(c,0,0,260,72,"#051929bd");
      if(click && state.zoom<.65){
        const hot=state.hover==="open",press=state.launch!==null;
        const x=176,y=8+(press?2:hot?-1:0);
        if(c!==this.market)this.brand(c);
        rect(c,x+1,y+3,79,55,"#00121d");
        panel(c,x,y,78,55,"#a75e32","#fff8c7","#61422e");
        rect(c,x+1,y+1,76,50,press?"#fff2b2":hot?"#ffd475":"#f5b250");
        rect(c,x+3,y+3,72,1,"#ffe994");
        rect(c,x+3,y+48,72,1,"#e28c42");
        this.type(c,"开盘",x+39,y+3,25,"#371e22","center");
        this.type(c,state.touch?"TAP":"ENTER",x+39,y+33,12,"#482d22","center");
      }else{
        this.type(c,"$DARIO",8,6,18,mint);
        this.type(c,"$"+closeAt(Math.floor(t*2.2)).toFixed(2),252,4,24,gold,"right");
      }
      rect(c,260,0,122,72,"#0b2a33");
      for(const [i,id,title,en] of [[0,"codex","图鉴","CODEX"],[1,"settings","设置","SETTINGS"]]){
        const hot=state && state.hover===id,y=1+i*35-(hot?1:0);
        panel(c,262,y,119,33,hot?"#23575c":"#193e48",hot?(Math.sin(t*11)>0?"#fff5c9":gold):"#69938e",ink);
        rect(c,266,y+6,2,21,i?"#83bcca":"#e9ad63");
        if(globalThis.DarioLocale?.en)this.type(c,en,324,y+8,17,"#ffe8bd","center",100);
        else this.type(c,title,272,y+6,16,"#ffe8bd");
        if(!globalThis.DarioLocale?.en)this.type(c,en,377,y+11,10,mint,"right");
      }
      if(!state || state.motion){
        c.fillStyle="rgba(129,233,233,.07)";c.fillRect(0,Math.floor(t*23)%72,382,2);
      }
    }
    paintPanes(c,s,dx,dy){
      for(const p of Dario.titlePanes){
        c.save();
        c.translate(dx+p.x/SCALE,dy+p.y/SCALE);
        c.beginPath();c.rect(0,0,p.w/SCALE,p.h/SCALE);c.clip();
        c.scale(p.w/(SCALE*p.units),p.h/(SCALE*72));
        c.translate(-p.start,0);
        this.texture(c,s.time,s,true);
        c.restore();
      }
    }
    screen(c,s,dx,dy){
      // During the push, rasterize the chart and glyphs directly on the destination grid.
      if(s.zoom>0){
        this.paintPanes(c,s,dx,dy);
        return;
      }
      this.paintPanes(this.market,s,-main.x/SCALE,-main.y/SCALE);
      if(s.warp && s.ripple>.015 && s.wavePoint){
        this.ripple((s.wavePoint.x-dx)*SCALE,(s.wavePoint.y-dy)*SCALE,s);
      }
      c.drawImage(this.market.canvas,0,0,tapeWidth,main.h,main.x/SCALE+dx,main.y/SCALE+dy,tapeWidth/SCALE,main.h/SCALE);
      // File URLs have opaque origins. Keep all image pixels out of the
      // readback for the animated LCD so hover also works offline.
      c.save();
      c.translate(dx+main.x/SCALE,dy+main.y/SCALE);
      c.scale(main.w/main.units/SCALE,main.h/72/SCALE);
      this.brand(c);
      c.restore();
    }
    ripple(px,py,s){
      const pane=Dario.titlePanes.find(p=>px>=p.x && px<p.x+p.w && py>=p.y && py<p.y+p.h);
      if(!pane)return;
      const left=Math.max(pane.x,2*Math.floor((px-90)/2));
      const top=Math.max(pane.y,2*Math.floor((py-90)/2));
      const width=Math.min(pane.x+pane.w,Math.ceil(px+90))-left;
      const height=Math.min(pane.y+pane.h,Math.ceil(py+90))-top;
      const image=this.market.getImageData(left-main.x,top-main.y,width,height);
      const dst=new Uint32Array(image.data.buffer),src=dst.slice();
      for(let y=0;y<height;y+=2)for(let x=0;x<width;x+=2){
        const dist=Math.hypot(left+x+1-px,top+y+1-py)/90;
        if(dist>=1)continue;
        const wave=Math.sin(dist*13-s.time*14)*(1-dist)*s.ripple;
        const shift=2*Math.round(2*wave),glow=Math.max(0,Math.round(wave*16));
        for(let yy=y;yy<Math.min(y+2,height);yy++)for(let xx=x;xx<Math.min(x+2,width);xx++){
          const value=src[yy*width+clamp(xx+shift,0,width-1)];
          dst[yy*width+xx]=0xff000000 | Math.min(255,(value&255)+glow) |
            Math.min(255,((value>>>8)&255)+glow)<<8 | Math.min(255,((value>>>16)&255)+glow)<<16;
        }
      }
      this.market.putImageData(image,left-main.x,top-main.y);
    }
    ticker(c,t,dx,dy){
      const symbols=["NASDAQ","NVDA","MSFT","AMZN","NASDAQ","DARIO","SAFE","META"];
      const drift=Math.floor(t*16),spacing=65;
      c.save();c.translate(dx,dy);c.beginPath();c.rect(0,184,W,9);c.clip();
      for(let j=0;j<=Math.ceil(W/spacing);j++){
        const i=j+Math.floor(drift/spacing),symbol=symbols[i%symbols.length];
        const quote=symbol==="NASDAQ"?symbol:symbol+(i%3?" +":" -")+(1+Math.abs(Math.sin(i+Math.floor(t)))*2).toFixed(1)+"%";
        this.type(c,quote,j*spacing-drift%spacing,184.2,8.4,symbol==="NASDAQ"?"#daeefa":i%3?green:red);
      }
      c.restore();
    }
    surroundings(c,s,dx,dy){
      const t=s.time;
      this.ticker(c,t,dx,dy);
      c.save();c.translate(dx,dy);
      for(let j=0;j<2;j++){
        const x=80+j*310,wave=12*Math.sin(t*.37+j);
        c.fillStyle="rgba(241,252,255,.058)";c.beginPath();c.moveTo(x,0);c.lineTo(x+7,0);
        c.lineTo(x+wave+45,122);c.lineTo(x+wave+17,122);c.fill();
      }
      for(const [i,[x,y]] of [[29,219],[83,224],[323,223],[439,217]].entries()){
        rect(c,x,y,6,2,Math.sin(t*3.3+i*9.3)>.65?"#77b4d7":"#366787");
      }
      for(let i=0;i<17;i++){
        const px=(i*71+Math.floor(3*Math.sin(t*.8+i)))%W,py=270-((i*31+Math.floor(t*(2+i%3)))%270);
        rect(c,px,py,1,1,"rgba(222,246,255,.62)");
      }
      c.restore();
    }
    info(c,s,ch){
      const x=254,y=198;
      rect(c,x,y,219,67,"#071622");
      panel(c,x+1,y+1,217,65,"#0d202e","#6f9397","#2f4859");
      this.type(c,ch.displayName.toUpperCase(),x+6,y+1.5,11,ch.accent);
      const score=s.scores?.[ch.id];
      const record=score?.fastest?"BEST "+score.fastest.toFixed(2)+"s":"HP "+ch.maxHp+"  /  "+ch.shortMultiplier+"× 做空";
      this.type(c,record,x+211,y+3,9,mint,"right",111);
      Dario.rosterSlots.forEach(([left,top,w,h],i)=>{
        const role=Dario.characters.all[i],img=Dario.images[role.portrait];
        const active=s.slot===i,over=s.hover==="role"+(i+1);
        const rim=active?gold:over?"#9adfda":"#446074";
        panel(c,left,top,w,h,active?"#524335":over?"#235362":"#1d3547",rim,ink);
        if(img){
          c.save();
          if(!active&&!over)c.globalAlpha=.81;
          const frame=active && s.motion && s.time%4>3.35 ? 3 : over ? 1 : 0;
          c.drawImage(img,frame*96,0,96,96,left+10,top+1,34,34);
          c.restore();
        }
        rect(c,left+1,top+1,8,10,active?gold:"#0d202e");
        this.type(c,i+1,left+5,top+1,8,active?"#472b26":"#b6d0d9","center");
        if(active){
          rect(c,left,top+h-2,w-1,2,gold);
          rect(c,left+w-2,top,1,h-1,gold);
        }
      });
      const passive=["穿透暴击","速射降温","夜间提速","双猫协射"][s.slot];
      this.type(c,passive,x+6,251,10,"#f2ead7","left",76);
      this.type(c,(s.touch?"大招  ":"SPACE  ")+ch.ultimateName,x+212,251,10,gold,"right",globalThis.DarioLocale?.en?128:150);
      for(const [id,xx] of [["prev",60],["next",228]]){
        const hot=s.hover===id,yy=224-(hot?1:0);
        panel(c,xx,yy,18,12,hot?"#456873":"#213d47",hot?(Math.sin(s.time*11)>0?"#fff5c9":gold):"#a4afa3",ink);
        const sign=id==="prev"?-1:1;
        for(let i=0;i<5;i++)rect(c,xx+9+sign*(i-2),yy+2+i/2,1,8-i,hot?"#fff3ab":gold);
      }
      panel(c,108,250,105,15,"#172a31","#9e9472",ink);
      this.type(c,"←  "+ch.name+"  →",160,252,10,ch.accent,"center");
    }
    draw(target,g,arena){
      const s=g.title,c=this.stage,t=s.time;
      const bg=s.offset(2),holo=s.offset(4),screen=s.offset(5),fg=s.offset(8);
      const z=s.zoom,scale=1+3.3*z;
      c.save();
      c.translate(Math.round(z*(W/2-4.3*(main.x+main.w/2)/SCALE)),Math.round(z*(H/2-4.3*(main.y+main.h/2)/SCALE)));
      c.scale(scale,scale);
      const backdrop=Dario.images.titleHall;
      c.fillStyle=ink;c.fillRect(0,0,W,H);
      if(backdrop){
        c.drawImage(backdrop,bg.x,bg.y,W,H);
        if(bg.x) c.drawImage(backdrop,bg.x>0?0:PW-1,0,1,PH,bg.x>0?0:W+bg.x,bg.y,Math.abs(bg.x),H);
        if(bg.y) c.drawImage(backdrop,0,bg.y>0?0:PH-1,PW,1,0,bg.y>0?0:H+bg.y,W,Math.abs(bg.y));
      }
      this.surroundings(c,s,bg.x,bg.y);
      const evil=Dario.images.titleDario,key=s.darioFrame;
      if(evil){
        const h=this.hologram;
        h.clearRect(0,0,W,144);
        sprite(h,"titleDario",key,0,0);
        h.save();
        h.globalCompositeOperation="source-atop";
        const row=Math.floor(t*32)%127;
        rect(h,0,row,W,1,"rgba(183,221,252,.24)");
        if(s.glitch>.04){
          const gy=15+Math.floor(t*49)%88,cell=evil.naturalWidth/4;
          h.drawImage(evil,key*cell,Math.round(gy*cell/W),cell,4,2,gy,W,8/3);
          rect(h,0,gy,W,1,"rgba(151,217,255,.52)");
          rect(h,0,gy+2,W,1,"rgba(233,250,255,.38)");
          const gleam=(Math.floor(t*18)%15)-7;
          for(const [lx,ly] of [[224,57],[272,49]]){
            rect(h,lx+gleam-2,ly,5,1,"#e8fbff");
            rect(h,lx+gleam,ly-2,1,5,"#e8fbff");
          }
        }
        h.globalCompositeOperation="destination-out";
        // Dissolve the lower scan lines of the projection into the window glass.
        for(let yy=98;yy<128;yy++){
          h.globalAlpha=(yy-98)/29;
          h.fillStyle="#000";h.fillRect(0,yy,W,1);
        }
        h.clearRect(0,128,W,16);h.restore();
        c.save();c.globalAlpha=.9;c.drawImage(h.canvas,holo.x,holo.y,W,144);c.restore();
      }
      sprite(c,"titleFrame",0,screen.x,screen.y);
      this.screen(c,s,screen.x,screen.y);
      const ch=s.selected;
      // These portraits are cropped at the waist on the very last row.
      // Keep that row at or below the sill over the entire range of parallax.
      const bottomInset=clamp(Math.round(2+fg.y/4),0,4);
      sprite(c,"title"+ch.id[0].toUpperCase()+ch.id.slice(1),s.windFrame,fg.x,bottomInset);
      arena.panel(252,196,223,70,undefined,c);
      this.info(c,s,ch);
      c.restore();
      target.drawImage(c.canvas,0,0,W,H);
      if(z>.63){
        target.save();target.globalAlpha=(z-.63)/.37;
        this.opening(target,g);target.restore();
      }
    }
    opening(target,g){
      const c=this.openingBoard, live=g.mode==="intro", age=live?g.intro:0;
      const start=live?(g.ipoMarketStart??0):g.title.time, t=start+age;
      const timing=Dario.opening, column=Math.floor(start*13/9)+40;
      // A new listing print and its reversal are part of the same scrolling tape.
      const rise=clamp((age-timing.strike)/.085,0,1);
      const reversed=age>=timing.panic;
      const quote=i=>{
        if(i===column+1) return closeAt(i)+.28*rise;
        if(i===column+2 && reversed) return closeAt(i)-.075;
        return closeAt(i);
      };
      this.chart(c,t,0,0,W,H,quote);
      rect(c,0,0,W,H,reversed?"#25122184":"#061b2494");
      if(rise>0){
        const x=(column+(reversed?1:0))*9-Math.floor(t*13);
        const priceY=p=>Math.round(H*.47-(p-83.035)*H*4.4);
        const top=priceY(quote(column+1));
        const bottom=priceY(quote(reversed?column+2:column));
        const h=Math.max(1,bottom-top);
        rect(c,x-1,top,9,h,reversed?"#a43a49":"#289765");
        rect(c,x,top,7,h,reversed?"#fb5259":"#62fa8b");
        rect(c,x+1,top,2,h,reversed?"#ff9b83":"#c2ffa3");
      }
      if(reversed){
        const phase=Math.floor((age-timing.panic)*22);
        for(const [i,row] of [59,86,113,154].entries()){
          const yy=row+(phase%3)*2, dx=(i%2?1:-1)*(3+phase%6);
          c.drawImage(c.canvas,0,yy*SCALE,PW,3*SCALE,dx,yy,W,3);
          rect(c,0,yy,W,1,"#e148516e");
        }
      }
      rect(c,0,Math.floor(t*31)%H,W,1,"rgba(146,223,218,.11)");
      if(!live)this.openingQuotes(c,t,0);
      target.drawImage(c.canvas,0,0,W,H);
    }
    openingQuotes(c,t,age){
      const reversed=age>=Dario.opening.panic;
      const rise=clamp((age-Dario.opening.strike)/.085,0,1);
      const price=closeAt(Math.floor(t*4))+rise*(reversed?-.06:.28);
      rect(c,8,46,58,30,ink);this.type(c,"$DARIO",12,47,9,mint);
      this.type(c,"$"+price.toFixed(2),12,57,15,reversed?red:rise?green:mint);
      rect(c,399,58,71,31,ink);
      this.type(c,"BID "+(price-.02).toFixed(2),403,61,10,green);
      this.type(c,"ASK "+(price+.01).toFixed(2),403,74,10,red);
    }
  }
  Dario.TitleRenderer=TitleRenderer;
})();
