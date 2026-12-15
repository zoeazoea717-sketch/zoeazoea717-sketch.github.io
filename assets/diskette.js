// Disk cases, etched labels and the read-head illustration share the archive projection.
// Floppy disks use a 100-unit grid. Game cartridges share their phosphor palette.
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
  // FC proportions. Straight sides, then a single wide connector tongue.
  // The paper insert and the tongue share the same two vertical edges.
  const cartridge = new Path2D('M3 0H137Q140 0 140 3V77Q140 78 139 78H129V88.5Q129 90 127.5 90H12.5Q11 90 11 88.5V78H1Q0 78 0 77V3Q0 0 3 0Z');
  const bezel = new Path2D('M5.5 77V7Q5.5 5.5 7 5.5H133Q134.5 5.5 134.5 7V77');
  const label = new Path2D('M13 10H127Q129 10 129 12V65.5Q129 67.5 127 67.5H13Q11 67.5 11 65.5V12Q11 10 13 10Z');
  const insertArrow = new Path2D('M65 71H75L70 75Z');
  const serialPanel = new Path2D('M11 12Q11 10 13 10H51L42.5 22.5H11Z');
  const innerLip = new Path2D('M2 76V4Q2 2 4 2H136Q138 2 138 4V76H127V88H13V76Z');

  function drawShellDetails(ctx,lit,rim,{ink,rect,shine}) {
    // Two opposing edges give the moulded rim depth without breaking its outline.
    ctx.lineWidth=rim*.72;
    ctx.strokeStyle=ink(23+lit*6);
    ctx.stroke(innerLip);
    ctx.strokeStyle=ink(6);
    ctx.stroke(bezel);
    const ridge=shine(38,0,64,0,[[0,19],[.18,34],[.56,39+lit*13],[.91,28],[1,19]]);
    for (const y of [2.5,5,7.5]) {
      rect(38,y,64,1.55,5);
      rect(38,y,64,.8,ridge);
    }
    for (const side of [0,1]) {
      const x=side ? 132 : 3;
      for (let i=-2;i<=2;i++) {
        rect(x,38+i*3,5,1.8,6);
        rect(x,38+i*3,5,.75,i ? 27 : 39);
      }
      // Captive fasteners sit on the two ends of the connector housing.
      ctx.save();
      ctx.translate(side ? 122 : 18,83.2);
      ctx.beginPath();
      ctx.arc(0,0,2.45,0,Math.PI*2);
      ctx.fillStyle=ink(5);
      ctx.fill();
      ctx.strokeStyle=ink(36+lit*8);
      ctx.stroke();
      ctx.rotate(-Math.PI/4);
      rect(-1.6,-.4,3.2,.8,38);
      ctx.restore();
    }
    ctx.lineWidth=rim;
  }

  // Frame each half of the FC-01 poster along its printed diagonal. Rasterize
  // once so the small label can share the CRT and flat Canvas render paths.
  const inserts=new WeakMap();
  function darioInsert(image) {
    if (inserts.has(image)) return inserts.get(image);
    const sheet=document.createElement('canvas');
    sheet.width=472;
    sheet.height=230;
    const print=sheet.getContext('2d');
    print.scale(4,4);
    print.translate(-11,-10);
    print.fillStyle='#160d05';
    print.fillRect(11,10,118,57.5);
    print.filter='grayscale(1) sepia(.72) contrast(1.06)';
    print.drawImage(image,7.5,17.5,120,67.5);
    print.clip(new Path2D('M86.7 10H129V68H68.1Z'));
    print.globalAlpha=.9;
    print.drawImage(image,13.8,10,115.2,64.8);
    inserts.set(image,sheet);
    return sheet;
  }
  // The price trace follows the underline on the left half of the artwork.
  const ticker=new Path2D('M13.5 56.5L15.4 55.8H21L25.7 58L31 56L35 58L39.6 56.5L45 58.4L51 56.4L54.6 58.5L59 56.7L61 58L63 56.9L70.7 60.4');
  const sparkle=new Path2D('M-1 1L-11 0L-1 -1L0 -7L1 -1L11 0L1 1L0 7Z');
  function drawCartridgeLabel(ctx,cover,boost,target,{ink,rect}) {
    ctx.save();
    ctx.clip(label);
    rect(11,10,118,57.5,6);
    // Network fetches and image decoding can finish after the first frame.
    // Never cache an empty sheet. The small JPEG travels with the HTML.
    const image=cover.find(img=>img.complete && img.naturalWidth);
    if (image) {
      ctx.globalAlpha=.66+.075*boost;
      ctx.drawImage(darioInsert(image),11,10,118,57.5);
      ctx.globalAlpha=1;
    } else {
      ctx.fillStyle=ink(80);
      ctx.font='italic bold 14px monospace';
      ctx.textAlign='center';
      ctx.fillText('SHORT DARIO',70,45,108);
    }
    // A short current pulse travels from the chart to the glint on the glasses.
    if (boost>0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(12,54,60*Math.min(1,boost*1.6),9);
      ctx.clip();
      ctx.strokeStyle=ink(86);
      ctx.lineWidth=1.45;
      ctx.stroke(ticker);
      ctx.restore();
      const flash=target*Math.max(0,1-Math.abs(boost-.73)/.27);
      if (flash>0) {
        ctx.save();
        ctx.translate(113.9,26.8);
        ctx.rotate(-.15);
        ctx.scale(flash,flash);
        const glint=ctx.createRadialGradient(0,0,1,0,0,8);
        glint.addColorStop(0,ink(100));
        glint.addColorStop(1,'rgba(255,166,77,0)');
        rect(-8,-8,16,16,glint);
        ctx.fillStyle=ink(100);
        ctx.fill(sparkle);
        ctx.restore();
      }
    }
    ctx.fillStyle=ink(52+boost*13);
    ctx.font='italic bold 7.2px Menlo, monospace';
    ctx.textAlign='right';
    ctx.textBaseline='middle';
    ctx.fillText('8-BIT',79,16.4,24);
    ctx.restore();
  }

  function drawCartridge(ctx,box,{value:power,target},paint) {
    const {ink,rect,outline,shine}=paint;
    const level=(start,end)=>{
      const t=Math.min(1,Math.max(0,(power-start)/(end-start)));
      return t*t*(3-2*t);
    };
    const led=level(.28,.54), boost=level(.43,1);
    const rim=112/box.width;
    ctx.save();
    ctx.translate(box.left+1,box.top+1);
    ctx.scale((box.width-2)/140,(box.height-2)/90);
    ctx.lineJoin='round';
    ctx.globalAlpha=1;
    ctx.fillStyle=shine(0,0,0,90,[[0,17],[.18,10],[.7,8],[.86,14],[1,6]]);
    ctx.fill(cartridge);
    ctx.strokeStyle=ink(54+led*17);
    ctx.lineWidth=rim;
    ctx.stroke(cartridge);
    drawShellDetails(ctx,led,rim,paint);
    drawCartridgeLabel(ctx,box.cartridge,boost,target,paint);

    // Reverse-print the serial directly on the label's diagonal foil stripe.
    ctx.save();
    ctx.clip(serialPanel);
    const foil=shine(11,10,37,8,[[0,29],[.18,39+led*7],[.56,54+led*14],[.88,32],[1,24]]);
    rect(11,10,40,13,foil);
    rect(11,21.6,33,.8,55+led*8);
    ctx.font='bold 8.6px Menlo, monospace';
    ctx.textBaseline='middle';
    ctx.textAlign='left';
    ctx.fillStyle=ink(5);
    ctx.fillText(box.serial,14.5,16.6,27);
    ctx.restore();

    // The power lens blooms once, then holds a small warm core.
    ctx.beginPath();
    ctx.arc(122,16.5,4,0,Math.PI*2);
    ctx.strokeStyle=ink(24+led*10);
    ctx.lineWidth=rim*.72;
    ctx.stroke();
    ctx.lineWidth=rim;
    const flare=target*led*(1-boost);
    if (led>0) {
      const halo=ctx.createRadialGradient(122,16.5,1,122,16.5,6+flare*2);
      halo.addColorStop(0,ink(93));
      halo.addColorStop(1,ink(10));
      ctx.globalAlpha=.46*led;
      rect(115,10.5,13,13,halo);
      ctx.globalAlpha=1;
    }
    ctx.beginPath();
    ctx.arc(122,16.5,2.35,0,Math.PI*2);
    ctx.fillStyle=ink(11+led*72+flare*17);
    ctx.fill();
    ctx.strokeStyle=ink(42+led*47);
    ctx.stroke();

    ctx.strokeStyle=ink(39+led*10);
    ctx.stroke(label);
    rect(13,10,114,.8,49+led*7);
    rect(13,68.7,114,.65,21);
    for (const x of [12,81]) {
      rect(x,72,47,.8,26+led*6);
      rect(x,73,47,.8,5);
    }
    ctx.fillStyle=ink(46+led*16);
    ctx.fill(insertArrow);

    // Recessed contacts conduct from the centre pair towards the two edges.
    rect(24,78,92,10.5,5);
    outline(24,78,92,10.5,29+led*12,rim);
    const gold=shine(0,79,0,8.5,[[0,16],[.19,35],[.4,57],[.65,41],[1,24]]);
    for (let i=0;i<16;i++) {
      const x=27+i*5.5;
      const d=Math.abs(i-7.5)-.5;
      const contact=level(d*.046,d*.046+.12);
      const wave=target*(contact-level(d*.046+.12,d*.046+.31));
      rect(x,79,3.5,8.5,gold);
      rect(x,80,.65,6,50+16*contact);
      rect(x+2.85,79.5,.65,7,18);
      if (contact>0) {
        ctx.globalAlpha=.28*contact+.6*wave;
        rect(x,79,3.5,8.5,95);
        ctx.globalAlpha=1;
      }
      rect(x,85.5,3.5,1,55+contact*22);
    }
    ctx.restore();
  }

  // Measure the slide gate from the artwork so longer
  // translations extend the caption without stretching the register marks.
  function drawSlide(ctx,box,{value:light},{ink,rect,outline,shine}) {
    function ramp(from,to) {
      const t=Math.max(0,Math.min(1,(light-from)/(to-from)));
      return t*t*(3-2*t);
    }
    const {left,top,width,height,imageBox,serial}=box;
    const unit=(width-2)/100, h=(height-2)/unit;
    const x=(imageBox.left-left-1)/unit, y=(imageBox.top-top-1)/unit;
    const w=imageBox.width/unit, a=imageBox.height/unit;
    ctx.save();
    ctx.translate(left+1,top+1);
    ctx.scale(unit,unit);
    ctx.globalAlpha=1;
    ctx.beginPath();
    ctx.roundRect(0,0,100,h,2.6);
    ctx.fillStyle=shine(0,0,32,h,[[0,32+light*7],[.13,21],[.6,13],[.76,16],[.87,10],[1,18]]);
    ctx.fill();
    ctx.lineWidth=.75;
    ctx.strokeStyle=ink(59+light*27);
    ctx.stroke();
    ctx.lineJoin='round';
    outline(1.45,1.45,97.1,h-2.9,34+light*13,.48);
    rect(3,1.1,94,.58,shine(3,0,94,0,[[0,36],[.24,72],[.75,42],[1,28]]));
    rect(3,h-1.25,94,.58,7);

    // The three tabs fan out first. The index pointer drops as the light enters.
    ctx.save();
    ctx.transform(1,0,-.4,1,3,0);
    for (let i=0;i<3;i++) {
      const on=ramp(.055*i,.21+.055*i);
      const reach=4.8+i*3.2;
      rect(8+i*5.8+reach*on,4.95,4.25,6.5,64-14*i+(25+12*i)*on);
    }
    ctx.restore();
    ctx.save();
    ctx.translate(0,2.4*Math.sin(Math.PI*ramp(.14,.54))+.62*light);
    ctx.beginPath();
    ctx.moveTo(46.6,6);
    ctx.lineTo(53.4,6);
    ctx.lineTo(50,10.2);
    ctx.closePath();
    ctx.fillStyle=ink(50+light*42);
    ctx.fill();
    ctx.restore();

    // A short exposure across the serial stamp reveals the reverse print.
    const expose=ramp(.64,.95);
    rect(69,4.1,24,8.4,10);
    ctx.font='bold 6px Menlo, monospace';
    ctx.textBaseline='middle';
    ctx.textAlign='center';
    ctx.fillStyle=ink(76);
    ctx.fillText(serial,81,8.6,21);
    if (expose>0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(69,4.1,24*expose,8.4);
      ctx.clip();
      rect(69,4.1,24,8.4,82);
      ctx.fillStyle=ink(4);
      ctx.fillText(serial,81,8.6,21);
      ctx.restore();
    }

    // Recessed black gate with a chamfer facing the projector lamp.
    rect(x-2.35,y-2.35,w+4.7,a+4.7,shine(0,y-2,0,a+4,[[0,7],[.1,12],[.94,28+light*14],[1,52+light*20]]));
    rect(x-1.45,y-1.45,w+2.9,a+2.9,2);
    outline(x-.35,y-.35,w+.7,a+.7,38+light*28,.62);
    // Both edges lead the eye down to a single light travelling across the base.
    for (let i=0;i<3;i++) {
      const level=ramp(.28+.11*i,.43+.11*i);
      const peak=level-ramp(.47+.11*i,.62+.11*i);
      const v=(i===1 ? 48 : 9)+(i===1 ? 21 : 40)*level+28*peak;
      for (const side of [x*.46,100-x*.46]) {
        rect(side-1.25,y+a/2+(i-1)*5-1.5,2.5,3,v);
      }
    }
    const travel=ramp(.52,.98);
    rect(x,h-3.35,w,.52,29);
    if (travel>0) {
      rect(x,h-3.48,w*travel,.78,50);
      rect(x+(w-7)*travel,h-3.72,7,1.26,94);
    }
    ctx.restore();
  }

  function drawShutter(ctx,box,open,{ink,rect,shine},rim) {
    const lit=open*12;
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
  }

  function draw(ctx,box,state,flat=false) {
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
    const paint={ink,rect,outline,shine};
    if (box.imageBox) return drawSlide(ctx,box,state,paint);
    if (box.cartridge) return drawCartridge(ctx,box,state,paint);
    const open=state.value;
    const lit=open*12;
    const rim=80/width;
    const labelTop=20;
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
    drawShutter(ctx,box,open,paint,rim);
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
    rect(9,64.3,82,.48,25+lit);
    rect(9,64.15,8,.8,51+lit);
    for (const x of [12,82]) {
      for(let i=-1;i<=1;i++) rect(x,42+i*3,i===0?6:3,.52,i===0?28:19);
    }
    ctx.restore();
  }

  function fallback(control,box,state) {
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
    draw(ctx,box,state,true);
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
