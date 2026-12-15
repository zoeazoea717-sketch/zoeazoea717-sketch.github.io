window.createTerrainRenderer = function createTerrainRenderer(gl,crt=null,signal=null) {
  // The password window composites a small standalone landscape into its 2D canvas.
  const standalone=!gl;
  if (standalone) {
    const layer=document.createElement('canvas');
    gl=layer.getContext('webgl2',{alpha:true,depth:false,antialias:true});
    if (!gl) return null;
  }
  const framebuffer=standalone ? null : gl.createFramebuffer();
  const vao=gl.createVertexArray();
  const program = gl.createProgram();
  const vertex = `#version 300 es
    layout(location=0) in vec4 top;
    layout(location=1) in vec4 bottom;
    layout(location=2) in vec4 tile;
    layout(location=3) in vec2 ink;
    uniform vec2 size;
    uniform float padTop;
    out vec2 uv;
    flat out vec2 light;
    void main() {
      vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
      vec2 point = mix(mix(top.xy, top.zw, corner.x), mix(bottom.xy, bottom.zw, corner.x), corner.y);
      // The origin of a signal texture is the first (top) row of the site.
      point.y+=padTop;
      gl_Position = vec4(point / size * 2. - 1., 0., 1.);
      ${standalone ? 'gl_Position.y = -gl_Position.y;' : ''}
      uv = tile.xy + corner * tile.zw;
      light = ink;
    }`;
  const fragment = `#version 300 es
    precision highp float;
    uniform sampler2D atlas;
    in vec2 uv;
    flat in vec2 light;
    out vec4 color;
    void main() {
      float alpha = texture(atlas, uv).a * light.y;
      color = vec4(vec3(light.x * alpha), alpha);
    }`;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.bindVertexArray(vao);
  const inset=gl.getUniformLocation(program,'padTop');
  const size = gl.getUniformLocation(program, 'size');
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  const stride = 14;
  const bytes = Float32Array.BYTES_PER_ELEMENT;
  for (let i = 0; i < 4; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, i === 3 ? 2 : 4, gl.FLOAT, false, stride * bytes, i * 4 * bytes);
    gl.vertexAttribDivisor(i, 1);
  }
  gl.bindVertexArray(null);
  gl.bindTexture(gl.TEXTURE_2D,signal);

  const controls=document.createElement('canvas');
  controls.width=1024;
  controls.height=192;
  const pen=controls.getContext('2d');
  let data,used=0,solidU,solidV,atlasW,atlasH,padding;
  let controlsDirty=true;
  const slots=[];
  const output={
    width:0,height:0,
    renderToSignal() {
      gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);
      if (!standalone) gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,signal,0);
      gl.viewport(0,0,output.width,output.height);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.bindTexture(gl.TEXTURE_2D,texture);
      if (!standalone && controlsDirty) {
        gl.texSubImage2D(gl.TEXTURE_2D,0,0,132,gl.RGBA,gl.UNSIGNED_BYTE,controls);
        controlsDirty=false;
      }
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,used);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,used/stride);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.bindTexture(gl.TEXTURE_2D,signal);
      gl.useProgram(crt);
    }
  };

  function stamp(m,x,y,w,h,u,v,du,dv,opacity) {
    const left=m.a*x+m.c*y+m.e+padding,top=m.b*x+m.d*y+m.f;
    const right=left+m.a*w,down=top+m.b*w;
    quad(left,top,right,down,left+m.c*h,top+m.d*h,right+m.c*h,down+m.d*h,u,v,du,dv,1,opacity);
  }

  function quad(x0, y0, x1, y1, x2, y2, x3, y3, u, v, du, dv, value, opacity) {
    data[used++] = x0;
    data[used++] = y0;
    data[used++] = x1;
    data[used++] = y1;
    data[used++] = x2;
    data[used++] = y2;
    data[used++] = x3;
    data[used++] = y3;
    data[used++] = u;
    data[used++] = v;
    data[used++] = du;
    data[used++] = dv;
    data[used++] = value;
    data[used++] = opacity;
  }

  return {
    get available() { return !gl.isContextLost(); },
    output,
    resize(w,h,scale,rows,padX=0,padTop=0,logo=null) {
      const sprites = [...new Set(rows.map(row => row.sprite))];
      if (logo) sprites.push(logo);
      padding=padX;
      const atlas = document.createElement('canvas');
      const gutter = 2;
      atlas.width = Math.max(controls.width, ...sprites.map(sprite => sprite.canvas.width + gutter * 2));
      atlas.height = 326 + sprites.reduce((height, sprite) => height + sprite.tile + gutter * 2, 0);
      const textureLimit = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      if (Math.max(atlas.width, atlas.height) > textureLimit) return false;
      const mask = atlas.getContext('2d');
      mask.fillStyle = '#fff';
      mask.fillRect(0, 0, 3, 3);
      solidU = 1.5 / atlas.width;
      solidV = 1.5 / atlas.height;
      atlasW=atlas.width;
      atlasH=atlas.height;
      const radial=mask.createRadialGradient(68,66,0,68,66,64);
      radial.addColorStop(0,'white');
      radial.addColorStop(.17,'rgba(255,255,255,.58)');
      radial.addColorStop(1,'rgba(255,255,255,0)');
      mask.fillStyle=radial;
      mask.fillRect(4,2,128,128);
      let y = 326;
      for (const sprite of sprites) {
        mask.drawImage(sprite.canvas, gutter, y + gutter);
        sprite.uv = [gutter / atlas.width, (y + gutter) / atlas.height, sprite.tile / atlas.width, sprite.tile / atlas.height];
        y += sprite.tile + gutter * 2;
      }
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
      gl.bindTexture(gl.TEXTURE_2D,signal);
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      const capacity = rows.reduce((total, row) => total + (row.points.length - 1) * 4, 0);
      data = new Float32Array((capacity+8192)*stride);
      gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.STREAM_DRAW);
      output.width=Math.round(w*scale);
      output.height=Math.round((h+padTop)*scale);
      if (standalone) {
        gl.canvas.width=output.width;
        gl.canvas.height=output.height;
      }
      gl.useProgram(program);
      gl.uniform2f(size,w,h+padTop);
      gl.uniform1f(inset,padTop);
      gl.useProgram(crt);
      slots.length=0;
      controlsDirty=true;
      return true;
    },
    begin() { used=0; },
    draw(target,w,h) {
      if (!standalone || !used) return;
      output.renderToSignal();
      target.drawImage(gl.canvas,0,0,w,h);
    },
    star(x,y,w,h,value) {
      x+=padding;
      quad(x,y,x+w,y,x,y+h,x+w,y+h,solidU,solidV,0,0,1,value);
    },
    glow(x,y,rx,ry,value) {
      x+=padding;
      quad(x-rx,y-ry,x+rx,y-ry,x-rx,y+ry,x+rx,y+ry,4/atlasW,2/atlasH,128/atlasW,128/atlasH,1,value);
    },
    letter(sprite,index,x,y,opacity,m) {
      const [u,v,du,dv]=sprite.uv,span=sprite.span;
      stamp(m,x-span/2,y-span/2,span,span,u+index*du,v,du,dv,opacity);
    },
    // The caret, language switch and icons have fixed slots. Only a change
    // in their ink requires a small upload. Tilt changes the quad alone.
    control(index,key,m,x,y,paint) {
      const start=index ? 384+(index-1)*128 : 0;
      const width=index ? 128 : 384;
      if (slots[index]!==key) {
        slots[index]=key;
        controlsDirty=true;
        pen.clearRect(start,0,width,192);
        pen.save();
        pen.beginPath();
        pen.rect(start,0,width,192);
        pen.clip();
        pen.translate(start+width/2,96);
        pen.scale(2,2);
        pen.translate(-x,-y);
        paint(pen);
        pen.restore();
      }
      stamp(m,x-width/4,y-48,width/2,96,start/atlasW,132/atlasH,width/atlasW,192/atlasH,1);
    },
    invalidateControls() { slots.length=0; },
    slope(a, b, bottom) {
      quad(a.x, a.y, b.x, b.y, a.x, bottom, b.x, bottom, solidU, solidV, 0, 0, 2 / 255, 1);
    },
    trace(a, b, opacity) {
      const dx = b.x - a.x, dy = b.y - a.y;
      const half = .375 / Math.sqrt(dx * dx + dy * dy);
      const x = dy * half, y = -dx * half;
      quad(a.x+x, a.y+y, b.x+x, b.y+y, a.x-x, a.y-y, b.x-x, b.y-y, solidU, solidV, 0, 0, 1, opacity);
    },
    glyph(sprite, index, x, y, opacity) {
      const [u, v, du, dv] = sprite.uv;
      const span = sprite.span;
      quad(x, y, x+span, y, x, y+span, x+span, y+span, u+index*du, v, du, dv, 1, opacity);
    }
  };
};
