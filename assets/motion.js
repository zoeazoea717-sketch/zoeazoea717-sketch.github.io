window.crtGeometry = (() => {
  const compactTouch = matchMedia([
    '(hover: none) and (pointer: coarse) and (max-width: 600px)',
    '(hover: none) and (pointer: coarse) and (max-height: 600px)'
  ].join(', '));
  const narrowPortrait = matchMedia('(max-width: 640px) and (orientation: portrait)');
  const blend = (flat,curved,bend) => bend===1 ? curved : flat+(curved-flat)*bend;
  const durationScale = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--crt-duration-scale')) || 1;
  return {
    compactTouch,
    raster: Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--crt-raster')) || 3,
    narrowPortrait,
    durationScale,
    panelWriteMs: 270 * durationScale,
    // A short travelling crest and a wider trail on both landscape displays.
    ridgeLight(position,height,front) {
      const delta=front-position-.045*height;
      if (delta<-.09 || delta>.20 || height<-.1) return 0;
      const distance=delta/(delta>0 ? .081 : .028);
      return Math.min(1,.25+height)*Math.exp(-distance*distance);
    },
    fullscreen:matchMedia('(display-mode: fullscreen)'),
    get bend() { return compactTouch.matches ? .28 : narrowPortrait.matches ? .55 : 1; },
    get tilt() { return compactTouch.matches ? .35 : narrowPortrait.matches ? .55 : 1; },
    blend,
    glassX: (x,y,bend) => blend(.5*x,.48*x*(1+.044*y*y+.022*x*x),bend),
    glassY: (x,y,bend) => blend(.5*y,.48*y*(1+.061*x*x+.018*y*y),bend)
  };
})();

// CRT shaders read brightness. Use each platform logo's alpha as white phosphor ink.
window.crtIconMask = (() => {
  const masks = new WeakMap();
  return image => {
    if (masks.has(image)) return masks.get(image);
    const mask = document.createElement('canvas');
    const nw = image.naturalWidth || 72;
    const nh = image.naturalHeight || 72;
    const maxDim = 96;
    if (nw >= nh) {
      mask.width = maxDim;
      mask.height = Math.max(1, Math.round(maxDim * nh / nw));
    } else {
      mask.height = maxDim;
      mask.width = Math.max(1, Math.round(maxDim * nw / nh));
    }
    const ctx = mask.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image,0,0,mask.width,mask.height);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = '#fff';
    ctx.fillRect(0,0,mask.width,mask.height);
    masks.set(image,mask);
    return mask;
  };
})();

