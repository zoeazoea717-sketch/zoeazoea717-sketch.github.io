// Disk cases, etched labels and the read-head illustration share the archive projection.
// All dimensions inside the drawing are relative to a 100-unit wide shell.
window.zoeaDiskette = (() => {
  const shape = new Path2D('M2 0 H91 L100 9 V97.5 Q100 100 97.5 100 H2.5 Q0 100 0 97.5 V2 Q0 0 2 0 Z');
  const inset = new Path2D('M2 1.6 H90.3 L98.4 9.7 V97.5 L97.5 98.4 H2.5 L1.6 97.5 V2.5 Z');
  const track = new Path2D('M18 0 V20 Q18 22 20 22 H77 Q79 22 79 20 V0');
  const arrow = new Path2D('M6.5 10 L9.5 5 L12.5 10 H10.45 V15 H8.55 V10 Z');
  const metal = new Path2D('M0 0 H48 V19 Q48 21 46 21 H2 Q0 21 0 19 Z');
  metal.rect(34,3,8,15);
  // The material map is encoded in the signal, not the final screen colour.
  const palette = [false,true].map(flat=>Array.from({length:101},(_,i)=>{
    const v=i/100;
    const red=Math.round(255*v);
    const green=Math.round(red*.47);
    return flat ? 'rgb('+Math.round(16+239*v)+','+Math.round(8+186*v)+','+Math.round(4+106*v)+')'
                : 'rgb('+red+','+green+','+green+')';
  }));
  function draw(ctx,box,open,flat=false) {
    const {left,top,width,height}=box;
    if (width<=2 || height<=2) return;
    const colors=palette[+flat];
    const ink=v=>colors[Math.min(100,Math.max(0,Math.round(v)))];
    const rect=(x,y,w,h,v)=>{
      ctx.fillStyle=typeof v==='number'?ink(v):v;
      ctx.fillRect(x,y,w,h);
    };
    const outline=(x,y,w,h,v,t=.48)=>{
      ctx.strokeStyle=ink(v);
      ctx.lineWidth=t;
      ctx.strokeRect(x,y,w,h);
    };
    const shine=(x,y,w,h,stops)=>{
      const gradient=ctx.createLinearGradient(x,y,x+w,y+h);
      for (const [at,level] of stops) gradient.addColorStop(at,ink(level));
      return gradient;
    };
    const lit=open*12;
    const rim=80/width;
    // Align the label with the measured cover when translations wrap.
    const labelTop=box.tile ? 20 : (box.imageBox.top-top-1)*100/(height-2)-.45;
    ctx.save();
    ctx.translate(left+1,top+1);
    ctx.scale((width-2)/100,(height-2)/100);
    ctx.lineJoin='round';
    ctx.globalAlpha=1;
    ctx.fillStyle=shine(5,0,45,100,[[0,13],[.35,7],[.7,5],[1,9]]);
    ctx.fill(shape);
    ctx.lineWidth=Math.max(rim,.54);
    ctx.strokeStyle=ink(56+lit*2);
    ctx.stroke(shape);
    ctx.lineWidth=Math.max(.36,rim*.62);
    ctx.strokeStyle=ink(18+lit);
    ctx.stroke(inset);

    // The warm moulding stays visible through the aperture and alongside the slide.
    ctx.save();
    ctx.scale(1,labelTop/24);
    ctx.strokeStyle=ink(22+open*6);
    ctx.stroke(track);
    for (const y of [5,15]) rect(19,y,59,.52,17);
    ctx.save();
    ctx.translate(28-9*open,0);
    rect(34,3,8,15,shine(34,3,8,0,[[0,12],[.19,18],[.78,13+open*7],[1,24]]));
    rect(35,4,.6,13,27);
    rect(41,4,.5,13,32);
    // Narrow, shifting specular band over a brushed metal shutter.
    ctx.fillStyle=shine(0,0,48,4,[[0,22],[.09,35+lit],[.27,23+lit],[.48+.06*open,45+2.45*lit],[.72,30+lit],[.94,21],[1,36+lit]]);
    ctx.fill(metal,'evenodd');
    ctx.save();
    ctx.clip(metal,'evenodd');
    for(let i=1;i<21;i++) rect(1,i,46,.15,i%3===0 ? 52 : 19);
    rect(1,.8,46,.62,69+lit);
    rect(1,19.7,46,.6,14);
    rect(3.4,4,.72,13,17);
    rect(5.2,4,.52,13,47);
    ctx.restore();
    ctx.lineWidth=Math.max(.53,rim);
    ctx.strokeStyle=ink(64+lit*2);
    ctx.stroke(metal);
    ctx.fillStyle=ink(6);
    ctx.font='bold '+(box.tile ? 8.3 : 6.2)+'px Menlo, monospace';
    ctx.textBaseline='middle';
    ctx.textAlign='center';
    ctx.fillText(box.serial,19.4,10.6,26);
    ctx.restore();
    ctx.fillStyle=ink(46+lit);
    ctx.fill(arrow);
    ctx.font='italic bold 5.5px Menlo, monospace';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillText('HD',89,12.5);
    rect(84.5,16.5,9,.6,36+lit);
    ctx.restore();

    // Keep most of the face available for the icon, cover and type.
    const bottom=96;
    rect(5.3,labelTop,89.4,bottom-labelTop,shine(0,labelTop,0,bottom-labelTop,[[0,11+open*3],[.16,5],[.8,4],[1,7]]));
    outline(5.3,labelTop,89.4,bottom-labelTop,28+lit,.52);
    rect(5.3,labelTop,89.4,.64,48+lit);
    for (const x of [1.8,95.55]) outline(x,87,2.65,6,34+lit,.45);
    rect(2.2,87.5,1.9,2.7,49+open*40);
    if (box.tile) {
      rect(9,64.3,82,.48,25+lit);
      rect(9,64.15,8,.8,51+lit);
      for (const x of [12,82]) {
        for(let i=-1;i<=1;i++) rect(x,42+i*3,i===0?6:3,.52,i===0?28:19);
      }
    } else {
      const edge=(box.imageBox.top+box.imageBox.height-top-1)*100/(height-2);
      rect(6,edge+.3,88,.45,34+lit);
      rect(6,edge+.3,9,.65,62);
    }
    ctx.restore();
  }

  function fallback(control,box,open) {
    const face=control.querySelector('.disk-face');
    let canvas=face.querySelector('.disk-fallback');
    if (!canvas) {
      canvas=document.createElement('canvas');
      canvas.className='disk-fallback';
      canvas.setAttribute('aria-hidden','true');
      face.prepend(canvas);
    }
    const scale=Math.min(devicePixelRatio||1,2);
    const width=Math.ceil(box.width*scale), height=Math.ceil(box.height*scale);
    if (canvas.width!==width) canvas.width=width;
    if (canvas.height!==height) canvas.height=height;
    const ctx=canvas.getContext('2d');
    ctx.resetTransform();
    ctx.clearRect(0,0,width,height);
    ctx.setTransform(scale,0,0,scale,-box.left*scale,-box.top*scale);
    draw(ctx,box,open,true);
  }
  // A single mechanical cue per application. Shown only in the expanded preview.
  function signal(ctx,type,x,y,size,t) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(size/68,size/68);
    ctx.translate(-34,-34);
    const light=Math.sin(Math.PI*t);
    ctx.globalAlpha=.4*t+.6*light;
    ctx.strokeStyle='#fff';
    ctx.fillStyle='#fff';
    ctx.lineWidth=1.4;
    if (type==='film') {
      const u=7+53*t;
      ctx.fillRect(u-1,14,1.5,40);
      ctx.globalAlpha*=.36;
      ctx.fillRect(Math.max(7,u-12),19,Math.min(12,u-7),30);
    } else if (type==='downloader') {
      const v=21+t*31;
      for(let i=-1;i<=1;i++) ctx.fillRect(33+i*7,v,2.6,4);
      ctx.fillRect(17,56,34*t,1.6);
    } else if (type==='gwent') {
      for(let i=-1;i<=1;i++) {
        ctx.save();
        ctx.translate(34,54);
        ctx.rotate(i*(.22+.18*light));
        ctx.strokeRect(-13,-40,26,38);
        ctx.restore();
      }
    } else if(type==='shellex') {
      ctx.fill(new Path2D('M36 6 Q49 8 49 21 L49 30 L36 33 L38 25 L38 12 L36 10Z'));
      ctx.strokeRect(46,28,19*t,19);
      for (let i=0;i<3;i++) ctx.fillRect(46+3*t,32+5*i,12*t,1);
    }
    ctx.restore();
  }

  function diagram(ctx,icon,t,left,cy,w,h,version) {
    const compact=w<220;
    const size=compact ? Math.min(h*.63,w*.79) : Math.min(h*.82,w*.42);
    const x=left+w*(compact ? .5 : .36);
    const type=icon.dataset.icon;
    ctx.save();
    ctx.globalAlpha=t;
    ctx.save();
    ctx.translate(left+w/2,cy);
    ctx.scale(w/2,h/2);
    const shade=ctx.createRadialGradient(0,0,.24,0,0,1);
    shade.addColorStop(0,'#000d');
    shade.addColorStop(1,'#0000');
    ctx.fillStyle=shade;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
    ctx.translate(x,cy-(compact ? 11 : 0));
    ctx.lineWidth=.85;
    ctx.strokeStyle='#ff5353';
    ctx.fillStyle='#ff5555';
    ctx.save();
    ctx.beginPath();
    ctx.rect(-size/2,-size/2,size*t,size);
    ctx.clip();
    ctx.globalAlpha=.72*t;
    ctx.drawImage(icon,-size/2,-size/2,size,size);
    ctx.restore();
    signal(ctx,type,0,0,size,t);
    if (compact) {
      ctx.font='bold 12px Menlo, monospace';
      ctx.textAlign='center';
      ctx.textBaseline='middle';
      ctx.globalAlpha=.70*t;
      ctx.fillText(version || '',0,size*.5+13,w-5);
      ctx.restore();
      return;
    }
    const labelX=size*.58;
    ctx.globalAlpha=.46*t;
    ctx.beginPath();
    ctx.moveTo(size*.16,-size*.13); ctx.lineTo(size*.39,-size*.37);
    ctx.lineTo(labelX+size*.63,-size*.37);
    ctx.stroke();
    ctx.fillRect(size*.16-1.5,-size*.13-1.5,3,3);
    const available=left+w-x-labelX-7;
    ctx.font='bold '+Math.max(11,Math.min(14,h*.09))+'px Menlo, monospace';
    ctx.textAlign='left';
    ctx.textBaseline='middle';
    ctx.globalAlpha=.68*t;
    ctx.fillText(version || '',labelX,-size*.23,available);
    ctx.restore();
  }
  // Rotate the disk as a rigid plane. The normal points toward the cursor,
  // so that edge recedes and the opposite edge catches more light.
  function tiltController(root,selector,reduced,boxFor) {
    const live=root.crtLive;
    const states=new Map();
    // One disk can settle as its neighbour lifts.
    const frames=new Float32Array(8), poses=new Float32Array(8);
    let last=0, frame=0, moving=false;

    function request() {
      moving=true;
      if (!live && !frame) frame=requestAnimationFrame(step);
    }
    function release(control) {
      const s=states.get(control);
      if (!s) return;
      s.target=[0,0,0];
      request();
    }
    function forget(control) {
      states.delete(control);
      if (!live) control.querySelector('.disk-face').style.transform='';
    }
    function reset() {
      for (const control of states.keys()) forget(control);
      if (live) {
        frames.fill(0);
        live.setDiskPlanes(frames,poses);
      }
      last=0;
      moving=true;
    }
    function aim(event) {
      if (event.pointerType!=='mouse' || reduced.matches) return;
      const control=event.target.closest(selector);
      if (!control || !boxFor(control)) return;
      const hit=live && control.querySelector('.dossier-surface-hit');
      const rect=(hit || control).getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x=2*(event.clientX-rect.left)/rect.width-1;
      const faceHeight=rect.height*boxFor(control).height/control.offsetHeight;
      const y=Math.min(1,2*(event.clientY-rect.top)/faceHeight-1);
      const weight=.185/Math.max(1,Math.hypot(x,y));
      if (!states.has(control)) {
        if (states.size===2) forget(states.keys().next().value);
        for (const old of states.keys()) release(old);
        states.set(control,{position:[0,0,0],velocity:[0,0,0]});
      }
      states.get(control).target=[1,x*weight,y*weight];
      request();
    }
    // Exact critically damped spring step, independent of monitor refresh rate.
    function step(now,scroll=0) {
      frame=0;
      if (!moving) return false;
      const dt=last ? Math.min(.05,Math.max(0,(now-last)/1000)) : 1/60;
      last=now;
      frames.fill(0);
      moving=false;
      let index=0;
      for (const [control,s] of states) {
        const box=boxFor(control);
        if (!box || !control.isConnected || root.hidden) { forget(control); continue; }
        const {position,velocity,target}=s;
        let settled=true;
        for (let axis=0;axis<3;axis++) {
          const k=target[0] ? (axis ? 23 : 26) : 19;
          const decay=Math.exp(-k*dt);
          const error=position[axis]-target[axis];
          const impulse=(velocity[axis]+k*error)*dt;
          position[axis]=target[axis]+(error+impulse)*decay;
          velocity[axis]=(velocity[axis]-k*impulse)*decay;
          if (Math.abs(position[axis]-target[axis])>.0003 || Math.abs(velocity[axis])>.006) settled=false;
        }
        if (!settled) moving=true;
        else if (!target[0]) { forget(control); continue; }
        const [lift,x,y]=position;
        const size=Math.max(box.width,box.height);
        const zoom=1+lift*Math.min(.064,12/size);
        const camera=1/(size*2.3);
        const k=zoom/(1+Math.sqrt(1-x*x-y*y));
        // Forward homography for the hit polygon and the flat CSS renderer.
        const a=zoom-x*x*k, b=-x*y*k, d=zoom-y*y*k, g=x*camera, h=y*camera;
        s.plane={a,b,d,g,h};
        if (live) {
          frames.set([box.left+box.width/2,box.top+scroll+box.height/2,box.width/2,box.height/2],index);
          poses.set([x,y,zoom,camera],index);
          index+=4;
        } else {
          control.querySelector('.disk-face').style.transform='matrix3d('+[a,b,0,g,b,d,0,h,0,0,1,0,0,0,0,1].join(',')+')';
        }
      }
      if (live) live.setDiskPlanes(frames,poses);
      else if (moving) request();
      if (!moving) last=0;
      return true;
    }
    root.addEventListener('pointerover',aim);
    root.addEventListener('pointermove',aim,{passive:true});
    root.addEventListener('pointerout',event=>{
      const control=event.target.closest(selector);
      if (control && !(event.relatedTarget instanceof Node && control.contains(event.relatedTarget))) release(control);
    });
    root.addEventListener('crt-view',reset);
    window.addEventListener('blur',reset);
    reduced.addEventListener('change',reset);
    return {step,plane:control=>states.get(control)?.plane,layout:()=>{if(states.size)request();}};
  }

  return {draw,fallback,diagram,tiltController};
})();