window.createCrt = function createCrt(root,{closeup=false,bendScale=1,pointerSurface=root}={}) {
  const geometry = window.crtGeometry;
  const source = root.querySelector('.crt-signal');
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  if (!gl) return;

  const vertex = '#version 300 es\nvoid main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }';
  const directory=root.id==='zoea-archive';
  const fragment = '#version 300 es\n' + [
    'precision highp float;',
    'out vec4 color;',
    'uniform vec2 size, viewport, pointer, signalX, signalY;',
    'uniform vec4 panel, writeBounds, entryCaret, artwork;',
    directory ? 'uniform vec4 diskFrame[2], diskPose[2];' : '',
    'uniform vec3 writeEdge;',
    'uniform float raster, elapsed, panelRefresh, power, pointerPresence, entryTime, returnTime, bend;',
    'uniform bool home, closeup, reading;',
    'uniform sampler2D signalTex;',
    'float bell(float x){return exp(-x*x);}',
    'float lineMark(float distance, float width){',
    '  float aa=max(.22,fwidth(distance)*.55);',
    '  return 1.-smoothstep(max(0.,width-aa),width+aa,distance);',
    '}',
    'float panelGraticule(vec2 p, vec2 extent){',
    '  vec2 inset=min(vec2(18.),extent*.07);',
    '  vec2 interior=max(vec2(1.),viewport-2.*inset);',
    '  vec2 cell=interior/vec2(8.,6.);',
    '  vec2 centered=p+(panel.xy-.5)*viewport;',
    '  vec2 grid=abs(fract(centered/cell+.5)-.5)*cell;',
    '  vec2 norm=abs(centered)/(interior*.5);',
    '  float envelope=exp(-1.45*dot(norm,norm));',
    '  float boundary=min(min(p.x-inset.x,p.y-inset.y),min(extent.x-inset.x-p.x,extent.y-inset.y-p.y));',
    '  float fade=smoothstep(0.,min(15.,min(cell.x,cell.y)*.30),boundary);',
    '  float divisions=max(lineMark(grid.x,.40),lineMark(grid.y,.40));',
    '  float axes=max(lineMark(abs(centered.x),.58),lineMark(abs(centered.y),.58));',
    '  vec2 minor=abs(fract(centered/(cell*.25)+.5)-.5)*cell*.25;',
    '  float ticks=max(lineMark(minor.x,.45)*(1.-smoothstep(2.,3.9,abs(centered.y))),',
    '    lineMark(minor.y,.45)*(1.-smoothstep(2.,3.9,abs(centered.x))));',
    '  return fade*envelope*(reading ? .67 : 1.)*(.092*divisions+.063*axes+.067*ticks);',
    '}',
    'vec2 archivePerspective(vec2 point){',
    '  float aspect=viewport.x/viewport.y;',
    '  vec2 angle=vec2(pointer.y*.063,-pointer.x*.080);',
    '  vec2 s=sin(angle), c=cos(angle);',
    '  vec3 right=vec3(c.y,0.,-s.y);',
    '  vec3 down=vec3(s.y*s.x,c.x,c.y*s.x);',
    '  vec3 normal=cross(right,down);',
    '  const float distance=2.3;',
    '  vec3 ray=vec3((point-.5)*vec2(aspect,1.),distance);',
    '  vec3 hit=ray*(distance*normal.z/dot(normal,ray))-vec3(0.,0.,distance);',
    '  return .5+vec2(dot(hit,right)/aspect,dot(hit,down));',
    '}',
    'float softKnee(float x){',
    '  float c=max(0.,x);',
    '  return c<=.76 ? c : .76+.24*tanh((c-.76)/.38);',
    '}',
    'vec4 phosphor(float value, float terrain){',
    '  float k=softKnee(value);',
    '  vec3 amber=min(vec3(1.),vec3(328.,269.,209.)*pow(vec3(clamp(k,0.,1.)),vec3(.79,1.05,1.51))/255.);',
    '  float opacity=max(terrain,amber.r);',
    // Output premultiplied color for the browser compositor. Preserve the fade below the old normalization floor.
    '  return vec4(amber*min(1.,opacity/.001),opacity);',
    '}',
    'float entryAfterglow(vec2 point){',
    '  vec2 center=point*viewport*.5;',
    '  float dotTime=max(0.,entryTime-178.);',
    '  float dotSize=mix(2.4,1.,smoothstep(0.,50.,dotTime));',
    '  float dotGlow=.88*bell(length(center)/dotSize)+.17*bell(length(center)/7.);',
    '  float decay=smoothstep(171.,182.,entryTime)*exp(-dotTime/19.)',
    '    *(1.-smoothstep(222.,250.,entryTime));',
    '  float glow=dotGlow*decay;',
    '  if(home){',
    '    float lineAge=clamp((entryTime-150.)/32.,0.,1.);',
    '    float halfWidth=mix(.84,5./viewport.x,smoothstep(0.,1.,lineAge));',
    '    float lineMask=1.-smoothstep(halfWidth*.86,halfWidth,abs(point.x));',
    '    float line=(.75*bell(center.y/1.05)+.24*bell(center.y/4.2))*lineMask;',
    '    glow+=line*smoothstep(134.,154.,entryTime)*(1.-smoothstep(170.,184.,entryTime));',
    '  }',
    '  return glow;',
    '}',
    'float returnAfterglow(vec2 point){',
    '  vec2 center=point*viewport*.5;',
    '  float glow=0.;',
    '  if(!home){',
    '    float lineAge=clamp((returnTime-112.)/34.,0.,1.);',
    '    float halfWidth=mix(.88,4./viewport.x,smoothstep(0.,1.,lineAge));',
    '    float lineMask=1.-smoothstep(halfWidth*.84,halfWidth,abs(point.x));',
    '    float line=(.78*bell(center.y/1.05)+.24*bell(center.y/4.4))*lineMask;',
    '    glow+=line*smoothstep(104.,122.,returnTime)*(1.-smoothstep(140.,152.,returnTime));',
    '    float dotIn=smoothstep(134.,148.,returnTime);',
    '    float dotSize=mix(2.6,2.1,smoothstep(134.,152.,returnTime));',
    '    glow+=(.92*bell(length(center)/dotSize)+.20*bell(length(center)/8.))*dotIn;',
    '  } else {',
    '    float t=max(0.,returnTime-152.);',
    '    float dotDecay=exp(-t/22.)*(1.-smoothstep(38.,62.,t));',
    '    glow+=(.92*bell(length(center)/2.1)+.20*bell(length(center)/8.))*dotDecay;',
    '    float lineGrow=1.-pow(1.-clamp(t/44.,0.,1.),3.);',
    '    float halfWidth=mix(4./viewport.x,1.04,lineGrow);',
    '    float lineMask=1.-smoothstep(halfWidth*.86,halfWidth,abs(point.x));',
    '    float lineFade=smoothstep(0.,10.,t)*(1.-smoothstep(30.,76.,t));',
    '    glow+=(.72*bell(center.y/1.15)+.22*bell(center.y/4.8))*lineMask*lineFade;',
    '  }',
    '  return glow;',
    '}',
    'void main(){',
    '  vec2 uv=vec2(gl_FragCoord.x/size.x,1.-gl_FragCoord.y/size.y);',
    '  vec2 n=uv*2.-1.;',
    '  vec2 screenN=n;',
    '  bool entering=entryTime>=0.;',
    '  bool returning=returnTime>=0.;',
    '  float squeeze=1.-power;',
    '  float wide=1.-.91*pow(squeeze,3.);',
    '  float tall=max(.018,pow(power,1.75));',
    '  vec2 projected=n/vec2(wide,tall);',
    '  projected.y*=1.+squeeze*(.36+.42*bend*abs(projected.x));',
    '  projected.x*=1.+squeeze*.22*bend*min(1.,abs(projected.y));',
    '  float rasterMask=1.;',
    '  float returnCurtain=1.;',
    '  float returnBeam=0.;',
    '  if(entering && home){',
    '    float collapse=smoothstep(45.,155.,entryTime);',
    '    float width=1.-.16*smoothstep(100.,155.,entryTime);',
    '    projected.x=n.x/width;',
    '    float bow=1.+.26*bend*collapse*projected.x*projected.x;',
    '    projected.y=n.y*bow/max(2./viewport.y,1.-collapse);',
    '    projected.x*=1.+.06*bend*collapse*min(1.,abs(projected.y));',
    '    rasterMask=(1.-smoothstep(.97,1.01,max(abs(projected.x),abs(projected.y))))',
    '      *(1.-smoothstep(136.,155.,entryTime));',
    '    if(rasterMask<=0.){color=phosphor(entryAfterglow(screenN),0.);return;}',
    '    projected=clamp(projected,-1.01,1.01);',
    '  } else if(returning && !home){',
    '    float c=smoothstep(0.,128.,returnTime);',
    '    float collapse=c*c*(3.-2.*c);',
    '    float width=1.-.14*smoothstep(82.,132.,returnTime);',
    '    projected.x=n.x/width;',
    '    float bow=1.+.24*bend*collapse*projected.x*projected.x;',
    '    projected.y=n.y*bow/max(2./viewport.y,1.-collapse);',
    '    projected.x*=1.+.05*bend*collapse*min(1.,abs(projected.y));',
    '    rasterMask=(1.-smoothstep(.97,1.01,max(abs(projected.x),abs(projected.y))))',
    '      *(1.-smoothstep(118.,136.,returnTime));',
    '    if(rasterMask<=0.){color=phosphor(returnAfterglow(screenN),0.);return;}',
    '    projected=clamp(projected,-1.01,1.01);',
    '  } else if(returning && home){',
    '    float t=max(0.,returnTime-152.);',
    '    float u=clamp((t-20.)/192.,0.,1.);',
    '    float openY=(1.-pow(1.-u,3.2))*1.045;',
    '    float settleProgress=min(1.,openY);',
    '    float settle=1.+.055*(1.-settleProgress);',
    '    projected=n*vec2(1.,settle*(1.+.05*bend*(1.-settleProgress)*n.x*n.x));',
    '    float edgeSoft=mix(.032,.010,settleProgress);',
    '    returnCurtain=u<=0. ? 0. : (1.-smoothstep(openY-edgeSoft,openY+.005,abs(screenN.y)));',
    '    returnBeam=bell((abs(screenN.y)-openY)/(.010+.018*(1.-settleProgress)))',
    '      *smoothstep(0.,.07,openY)*(1.-smoothstep(.88,1.04,openY))*.34;',
    '    if(returnCurtain<=.001 && returnBeam<=.001){color=phosphor(returnAfterglow(screenN),0.);return;}',
    '    projected=clamp(projected,-1.01,1.01);',
    '  } else if(any(greaterThan(abs(projected),vec2(1.)))){color=vec4(0.);return;}',
    '  n=projected;',
    '  float radius=dot(n,n);',
    '  vec2 glass=.48*n*(1.+vec2(.044,.061)*n.yx*n.yx+vec2(.022,.018)*n*n);',
    '  if(bend<1.) glass=mix(.5*n,glass,bend);',
    '  vec2 glassUV=.5+glass;',
    '  if(closeup) glassUV=mix(uv,glassUV,.38);',
    '  if(!home && !closeup) glassUV=archivePerspective(glassUV);',
    '  vec2 q=glassUV;',
    '  float depth=smoothstep(.56,1.,q.y);',
    '  if(home) q.x-=pointer.x*.003*depth;',
    '  vec2 samplePoint=q;',
    '  float diskLight=1.;',
    // Invert the disk plane only at the texture lookup. The graticule and
    // scan lines stay on the glass. No repaint or texture upload on motion.
    directory ? `
      for(int i=0;i<2;i++) {
        vec4 box=diskFrame[i];
        if(box.z<=0.) break;
        vec2 delta=q*viewport-box.xy;
        if(any(greaterThan(abs(delta),box.zw*1.2))) continue;
        vec4 pose=diskPose[i];
        float c=sqrt(1.-dot(pose.xy,pose.xy));
        vec2 plane=delta+pose.xy*dot(delta,pose.xy)/(c*(1.+c));
        vec2 src=plane/(pose.z-dot(plane,pose.xy)*pose.w);
        if(all(lessThan(abs(src),box.zw+.6)) || all(lessThan(abs(delta),box.zw))) {
          samplePoint=(box.xy+src)/viewport;
          diskLight=1.-.72*dot(src/box.zw,pose.xy);
          break;
        }
      }
    ` : '',
    '  vec2 sampleUV=vec2(samplePoint.x*signalX.x+signalX.y,samplePoint.y*signalY.x+signalY.y);',
    // The artwork uses the same projected texture coordinates and reveal as its amber frame.
    '  if(artwork.z>artwork.x && all(greaterThanEqual(q,artwork.xy)) && all(lessThan(q,artwork.zw))){',
    '    bool writing=entering || (panelRefresh<1. && all(greaterThanEqual(q,writeBounds.xy)) && all(lessThanEqual(q,writeBounds.zw)));',
    '    float visibility=power*(writing ? 1.-smoothstep(writeEdge.y,writeEdge.z,q.x) : 1.);',
    '    float scanline=.985+.015*cos(6.2831853*q.y*viewport.y/raster);',
    '    color=vec4(texture(signalTex,sampleUV).rgb*scanline,1.)*visibility;',
    '    return;',
    '  }',
    '  vec2 texel=1./max(vec2(1.),viewport);',
    '  vec2 edgeFade=smoothstep(vec2(0.),texel*1.5,sampleUV)*smoothstep(vec2(0.),texel*1.5,1.-sampleUV);',
    '  float inFrame=edgeFade.x*edgeFade.y;',
    '  vec2 outDist=max(vec2(0.),abs(sampleUV-.5)-.5);',
    '  float glowBounds=exp(-dot(outDist,outDist)*18000.);',
    '  vec2 clampedUV=clamp(sampleUV,vec2(0.),vec2(1.));',
    // Red carries luminance, green broadens the halo. Extra blue isolates the
    // frame and header reflections without adding a texture or a render pass.
    '  vec4 ink=texture(signalTex,clampedUV)*inFrame;',
    '  float sharp=ink.r;',
    // A solid dark backing masks the graph paper underneath a physical disk.
    '  float backing=home || closeup ? 0. : max(0.,ink.a-sharp);',
    '  vec3 diffuse=textureLod(signalTex,clampedUV,home ? 2.75 : 1.72).rgb*glowBounds;',
    '  vec4 halo=textureLod(signalTex,clampedUV,home ? 4.55 : 3.45)*glowBounds;',
    // The ink printed on a disk has less sweep gain than an exposed phosphor.
    '  float plate=home || closeup ? 0. : smoothstep(.70,.97,halo.a);',
    '  float edge=.072+.21*smoothstep(.28,1.9,radius);',
    '  float emission=mix(sharp,diffuse.r,edge);',
    // Fixed grain on the glass, independent of scrolling and pointer tilt.
    '  vec2 grainCell=floor(uv*viewport*min(1.6,size.y/viewport.y));',
    '  float grain=fract(52.982*fract(dot(grainCell,vec2(.06711,.00583))))-.5;',
    '  emission*=1.+grain*(closeup ? .025 : .095);',
    '  float pitch=clamp(viewport.y/(home ? 232. : 190.),raster,5.);',
    '  float lines=viewport.y/max(pitch,2.25*viewport.y/size.y);',
    '  float phase=fract(glassUV.y*lines+.5)-.5;',
    // A soft change in sweep strength across the glass keeps stacked rails
    // from hitting their brightest point at the same time.
    '  float packet=pow(.5+.5*sin(elapsed*10.5+(home ? 0. : (q.y-.32)*8.)),2.);',
    '  float sweep=fract(elapsed*.24+(home ? pointer.x*.08 : 0.)-glassUV.x+.5)-.5;',
    '  float leading=bell(sweep/(.010+.025*packet));',
    '  float tail=exp(-max(0.,sweep)/.051)*smoothstep(-.005,.014,sweep);',
    '  float logoGlow=home ? bell((q.y-.32)/.18) : 0.;',
    '  float rail=smoothstep(.004,.045,max(ink.b-ink.g,diffuse.b-diffuse.g));',
    '  float accent=home ? 1.-.94*smoothstep(.46,.56,q.y) : smoothstep(.015,.28,diffuse.g);',
    '  float highlight=max(accent,rail);',
    '  float scan=(leading*(.77+1.17*packet)+tail*.57)*(.17+.81*highlight);',
    '  if(closeup) scan*=.35;',
    '  vec2 cursor=(uv-.5-pointer*.5)*vec2(5.6,6.6);',
    '  float response=home || closeup ? 0. : pointerPresence*exp(-dot(cursor,cursor));',
    '  response*=1.-.70*plate;',
    '  scan*=1.-.78*plate;',
    '  float lineDepth=.38+.235*max(highlight,home ? .86 : 0.);',
    '  float beam=1.-lineDepth+lineDepth*bell(phase/(.204+.19*sqrt(emission)+.074*scan));',
    '  float aperture=closeup ? 1. : (.964+.036*cos(6.2831853*glassUV.x*viewport.x/2.65));',
    '  float spread=diffuse.r*.30+halo.r*.18+diffuse.g*.18+halo.g*.16;',
    '  if(home) spread+=logoGlow*(.36*diffuse.r+.27*halo.r);',
    '  if(closeup) spread*=.48;',
    '  float vignette=max(.54,1.-.072*radius-.061*radius*radius);',
    '  float value=(emission*beam*aperture*(1.+scan*.53+response*.58)',
    '    +spread*(1.+scan*1.08+response*1.28))*vignette;',
    '  value+=(halo.g*scan*.12+rail*leading*packet*.048)*vignette;',
    '  if(!closeup){',
    // Slightly displaced inner reflection is strongest along the curved rim.
    '    vec2 offset=(n*vec2(2.6,1.85)+vec2(.5,.35)-pointer*.37)*texel;',
    '    float reflection=textureLod(signalTex,clampedUV-offset*vec2(signalX.x,signalY.x),1.4).g;',
    '    float glass=bell((uv.x+.39*uv.y-.32-pointer.x*.037)/.29)*bell((uv.y+.15-pointer.y*.03)/.40);',
    '    float edgeLight=bell((length(n*vec2(.78,.88))-.99)/.068)*max(0.,.34-uv.y);',
    '    value+=(reflection*(.015+.058*smoothstep(.15,1.7,radius))*glowBounds',
    '           +(.012*glass+.018*edgeLight)*(1.+.20*grain))*(1.-.86*backing);',
    '    value+=halo.g*(.045+.05*response)*vignette;',
    '  }',
    '  value*=diskLight;',
    '  float structure=0.;',
    '  if(!home && all(greaterThan(panel.zw,panel.xy))',
    '    && all(greaterThanEqual(q,panel.xy)) && all(lessThanEqual(q,panel.zw))){',
    '    vec2 p=(q-panel.xy)*viewport;',
    '    vec2 extent=(panel.zw-panel.xy)*viewport;',
    '    vec2 rim=min(p,extent-p);',
    '    float edgeDistance=min(rim.x,rim.y);',
    '    float horizontal=1.-smoothstep(.105,.145,rim.x/extent.x);',
    '    float vertical=1.-smoothstep(.075,.126,rim.y/extent.y);',
    '    float middle=1.-smoothstep(.043,.065,abs(p.x/extent.x-.5));',
    '    float frame=bell(rim.y/(1.12+.85*response))*max(horizontal,middle*.44)',
    '      +bell(rim.x/(1.12+.85*response))*vertical;',
    '    float frameLight=frame*(.235+.38*response+.12*leading);',
    '    float panelStructure=frameLight+panelGraticule(p,extent)*(1.+.48*response)*(1.-.96*backing);',
    '    float frontier=writeEdge.x;',
    '    float gate=1.-smoothstep(writeEdge.y,writeEdge.z,q.x);',
    '    float peak=.55+.45*pow(.5+.5*sin(panelRefresh*31.),2.);',
    '    float writeHead=bell((q.x-frontier+.013)/(.011+.021*peak));',
    '    float afterglow=bell((q.x-frontier+.052)/.053);',
    '    float writeGain=1.+writeHead*(.8+peak)+afterglow*.32;',
    '    float interior=smoothstep(9.,32.,edgeDistance);',
    '    float trace=writeHead*interior*beam*(.012+.026*peak);',
    '    if(!entering && panelRefresh<1. && all(greaterThanEqual(q,writeBounds.xy)) && all(lessThanEqual(q,writeBounds.zw))){',
    '      value=value*gate*writeGain+trace;',
    '      backing*=gate;',
    '    }',
    '    structure=panelStructure*(.90+.10*bell(phase/.30));',
    '  }',
    '  value=clamp((value+structure)*(1.+squeeze*.85),0.,1.45);',
    '  float gunTail=smoothstep(.52,.96,squeeze)*bell(projected.y/.20)*bell(projected.x/.86);',
    '  value=max(value,gunTail*.78);',
    '  if(entering){',
    '    if(home){',
    '      vec2 caretDistance=max(vec2(0.),abs((q-entryCaret.xy)*viewport)-entryCaret.zw);',
    '      float flash=smoothstep(0.,9.,entryTime)*(1.-smoothstep(23.,56.,entryTime));',
    '      float caret=bell(length(caretDistance)/1.3)*.83+bell(length(caretDistance)/6.)*.19;',
    '      value=(value*(1.+.36*smoothstep(96.,150.,entryTime))+caret*flash)*rasterMask;',
    '    } else {',
    '      float age=writeEdge.x-q.x;',
    '      float gate=1.-smoothstep(writeEdge.y,writeEdge.z,q.x);',
    '      float structureGate=smoothstep(-.017,.006,age);',
    '      float tail=gate*exp(-max(0.,age-.028)/.058);',
    '      float edgeLight=bell(age/.008)*(.022+.032*bell(phase/.27));',
    '      float envelope=smoothstep(.018,.09,q.y)*(1.-smoothstep(.92,.98,q.y));',
    '      value=max(0.,value-structure)*gate*(1.+.65*tail)',
    '        +structure*structureGate*(1.+.22*tail)+edgeLight*envelope;',
    '    }',
    '    value+=entryAfterglow(screenN);',
    '  }',
    '  if(returning){',
    '    if(!home){',
    '      value=value*(1.+.42*smoothstep(68.,128.,returnTime))*rasterMask+returnAfterglow(screenN);',
    '    } else {',
    '      float warmBoost=1.+.24*(1.-smoothstep(172.,335.,returnTime));',
    '      value=value*warmBoost*returnCurtain+returnBeam+returnAfterglow(screenN);',
    '    }',
    '  }',
    '  float terrain=home ? smoothstep(.62,.79,q.y)*.94*power*rasterMask*returnCurtain : 0.;',
    '  if(closeup) value=max(value*.88,sharp*.70);',
    '  if(entering) backing*=1.-smoothstep(writeEdge.y,writeEdge.z,q.x);',
    '  color=phosphor(value,max(terrain,backing*.91*power*rasterMask*returnCurtain));',
    '}'
  ].join('\n');

  function compile(kind, code) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    console.warn(gl.getShaderInfoLog(shader));
    return null;
  }

  const vs = compile(gl.VERTEX_SHADER, vertex);
  const fs = compile(gl.FRAGMENT_SHADER, fragment);
  if (!vs || !fs) return;
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const uniforms = Object.fromEntries(
    ['size','viewport','raster','reading','pointer','pointerPresence','panel','writeBounds','writeEdge','panelRefresh','elapsed','power','home','closeup','signalTex','signalX','signalY','entryTime','returnTime','entryCaret','bend','artwork']
      .map(name => [name, gl.getUniformLocation(program, name)])
  );
  if (directory) {
    uniforms.diskFrame=gl.getUniformLocation(program,'diskFrame[0]');
    uniforms.diskPose=gl.getUniformLocation(program,'diskPose[0]');
  }
  const signalTexture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, signalTexture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.uniform1i(uniforms.signalTex, 0);
  gl.uniform2f(uniforms.signalX,1,0);
  gl.uniform2f(uniforms.signalY,1,0);
  const home = root.id === 'zoea-monitor';
  gl.uniform1i(uniforms.home, home ? 1 : 0);
  gl.uniform1f(uniforms.raster,geometry.raster);
  gl.uniform1i(uniforms.closeup, closeup ? 1 : 0);

  canvas.className = 'crt-live';
  canvas.setAttribute('aria-hidden', 'true');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let ready = false;
  let frame = 0, last = 0, seconds = 0;
  let x = 0, y = 0, targetX = 0, targetY = 0;
  let presence = 0, pointerInside = false;
  let renderScene, lastScene = -Infinity;
  let animateSignal = true, updateHitAreas, updatePanelMedia;
  let panelBounds = [0,0,0,0], writeBounds = null, refreshStart = -Infinity;
  let entryCaret = [-1,-1,0,0];
  const cap = (n, min, max) => Math.max(min, Math.min(max, n));

  // Use the same cubic-bezier(.22,1,.36,1) as the CSS reveal.
  function panelWriteProgress(time) {
    if (time === 0 || time === 1) return time;
    let t = time;
    for (let i = 0; i < 4; i++) {
      const x = t * (.66 + t * (-.24 + .58 * t));
      t -= (x - time) / (.66 + t * (-.48 + 1.74 * t));
    }
    return 1 - (1 - t) ** 3;
  }

  function draw(now) {
    frame = 0;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || document.hidden || root.hidden) return;
    const dt = last ? Math.max(0,now-last)/1000 : 0;
    last = Math.max(last,now);
    const entryTime = reduced.matches ? -1 : root.crtEntryTime?.(now) ?? -1;
    const returnTime = reduced.matches ? -1 : root.crtReturnTime?.(now) ?? -1;
    const holdScene = (home && entryTime>=0) || (!home && returnTime>=0);
    if (!holdScene) {
      if (!reduced.matches) seconds += dt / geometry.durationScale;
      x += (targetX-x)*(1-Math.exp(-dt*10));
      y += (targetY-y)*(1-Math.exp(-dt*10));
      presence += (Number(pointerInside)-presence)*(1-Math.exp(-dt*14));
    }
    const bend = geometry.bend*bendScale, tilt = geometry.tilt;
    const pointerX = x*tilt, pointerY = y*tilt;
    updateHitAreas?.(pointerX,pointerY,bend,now);
    const redraw = lastScene === -Infinity || (animateSignal && !reduced.matches && now-lastScene >= 15);
    if (renderScene && (holdScene ? !textureWidth : redraw)) {
      const still = reduced.matches;
      if (!home && !closeup) {
        gl.uniform1i(uniforms.reading,root.dataset.view==='about' || root.hasAttribute('data-file-open') ? 1 : 0);
      }
      upload(renderScene(still ? 0 : seconds, pointerX, pointerY, still, lastScene===-Infinity));
      lastScene = now;
    }
    const scale = Math.min(Math.max(1, devicePixelRatio), 2.5, Math.sqrt(7500000/(w*h)));
    const width = Math.round(w*scale), height = Math.round(h*scale);
    if (width !== canvas.width || height !== canvas.height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.uniform2f(uniforms.size, width, height);
    gl.uniform2f(uniforms.viewport, w, h);
    gl.uniform2f(uniforms.pointer, pointerX, pointerY);
    gl.uniform1f(uniforms.bend, bend);
    gl.uniform1f(uniforms.pointerPresence,presence);
    gl.uniform4fv(uniforms.panel,panelBounds);
    const bounds = (typeof writeBounds === 'function' ? writeBounds() : writeBounds) ?? panelBounds;
    const elapsed = reduced.matches ? 1 : cap((now-refreshStart)/geometry.panelWriteMs,0,1);
    const progress = panelWriteProgress(elapsed);
    const enteringArchive = !home && entryTime>=0;
    // Both renderers use this edge in the unprojected page, before glass distortion.
    const front = enteringArchive ? -.045+1.155*cap((entryTime-192)/222,0,1)
      : bounds[0]-.018+(bounds[2]-bounds[0]+.056)*progress;
    const solid = front-(enteringArchive ? .032 : .007);
    const clear = front-(enteringArchive ? .007 : 0);
    gl.uniform4fv(uniforms.writeBounds,bounds);
    gl.uniform1f(uniforms.panelRefresh,progress);
    gl.uniform3f(uniforms.writeEdge,front,solid,clear);
    if (updatePanelMedia) {
      if (enteringArchive || (progress<1 && !writeBounds)) updatePanelMedia(solid,clear);
      else updatePanelMedia(1,1);
    }
    gl.uniform1f(uniforms.power,reduced.matches ? 1 : root.crtPower?.() ?? 1);
    gl.uniform1f(uniforms.entryTime,entryTime);
    gl.uniform1f(uniforms.returnTime,returnTime);
    gl.uniform4fv(uniforms.entryCaret,entryCaret);
    gl.uniform1f(uniforms.elapsed, reduced.matches ? 0 : seconds);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!reduced.matches) schedule();
  }

  function schedule() {
    if (ready && !frame && !document.hidden && !root.hidden) frame = requestAnimationFrame(draw);
  }

  root.addEventListener('pointermove', event => {
    if (reduced.matches || event.pointerType === 'touch') return;
    pointerInside = true;
    const rect = pointerSurface.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    targetX = cap((event.clientX-rect.left)/rect.width*2-1, -1, 1);
    targetY = cap((event.clientY-rect.top)/rect.height*2-1, -1, 1);
  });
  root.addEventListener('pointerleave', () => {
    pointerInside = false;
    targetX = targetY = 0;
  });
  root.addEventListener('crt-view',()=> {
    cancelAnimationFrame(frame);
    frame = last = 0;
    x = y = targetX = targetY = 0;
    presence = 0;
    pointerInside = false;
    schedule();
  });
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(frame);
    frame = last = 0;
    if (!document.hidden) schedule();
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      x = y = targetX = targetY = 0;
      presence = 0;
      pointerInside = false;
      seconds = Math.max(seconds, .95);
    }
    lastScene = -Infinity;
    schedule();
  });
  for (const media of [geometry.compactTouch, geometry.narrowPortrait]) {
    media.addEventListener('change',()=>{
      lastScene = -Infinity;
      schedule();
    });
  }

  let textureWidth = 0, textureHeight = 0;
  function upload(layer) {
    if (layer.width !== textureWidth || layer.height !== textureHeight) {
      textureWidth = layer.width;
      textureHeight = layer.height;
      if (layer.renderToSignal) {
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,textureWidth,textureHeight,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      } else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,layer);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    } else if (!layer.renderToSignal) {
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, layer);
    }
    if (layer.renderToSignal) layer.renderToSignal();
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  root.crtLive = {
    // Render the moving scene directly into the phosphor texture. Avoid a
    // WebGL → 2D canvas → WebGL transfer and a GPU readback every frame.
    terrain:home ? window.createTerrainRenderer?.(gl,program,signalTexture) : null,
    setSignalX(scale,offset) { gl.uniform2f(uniforms.signalX,scale,offset); },
    setSignalY(scale,offset) { gl.uniform2f(uniforms.signalY,scale,offset); },
    setPanel(bounds) { panelBounds = bounds; },
    setArtworkBounds(bounds) { gl.uniform4fv(uniforms.artwork,bounds); },
    setDiskPlanes(frames,poses) {
      gl.uniform4fv(uniforms.diskFrame,frames);
      gl.uniform4fv(uniforms.diskPose,poses);
      schedule();
    },
    setHitAreaUpdater(update) { updateHitAreas = update; },
    setPanelMediaUpdater(update) { updatePanelMedia = update; },
    setEntryCaret(bounds) { entryCaret = bounds; },
    present(now) {
      cancelAnimationFrame(frame);
      draw(now);
    },
    refreshPanel(bounds=null) {
      writeBounds=bounds;
      refreshStart=performance.now();
      if (!bounds && !reduced.matches) updatePanelMedia?.(0,0);
      schedule();
    },
    invalidate() {
      lastScene = -Infinity;
      schedule();
    },
    setScene(renderer, animated=true) {
      renderScene = renderer;
      animateSignal = animated;
      lastScene = -Infinity;
      if (!ready) {
        source.before(canvas);
        source.hidden = true;
        root.classList.add('crt-live-ready');
        ready = true;
        new ResizeObserver(schedule).observe(canvas);
      }
      schedule();
    }
  };
};
