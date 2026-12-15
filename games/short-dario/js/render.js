(() => {
  "use strict";
  const translate=globalThis.DarioLocale?.t??(value=>value);

  const { W, H, clamp, images, art, loadedFrames, KYC_UI, OPEN_PRICE, ZONE_LAYER, ZONE_DEPTH } = Dario;
  const RENDER_SCALE = 3;
  const pixel = Math.round;
  const physical = value => Math.round(value * RENDER_SCALE) / RENDER_SCALE;
  const HEART = ["0110110", "1221221", "1322221", "1222221", "0122210", "0012100", "0001000"];
  const GLOOM_CLOUD = ["000111000", "011232110", "122323221", "012222210", "001111100"];
  const CLOUD_INK = [null, "#101822", "#455263", "#8c9ba5"];
  const DROP = ["010", "121", "131", "010"];
  const SWEAT_INK = [null, "#233c50", "#a6d6de", "#e0f0e9"];
  const TEAR_INK = [null, "#123653", "#3598da", "#8de4ff"];
  const RIVET = ["0130", "1423", "1223", "0330"];
  // Four-pixel silhouettes use three inks and quarter turns on the physical pixel grid.
  const fragmentInk = {
    ice:["#7eacbf","#a8d9eb","#d3edf3","#ffffff"], frost:["#739aa9","#b9d8e4","#e1f3ff","#fffffa"],
    blue:["#344b63","#597da4","#81a7ba","#bed6df"], electric:["#376391","#639ddd","#9ad5ff","#e2fcff"],
    chip:["#32594e","#538d68","#74b588","#d8dba8"], cloth:["#455a6b","#7994a0","#96acb8","#b6c6c7"],
    silver:["#536978","#8a9fae","#adc0cb","#dbe7e7"], note:["#9f8060","#f4c879","#f0a588","#fff0b1"],
    paper:["#959b98","#c8d0c8","#e5e6cf","#f7f4da"], hot:["#ad552d","#ee903b","#ffd274","#fff6ba"],
    ash:["#4d5861","#74818a","#98a3a6","#aeb7b6"], steel:["#34495a","#607788","#8696a0","#c1d4d8"],
    coal:["#28343f","#405461","#5f6e74","#8b9698"],
    yellow:["#87754b","#e5c782","#ffdd8c","#fff0b7"], sky:["#4e788c","#96cbea","#b4e1ed","#e2f3f7"],
    coral:["#935f65","#d58a89","#f4ada6","#ffcbc3"],
    carton:["#795f48","#af8d64","#c49c6f","#dfc39b"], clay:["#716e66","#aa9c8a","#c4bdab","#e2dfcd"]
  };
  const fragmentTiles = {
    needle:["ice","0003/0030/0200/1000"], shard:["frost","0030/0230/1220/1100"],
    diamond:["ice","0030/0322/0120/0000"], sliver:["ice","0000/0023/1200/0000"],
    glint:["frost","0030/0232/0020/0000"], key:["blue","0000/1331/1221/0110"],
    wire:["blue","1000/0203/0020/0000"], case:["blue","0133/0120/0120/0000"],
    arc:["electric","0033/0230/0020/1200"], chip:["chip","2002/1331/1221/2002"],
    paper:["paper","0000/0332/1220/0100"], cloth:["cloth","0100/1233/1220/0100"],
    strip:["silver","0000/0233/1120/0000"], note:["note","0233/0223/1220/0000"],
    dust:["ash","0000/0020/0120/0000"], spark:["hot","0003/0030/0200/1000"],
    ember:["hot","0020/0232/0120/0000"], steel:["steel","0010/0233/1120/0000"],
    rivet:["hot","0000/0230/0120/0000"], smoke:["ash","0020/0222/1120/0100"],
    armor:["coal","0230/1223/1121/0100"], charred:["coal","0331/2210/2100/1000"],
    report:["paper","0331/3221/3231/2210"], envelope:["carton","0000/3231/2121/1221"],
    yellowTab:["yellow","0300/2331/2221/1110"], blueTab:["sky","0030/2331/2121/1110"],
    pinkTab:["coral","0300/2331/2221/1120"],
    ceramic:["clay","0003/0230/1220/0010"],
    flake:["steel","0023/0120/0100/0100"]
  };
  const fragmentTones=[[0,0,1,2],[0,0,1,3],[0,0,2,3]];
  const fragmentViews={};
  for(const [name,[ink,pattern]] of Object.entries(fragmentTiles)){
    let rows=pattern.split("/");
    const turns=[];
    for(let i=0;i<4;i++){
      // Measure ink, so size describes the visible chip including its edge.
      const top=rows.findIndex(row=>/[123]/.test(row));
      const bottom=rows.findLastIndex(row=>/[123]/.test(row));
      const cols=[0,1,2,3].filter(x=>rows.some(row=>row[x]!=="0"));
      turns.push(rows.slice(top,bottom+1).map(row=>row.slice(cols[0],cols.at(-1)+1)));
      rows=rows.map((_,y)=>rows.map((_,x)=>rows[3-x][y]).join(""));
    }
    fragmentViews[name]={ink:fragmentInk[ink],turns};
  }
  const ORDERED = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const SPEECH = { safety: "Safety!", kyc: "Verify!", shield: "Shield!", agi: "AGI!", rate: "429!" };

  // Raised display type for the three cabinet readouts. Each number is a
  // five-bit row; draw the native dots without asking the browser to stroke text.
  const DISPLAY = {
    "0":[14,27,27,27,27,27,14], "1":[6,14,6,6,6,6,15], "2":[14,27,3,6,12,24,31],
    "3":[30,3,3,14,3,3,30], "4":[6,14,30,22,31,6,6], "5":[31,24,24,30,3,3,30],
    "6":[14,24,24,30,27,27,14], "7":[31,3,6,6,12,12,12], "8":[14,27,27,14,27,27,14],
    "9":[14,27,27,15,3,3,14], "$":[4,15,20,14,5,30,4], ".":[0,0,0,0,0,6,6],
    A:[14,27,27,31,27,27,27], B:[30,27,27,30,27,27,30], C:[15,24,24,24,24,24,15],
    D:[30,27,27,27,27,27,30], E:[31,24,24,30,24,24,31], I:[31,6,6,6,6,6,31],
    K:[27,27,30,28,30,27,27], L:[24,24,24,24,24,24,31], M:[17,27,31,31,27,27,27],
    N:[19,27,31,31,27,27,25], O:[14,27,27,27,27,27,14], R:[30,27,27,30,28,30,27],
    S:[15,24,24,14,3,3,30], T:[31,31,6,6,6,6,6], U:[27,27,27,27,27,27,14], X:[27,27,14,4,14,27,27],
    Y:[27,27,14,6,6,6,6], "!":[6,6,6,6,6,0,6], " ":[0,0,0,0,0,0,0]
  };

  function candles(tape, end, count) {
    const step = Math.max(end, 1) / count;
    const output = [];
    let next = 1;
    let close = tape[0].price;
    for (let i = 0; i < count; i++) {
      const open = close;
      let low = open;
      let high = open;
      const limit = (i + 1) * step + 1e-6;
      while (next < tape.length && tape[next].t <= limit) {
        close = tape[next++].price;
        low = Math.min(low, close);
        high = Math.max(high, close);
      }
      output.push({ open, close, low, high });
    }
    return output;
  }

  // Sample each portrait once on the final print grid. A white ink sample is
  // neutral in multiply, so the plate's two paper tones show through exactly.
  const newspaperInks = new Map();
  function newspaperInk(name, frame, box) {
    const key = name + "/" + frame;
    if (newspaperInks.has(key)) return newspaperInks.get(key);
    const sheet = document.createElement("canvas");
    sheet.width = Math.round(box.w * RENDER_SCALE);
    sheet.height = Math.round(box.h * RENDER_SCALE);
    const brush = sheet.getContext("2d");
    brush.imageSmoothingEnabled = false;
    const [width, height] = art[name].cell;
    brush.drawImage(images[name], frame * width, 0, width, height, 0, 0, sheet.width, sheet.height);
    // Color dodge divides each channel by (245, 229, 194), leaving a
    // three-level tolerance below the scanned paper white (248, 232, 197).
    brush.globalCompositeOperation = "color-dodge";
    brush.fillStyle = "rgb(10, 26, 61)";
    brush.fillRect(0, 0, sheet.width, sheet.height);
    newspaperInks.set(key, sheet);
    return sheet;
  }

  class ArenaRenderer {
    constructor(canvas, game, aimMarker = null) {
      this.ctx = canvas.getContext("2d", { alpha: false });
      this.ctx.imageSmoothingEnabled = false;
      this.game = game;
      this.needsFlashFallback = !("filter" in this.ctx);
      this.aimMarker = aimMarker;
      if (aimMarker) this.paintTo(aimMarker, () => this.reticle(7, 7));
      this.font = new Dario.PixelFont();
      this.crtOverlay = this.makeCRT();
      this.panels = new Map();
      this.shadows = new Dario.lighting.ShadowLayer();
      this.popupSurface = this.surface(W, H);
      this.battleSurface = this.surface(W,H);
      this.cacheCoverMasks(game.office.bands);
    }

    cacheCoverMasks(bandsByLane) {
      this.maskSource=bandsByLane;
      this.coverMasks = {};
      for (const [lane,bands] of Object.entries(bandsByLane)) {
        const mask = new Path2D();
        mask.rect(-W,-H,3*W,3*H);
        for (const {left,right,lip} of bands) mask.rect(left,lip+10,right-left,H);
        this.coverMasks[lane] = mask;
      }
    }

    surface(w, h) {
      const canvas = document.createElement("canvas");
      canvas.width = w * RENDER_SCALE;
      canvas.height = h * RENDER_SCALE;
      return canvas;
    }

    paintTo(surface, draw) {
      const main = this.ctx;
      const c = surface.getContext("2d");
      c.save();
      try {
        this.ctx = c;
        c.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
        c.imageSmoothingEnabled = false;
        c.clearRect(0, 0, surface.width / RENDER_SCALE, surface.height / RENDER_SCALE);
        draw.call(this);
      } finally {
        c.restore();
        this.ctx = main;
      }
    }

    // Rasterize the type and artwork at native resolution before transforming them together.
    popup(draw, sx, sy, angle = 0, drop = 0) {
      if (sx === 1 && sy === 1 && !angle && !drop) return draw.call(this);
      this.paintTo(this.popupSurface, draw);
      const c = this.ctx;
      c.save();
      c.translate(W / 2, H / 2 + drop);
      c.rotate(angle);
      c.scale(sx, sy);
      c.drawImage(this.popupSurface, -W / 2, -H / 2, W, H);
      c.restore();
    }

    // Integer world anchors, with nearest-neighbour sampling on the 3× output grid.
    rect(x, y, w, h, color) {
      const left = pixel(x), top = pixel(y);
      this.ctx.fillStyle = color;
      this.ctx.fillRect(left, top, Math.max(0, pixel(x + w) - left), Math.max(0, pixel(y + h) - top));
    }

    // Bresenham draws the same staircase for the warning edges, cables and beam.
    line(x1, y1, x2, y2, color, width = 1) {
      let x = pixel(x1), y = pixel(y1);
      const ex = pixel(x2), ey = pixel(y2);
      const dx = Math.abs(ex - x), dy = -Math.abs(ey - y);
      const sx = x < ex ? 1 : -1, sy = y < ey ? 1 : -1;
      const size = Math.max(1, pixel(width)), half = size >> 1;
      this.ctx.fillStyle = color;
      let error = dx + dy;
      while (true) {
        this.ctx.fillRect(x - half, y - half, size, size);
        if (x === ex && y === ey) break;
        const twice = 2 * error;
        if (twice >= dy) { error += dy; x += sx; }
        if (twice <= dx) { error += dx; y += sy; }
      }
    }

    text(value, x, y, size, color = "#f5f2df", align = "left", outline = null) {
      this.font.draw(this.ctx, translate(String(value)), pixel(x), pixel(y), size, color, align, outline);
    }

    display(value, x, y, dot, topInk, lowInk, maxWidth, align = "center") {
      const chars = [...String(value)];
      const columns = c => c === " " || c === "." || c === "!" ? 3 : 6;
      const cols = chars.reduce((n, c) => n + columns(c), 0) - 1;
      // One unit is one physical output pixel. Large combos can narrow by one dot.
      dot = Math.max(1, Math.min(dot, Math.floor(maxWidth * RENDER_SCALE / cols)));
      const c = this.ctx, m = c.getTransform();
      let left = Math.round(x * RENDER_SCALE + m.e - (align === "center" ? cols * dot / 2 : 0));
      const top = Math.round(y * RENDER_SCALE + m.f);
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      for (const ch of chars) {
        const rows = DISPLAY[ch];
        if (rows) {
          const compact = ch === "." || ch === "!";
          for (let j = 0; j < 7; j++) {
            c.fillStyle = j < 4 ? topInk : lowInk;
            for (let i = 0; i < 5; i++) {
              if (rows[j] & (16 >> i)) c.fillRect(left + (i - (compact ? 2 : 0)) * dot, top + j * dot, dot, dot);
            }
          }
        }
        left += columns(ch) * dot;
      }
      c.restore();
    }

    // Safari without Canvas filters can still composite local PNGs without pixel readback.
    flashFrame(source, frame, w, brightness, desaturate = 0) {
      const h = source.height;
      const canvas = this.flashCanvas ??= document.createElement("canvas");
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const c = canvas.getContext("2d");
      const draw = () => c.drawImage(source, frame*w, 0, w, h, 0, 0, w, h);
      c.save();
      c.clearRect(0, 0, w, h);
      c.globalCompositeOperation = "lighter";
      for (let gain = brightness; gain > 0; gain -= 1) {
        c.globalAlpha = Math.min(1, gain);
        draw();
      }
      if (desaturate) {
        c.globalCompositeOperation = "saturation";
        c.globalAlpha = desaturate;
        c.fillStyle = "#fff";
        c.fillRect(0, 0, w, h);
      }
      c.globalCompositeOperation = "destination-in";
      c.globalAlpha = 1;
      draw();
      c.restore();
      return canvas;
    }

    sprite(name, x, y, width, height, { frame = 0, mirror = false, uniformHeight = false, snap = pixel, ctx = this.ctx, blink = false } = {}) {
      let img = name==="popeBarrier" && images[name] ? this.pillarTexture() : images[name];
      if (!img) return false;
      const frames = loadedFrames[name] || art[name].frames;
      const cell = img.width / frames;
      if (uniformHeight) {
        const naturalWidth = height * cell / img.height;
        x += (width - naturalWidth) / 2;
        width = naturalWidth;
      }
      let index = clamp(Math.floor(frame), 0, frames - 1);
      if (blink && this.needsFlashFallback) {
        img = this.flashFrame(img, index, cell, 1.3);
        index = 0;
      }
      const c = ctx;
      const left = snap(x), top = snap(y), w = snap(width), h = snap(height);
      if (mirror) {
        c.save();
        c.translate(left + w, top);
        c.scale(-1, 1);
        c.drawImage(img, cell * index, 0, cell, img.height, 0, 0, w, h);
        const print=images[art[name].print];
        if(print)c.drawImage(print,cell*index,0,cell,img.height,0,0,w,h);
        c.restore();
        // Reprint only the already-painted badge inside the flipped button.
        const label=art[name].edgeGrip?.label?.[index];
        if(label){
          const [lx,ly,lw,lh]=label;
          c.drawImage(img,index*cell+lx,ly,lw,lh,
            left+w-(lx+lw)*w/cell,top+ly*h/img.height,lw*w/cell,lh*h/img.height);
        }
      } else {
        c.drawImage(img, cell * index, 0, cell, img.height, left, top, w, h);
      }
      return true;
    }

    cell(name, x, y, size, frame = 0, snap = pixel, outletSide = 0) {
      // Attach the first lit pixel on row 10 of each flash to the pen tip.
      if(outletSide){
        const u=[6.5,2.5,3.5,5.5][frame];
        this.sprite(name,x-size/2+outletSide*size*(11.5-u)/23,y-size/2+size/23,size,size,
          {frame,snap,mirror:outletSide<0});
        return;
      }
      this.sprite(name, x - size / 2, y - size / 2, size, size, { frame, snap });
    }

    tile(ctx, rows, colors, x, y) {
      rows.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
          const ink = colors[row[i]];
          if (ink) {
            ctx.fillStyle = ink;
            ctx.fillRect(x + i, y + j, 1, 1);
          }
        }
      });
    }

    panelTile(w,h,accent="#b0bac0") {
      const key = w + "/" + h + "/" + accent;
      let tile = this.panels.get(key);
      if (!tile) {
        tile = document.createElement("canvas");
        tile.width = w + 1;
        tile.height = h + 2;
        const c = tile.getContext("2d");
        const ink = (x, y, w, h, color) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
        ink(2, 3, w - 1, h - 1, "#0c1118");
        ink(1, 0, w - 2, h, "#101620");
        ink(0, 1, w, h - 2, "#101620");
        ink(1, 1, w - 2, h - 2, "#566879");
        ink(2, 1, w - 4, 1, accent);
        ink(1, 2, 1, h - 5, "#a4b7bb");
        ink(2, h - 3, w - 4, 2, "#2b3945");
        ink(w - 3, 3, 2, h - 5, "#354453");
        ink(3, 3, w - 6, h - 6, "#0a1119");
        ink(4, 4, w - 8, h - 8, "#18242e");
        for (let yy = 5; yy < h - 5; yy += 3) ink(4, yy, w - 8, 1, "#1b2931");
        const iron = [null, "#677780", "#87999f", "#263039", "#d0d7ce"];
        for (const xx of [1, w - 5]) for (const yy of [1, h - 5]) this.tile(c, RIVET, iron, xx, yy);
        this.panels.set(key, tile);
      }
      return tile;
    }

    panel(x, y, w, h, accent = "#b0bac0", destination = this.ctx) {
      destination.drawImage(this.panelTile(w,h,accent),pixel(x),pixel(y));
    }

    makeCRT() {
      const tile = document.createElement("canvas");
      tile.width = W * RENDER_SCALE;
      tile.height = H * RENDER_SCALE;
      const c = tile.getContext("2d");
      const mask = c.createImageData(tile.width, tile.height);
      for (let y = 0; y < tile.height; y++) {
        const wy = Math.floor(y / RENDER_SCALE);
        for (let x = 0; x < tile.width; x++) {
          const wx = Math.floor(x / RENDER_SCALE);
          const edge = ((wx - 240) / 240) ** 2 + ((wy - 135) / 135) ** 2;
          const density = Math.max(0, (edge - .64) * 10);
          const corner = ORDERED[(wy & 3) * 4 + (wx & 3)] < density ? 24 : 0;
          mask.data[(y * tile.width + x) * 4 + 3] = corner + (y % 6 === 3 ? 10 : 0);
        }
      }
      c.putImageData(mask, 0, 0);
      return tile;
    }

    backLayer(name,plane=name) {
      const p=this.game.project(0,0,plane);
      this.sprite(name,-9+p.x,-2+p.y,498,H+4,{snap:physical});
    }

    portrait(x, y, w, h) {
      const g=this.game;
      const frame=g.time<g.hitPoseUntil || g.time<g.jamUntil?2:g.player.power===100 || g.ultimateActive?3:g.firing?1:0;
      this.sprite(g.character.portrait,x,y,w,h,{frame});
    }

    stockGraph(x, y, w, h, detailed = false) {
      const g = this.game;
      const history = detailed ? g.tape : g.tape.filter(item => item.t >= Math.max(0, g.time - 22));
      const cutoff = detailed ? 0 : Math.max(0, g.time - 22);
      let before = OPEN_PRICE;
      for (const item of g.tape) {
        if (item.t >= cutoff) break;
        before = item.price;
      }
      const data = [{ t: 0, price: before }, ...history.filter(item => item.t >= cutoff).map(item => ({ t: item.t - cutoff, price: item.price }))];
      const count = detailed ? Math.min(48, Math.floor(w / 4)) : 24;
      const series = candles(data, g.time - cutoff, count);
      const min = detailed ? 0 : Math.max(0, Math.min(...data.map(item => item.price)) - 4);
      const peak = data.reduce((highest, item) => Math.max(highest, item.price), min+5);
      let max = peak+3, tick = 0;
      if (detailed) {
        // Four to five round price intervals, including rallies above the opening quote.
        const magnitude = 10 ** Math.floor(Math.log10(peak / 4));
        tick = magnitude * [1, 2, 2.5, 5, 10].find(n => n*magnitude >= peak/4);
        max = Math.ceil(peak/tick) * tick;
      }
      const yFor = value => y + h - 1 - (value - min) / (max - min) * (h - 2);
      if (!detailed) this.rect(x, y, w, h, "#102616");
      if (detailed) {
        for (let price = 0; price <= max; price += tick) {
          const yy = pixel(yFor(price));
          this.rect(x-2, yy, w+2, 1, price === 0 ? "#74604d" : "#75624b55");
          this.text("$" + price, x-4, yy-3, 6, "#473425", "right");
        }
      } else {
        for (let i = 0; i < 4; i++) this.rect(x, y + i*h/4, w, 1, "#203c22");
      }
      for (let i = 0; i < 7; i++) this.rect(x + i * w / 7, y, 1, h, detailed ? "#695c4922" : "#19351c");
      series.forEach((entry, i) => {
        const xx = Math.round(x + (i + .5) * w / count);
        const down = entry.close < entry.open;
        const color = detailed ? down ? "#2c5c39" : "#8f4d40" : entry.close > entry.open ? "#e5ac69" : "#a1df81";
        this.rect(xx, yFor(entry.high), 1, Math.max(1, yFor(entry.low) - yFor(entry.high) + 1), color);
        const top = yFor(Math.max(entry.open, entry.close));
        const body = detailed ? Math.max(3, Math.floor(w/count)-1) : 2;
        this.rect(xx - (body >> 1), top, body, Math.max(1, Math.round(Math.abs(yFor(entry.open) - yFor(entry.close)))), color);
      });
      if (detailed) {
        for (const [xx, value] of [[x, data[0].price], [x+w-1, g.stock]]) {
          const yy = pixel(yFor(value));
          this.rect(xx-1, yy-1, 3, 3, "#33251d");
        }
        this.text("OPEN", x, y+h+2, 5, "#614638");
        this.text("CLOSE", x+w, y+h+2, 5, "#614638", "right");
      }
      return max;
    }

    stockScreen() {
      const g = this.game;
      const c = this.ctx;
      c.save();
      const shift=g.project(0,0,"room");
      c.translate(physical(shift.x),physical(shift.y));
      // The steel bezel and its bolts belong to room.png. Only its glass lights up.
      const pct = Math.round((g.stock - OPEN_PRICE) / OPEN_PRICE * 100);
      const alarm=g.stock>=200;
      c.save();c.globalAlpha=.38+.48*(1+Math.sin(g.time*(alarm?17:3)))/2;
      c.fillStyle=alarm?"#ff6656":"#83cdae";c.fillRect(307,39,1,2/3);c.restore();
      this.rect(176, 23, 128, 19, "#091d26");
      const pulse=g.priceMove && g.time-g.priceMove.at<.8;
      const movement=g.priceMove?.amount;
      if(pulse && !g.reduced){
        c.save();c.globalAlpha=.22*(1-(g.time-g.priceMove.at)/.8);
        this.rect(237,23,65,19,movement<0?"#65f9b4":"#ff8860");c.restore();
      }
      this.stockGraph(179, 25, 54, 14);
      this.rect(181, 47, 118, 11, "#132432");
      this.rect(182, 47, 116, 1, "#668991");
      this.text("+$"+g.driftPerSec.toFixed(2)+"/s",207,49,6,g.escapedCount?"#ffb582":"#a5d8d2","center");
      this.rect(233,49,1,7,"#41656c");
      const change=pulse?(movement<0?"−$":"+$")+Math.abs(movement).toFixed(2):"目标 $0.00";
      this.text(change,266,49,6,pulse?movement<0?"#99ffc9":"#ff936c":"#ffdc94","center");
      this.rect(235, 25, 1, 14, "#2b4c33");
      const green = g.stock <= OPEN_PRICE;
      this.display("$" + (g.stock>0?Math.max(.01,g.stock):0).toFixed(2), 270, 23, 4,
        green ? "#c0ffdb" : "#ffdf9e", green ? "#67dfad" : "#ff9864", 65);
      this.text((pct > 0 ? "+" : "") + pct + "% OPEN:$83", 270, 34, 6, "#97c897", "center");
      if (g.circuitBreaker && Math.floor(g.time * 3) % 2) this.rect(176, 23, 128, 19, "#fa362318");
      c.restore();
    }

    heart(x, y, filled) {
      this.tile(this.ctx, HEART, filled ? [null, "#351d29", "#e95548", "#ffb799"] :
        [null, "#141b23", "#4a4249", "#62585f"], x, y);
    }

    meter(x, y, w, h, value, light, mid, shadow) {
      this.rect(x, y, w, h, "#090f18");
      const inside = pixel((w - 2) * clamp(value, 0, 1));
      this.rect(x + 1, y + 1, w - 2, h - 2, "#34414b");
      this.rect(x + 1, y + 1, inside, h - 2, mid);
      this.rect(x + 1, y + 1, inside, 1, light);
      this.rect(x + 1, y + h - 2, inside, 1, shadow);
    }

    hud() {
      const g = this.game;
      const lastLife=g.player.hp===1;
      const accent=lastLife?"#ff8e79":g.character.accent;
      this.panel(4, 233, 90, 33,accent);
      this.rect(7,236,27,27,accent);
      this.rect(8, 237, 25, 25, "#080e16");
      this.rect(9,238,23,23,lastLife?"#602534":"#152d3f");
      this.portrait(9, 238, 23, 23);
      if ([...g.character.name].every(ch => DISPLAY[ch])) {
        this.display(g.character.name, 37, 237, 3, "#fff5d9", g.character.accent, 48, "left");
      } else this.text(g.character.name, 37, 236, 9, g.character.accent);
      for (let i = 0; i < g.character.maxHp; i++) this.heart(37 + i * (g.character.maxHp===5?7:9), 247, g.player.hp > i);
      this.text(g.player.hp + "/" + g.character.maxHp, 86, 246, 7, lastLife?"#ff9a86":"#e0e8cf", "right");
      const power = Math.floor(g.player.power);
      const ready=power>=100 && !g.ultimateActive;
      this.text("ULT " + power + "%",37,254,6,ready?"#fffaaf":"#f7c898");
      this.meter(37,261,50,4,power/100,"#ffe393",ready?"#ffe078":"#eba149","#a26335");
      if(g.mode==="arena" && !g.kyc)this.ultimateHud(power);
      this.panel(387, 233, 89, 33, g.combo>=5?"#ffce78":"#81b5bb");
      this.display("COMBO X" + g.combo, 431, 238, 5, "#ffe2a3", "#e7a761", 77);
      const bar = g.combo ? ((g.combo - 1) % 5) + 1 : 0;
      this.text("嘉宾 " + bar + "/5", 393, 253, 7, "#cceade");
      for (let i = 0; i < 5; i++) this.meter(440 + i * 6, 254, 5, 6, i < bar ? 1 : 0, "#cbefaa", "#82ba70", "#4d825a");
      if(g.time<g.rateUntil)this.text("429  "+(g.rateUntil-g.time).toFixed(1)+"s",8,208,8,"#e4acff","left","#221532");
      this.tokenHud();
      if(g.character.id!=="claude")this.skillHud();
      if(g.needsCredit && !g.kyc && !g.closingPhone && g.drySince!==null)this.creditHud();
      if(g.mode==="arena" && Number.isFinite(g.timeLeft))this.closingClock();
    }

    creditHud(){
      const g=this.game,{x,y,w,h,amount,cost}=Dario.CREDIT;
      const wait=g.creditWait,ready=wait<=1e-8;
      const color=ready?"#ffcf7a":"#b8c5d2";
      this.panel(x,y,w,h,color);
      this.cell("deskItems",x+13,y+10,18,3);
      this.text(ready?(g.touch?"补仓 ":"E 补仓 ")+amount+"  /  +$"+cost:"补仓冷却 "+wait.toFixed(1)+"s",x+25,y+6,7,color);
    }

    ultimatePanelWidth(){
      const g=this.game;
      // Allow the longer names and the countdown to fit at native bitmap scale.
      return g.ultimateActive && (g.character.id==="deepseek" ||
        (g.character.id==="gemini" && globalThis.DarioLocale?.en))?104:90;
    }

    ultimateHud(power){
      const g=this.game,active=g.ultimateActive;
      let line,color="#ffe197";
      if(active){
        const name=g.character.id==="gpt"?"防御姿态":g.character.ultimateName;
        line=g.sweep?name+" · 发动中":name+" "+Math.max(.1,g.skillUntil-g.time).toFixed(1)+"s";
        color=g.character.accent;
      }else if(power>=100){
        line=g.touch?"大招已就绪":"空格 / 右键 开大";
      }else if(g.ultimateHeld || g.time<g.ultimateHintUntil){
        line=(g.ultimateHeld?"按住 · 还差 ":"还差 ")+(100-power)+"%";
        color="#ffc5a3";
      }else return;
      const width=this.ultimatePanelWidth();
      this.panel(4,218,width,15,color);
      this.text(line,4+width/2,221,7,color,"center");
    }

    skillHud(){
      const g=this.game,ch=g.character,active=g.time<g.skillUntil;
      const c=this.ctx,accent=active?"#ffdc80":ch.accent;
      c.save();
      if(g.aim.x<119 && g.aim.y<67)c.globalAlpha*=.33;
      this.panel(4,33,114,21,accent);
      this.sprite("skillIcons",7,35,17,17,{frame:ch.id==="deepseek"?3:ch.icon});
      if(ch.id==="gpt"){
        const jam=g.time<g.jamUntil;
        this.text(jam?"停射 "+(g.jamUntil-g.time).toFixed(1)+"s":active?"骑士甲 · 无污染":"污染 "+Math.floor(g.pollution)+"%",
          27,36,7,jam?"#ff9685":accent);
        this.meter(27,46,85,5,g.pollution/100,"#e6fbff",g.pollution>75?"#ed6559":"#439ed7","#244565");
      }else if(ch.id==="deepseek"){
        const phase=(g.lightClock+1e-9)%15,hand=phase*Math.PI*2/15;
        this.line(15.5,43.5,15.5+5*Math.sin(hand),43.5-5*Math.cos(hand),"#fb5e36",1);
        const next=(phase<3.75?3.75:phase<11.25?11.25:18.75)-phase;
        this.text(active?"自动连射":g.night?"夜间 +45%":"白天 −25%",27,39,7,accent);
        this.text(active?"免费":next.toFixed(1)+"s",112,39,7,"#fff5d9","right");
      }else{
        for(const m of g.twins)this.text(m.hp?m.name+" ×"+m.hp:(m.respawnAt-g.time).toFixed(1)+"s",27+m.i*45,39,8,m.hp?accent:"#ff9973");
      }
      c.restore();
    }

    closingClock() {
      const g=this.game, c=this.ctx, left=g.timeLeft, seconds=Math.ceil(left);
      const red=left<=10, amber=left<=20;
      const ink=red?"#ff7d6b":amber?"#ffd275":"#e2f3f8";
      const edge=red && Math.floor(left*4)%2===0?"#ffe3b4":amber?ink:"#779da9";
      const x=382,y=4,w=94,h=30;
      const clock=String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");
      c.save();
      if(g.aim.x>=x-6 && g.aim.y<=y+h+10)c.globalAlpha*=.33;
      this.panel(x,y,w,h,edge);
      this.cell("deskItems",x+15,y+10,15,2);
      this.text("收盘",x+15,y+18,6,ink,"center");
      this.text(clock,x+w-6,y+5,15,ink,"right");
      this.meter(x+27,y+22,55,4,left/60,ink,red?"#ff7565":amber?"#e3b255":"#70c4b7","#38616c");
      c.restore();
    }

    tokenHud() {
      const g=this.game,t=g.tokens;
      const api=t.kind==="api",extra=g.character.id==="claude"?0:20;
      const c=this.ctx, x=4,y=4,w=114,h=30;
      const gold="#ffd275",pink="#fd6fa8",war=g.priceWarUntil>g.time,worn=t.degradation>1;
      const empty=api?!g.freeBurst && t.balance<=0:t.weekly<=0;
      c.save();
      if(g.mode==="arena" && g.aim.x<x+w && g.aim.y<y+h+extra+12)c.globalAlpha*=.33;
      this.panel(x,y,w,h,empty?(Math.floor(g.time*4)%2?"#e96765":"#ff9e8d"):war?gold:"#779da9");

      const bar=(offset,label,value,right,mid,light,shadow)=>{
        const bx=x+18,by=y+offset,bw=66,bh=9;
        this.text(label,x+4,by+1,6,"#edf2ef");
        this.text(right,x+w-4,by+1,6,empty?"#ff9c90":light,"right");
        this.meter(bx,by,bw,bh,value,light,mid,shadow);
        const fill=Math.round((bw-2)*clamp(value,0,1));
        // Keep eight coloured rows inside the nine-pixel track, including its lower bevel.
        if(fill)this.rect(bx+1,by+bh-1,fill,1,shadow);
        if(worn && fill>0){
          c.save();c.beginPath();c.rect(bx+1,by+1,fill,bh-1);c.clip();
          for(let row=0;row<bh-1;row++){
            for(let col=-6;col<bw;col+=8)this.rect(bx+1+col+row,by+1+row,2,1,"#ffc574");
          }
          c.restore();
        }
        if(war && fill)this.rect(bx+1+Math.floor(g.time*20)%fill,by+1,1,bh-2,gold);
      };
      if(api){
        this.text("API 余额",x+5,y+5,7,"#e1f2ff");
        this.text(g.freeBurst?"零消耗":"每发 "+Number(g.tokenCost.toFixed(3)),x+w-5,y+5,6,g.freeBurst?"#86ffe6":war?gold:"#c1dcf3","right");
        bar(17,"余",t.balance/t.balanceMax,Number(t.balance.toFixed(3)).toString(),worn?"#ab437e":"#447bb6",worn?pink:"#a9e9ff",worn?"#762c58":"#264c84");
      }else{
        const until=g.office.live?((1-t.progress)*g.office.period).toFixed(1)+"s":"--";
        // Keep a fractional debit visible, even on GPT's first shot.
        const percent=t.weekly/t.weeklyMax*100;
        const shown=percent>0?Math.max(.1,Number(percent.toFixed(1))):0;
        bar(6,"周",t.weekly/t.weeklyMax,shown+"%",worn?"#a03e74":"#41947a",worn?pink:"#a4e6b3",worn?"#792b58":"#246850");
        bar(17,"5H",t.fiveHour/t.fiveHourMax,until,worn?"#ab437e":"#398797",worn?pink:"#a1e4ed",worn?"#762c58":"#276673");
        g.office.racks.forEach((s,i)=>this.rect(x+18+5*i,y+2,3,2,s.hp?"#78e4c1":"#455362"));
      }
      if(war){
        const run=Math.floor(g.time*47)%(w-12);
        this.rect(x+4+run,y,8,1,"#fff5b9");this.rect(x+w-12-run,y+h-1,8,1,gold);
      }
      if(t.resetAt!=null && g.time-t.resetAt<.55){
        const pulse=(g.time-t.resetAt)/.55;
        c.save();c.globalAlpha*=1-pulse;
        const a=Math.round((w/2-2)*pulse),b=Math.round((h/2-2)*pulse);
        const cx=x+w/2,cy=y+h/2;
        this.rect(cx-a,cy-b,2*a,1,"#ffc9e4");this.rect(cx-a,cy+b,2*a,1,"#ffc9e4");
        this.rect(cx-a,cy-b,1,2*b,"#ffc9e4");this.rect(cx+a,cy-b,1,2*b,"#ffc9e4");c.restore();
      }
      let cursor=x;
      const badge=(caption,color,remaining)=>{
        caption=translate(caption);
        // Six-point bitmap text advances 4 logical pixels per Latin glyph, 8 per CJK glyph.
        const width=8+Array.from(caption).reduce((n,ch)=>n+(ch.charCodeAt(0)<128?4:8),0);
        if(cursor<314 && cursor+width>168)cursor=314;
        const by=y+h+extra+1;
        this.rect(cursor,by+1,width,9,"#18252c");this.rect(cursor+1,by,width-2,1,color);
        this.text(caption,cursor+4,by+1,6,color);
        if(remaining!=null)this.rect(cursor+2,by+9,Math.max(1,(width-4)*remaining),1,color);
        cursor+=width+4;
      };
      if(empty)badge(api?"余额用尽":"额度归零","#ff857f");
      else if(!api && !g.office.live)badge("机柜全毁 · 停刷","#ff857f");
      else if(!api && t.fiveHour<=0)badge("刷新中","#ffd185");
      if(worn)badge("不耐用",pink);
      if(war)badge("价格战 "+(g.priceWarUntil-g.time).toFixed(1)+"s",gold,(g.priceWarUntil-g.time)/8);
      if(g.fastUntil>g.time)badge("射速×2 "+(g.fastUntil-g.time).toFixed(1)+"s",gold,(g.fastUntil-g.time)/5);
      c.restore();
    }

    enemy(enemy) {
      const g = this.game;
      const { width, height, type } = enemy;
      if(this.maskSource!==g.office.bands)this.cacheCoverMasks(g.office.bands);
      const view = g.enemyView(enemy);
      const { x, y, atlas, frame, mirror, pose, beat } = view;
      const gloomy = pose === "sad" && g.stock < 50;
      const c = this.ctx;
      c.save();
      if (enemy.zone!=="air" && enemy.dead > .25) c.globalAlpha = 1 - clamp((enemy.dead - .25) / .26, 0, 1);
      if (enemy.perch) {
        // Admit the sprite into the top bevel; the actual prop supplies the final occluding edge.
        const lip=g.coverY(enemy);
        c.beginPath(); c.rect(-W,-H,3*W,H+lip+3); c.clip();
      } else if (this.coverMasks[enemy.zone] && !(enemy.type!=="agi" && enemy.dead && enemy.chargeHitAt != null)) {
        const camera = c.getTransform();
        this.applyPlane(ZONE_LAYER[enemy.zone]);
        c.clip(this.coverMasks[enemy.zone],"evenodd");
        c.setTransform(camera);
      }
      const cell = art[atlas].cell;
      const speaking=type==="milkFrog" && frame===11;
      this.sprite(speaking?"frogSpeech":atlas, view.left, view.top, cell ? cell[0] * view.scale : width,
        cell ? cell[1] * view.scale : height, { frame:speaking?enemy.mouth:frame, mirror, uniformHeight: !cell, snap:physical });
      if (type==="superman" && enemy.dead) {
        const cheek=g.flyerPoint(enemy,art.superman.eyes[frame][0],frame);
        for(let i=0;i<6;i++){
          const t=(enemy.dead*1.8+i/6)%1, side=i%2?1:-1;
          const tx=cheek.x+side*(4+t*11), ty=cheek.y-t*(23+enemy.dead*17);
          this.rect(tx,ty,2,3,"#6dc8fb");this.rect(tx,ty,1,1,"#edfeff");
        }
      }
      if (gloomy && images[atlas]) {
        const head = art[atlas].boxes?.[frame]?.head;
        const face = head && { eyeX: head[0]+head[2]/2, eyeY: head[1]+head[3]*.53, hairY: head[1] };
        this.sadEffects(atlas, cell ? view.left+cell[0]*view.scale/2 : x, view.top, cell ? cell[1] * view.scale : height,
          mirror, beat, g.stock < 20, face);
      } else if (type === "runner" && pose === "sad" && beat % 9 < 6) {
        const head = g.headbox(enemy, view);
        this.tile(c, DROP, SWEAT_INK, head.x + (mirror ? head.w : 0), head.y + beat % 3);
      }
      if (pose === "cry" && (!enemy.lastGleam || !images.quoteHit)) {
        const eye = y + height * .23;
        const hitAge = enemy.dead || (.4 - enemy.hit);
        if (hitAge < .25) {
          const frame = Math.floor(hitAge * art.impact.frames / .25);
          const point = enemy.impactPoint || { x, y: eye + height * .15 };
          this.cell("impact", point.dx == null ? point.x : x + point.dx, point.dy == null ? point.y : y + point.dy, Math.round(29 * ZONE_DEPTH[enemy.zone]), frame);
        }
      }
      c.restore();
      const talking = pose === "taunt" ? (enemy.tauntLine || "Miss~") :
        !enemy.dead && pose !== "cry" && enemy.speakUntil > g.time ? SPEECH[type] : null;
      if (talking) {
        const head = g.headbox(enemy, view);
        const horn=art[atlas].hornTips?.[frame];
        const speakerX=horn ? view.left+(mirror ? cell[0]-horn[0] : horn[0])*view.scale : head.x+head.w/2;
        const speakerY=horn ? head.y : head.y+head.h/2;
        this.bubble(talking, speakerX, speakerY);
      }
    }

    bubble(words, faceX, faceY) {
      words=translate(words);
      const size = 8;
      const dot = Math.round(size * RENDER_SCALE / (/[^\x00-\x7F]/.test(words) ? 12 : 9));
      const advance = Array.from(words, c => this.font.characters.get(c)?.advance || 6).reduce((a,b) => a+b, 0);
      const w = Math.ceil(advance * dot / RENDER_SCALE) + 8, h = 13;
      const right = faceX + w + 10 < W;
      const x = clamp(pixel(right ? faceX + 7 : faceX - w - 7), 1, W - w - 1);
      const y = clamp(pixel(faceY - h - 4), 1, H - h - 7);
      const ink = "#000000", paper = "#fffdf0";
      this.rect(x + 2, y, w - 4, h, ink);
      this.rect(x, y + 2, w, h - 4, ink);
      this.rect(x + 1, y + 1, w - 2, h - 2, ink);
      this.rect(x + 2, y + 1, w - 4, h - 2, paper);
      this.rect(x + 1, y + 2, w - 2, h - 4, paper);
      const tip = right ? x + 5 : x + w - 6;
      for (let row = 0; row < 5; row++) {
        const left = right ? tip - row : tip - 5 + row;
        this.rect(left, y + h - 1 + row, 6 - row, 1, ink);
        if (row < 4) this.rect(left + 1, y + h - 1 + row, 4 - row, 1, paper);
      }
      this.text(words, x + w / 2, y + 3, size, ink, "center");
    }

    sadEffects(atlas, x, y, height, mirror, beat, shaking, face) {
      const { eyeX, eyeY, hairY } = face || art[atlas].sadFace;
      const img = images[atlas], cellWidth = img.width / art[atlas].frames;
      const scale = height / img.height;
      const eye = pixel(x + (eyeX - cellWidth / 2) * scale * (mirror ? -1 : 1));
      const cloudX = eye - 4;
      const cloudY = pixel(y + hairY * scale) - 8;
      this.tile(this.ctx, GLOOM_CLOUD, CLOUD_INK, cloudX, cloudY);
      const drip = beat % 10;
      if (drip < 6) this.tile(this.ctx, DROP, SWEAT_INK, cloudX + 6, cloudY + 4 + (drip >> 1));
      const tear = beat % 17;
      if (shaking && tear < 5) {
        const side = Math.floor(beat / 17) % 2 ? 1 : -1;
        this.tile(this.ctx, DROP, TEAR_INK, eye + side, pixel(y + eyeY * scale) + 1 + tear);
      }
    }

    bossMeter(boss) {
      const color=boss.variant==="pope"?"#ffdb9e":"#ffb78d";
      this.panel(346,36,130,22,color);
      this.text(boss.variant==="pope"?"教皇达里奥":"王冠达里奥",352,40,7,color);
      this.text(Math.ceil(100*boss.hp/boss.maxHp)+"%",469,40,7,"#ffeac0","right");
      this.meter(352,49,118,6,boss.hp/boss.maxHp,"#ffd190","#e57c53","#9e4538");
    }

    // A short, signed camera impulse, relative to the actual takeoff or
    // contact, independent of the clock phase of ordinary combat shake.
    frogShake(){
      const {frog,reduced}=this.game,kick=frog?.kick;
      if(reduced || !kick)return;
      // Preserve the first impulse for one 30 Hz frame, then rebound.
      // Low frame rates otherwise sometimes sample only the zero crossing.
      const age=frog.age-kick.at,hold=.032;
      if(age<0 || age>=kick.duration)return;
      const u=Math.max(0,age-hold)/(kick.duration-hold);
      const bounce=u<.3 ? .22+.78*Math.cos(Math.PI*u/.3) : -.56*((1-u)/.7)**1.6;
      this.ctx.translate(physical(frog.facing*kick.strength*.35*(1-u)*Math.cos(8*u)),
        physical(kick.strength*bounce));
    }

    frogPuffs(frog) {
      const p=frog.puff,g=this.game;
      if(!p)return;
      const u=(frog.age-p.at)/p.duration;
      if(u<0 || u>=1)return;
      const leap=p.kind==="leap",frame=Math.floor(4*u);
      // Leave the burst at the contact point even as the frog moves away.
      // The sill, roof, mullions and props cover it just like the character.
      const w=(leap?44:p.kind==="settle"?36:28)*(g.reduced?.72:1);
      const h=w*128/96;
      for(const side of [-1,1]){
        const anchor=p.x+side*w*(leap?.38:1);
        const floor=clamp(g.roofY(anchor)+2,116,137);
        const {x,y}=g.project(anchor,floor,"skyline");
        this.sprite("frogPuffs",x+side*u*10-w/2,y-h-u*9,w,h,
          {frame:frame+(leap?4:0),mirror:side<0,snap:physical});
      }
    }

    frogMeter(frog) {
      // The stock ticker and the regular boss meter occupy the adjacent cells.
      const center=frog.stopX<240?143:324;
      this.rect(center-22,32,44,13,"#111e29");
      this.text("奶里奥.蛙",center,32,7,"#ffdf88","center");
      this.meter(center-21,41,42,4,frog.hp/frog.maxHp,"#ffe7a1","#fab843","#bd6c2e");
    }

    warning(projectile) {
      const {top,foot,bottom}=Dario.LANDING_ZONE;
      const wall=projectile.type==="wall";
      const cx=wall?clamp(projectile.toX,155,325):projectile.toX, blue=projectile.type==="kyc", violet=projectile.type==="rate";
      const light=blue?"#a3e9ff":violet?"#ead0ff":wall?"#ffe1a0":"#ffad90";
      const edge=blue?"#55bfe7":violet?"#b68bde":wall?"#d8944a":"#e67862";
      const tint=blue?"#51b7ee":violet?"#b48be4":wall?"#b6823d":"#fa8064";
      const progress=clamp(projectile.age/projectile.duration,0,1);
      const wave=top+Math.floor(progress*(bottom-top));
      const c=this.ctx;
      c.save();
      for (let y=top;y<=bottom;y++) {
        const half=Dario.warningHalfWidth(projectile,y);
        // Include exactly the physical pixel centres inside the gameplay interval.
        const left=Math.ceil((cx-half)*RENDER_SCALE-.5)/RENDER_SCALE;
        const right=(Math.floor((cx+half)*RENDER_SCALE-.5)+1)/RENDER_SCALE;
        const width=right-left;
        c.globalAlpha=.36;
        c.fillStyle="#18232c";
        c.fillRect(left,y,width,1);
        c.globalAlpha=y<=wave ? .45+.16*progress : .13;
        c.fillStyle=tint;
        c.fillRect(left,y,width,1);
        c.globalAlpha=1;
        c.fillStyle=y===foot || progress>.82 ? light : edge;
        if (y===top || y===bottom) c.fillRect(left,y,width,1);
        else {
          const tick=y===foot?4:1;
          c.fillRect(left,y,tick,1);
          c.fillRect(right-tick,y,tick,1);
          if(y===wave || (y===wave-1 && progress>.2)) {
            c.globalAlpha=y===wave ? .95 : .46;
            c.fillRect(left+tick,y,width-2*tick,1);
          }
        }
      }
      c.restore();
      const label = {kyc:"! KYC !", rate:"! 429 !", wall:"! WALL !", sweep:"! REDLINE !"}[projectile.type] || "! BAN !";
      this.text(label,cx,top+2,7,light,"center","#28313e");
    }

    wavePose(burst,age) {
      const mouth=this.game.project(burst.x,burst.y,burst.plane);
      const t=clamp(age/.48,0,1), approach=Math.min(1,age/.135);
      const depth=approach**1.45, follow=clamp((age-.135)/.345,0,1);
      const direction=burst.rightward?1:-1;
      const impactX=mouth.x+direction*Math.max(12,direction*(burst.aimX-mouth.x));
      const startWidth=8*burst.height/76;
      const width=startWidth+(124-startWidth)*depth+120*follow;
      return {x:mouth.x+(impactX-mouth.x)*depth+direction*32*follow,
        y:mouth.y+(Dario.LANDING_ZONE.foot-43-mouth.y)*depth+45*follow,
        width, frame:Math.min(3,Math.floor(t*4)), mirror:direction<0};
    }

    hornWave(burst) {
      const age=this.game.time-burst.at;
      if (age<0 || age>=.48) return;
      const {x,y,width,frame,mirror}=this.wavePose(burst,age);
      const c=this.ctx;c.save();
      c.globalAlpha*=Math.min(1,(.48-age)/.09);
      c.translate(physical(x),physical(y));c.scale(mirror?-1:1,1);
      c.drawImage(images.bomb,frame*144,0,144,144,-width/2,-width/2,width,width);
      c.restore();
    }

    flightPose(p,t) {
      const start=this.game.project(p.fromX,p.fromY,ZONE_LAYER[p.zone]);
      const depth=t**(p.type==="sweep"?1.65:1.75), arc={ban:27,kyc:24,rate:30,wall:36,stamp:32,sweep:0}[p.type];
      const x=start.x+(p.toX-start.x)*depth;
      const y=start.y+(Dario.LANDING_ZONE.foot-start.y)*depth-Math.sin(Math.PI*t)*arc;
      const key={kyc:"form",rate:"rateCard",wall:"wall",
        stamp:p.pope?"popeEdict":"ban",sweep:p.pope?"popeBeam":"redline"}[p.type] || "ban";
      const base=p.type==="stamp"?65:["wall","sweep"].includes(p.type)?75:29;
      // Match the folded board’s opaque span to the deployed gate at impact.
      const landingWidth=p.type==="wall" ? 80*art.wall.cell[0]/art.wall.inkWidth : base*(p.type==="sweep"?1:1.65);
      const width=base*p.depth+(landingWidth-base*p.depth)*depth;
      const [sw,sh]=art[key].cell;
      const tilt={kyc:.27*Math.sin(t*Math.PI*2.4),rate:.62*Math.sin(t*Math.PI*2.1),
        wall:-.25*Math.sin(t*Math.PI),ban:.13*(1-t),stamp:.09*(1-t)}[p.type] || 0;
      return {x,y,width,height:width*sh/sw,tilt,key};
    }

    projectile(p) {
      const t=clamp(p.age/p.duration,0,1);
      const draw=(at,alpha)=>{
        const {x,y,width,height,tilt,key}=this.flightPose(p,at);
        const c=this.ctx;c.save();c.globalAlpha*=alpha;
        c.translate(physical(x),physical(y));c.rotate(tilt);
        this.sprite(key,-width/2,-height/2,width,height,{snap:physical});c.restore();
      };
      if (p.type==="rate" && t>.08) {draw(t-.07,.17);draw(t-.035,.33);}
      draw(t,1);
    }

    // Sample the unfolding steel frame on its native grid so the new rows
    // have the same 2x2 screen pixels as the fully extended barricade.
    openingWall(step) {
      this.openingWalls ??= [];
      if (this.openingWalls[step]) return this.openingWalls[step];
      const [w,h]=art.wallZone.cell;
      const frame=this.surface(w/RENDER_SCALE,h/RENDER_SCALE);
      const ctx=frame.getContext("2d");
      const raised=[22,41,57][step];
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(images.wallZone,0,h-raised,w,raised);
      this.openingWalls[step]=frame;
      return frame;
    }

    trackBarriers() {
      const g=this.game;
      for (const effect of g.wallBreaks) {
        const frame=Math.min(3,Math.floor((g.time-effect.at)/.09));
        this.sprite("wallBreak",effect.left,218,effect.right-effect.left,44,{frame,snap:physical});
      }
      for (const z of g.wallZones) {
        const remaining=z.until-g.time,w=z.right-z.left,c=this.ctx;c.save();
        if (remaining<.8 && Math.floor(remaining*13)%2===0) c.globalAlpha*=.38;
        const step=Math.min(3,Math.floor((4-remaining+.000001)/.04));
        if (step<3) {
          c.drawImage(this.openingWall(Math.max(0,step)),physical(z.left),218,w,44);
          c.restore();
          continue;
        }
        this.sprite("wallZone",z.left,218,w,44,{snap:physical});
        this.meter(z.left+34,238,12,3,remaining/4,"#ffe7aa","#dbac60","#865127");
        c.restore();
      }
    }

    // A four-logical-pixel gutter accommodates rear-foot parallax without
    // clipping the edge of a cel or sampling its neighbour.
    neutralPillars() {
      if (this.registeredPillars) return this.registeredPillars;
      const {cell:[w,h],frames,density}=art.popeBarrier;
      const stride=w+4*density;
      const sheet=this.surface(stride*frames/RENDER_SCALE,h/RENDER_SCALE);
      const ctx=sheet.getContext("2d");
      ctx.imageSmoothingEnabled=false;
      for (let f=0;f<frames;f++) ctx.drawImage(images.popeBarrier,f*w,0,w,h,f*stride,0,w,h);
      this.registeredPillars=sheet;
      return sheet;
    }

    // Reproject the rear footing with the counter's vertical parallax. Keep the
    // near facade fixed; the inner wall recedes along the same two VP rays.
    pillarTexture() {
      const neutral=this.neutralPillars();
      const {density,frames:count}=art.popeBarrier;
      const offset=Math.round(this.game.planeMatrix("front").y*density);
      if (!offset) return neutral;
      if (this.pillarCameraRow===offset) return this.cameraPillars;
      const w=neutral.width/count,h=neutral.height;
      const sheet=this.cameraPillars ??= this.surface(w*count/RENDER_SCALE,h/RENDER_SCALE);
      const ctx=sheet.getContext("2d");
      ctx.imageSmoothingEnabled=false;
      ctx.clearRect(0,0,sheet.width,sheet.height);
      const nearX=Math.round(127*density), farX=w-4*density-1;
      const frontCap=Math.round((224-182)*density), farCap=Math.round((195-182)*density);
      const backCapShift=Math.round(offset*(195-140)/(225.5-140));
      const projectedFarX=farX+Math.round(offset*(127-240)/(270-140));
      for(let f=0;f<count;f++){
        const frameX=f*w;
        ctx.drawImage(neutral,frameX,0,nearX,farCap,frameX,0,nearX,farCap+backCapShift);
        ctx.drawImage(neutral,frameX,farCap,nearX,frontCap-farCap,
          frameX,farCap+backCapShift,nearX,frontCap-farCap-backCapShift);
        ctx.drawImage(neutral,frameX,frontCap,nearX,h-frontCap,frameX,frontCap,nearX,h-frontCap);
        // Each sampled column is a vertical on the side wall. Scale it about the horizon.
        for(let x=nearX;x<w;x++){
          const u=clamp((x-nearX)/(projectedFarX-nearX),0,1);
          const sx=x<=projectedFarX ? nearX+Math.round(u*(farX-nearX)) : farX+x-projectedFarX;
          if(sx>=w)break;
          const depth=density*(130-44.5*u), scale=1+u*offset/depth;
          const horizon=(140-182)*density;
          const top=Math.round(horizon*(1-scale)), bottom=Math.round(horizon+(h-horizon)*scale);
          ctx.drawImage(neutral,frameX+sx,0,1,h,frameX+x,top,1,bottom-top);
        }
      }
      this.pillarCameraRow=offset;
      return sheet;
    }

    pillarLight(t, strength) {
      const c=this.ctx;
      // The footprint is a foreshortened octagon on the floor, under the descending light.
      c.save();
      c.globalAlpha=.24*strength;
      for (let y=0;y<260;y+=3){
        const u=y/260, center=114+5*u, half=4+9*u;
        this.rect(center-half,y,2*half,3,"#d94826");
        this.rect(center-half*.38,y,half*.76,3,"#ffce68");
      }
      c.globalAlpha=.82*strength;
      this.line(114,0,119,259,"#fff2b0");
      const ring=clamp(t,0,1), rx=7+ring*72, ry=1+ring*9;
      const corners=[[-1,0],[-.65,-.75],[0,-1],[.65,-.75],[1,0],[.65,.75],[0,1],[-.65,.75]];
      for(let i=0;i<corners.length;i++){
        const [x,y]=corners[i], [u,v]=corners[(i+1)%corners.length];
        this.line(119+x*rx,258+y*ry,119+u*rx,258+v*ry,"#ffdf7d");
      }
      c.restore();
    }

    shatterPillar(frame, age, silhouette=false) {
      const c=this.ctx;
      let texture=this.pillarTexture();
      const {density,frames}=art.popeBarrier, w=texture.width/frames, h=texture.height;
      const t=clamp(age/Dario.POPE_SEAL.breakTime,0,1);
      c.save();
      c.globalAlpha=silhouette?1:1-t;
      if (!silhouette && age<.075) {
        if (!this.needsFlashFallback) c.filter="brightness(3.8) saturate(.12)";
        else {
          texture=this.flashFrame(texture,frame,w,3.8,.88);
          frame=0;
        }
      }
      // Each fragment retains the pixels of the animation cel visible at release.
      for (let row=0;row<3;row++) for (let col=0;col<5;col++) {
        const dx=(col-2)*(8+row)*t;
        const dy=36*t*t-(3-row)*(6+col%2*5)*t;
        const sx=Math.round(col*w/5), sw=Math.round((col+1)*w/5)-sx;
        const width=sw/density;
        c.drawImage(texture,frame*w+sx,row*h/3,sw,h/3,
          physical(sx/density+dx),physical(H-h/density+row*h/(3*density)+dy),width,h/(3*density));
      }
      if (!this.needsFlashFallback) c.filter="none";
      if (!silhouette) for (let i=0;i<17;i++) {
        const x=8+(i*41)%(w/density-12)+Math.sin(i+4*t)*7*t;
        const y=265-(i*11)%31-t*(22+i%5*6);
        this.rect(x,y,i%3===0?2:1,i%2+1,i%3===0?"#e05035":"#ffe6a8");
      }
      c.restore();
    }

    popePillars() {
      const g=this.game, c=this.ctx, seal=Dario.POPE_SEAL;
      const boss=g.popeBarrier || g.enemies.find(e=>e.variant==="pope" && !e.consecrated && !e.dead && !e.gone && e.age>=seal.beamAt);
      const broken=g.time-g.popeBreakAt;
      if ((!boss && broken>=seal.breakTime) || !images.popeBarrier) return;
      const age=boss?.age ?? 0, landed=age-seal.landAt;
      const frame=boss ? Math.floor(Math.max(0,landed)/seal.frameTime)%4 : g.popeBreakFrame;
      c.save();
      c.setTransform(RENDER_SCALE,0,0,RENDER_SCALE,0,0);
      for (const right of [false,true]) {
        c.save();
        if (right) {c.translate(W,0);c.scale(-1,1);}
        if (!boss) {
          this.shatterPillar(frame,broken);
        } else {
          if (age>=seal.dropAt) {
            const fall=clamp((age-seal.dropAt)/(seal.landAt-seal.dropAt),0,1);
            const lift=1-fall*fall;
            c.globalAlpha=fall;
            const texture=this.pillarTexture(), {density,frames}=art.popeBarrier;
            const width=texture.width/frames/density, height=texture.height/density;
            this.sprite("popeBarrier",-8*lift,H-height-51*lift,width,height,{frame,snap:physical});
            c.globalAlpha=1;
          }
          if (landed>=0) {
            // A few moving highlights trace the inner lip of the stone footing.
            c.globalAlpha=.27+.21*Math.cos(landed*13);
            for (let i=0;i<3;i++) {
              const t=(landed*.8+i/3)%1;
              const backShift=physical(g.planeMatrix("front").y);
              const y=270-(44.5-backShift)*t, x=240+(127-240)*(y-140)/130;
              this.line(x,y,x+1.5,y-2,"#ffdb8e");
            }
            c.globalAlpha=1;
          }
          if (landed<.24) {
            const t=age<seal.landAt ? (age-seal.beamAt)/(seal.landAt-seal.beamAt) : landed/.24;
            const power=age<seal.landAt ? Math.min(1,t*4) : 1-t;
            this.pillarLight(t,power);
          }
        }
        c.restore();
      }
      c.restore();
    }

    trackEffects() {
      const g=this.game;
      for (const hit of g.stampLandings) {
        const t=(g.time-hit.at)/.18,w=(hit.big?76:46)*(1+.18*t);
        this.ctx.save();this.ctx.globalAlpha*=1-t;
        this.sprite(hit.pope?"popeEdict":"ban",hit.x-w/2,259-w*.16,w,w*.23,{snap:physical});this.ctx.restore();
      }
    }

    // The effect sits between the arena and the sprite, so the costume,
    // eyes, hand and sight window stay readable even on the first frame.
    surge(row,x,y,diameter,phase=0){
      const g=this.game,c=this.ctx,t=g.time-g.skillStarted;
      const frame=g.reduced?1:Math.floor(t*[6,10,8][row]+phase)%4;
      const enter=g.reduced?1:clamp(t/.23,0,1);
      const fade=g.reduced?1:clamp((g.skillUntil-g.time)/.24,0,1);
      const near=Math.hypot(g.aim.x-x,g.aim.y-y)<diameter*.58;
      const flash=row===0 && g.refusalUntil-g.time>.86;
      const scale=g.reduced?1:1-.26*(1-enter)**2+.07*Math.sin(enter*Math.PI)
        +(flash?.045:row===1?.028*g.player.recoil:0);
      const size=diameter*scale;
      c.save();
      c.globalAlpha*=fade*(near?.28:1)*(g.reduced?.55:flash || t<.24?1:[.71,.89,.84][row]);
      this.sprite("surges",x-size/2,y-size/2,size,size,{frame:row*4+frame,snap:physical});
      c.restore();
    }

    shieldBreaks(){
      const g=this.game,c=this.ctx;
      for(const hit of g.shieldBreaks){
        const age=g.time-hit.at;
        if(age<0 || age>=.62)continue;
        const frame=age<.18?0:age<.29?1:age<.43?2:3;
        const out=clamp((age-.29)/.33,0,1);
        const pop=g.reduced?1:1-(1-clamp(age/.1,0,1))**3;
        const spread=g.reduced?0:out;
        const x=hit.x+(hit.slot-1)*(42+11*pop+10*spread);
        const y=(hit.slot===1?245:198)-11*pop-6*spread;
        const size=44*(.74+.26*pop+.58*spread);
        c.save();
        c.globalAlpha*=(1-out**2)*(Math.hypot(g.aim.x-x,g.aim.y-y)<size*.58?.35:1);
        this.sprite("vowBreak",x-size/2,y-size/2,size,size,{frame:hit.slot*4+frame,snap:physical});
        c.restore();
      }
    }

    player(layers = {}) {
      const g = this.game;
      const rig = g.playerRig();
      const active=g.skillUntil>g.time;
      if(active && layers.body!==false){
        const x=rig.neckX+Math.sin(rig.lean)*rig.size*.45;
        if(g.character.id==="gpt")this.surge(0,x,197,143);
        if(g.character.id==="deepseek")this.surge(1,x,194,163);
      }
      if(g.twins && layers.companions!==false){
        const giant=active;
        const growth=giant?(g.reduced?1:clamp((g.time-g.skillStarted)/.24,0,1)):0;
        const size=30+30*(1-(1-growth)**3)+3*Math.sin(growth*Math.PI);
        for(const m of g.twins){
          if(!m.hp)continue;
          const age=g.time-m.castAt, phase=g.time+m.i*1.4;
          const frame=4*m.i+(age<.16?2:age<.34?1:phase%3.6>3.43?3:Math.sin(phase*2.35)>.35?1:0);
          // Let the reticle see through a companion and its label.
          const underAim=Math.abs(g.aim.x-m.x)<size/2+5 && g.aim.y>m.y-size/2-6 && g.aim.y<m.y+size/2+12;
          if(giant)this.surge(2,m.x,m.y,size*1.35,m.i*2);
          if(underAim){this.ctx.save();this.ctx.globalAlpha*=.33;}
          // Blue frames face right, pink frames face left. Follow the same
          // aim direction and centre dead band as Gemini, even while strafing.
          const mirror=g.player.facing!==(m.i===0?1:-1);
          this.sprite(giant?"geminiFierce":"geminiMini",m.x-size/2,m.y-size/2,size,size,{frame,mirror,snap:physical});
          const w=giant?24:16,y=m.y+size/2-(giant?5:1);
          this.bevel(m.x-w/2,y,w,11,giant?"#874d1e":"#28284e",giant?"#ffde6f":"#beafff","#171333");
          this.text(m.name,m.x,y+1,8,giant?"#fff092":"#ece6ff","center");
          if(underAim)this.ctx.restore();
        }
      }
      if (layers.weapon !== false) this.weapon(rig);
      if (layers.body !== false) this.body(rig);
      if(g.shieldBreaks.length && layers.body!==false)this.shieldBreaks();
      if(g.time<g.jamUntil || g.time<g.refusalUntil){
        const jam=g.time<g.jamUntil,w=jam?92:160;
        const y=jam?125:110;
        this.panel(rig.neckX-w/2,y,w,17,jam?"#ffb882":"#94ecff");
        this.text(jam?"阿巴、阿巴…":"作为 AI 模型，我无法接受此攻击",rig.neckX,y+4,8,"#ffffdc","center");
      }
      if (g.time<g.rateUntil) {
        const x=g.playerDrawX(), remaining=g.rateUntil-g.time;
        this.sprite("rateDebuff",x-59,144,118,118,{frame:Math.floor(g.time*9)%4,snap:physical});
        this.meter(x-21,264,42,3,remaining/3.5,"#f3d7ff","#be75f3","#7540a2");
      }
    }

    body(rig) {
      const c=this.ctx, g=this.game;
      if(rig.guardIdle){
        // Raise once per skill, even if aiming interrupts the front pose.
        // Never mirror the inscriptions with the underlying aim.
        const frame=g.reduced?3:clamp(Math.floor((g.time-g.skillStarted)*10),0,3);
        this.sprite("gptGuard",rig.neckX-rig.size/2,rig.top,rig.size,rig.size,{frame,snap:physical});
        return;
      }
      c.save();
      // An opaque hurt blink preserves the silhouette in front of the weapon and beam.
      const blink = !g.reduced && g.time < g.hurtUntil && Math.floor(g.time * 18) % 2 === 1;
      if (blink && !this.needsFlashFallback) c.filter="brightness(1.30)";
      c.translate(physical(rig.neckX), physical(rig.top + rig.size));
      c.rotate(rig.lean);
      const plate=g.inKnightArmor;
      const sheet=plate?"gptPlateTurn":g.character.id+"Turn";
      const pivot=rig.turn>=0 && images[sheet];
      this.sprite(pivot?sheet:plate?"gptPlate":g.character.body, -rig.size/2, -rig.size, rig.size, rig.size,
        {frame:pivot?rig.turn:rig.pose, mirror:rig.facing<0 && !(pivot && rig.turn>=2), blink});
      c.restore();
    }

    weapon(rig) {
      if(rig.guardIdle)return;
      const character=this.game.character, texture=images[character.weapon];
      if(!texture)return;
      const {pivot}=character.weaponViews[rig.view],[cw,ch]=art[character.weapon].cell,c=this.ctx;
      c.save();c.translate(rig.x,rig.y);c.scale(rig.facing,1);c.rotate(rig.theta);
      c.drawImage(texture,rig.view*cw,0,cw,ch,-pivot[0]*rig.width/cw,
        -pivot[1]*rig.height/ch,rig.width,rig.height);
      c.restore();
    }

    beamBand(beam, startWidth, endWidth, color) {
      const dx = beam.endX - beam.muzzleX, dy = beam.endY - beam.muzzleY;
      const acrossX = Math.abs(dx) >= Math.abs(dy);
      const primary = acrossX ? dx : dy;
      const steps = Math.max(1, Math.ceil(Math.abs(primary)));
      // One slice per major-axis pixel. Correct the perpendicular thickness on
      // diagonals, and keep both end caps on the recorded segment.
      const slope = primary ? Math.hypot(dx, dy) / Math.abs(primary) : 1;
      this.ctx.fillStyle = color;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        if (beam.tailLength && i < steps) {
          const remaining = (1 - t) * beam.length;
          if (remaining < beam.tailLength / 2 && i % 2) continue;
        }
        const x = physical(beam.muzzleX + dx * t), y = physical(beam.muzzleY + dy * t);
        const width = Math.max(1, pixel((startWidth + (endWidth - startWidth) * t) * slope));
        const half = Math.floor(width / 2);
        if (acrossX) this.ctx.fillRect(x, y - half, 1, width);
        else this.ctx.fillRect(x - half, y, width, 1);
      }
    }

    muzzleFlash(beam) {
      const age=beam.duration-beam.life;
      if(age>=beam.flashDuration)return;
      this.cell("muzzle",beam.muzzleX,beam.muzzleY,beam.view===3 ? 11 : 27,
        Math.floor(age*art.muzzle.frames/beam.flashDuration),physical,beam.view>=2 ? beam.facing : 0);
    }

    fireEffects() {
      for (const beam of this.game.beams) {
        if(beam.icon!=null){
          const t=1-(beam.life/beam.duration)**2;
          const x=beam.muzzleX+(beam.endX-beam.muzzleX)*t,y=beam.muzzleY+(beam.endY-beam.muzzleY)*t;
          const size=beam.assist?8:beam.icon===1?7:11;
          this.ctx.save();this.ctx.globalAlpha*=beam.life/beam.duration*.8;
          this.beamBand(beam,2,1,beam.colors.main);this.ctx.restore();
          this.sprite("skillIcons",x-size/2,y-size/2,size,size,{frame:beam.icon,snap:physical});
          continue;
        }
        this.beamBand(beam, 6, 2, beam.colors.edge);
        this.beamBand(beam, 4, 1, beam.colors.main);
        this.beamBand(beam, 2, 1, beam.colors.core);
        // The flash stays attached to the firing pose. The remaining ray is its afterimage.
        if(beam.economy){
          for(const f of [.21,.46,.73]){
            const reach=beam.length*f;
            this.rect(beam.muzzleX+beam.ux*reach+beam.uy*2,beam.muzzleY+beam.uy*reach-beam.ux*2,2,1,"#fff4ae");
          }
        }
        this.muzzleFlash(beam);
      }
      for (const spark of this.game.wallSparks) {
        if (spark.fromY != null && spark.age < .07) this.line(spark.x, spark.fromY, spark.x, spark.y, "#ffe087", 2);
        this.cell("impact", spark.x, spark.y, pixel(17 * spark.depth), Math.floor(spark.age * art.impact.frames / .2));
      }
    }

    debris(particle) {
      if (particle.kind === "dust") {
        const t = 1 - particle.life / particle.duration;
        const radius = Math.max(1, pixel(particle.w * (1 + t)));
        this.ctx.save();
        this.ctx.globalAlpha = (1 - t) * .8;
        this.rect(particle.x-radius-2, particle.y, radius*2+2, 2, "#665447");
        this.rect(particle.x-radius, particle.y-2, radius*2, radius, "#a68764");
        this.rect(particle.x-1, particle.y-radius, radius, radius, "#d7bb91");
        this.rect(particle.x-radius, particle.y-2, radius-1, 2, "#ebd3a7");
        this.ctx.restore();
        return;
      }
      if (particle.kind === "code") {
        this.text(particle.text, particle.x, particle.y, 6, "#ffd477", "center", "#52302a");
        return;
      }
      const gold = ["#ffcb54", "#151f26", "#ffca6b"].includes(particle.color);
      const paper = ["#fff", "#fff8df", "#e1f6f3"].includes(particle.color);
      if (gold || paper || particle.color === "#63cefb") {
        const name = gold ? "hazard" : paper ? "paper" : "tears";
        this.cell(name, particle.x, particle.y, Math.max(2, pixel((4 + particle.w) * particle.depth)),
          Math.floor(particle.life * 17 + particle.w) % art[name].frames);
      } else {
        const n = particle.w < 3 ? 3 : 4;
        this.rect(particle.x-1, particle.y-1, n, n, "#4b332a");
        this.rect(particle.x, particle.y, n - 2, n - 2, particle.color);
      }
    }

    sweepLane(lane) {
      const g = this.game;
      this.ctx.save();
      this.applyPlane(ZONE_LAYER[lane]);
      for (const particle of g.particles) if (particle.lane === lane) this.debris(particle);
      const charge = g.sweep;
      const rank = charge?.runners.findIndex(r => r.lane === lane) ?? -1;
      const runner = charge?.runners[rank];
      if (runner && runner.age >= 0) this.chargeTrain(charge, runner, rank);
      this.ctx.restore();
    }

    chargeTrain(charge, runner, rank) {
      const tokens = ["</>", "01", "{}", "git push -f", "0xFF", "++"];
      const { x, y, size, age } = runner;
      const step = Math.floor(age * 13) + rank;
      const rear = x - size * .4;
      for (let i = 0; i < 4; i++) {
        const dash = (age * 76 + i * 33) % 136;
        this.rect(rear - dash, y + (i % 2 ? 5 : -2), 11, 1, "#ffb64b");
      }
      for (let i = 0; i < 9; i++) {
        const px = pixel(rear - 10 - Math.floor(i / 2) * 24 - (i % 2) * 8);
        if (px < -23 || px > W + 23) continue;
        const row = i % 2, py = y + (row ? 7 : -7);
        const token = tokens[(i + rank) % tokens.length];
        const wide = token.length > 5;
        const plateW = wide ? 24 : 12;
        this.rect(px-plateW/2-4, py+3, 7, 1, "#f3a142");
        this.rect(px-plateW/2, py, plateW, 7, "#854626");
        this.rect(px-plateW/2+1, py, plateW-2, 1, "#fbb051");
        this.rect(px-plateW/2, py+2, 1, 3, "#e57f32");
        this.text(token, px, py+2, 4, "#fff1a6", "center");
        this.rect(px-3+(step+i)%2, py+7, 3, 2, "#e98b40");
        this.rect(px+2-(step+i)%2, py+7, 3, 1, "#ffb750");
      }
      this.sprite(charge.sprite, x-size/2, y-size/2, size, size, { frame: step % art[charge.sprite].frames });
    }

    cameo() {
      const g = this.game;
      if (!g.cameo) return;
      const guest=g.cameo, t=art[guest.key].edgeGrip.timing || Dario.cameoTiming, age=g.time-guest.start;
      if(age<0 || age>=t.end)return;
      const frame=g.time<guest.start+t.peek?0:g.time<guest.start+t.action?1:g.time<guest.start+t.climax?2:3;
      const spec=art[guest.key], grip=spec.edgeGrip;
      const {width,height,top}=grip, [cellW,cellH]=spec.cell;
      const phase=Math.min(clamp(age/.21,0,1),clamp((t.end-age)/.33,0,1));
      const reveal=1-(1-phase)**3, mirror=guest.side>0;
      const x=pixel(mirror ? W-width*reveal : width*(reveal-1));
      this.sprite(guest.key,x,top,width,height,{frame,mirror,snap:pixel});
      const at=([u,v])=>[x+width*(mirror?1-u/cellW:u/cellW),top+height*v/cellH];
      if(frame===3){
        const cueAge=Math.max(0,age-t.climax);
        if(guest.key==="liang")this.liangBurst(...at(grip.burst),cueAge);
        if(guest.key==="altman" && cueAge<.29){
          const [sx,sy]=at(grip.tip);
          const radius=3+cueAge*38;
          for(let i=0;i<6;i++){
            const angle=i*Math.PI/3;
            this.cell("spark",sx+radius*Math.cos(angle),sy+radius*Math.sin(angle),
              6*(1-cueAge/.29)+2,Math.min(2,Math.floor(cueAge*12)));
          }
        }
      }
      if(frame>0 && phase>.7){
        const bx=mirror?W-width:0;
        this.rect(bx,top-20,width,19,"#16212a");
        this.rect(bx,top-20,width,1,"#d8ad71");
        if(guest.key==="kzg"){
          this.text(guest.name,bx+4,top-18,6,"#ffcd72");
          this.text(age<t.action || age>=t.drop ? guest.detail : guest.text,bx+4,top-10,7,"#fff1de");
        }else{
          this.text(guest.name+" · "+guest.text,bx+3,top-18,6,"#ffdcaa");
          this.text(guest.detail,bx+3,top-10,6,"#eef3ef");
        }
      }
    }

    mallet() {
      const g=this.game,m=g.mallets[0];
      if(!m?.target)return;
      const c=this.ctx,{fall,rebound}=Dario.kzgTiming;
      const hit=m.hitAt!=null,t=clamp((g.time-(hit?m.hitAt:m.start))/(hit?rebound:fall),0,1);
      const size=m.target.zone==="boss"?52:40;
      // Rotate around the star. The right rubber face lands exactly on the head.
      const side=m.x<85?-1:m.x>395?1:m.side;
      const angle=hit?1.5-.82*t:.32+1.25*t*t;
      const lift=hit?Math.sin(t*Math.PI)*15:(1-t*t)*(g.reduced?10:40);
      const zoom=hit?1-t*t:Math.min(1,.25+t*4);
      c.save();
      c.translate(physical(m.x-(hit?0:14*(1-t))*side),physical(m.y-size*.47-lift));
      c.scale(side*zoom,zoom);c.rotate(g.reduced?Math.PI/2:angle);
      this.sprite("mallet",-size/2,-size*.26,size,size,{snap:physical});
      c.restore();
      if(hit && t<.72)this.cell("impact",m.x,m.y,size*1.34,Math.floor(t*5.5));
    }

    liangBurst(x, y, age) {
      const duration = .55;
      if (age >= duration) return;
      const c = this.ctx;
      const progress = age / duration;
      const radius = 10 + progress * 31;
      // A brief white core followed by gold rays leaves the face readable.
      if(age<.13)this.cell("spark",x,y,18*(1-age/.13)+4,0);
      c.save();
      c.globalAlpha = 1 - Math.floor(progress * 4) / 4;
      for (let i = 0; i < 16; i++) {
        const angle = i * Math.PI / 8;
        const distance = radius + (i % 3) * (2 + progress * 5);
        const px = x + Math.cos(angle) * distance, py = y + Math.sin(angle) * distance * .7;
        if(i%2===0 && progress<.55)this.line(px,py,px+4*Math.cos(angle),py+3*Math.sin(angle),"#ffdd83");
        this.cell("spark", px, py, i % 4 ? 7 : 11, (Math.floor(age * 20) + i) % art.spark.frames);
      }
      c.restore();
    }

    applyPlane(plane) {
      const m = this.game.planeMatrix(plane);
      this.ctx.transform(m.scale,0,m.shear,m.scale,physical(m.x),physical(m.y));
    }

    // Lamp sockets are registered on the native, unmirrored cell and use the same
    // rounded destination and plane as the bitmap, including the two right racks.
    propAmbience(item,frame,left,top,width,height) {
      const c=this.ctx, g=this.game, t=g.time;
      const put=(x,y,w,h,ink)=>{
        const dx=item.mirror ? 1-x : x;
        c.fillStyle=ink;
        c.fillRect(physical(left+dx*width-w/2),physical(top+y*height),w,h);
      };
      const bank=Dario.art[item.asset].diodes;
      if(bank && frame<3){
        const alarm=frame===2 || g.stock>=200, high=g.stock>=136;
        const speed=alarm?8:high?4:1.8;
        const [cw,ch]=art[item.asset].cell;
        bank.rows.forEach((y,i)=>{
          if(frame===2 && i%3!==0)return;
          const pulse=(1+Math.sin(t*speed*2*Math.PI+i*1.7+item.x*.073))*.5;
          c.globalAlpha=alarm?.62+.36*pulse:.22+.74*pulse;
          const w=Math.max(2/3,physical(width*.019));
          put(bank.x/cw,(y-1)/ch,w,1,alarm?"#fb443c":"#67dcbf");
          put((bank.x+bank.pair[0])/cw,(y+bank.pair[1]-1)/ch,w,1,
            alarm?"#ff703e":high?"#ffad56":"#ecc37b");
        });
      } else if(item.asset==="officeDesk" && frame<2){
        c.globalAlpha=.11+.13*(1+Math.sin(t*1.6+item.x))*.5;
        const {cell,screenGlow}=art.officeDesk;
        const [x,y]=screenGlow[frame];
        const glowWidth=physical(width*(frame?18:40)/cell[0]);
        const glowHeight=physical(height*(frame?1.5:4.5)/cell[1]);
        put(x/cell[0],y/cell[1],glowWidth,glowHeight,"#a0dded");

      }
    }

    sceneryProp(item) {
      const {asset, mirror}=item, texture=images[asset];
      if(!texture)return;
      const frame=item.frame??0;
      const {x:left,y:top,w:width,h:height}=Dario.lighting.boxOfProp(item);
      const c=this.ctx, opts={frame,mirror,snap:physical};
      c.save();
      this.applyPlane(item.plane);
      this.sprite(asset,left,top,width,height,opts);
      this.propAmbience(item,frame,left,top,width,height);
      c.restore();
    }

    drawFragment(e, part, age) {
      if(age<0 || age>=part.life)return;
      const {x,y}=Dario.fragmentPosition(e,part,age),c=this.ctx;
      const {turns,ink}=fragmentViews[part.shape];
      const turn=Math.floor((part.phase+age*part.spin)/(Math.PI/2)) & 3;
      const rows=turns[turn],dots=Math.round(part.size*RENDER_SCALE);
      const step=dots/Math.max(rows.length,rows[0].length),tones=fragmentTones[part.tone];
      const left=Math.round(x*RENDER_SCALE-rows[0].length*step/2);
      const top=Math.round(y*RENDER_SCALE-rows.length*step/2);
      const alpha=c.globalAlpha;
      const mist=part.shape==="smoke" || part.shape==="dust";
      c.globalAlpha=alpha*Math.min(1,(part.life-age)/.09)*(mist?.48:1);
      for(let row=0;row<rows.length;row++){
        const y0=Math.round(row*step),y1=Math.round((row+1)*step);
        for(let col=0;col<rows[row].length;col++){
          const index=Number(rows[row][col]);
          if(!index)continue;
          const x0=Math.round(col*step),x1=Math.round((col+1)*step);
          c.fillStyle=ink[tones[index]];
          c.fillRect((left+x0)/RENDER_SCALE,(top+y0)/RENDER_SCALE,
            (x1-x0)/RENDER_SCALE,(y1-y0)/RENDER_SCALE);
        }
      }
      c.globalAlpha=alpha;
    }

    officeEffects(state) {
      const g=this.game,t=g.time,p=state.owner,c=this.ctx;
      if(art[p.asset].diodes && state.frame){
        const phase=t+p.x*.031;
        if(state.frame<3 && (phase*4)%1<.45){
          const x=p.x+(p.mirror?-4:4),y=p.foot-p.height*.58;
          this.line(x-2,y+1,x,y-2,"#bfdfff");this.line(x,y-2,x+2,y-1,"#709fcc");
        }
        if(state.frame>=2){
          const n=state.frame===2?6:2;
          c.save();
          for(let i=0;i<n;i++){
            const life=(phase*(state.frame===2?.85:.31)+i/n)%1;
            const size=2+Math.floor(life*6), x=p.x+Math.sin(i*7+life*3)*4;
            const y=p.foot-p.height*.8-life*19;
            c.globalAlpha=(1-life)*(state.frame===2?.75:.32);
            this.rect(x-size/2,y,size,size-1,i%2?"#242b34":"#414953");
          }
          c.restore();
        }
      }
      for(const e of g.office.events){
        if(e.owner!==p)continue;
        const age=t-e.at, f=age/e.duration;
        if(f<0 || f>=1)continue;
        c.save();
        if(e.fragments){
          if(age<.063){
            const n=(1-age/.063)*(e.major?4.7:3.1);
            this.rect(e.contact.x-n,e.contact.y-1,n*2,2,"#fff3b3");
            this.rect(e.contact.x-1,e.contact.y-n,2,n*2,"#fbfbef");
          }
          if(e.kind==="blast" && age<.24){
            const size=6+12*Math.sin(Math.PI*age/.24);
            this.cell("impact",e.x,e.y,size,Math.min(art.impact.frames-1,Math.floor(age/.24*art.impact.frames)));
          }
          if((e.kind==="deskBurst" || e.kind==="fileBurst") && age<.23){
            const t=age/.23, radius=4+8*Math.sin(t*Math.PI);
            this.cell("impact",e.x,e.y,radius*1.75,Math.min(art.impact.frames-1,Math.floor(t*art.impact.frames)));
            if(e.kind==="deskBurst"){
              for(const sign of [-1,1]){
                this.line(e.x,e.y,e.x+sign*radius*.55,e.y-4,"#e8fbff");
                this.line(e.x+sign*radius*.55,e.y-4,e.x+sign*radius*.62,e.y,"#73bdff");
                this.line(e.x+sign*radius*.62,e.y,e.x+sign*radius,e.y-5,"#b9eaff");
              }
            }
          }
          if(e.pages)for(const page of e.pages)this.drawFragment(e,page,age-page.delay);
          for(const part of e.fragments)if(age>=part.delay)this.drawFragment(e,part,age-part.delay);
        }else{
          const repair=e.kind==="repair";
          if(repair){
            c.globalAlpha=(1-f)*.6;
            this.rect(p.x-7,p.foot-p.height-14,14,p.height+14,"#e9ad45");
            this.rect(p.x-2,p.foot-p.height-18,4,p.height+18,"#fff6bd");
          }
          c.globalAlpha=1-f;
          const furniture=e.owner.asset==="fileCabinet" || e.owner.asset==="officeDesk";
          const lift=furniture && !repair ? 12*Math.sin(f*Math.PI) : 0;
          for(const [i,mote] of e.motes.entries()){
            const x=e.x+Math.cos(mote.angle)*mote.speed*f+mote.offset;
            const y=e.y-Math.abs(Math.sin(mote.angle))*mote.speed*f+(repair?-18*f:18*f*f)-lift;
            this.rect(x,y,2,2,repair?"#ffbf54":"#8a9095");
            if(repair && i%4===0)this.rect(x-1,y+1,3,1,"#fff4b5");
          }
        }
        c.restore();
      }
    }

    glassOverlay(pane,frame) {
      const [x,y,w,h]=Dario.windowPanes[pane], [cw,ch]=art.windowDamage.cell;
      const scale=Math.min(w/cw,h/ch);
      this.sprite("windowDamage",x+(w-cw*scale)/2,y+(h-ch*scale)/2,cw*scale,ch*scale,{frame,snap:physical});
    }

    windowAmbience(glass) {
      const c=this.ctx, g=this.game, t=g.time;
      c.save();this.applyPlane("room");
      if(glass)this.glassOverlay(glass.pane,glass.frame);
      else for(const owner of g.office.panes){
        const s=g.office.byOwner.get(owner);
        if(s.frame>=0)this.glassOverlay(owner.pane,s.frame);
        this.officeEffects(s);
      }
      for(let i=0;i<6;i++){
        const phase=(t*.075+i*.227)%1;
        c.globalAlpha=.14*Math.sin(Math.PI*phase)**2;
        c.fillStyle="#fff0ce";
        c.fillRect(physical(65+i*60+phase*9),physical(70+(i*19)%53+phase*3),2/3,2/3);
      }
      c.restore();
    }

    scene(show=[], frames={}, glass=null, foreground=false) {
      const g=this.game, light=Dario.lighting.lightFor(g);
      const tint=(color,alpha)=>{
        if(!alpha)return;
        const c=this.ctx;c.save();c.fillStyle=color;c.globalAlpha=alpha;c.fillRect(0,0,W,H);c.restore();
      };
      for(const item of Dario.SCENE_PROPS) {
        if(item.kind==="prop"){
          const s=g.office.byOwner.get(item);
          if(Object.hasOwn(frames,item.asset))this.sceneryProp({...item,frame:frames[item.asset]});
          else if(s.phase!=="hidden"){
            if(s.offset!==0){
              const c=this.ctx,bottom=g.project(item.x,item.foot,item.plane).y;
              c.save();c.beginPath();c.rect(-W,-H,3*W,H+bottom);c.clip();
              this.sceneryProp({...item,foot:item.foot+s.offset,frame:s.frame});c.restore();
            }else this.sceneryProp(s.frame?{...item,frame:s.frame}:item);
          }
          if(this.shadows && s.phase==="standing"){
            const lane=item.asset==="frontCounter"?"near":item.asset==="partitionMid"?"mid":null;
            for(const e of show){
              if(e.gone)continue;
              if(e.perch ? e.perch.owner===item : lane && e.zone===lane &&
                Math.abs(g.coverY(e)-g.project(item.x,item.foot-item.height+1,item.plane).y)<.01 &&
                Math.abs(e.x-item.x)<item.height*art[item.asset].cell[0]/art[item.asset].cell[1]/2){
                this.shadows.perch(this,e,item,light);
              }
            }
          }
          if(!Object.hasOwn(frames,item.asset) && (s.frame || g.office.events.some(e=>e.owner===item))){
              this.ctx.save();this.applyPlane(item.plane);this.officeEffects(s);this.ctx.restore();
          }
        }
        else if(item.kind==="sky") {
          this.backLayer("skyline");
          tint(light.skyColor,light.skyAlpha);
          if(g.crashCloud && g.time-g.crashCloud.at<1.05)this.skyCrashCloud(g.crashCloud);
        }
        else if(item.kind==="room") {
          const p=g.project(0,0,"room");
          this.windowAmbience(glass);
          this.sprite("roomShell",-4+p.x,-2+p.y,W+8,H+4,{snap:physical});
          tint(light.skyColor,light.ambientAlpha);
          this.shadows?.draw(this,show,frames,foreground,light);
          this.stockScreen();
          if(g.frog && !g.frog.dead && g.frog.phase!=="hop")this.frogMeter(g.frog);
        } else if(item.kind==="perches") {
          for(const enemy of show) if(enemy.perch?.group===item.lane)this.enemy(enemy);
        } else if(item.kind==="units") {
          if(item.lane==="boss" && g.frog){
            this.enemy(g.frog);
            this.frogPuffs(g.frog);
          }
          for(const enemy of show) if(!enemy.perch && enemy.zone===item.lane)this.enemy(enemy);
          if(item.lane==="boss" && (g.frog || show.some(e=>e.zone==="boss")))this.backLayer("roof","skyline");
          if(["far","mid","near"].includes(item.lane))this.sweepLane(item.lane);
        }
      }
    }

    // Preserve the finished scene behind an aimed-at face. Sampling the
    // scene before drawing the glove or the muzzle flash keeps them hidden
    // behind the hair. There is no pixel readback, including for file URLs.
    sightWindow(){
      const g=this.game,aim=g.aim;
      if(g.kyc || g.closingPhone || !g.enemies.length || aim.y<104 || aim.y>192 ||
         Math.abs(aim.x-g.player.x)>59)return null;
      let focus=null;
      for(const e of g.enemies){
        if(e.gone || e.dead || e.age<.1 || e.type==="boss" || e.type==="superman")continue;
        const h=g.headbox(e),cx=h.x+h.w/2,cy=h.y+h.h/2;
        if(h.h<4 || cy+h.h/2<128)continue;
        const dx=Math.max(0,Math.abs(cx-aim.x)-h.w/2);
        const dy=Math.max(0,Math.abs(cy-aim.y)-h.h/2);
        const near=clamp(1-Math.hypot(dx,dy)/16,0,1);
        const covered=clamp((46-Math.abs(cx-g.playerDrawX()))/20,0,1);
        const alpha=near*covered;
        if(alpha>0 && (!focus || alpha>focus.alpha))focus={cx:aim.x,cy:aim.y,r:10,alpha:alpha*.86};
      }
      if(!focus)return null;
      const c=this.ctx,m=c.getTransform(),x=physical(focus.cx)-30,y=physical(focus.cy)-30;
      const lens=this.lens??=this.surface(60,60);
      const source=lens.getContext("2d");
      source.imageSmoothingEnabled=false;
      source.drawImage(c.canvas,pixel(x*3+m.e),pixel(y*3+m.f),180,180,0,0,180,180);
      return {...focus,x,y};
    }

    restoreSight({x,y,r,alpha}){
      const c=this.ctx;
      c.save();
      // Stepped bands follow the native grid. Only the obscured head area
      // changes. The rest of the hero remains opaque even while strafing.
      for(const [edge,amount] of [[7,.11],[4,.26],[1,.47],[-2,.66]]){
        const radius=r+edge;
        c.save();c.globalAlpha*=amount*alpha;c.beginPath();
        for(let row=-radius;row<radius;row+=2){
          const half=pixel(Math.sqrt(radius*radius-(row+1)**2)/2)*2;
          c.rect(x+30-half,y+30+row,2*half,2);
        }
        c.clip();c.drawImage(this.lens,x,y,60,60);c.restore();
      }
      c.restore();
    }

    playerAndShots() {
      const g=this.game;
      const sight=this.sightWindow();
      this.fireEffects();
      for (const particle of g.particles) if (!particle.lane) this.debris(particle);
      for(const hit of g.impacts){
        const t=(g.time-hit.at)/.19;
        if(t<0 || t>=1)continue;
        this.cell("quoteHit",hit.x,hit.y,g.reduced?20:hit.critical?40:29,Math.min(3,Math.floor(t*4)),physical);
      }
      this.player();
      if(sight)this.restoreSight(sight);
    }

    deskDrops(){
      const g=this.game;
      for(const d of g.drops){
        const over=Math.abs(g.aim.x-d.x)<=12 && Math.abs(g.aim.y-d.y)<=11;
        const color=d.kind==="hp"?"#ffa688":"#92e3ff";
        const t=clamp((d.expires-g.time)/(d.kind==="hp"?4.5:3.7),0,1);
        const hp=d.kind==="hp",full=hp?g.player.hp>=g.character.maxHp:g.player.power>=100;
        this.ctx.save();
        if(full)this.ctx.globalAlpha*=over?.30:.66;
        this.bevel(d.x-12,d.y-11,24,22,over?"#40556a":"#1a2c39",over?"#fff5be":color,"#081625");
        this.cell("deskItems",d.x,d.y-1,20,d.kind==="hp"?0:1);
        this.rect(d.x-11,d.y+9,Math.ceil(t*22),1,t<.25?"#ff6d61":color);
        if(!g.kyc){
          const gain=hp?"+1 HP":"+"+Math.min(33,100-g.player.power)+"% ULT";
          this.text(full?"已满":over?gain:"点取",d.x,d.y+12,7,full?"#d2d0ca":color,"center","#081a22");
        }
        this.ctx.restore();
      }
    }

    floatingText(){
      const g=this.game;
      if(!g.labels.length)return;
      const blocks=[],items=[];
      // One counter for repeated hits on the same target. Keep individual
      // impact events intact for the ledger, audio and the replay inspector.
      for(let i=g.labels.length-1;i>=0;i--){
        const l=g.labels[i];
        if(l.group==="critical"){
          const recent=items.find(o=>o.label.group===l.group && o.label.target===l.target);
          if(recent){recent.count++;continue;}
        }
        items.push({label:l,count:1});
      }
      const block=(x,y,w,h)=>blocks.push({x,y,w,h});
      for(const d of g.drops)block(d.x,d.y+4,28,34);
      for(const e of g.enemies){
        if(e.dead || e.gone || e.age<.1)continue;
        const h=g.headbox(e);
        if(h.h>0)block(h.x+h.w/2,h.y+h.h/2,h.w+4,h.h+4);
      }
      block(g.aim.x,g.aim.y,19,19);
      if(g.needsCredit && g.drySince!==null)block(61,77,118,25);
      if(g.player.power>=100 || g.ultimateActive){
        const width=this.ultimatePanelWidth();
        block(4+width/2,224,width+5,18);
      }
      if(g.cameo)block(g.cameo.side<0?59:421,168,118,128);
      for(const {label:l,count} of items){
        const text=count>1?"CRIT ×"+count:translate(l.text);
        const glyphs=Array.from(text,c=>this.font.characters.get(c)?.advance??6);
        const dot=Math.max(1,Math.round(l.size*3/(glyphs.some(n=>n>6)?12:9)));
        const w=Math.ceil(glyphs.reduce((n,v)=>n+v,0)*dot/3)+4,h=Math.max(12,4*dot+1);
        const minX=w/2+3,minY=65+h/2,maxY=230-h/2;
        let x=clamp(l.x,minX,W-minX),y=clamp(l.y+h/2,minY,maxY);
        if(l.group==="critical" && l.y<60)x=clamp(l.x+(l.x>240?48:-48),minX,W-minX);
        const fits=(xx,yy)=>!blocks.some(b=>Math.abs(xx-b.x)<(w+b.w)/2 && Math.abs(yy-b.y)<(h+b.h)/2);
        if(!fits(x,y)){
          let found=false;
          for(const [dx,dy] of [[0,-h],[0,-2*h],[w,0],[-w,0],[0,h],[0,2*h],[w,-h],[-w,-h],[0,-3*h],[0,3*h],[2*w,0],[-2*w,0]]){
            const xx=clamp(x+dx,minX,W-minX),yy=clamp(y+dy,minY,maxY);
            if(fits(xx,yy)){x=xx;y=yy;found=true;break;}
          }
          if(!found && l.group==="critical")continue;
        }
        block(x,y,w,h);
        this.text(text,x,y-h/2,l.size,l.color,"center","#101928");
      }
    }

    skyCrashCloud(cloud) {
      const g=this.game, t=g.time-cloud.at, p=g.project(cloud.x,143,"skyline");
      const c=this.ctx;c.save();
      for(let i=0;i<5;i++) {
        const x=p.x+(i-2)*(2+2*t), y=p.y-t*(22+3*(2-Math.abs(i-2)))+Math.abs(i-2)*2;
        const size=3+4*Math.sin(Math.PI*t/1.05);
        c.globalAlpha=clamp((1.05-t)/.25,0,1);
        this.rect(x-size,y-size*.45,size*2,size,"#6b788b");
        this.rect(x-size*.7,y-size*.8,size*1.4,size*1.5,"#8c99aa");
        this.rect(x-size*.65,y-size,size*1.2,size*.8,t<.2?"#ffd79b":"#c8cdd0");
        this.rect(x-size*.55,y-size,size*.65,1,"#f4e8d4");
      }
      c.restore();
      // This cutout is the exact foreground building silhouette of the skyline.
      this.backLayer("roof","skyline");
    }

    heatSight(e) {
      if (e.dead || e.lockX == null) return;
      const {chargeAt, fireAt, offAt} = Dario.HEAT, foot = Dario.LANDING_ZONE.foot;
      const frame = this.game.flyerView(e).frame;
      const eyes = art.superman.eyes[frame].map(uv => this.game.flyerPoint(e, uv, frame));
      const firing = e.phase === "laserFire";
      const t = e.age - (firing ? fireAt : chargeAt);
      const progress = clamp(t / (firing ? offAt - fireAt : fireAt - chargeAt), 0, 1);
      if (firing) this.heatBeams(eyes, e.lockX, foot, t, progress);
      else this.heatWarning(eyes, e.lockX, foot, t, progress);
      for (const eye of eyes) this.heatLens(eye, t, progress, firing);
    }

    heatLens({x,y}, t, progress, firing) {
      const urgent = t >= Dario.HEAT.fireAt - Dario.HEAT.chargeAt - .20;
      const flash = Math.sin(t * (firing || urgent ? 96 : 28)) > 0;
      const reach = firing ? (flash ? 6 : 4) : 1 + Math.round(3 * progress) + Number(urgent && flash);
      if (!firing) {
        const radius = 8 - 5 * progress;
        // Four short arcs leave the glasses and face visible through the aperture.
        for (let i = 0; i < 4; i++) {
          const a = t * 5 + i * Math.PI / 2;
          this.line(x + Math.cos(a) * radius, y + Math.sin(a) * radius,
            x + Math.cos(a + .45) * radius, y + Math.sin(a + .45) * radius, "#e54a46");
        }
      }
      this.line(x-reach,y,x+reach,y,"#cd2837");
      this.line(x,y-reach,x,y+reach,"#cd2837");
      const hot = Math.max(1,reach-2);
      const ink = firing || urgent && flash ? "#ffd16b" : "#ff7454";
      this.line(x-hot,y,x+hot,y,ink);
      this.line(x,y-hot,x,y+hot,ink);
      if (firing && flash) {
        this.rect(x-2,y-2,1,1,"#ffac52");
        this.rect(x+2,y+2,1,1,"#ffac52");
      }
      this.rect(x,y,1,1,firing || urgent && flash ? "#ffffff" : "#ffe8b7");
    }

    heatWarning(eyes, x, foot, t, progress) {
      const bright = Math.sin(t * (24 + 20 * progress)) > 0;
      const colors = ["#98292e","#d84034","#ff6240","#ff964a"];
      const ink = colors[Math.min(3, Math.floor(4 * progress))];
      // Phase is the integral of increasing sweep speed, in logical pixels.
      const travel = 22*t + 78*t*t, period = 13;
      for (const [i, eye] of eyes.entries()) {
        const dx = x-eye.x, dy = foot-eye.y, length = Math.hypot(dx,dy);
        for (let d = (travel + i*2) % period - period; d < length; d += period) {
          const a = Math.max(d,0)/length, b = Math.min(d+4+2*progress,length)/length;
          if (b <= a) continue;
          this.line(eye.x+a*dx,eye.y+a*dy,eye.x+b*dx,eye.y+b*dy,ink);
          if (progress > .45) this.rect(eye.x+b*dx,eye.y+b*dy,1,1,bright ? "#ffc276" : "#ff7950");
        }
      }
      const hit = {type:"heat",radius:Dario.HEAT.radius};
      const top = foot-5, bottom = foot+4, c = this.ctx;
      for (let y=top; y<=bottom; y++) {
        const half = Dario.warningHalfWidth(hit,y);
        // Snap the two physical edges exactly as the other track warnings do.
        const left = Math.ceil((x-half)*RENDER_SCALE-.5)/RENDER_SCALE;
        const right = (Math.floor((x+half)*RENDER_SCALE-.5)+1)/RENDER_SCALE;
        c.fillStyle = bright ? "#ff8f4d" : "#e4483e";
        if (y===top || y===bottom) c.fillRect(left,y,right-left,1);
        else {
          const tick = y===foot ? 4 : 1;
          c.fillRect(left,y,tick,1);
          c.fillRect(right-tick,y,tick,1);
          c.fillStyle = "#c326342d";
          c.fillRect(left+tick,y,right-left-tick*2,1);
        }
      }
      const gap = 8-5*progress;
      for (const side of [-1,1]) {
        this.line(x+side*(gap+2),foot-2,x+side*gap,foot,ink);
        this.line(x+side*gap,foot,x+side*(gap+2),foot+2,ink);
      }
      this.rect(x,foot-3,1,3,"#fff2b3");
      this.rect(x,foot+1,1,1,"#fff2b3");
    }

    heatBeams(eyes, x, foot, t, progress) {
      const pulse = (1 + Math.sin(t*84)) / 2;
      const envelope = Math.min(1, .45 + t*24) * Math.min(1, (1-progress)*5);
      const power = envelope * (1 + .38*Math.exp(-((t-.042)**2)/.00036) + .10*pulse);
      const c = this.ctx;
      c.save();
      // Complete each layer for both eyes before laying down either white core.
      for (let layer=0; layer<4; layer++) {
        c.globalAlpha = layer===0 ? .17+.10*pulse : 1;
        for (const eye of eyes) {
          for (let y=pixel(eye.y); y<=foot; y++) {
            const u = clamp((y-eye.y)/(foot-eye.y),0,1);
            const cx = eye.x + (x-eye.x)*u;
            const crest = Math.cos(u*43-t*85) > .68;
            const wide = (.63 + 4.35*u) * power;
            let radius, ink;
            switch (layer) {
              case 0: radius = wide*1.65 + 1; ink = "#ff4036"; break;
              case 1: radius = wide; ink = pulse>.55 ? "#d9282c" : "#9d1924"; break;
              case 2: radius = wide*(crest ? .81 : .65); ink = crest ? "#ff8c3a" : "#ff442b"; break;
              default: radius = Math.max(.40,wide*(crest ? .31 : .16)); ink = crest ? "#ffffff" : "#fff8cc";
            }
            const left = pixel(cx-radius);
            this.rect(left,y,Math.max(1,pixel(cx+radius)-left),1,ink);
          }
        }
      }
      c.restore();
    }

    heatOval(x, y, rx, ry, ink, ring = false) {
      // Integer scanlines keep the thin, foreshortened rim closed at the poles.
      const h = Math.max(1,Math.round(ry));
      for (let j=-h; j<=h; j++) {
        const width = Math.round(rx*Math.sqrt(1-(j/(h+.3))**2));
        if (!ring || Math.abs(j)===h) this.rect(x-width,y+j,2*width+1,1,ink);
        else {
          const inner = Math.round((rx-1)*Math.sqrt(Math.max(0,1-(j/(h-.3))**2)));
          const edge = Math.max(1,width-inner);
          this.rect(x-width,y+j,edge,1,ink);
          this.rect(x+width-edge+1,y+j,edge,1,ink);
        }
      }
    }

    heatGround() {
      const impact = this.game.heatImpact;
      if (!impact) return;
      const {x,start,end,sparks} = impact, foot = Dario.LANDING_ZONE.foot;
      const t = this.game.time-start, after = this.game.time-end;
      if (t<0 || after>=Dario.HEAT.fade) return;
      const c = this.ctx;
      c.save();
      if (after<0) {
        const wave = (t*7)%1, flare = (1+Math.cos(t*91))/2;
        this.heatOval(x,foot,10+wave*8,2+wave*3,"#ff7248a6",true);
        this.heatOval(x,foot,9+2*flare,3,"#9a2529");
        this.heatOval(x,foot,7+flare,2,"#ff6930");
        for (const side of [-1,1]) {
          const tongue = 2+4*(side>0 ? flare : 1-flare);
          this.line(x+side*3,foot,x+side*(4+tongue),foot-tongue,"#ff8738",2);
          this.line(x+side*3,foot,x+side*(3+tongue),foot-tongue+1,"#ffd16a");
        }
        this.heatOval(x,foot-1,4+flare,1,"#fff4b4");
        this.rect(x-1,foot-2,3,1,"#ffffff");
      } else {
        const fade = 1-after/Dario.HEAT.fade;
        c.globalAlpha = fade;
        this.heatOval(x,foot,10,3,"#372c32");
        this.heatOval(x,foot,7,2,"#241e26");
        for (const [dx,dy] of [[-6,0],[-2,1],[2,-1],[5,0]]) {
          this.rect(x+dx,foot+dy,2,1,"#933a34");
          if (Math.sin(after*16+dx)>0) this.rect(x+dx,foot+dy,1,1,"#d55a37");
        }
        for (let i=0; i<3; i++) {
          const lift = 1+after*(8+i*2);
          for (let j=0; j<6; j++) {
            const drift = Math.sin(after*4+j*.68+i)*(.65+j*.32);
            c.globalAlpha = fade*(.52-j*.047);
            this.rect(x+(i-1)*4+drift,foot-2-lift-j*1.4,j<3?2:3,2,j<3?"#84979f":"#bac9c9");
          }
        }
      }
      c.globalAlpha = 1;
      for (const spark of sparks) {
        const age = t-spark.delay;
        if (age<0 || age>=spark.life || start+spark.delay>=end) continue;
        const px = x+spark.offset+spark.vx*age;
        const py = foot-1+spark.vy*age+125*age*age;
        if (py>foot) continue;
        const hot = 1-age/spark.life;
        const ink = hot>.68 ? "#fff7da" : hot>.33 ? "#ffbd56" : "#df5535";
        this.line(px-spark.vx*.026, py-(spark.vy+250*age)*.026, px,py,"#e46836");
        this.rect(px,py,1,1,ink);
      }
      c.restore();
    }

    battle(preview = false) {
      const g = this.game;
      const previewPerch=preview && Dario.hornPerches.find(p=>p.group==="rackFar" && p.x>W/2);
      const show = preview ? [
        { ...previewPerch, type:"agi", perch:previewPerch, top:previewPerch.bottom-previewPerch.height, facing:-1 },
        { type: "kyc", x: 156, top: 107, width: 51, height: 76, zone: "mid" },
        { type: "safety", x: 105, top: 119, width: 64, height: 96, zone: "near" },
        { type: g.stock>OPEN_PRICE ? "runner" : "shield", x: 384, top: 119, width: 64, height: 96, zone: "near", facing:-1, movementAge:.27 }
      ] : g.enemies;
      this.scene(show,{},null,true);
      if (g.circuitBreaker) {
        const c=this.ctx;
        c.save();
        c.globalAlpha=.035+.065*(1+Math.sin(g.time*4))/2;
        this.rect(0,0,W,H,"#b92333");
        this.rect(0,0,W,3,"#ff5c4b");this.rect(0,H-3,W,3,"#ff5c4b");
        this.rect(0,3,3,H-6,"#ff5c4b");this.rect(W-3,3,3,H-6,"#ff5c4b");
        c.restore();
      }
      for (const p of g.projectiles) this.warning(p);
      for (const e of show) if(e.type==="superman")this.heatSight(e);
      this.heatGround();
      this.trackEffects();
      this.trackBarriers();
      this.popePillars();
      for (const p of g.projectiles) this.projectile(p);
      for (const wave of g.waves) this.hornWave(wave);
      this.playerAndShots();
      this.deskDrops();
      this.floatingText();
      this.mallet();
      const boss = show.find(e => e.zone === "boss" && !e.dead && e.age > .9);
      if (boss) this.bossMeter(boss);
      if(g.cameo){
        // Keep the gripping hand on the bezel while the battlefield shakes.
        const c=this.ctx;
        c.save();c.setTransform(RENDER_SCALE,0,0,RENDER_SCALE,0,0);
        this.cameo();c.restore();
      }
      this.hud();
      // Keep the earliest dangerous landing readable above the player's feet.
      const x=g.player.x;
      let soon=Infinity,dir=0;
      for(const p of g.projectiles){
        if(!p.dodge || Math.abs(x-p.toX)>Dario.impactHalfWidth(p) || p.duration-p.age>=soon)continue;
        soon=p.duration-p.age;
        dir=p.dodge;
      }
      if(dir && !preview){
        const label=(g.touch?(dir>0?"右 >":"< 左"):(dir>0?"D >":"< A"))+"  "+(Math.ceil(soon*10)/10).toFixed(1)+"s";
        this.rect(x-25,235,50,12,"#11172be8");
        this.text(label,x,237,8,"#fff0a8","center");
      }
      if (!preview && !g.kyc && !this.aimMarker) {
        // The review page draws the reticle directly on its battle canvas.
        if (g.shake > 0 || g.frog?.kick) {
          this.ctx.save();
          this.ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
        }
        this.reticle(g.aim.x, g.aim.y);
        if (g.shake > 0 || g.frog?.kick) this.ctx.restore();
      }
    }

    reticle(x, y) {
      const color = this.strikeColor || "#ffe7ae";
      this.rect(x - 7, y, 5, 1, "#351e24");
      this.rect(x + 3, y, 5, 1, "#351e24");
      this.rect(x, y - 7, 1, 5, "#351e24");
      this.rect(x, y + 3, 1, 5, "#351e24");
      this.rect(x - 6, y, 4, 1, color);
      this.rect(x + 3, y, 4, 1, color);
      this.rect(x, y - 6, 1, 4, color);
      this.rect(x, y + 3, 1, 4, color);
      this.rect(x, y, 1, 1, this.strikeColor || "#ff7a3c");
      if(this.strikeColor)for(const dx of [-1,1])for(const dy of [-1,1]){
        this.line(x+dx*4,y+dy*4,x+dx*6,y+dy*6,color);
      }
    }

    intro() {
      this.titlePainter ??= new Dario.TitleRenderer(this.font);
      Dario.drawOpeningBroadcast(this);
    }

    kyc() {
      const g=this.game,k=g.kyc || g.closingPhone,u=KYC_UI,c=this.ctx;
      const ink="#322c28",muted="#6c635b",clay="#a44832",paper="#faf3e7";
      c.save();
      c.translate(g.phoneOffset(),0);
      if(k.step==="snap" || k.step==="drag"){
        const x=150-g.phoneOffset();
        this.text("自拍错满 3 次 · 30% 封号 / 70% 重发卡",x,13,9,"#ffcc87","center");
        const disguise=Dario.kycRules.target(k.profile)==="disguise";
        const help=k.step==="drag"
          ? (disguise?"橙假发 · 手写 Claude · 美国旗":"找 "+g.character.name+" 本人 · 原印姓名 · 美国旗")
          : (disguise?"切换到橙假发 · 拖到绿框 · 正面微笑拍照":"左右切换本人 · 拖到绿框 · 正面微笑拍照");
        this.text(help,x,31,9,"#a8ead8","center","#111e26");
        const prompt=g.touch?(k.step==="drag"?"战斗继续 · 左右躲避 · 错卡不扣次数":"战斗继续 · 左右躲避 · 点击拍照"):(k.step==="drag"?"战斗继续 · A / D 躲避 · 错卡不扣次数":"战斗继续 · A / D 躲避 · 空格拍照");
        this.text(prompt,x,230,9,"#f3f1da","center","#111e26");
        if(k.review)this.text("追加复核 · 仅此一次",x,247,8,"#ffb572","center");
        else if(k.profile==="claude")this.text("通过后有 45% 概率追加一次复核",x,247,8,"#bbc6d8","center");
      }
      this.rect(u.left-1,7,u.width+1,258,"#17212994");
      this.bevel(u.left,4,u.width,258,"#363b40","#aaa9a0","#121820");
      this.rect(u.left+3,7,u.width-6,252,"#8d8880");
      this.bevel(u.left+5,9,u.width-10,247,paper,"#fffdf2","#81796f");
      c.beginPath();c.rect(u.left+5,9,u.width-10,247);c.clip();
      this.rect(372,10,35,4,"#353537");
      this.text("09:41",315,11,5,ink);
      this.text("LTE",458,11,5,ink,"right");
      if(k.step!=="drag"){
        this.camera(k);
        c.restore();return;
      }
      this.grain(310,35,159,209);
      this.bevel(313,21,153,13,"#e8e2d8","#fffef5","#b5a797");
      this.tile(c,["01110","01010","11111","11011","11111"],[null,"#47715c"],317,24);
      this.text("verify.a-corp.ai/kyc",325,24,7,muted);
      for(let i=0;i<9;i++){
        const a=i*Math.PI*2/9;
        this.line(323,48,323+Math.cos(a)*6,48+Math.sin(a)*6,clay,1);
      }
      this.text(k.review?"风控二次复核":"真人身份核验",335,42,11,ink);
      this.text(k.step==="drag"?"1/2":"2/2",463,43,8,clay,"right");
      this.rect(315,59,147,1,"#ccbba7");
      if(k.step==="drag"){
        this.text("核对头像、地区和姓名",390,68,globalThis.DarioLocale?.en?8:9,ink,"center");
        const target=Dario.kycRules.target(k.profile);
        this.text(target==="disguise"?"点选伪装身份的美区卡":"点选或拖入本人美区卡",390,84,8,muted,"center");
        const box=u.upload, bad=g.time<k.errorUntil;
        const dx=bad?pixel(Math.sin((k.errorUntil-g.time)*65)*2):0;
        this.rect(box.x+dx,box.y,box.w,box.h,bad?"#f5cec0":"#ede4d3");
        for(let i=0;i<box.w;i+=6){this.rect(box.x+dx+i,box.y,3,1,clay);this.rect(box.x+dx+i,box.y+box.h-1,3,1,clay);}
        for(let i=0;i<box.h;i+=6){this.rect(box.x+dx,box.y+i,1,3,clay);this.rect(box.x+dx+box.w-1,box.y+i,1,3,clay);}
        this.text("验证卡槽",390+dx,box.y+5,10,ink,"center");
        this.text("CLICK / DROP",390+dx,box.y+19,6,clay,"center");
        const clip=u.cardClip;
        c.save();c.beginPath();c.rect(clip.x,clip.y,clip.w,clip.h);c.clip();
        for(const card of k.cards)if(card!==k.drag?.card)this.idCard(card);
        if(k.drag)this.idCard(k.drag.card);
        c.restore();
      }
      this.rect(315,230,147,1,"#cec1af");
      this.text(k.note||(g.touch?"左右躲避弹幕":"A/D 躲避弹幕"),390,236,8,k.note?clay:muted,"center");
      this.rect(369,250,42,2,"#554f49");c.restore();
    }

    bevel(x,y,w,h,fill,lit,shade) {
      this.rect(x,y,w,h,"#303237");
      this.rect(x+1,y+1,w-2,h-2,shade);
      this.rect(x+1,y+1,w-3,h-3,lit);
      this.rect(x+2,y+2,w-4,h-4,fill);
    }

    grain(x,y,w,h) {
      if(!this.printGrain){
        const tile=document.createElement("canvas");
        tile.width=tile.height=12;
        const ctx=tile.getContext("2d");
        ctx.fillStyle="#60483118";ctx.fillRect(0,0,1,1);ctx.fillRect(6,6,1,1);
        this.printGrain=this.ctx.createPattern(tile,"repeat");
      }
      this.ctx.fillStyle=this.printGrain;
      this.ctx.fillRect(x,y,w,h);
    }

    disk(x,y,r,color) {
      for(let j=-r;j<=r;j++){
        const dx=Math.floor(Math.sqrt(r*r-j*j));
        this.rect(x-dx,y+j,dx*2+1,1,color);
      }
    }

    camera(k) {
      const g=this.game,u=KYC_UI,c=this.ctx,box=u.camera;
      const locked=k.locked, denied=g.time<k.errorUntil && !!k.note;
      const status=Dario.kycRules.captureStatus(k);
      const ready=k.step==="snap" && status==="ready";
      const guide=locked?"#39ff96":denied?"#ffb9b1":"#fff8ec";
      const age=g.time-k.lastSnap;
      this.rect(308,9,164,247,"#131c23");
      this.rect(309,10,162,1,"#55626a");
      this.tile(c,["0001110","0011100","0111000","1111111","0001110","0011000","0110000"],[null,"#ffd37d"],316,18);
      this.disk(336,21,2,locked?"#9dff94":"#83998e");
      this.text("AI   /   ID CAM",342,18,7,"#ecf2e8");
      this.text("02/02",463,18,7,"#b8c9bc","right");
      this.text("剩余机会",315,33,7,"#c8d5cb");
      for(let i=0;i<3;i++)this.disk(362+i*10,36,3,i<k.attempts?"#ffcf7c":"#495258");
      this.text("LIVE",463,33,7,"#a4e4be","right");
      c.save();c.beginPath();c.rect(box.x,box.y,box.w,box.h);c.clip();
      this.sprite("cameraRoom",box.x,box.y,box.w,box.h);
      const id=Dario.kycRules.pool[k.subject], spec=Dario.kycRules.identities[id];
      const size=u.portraitSize, cx=u.center.x,cy=u.center.y;
      this.sprite(spec.subject,cx-size/2+k.offset.x,cy-9-size*spec.eyes[k.expression]+k.offset.y,size,size,{frame:k.expression});
      if(denied && age<.3)this.rect(box.x,box.y,box.w,box.h,"rgba(193,36,40,.28)");
      // Plot evenly spaced dots by distance along a single head-and-shoulders contour.
      const path=[[-49,50],[-47,39],[-42,34],[-24,27],[-13,22],[-12,16],[-21,8],[-25,-4],[-25,-21],[-21,-32],[-12,-39],[0,-42],[12,-39],[21,-32],[25,-21],[25,-4],[21,8],[12,16],[13,22],[24,27],[42,34],[47,39],[49,50],[-49,50]];
      let phase=0;
      for(let i=1;i<path.length;i++){
        const [x,y]=path[i-1],[ex,ey]=path[i],length=Math.hypot(ex-x,ey-y);
        for(;phase<length;phase+=4){
          const u=phase/length,xx=cx+x+(ex-x)*u,yy=cy+y+(ey-y)*u;
          if(locked)this.rect(xx-1,yy-1,4,4,"#13553d");
          this.rect(xx,yy,2,locked?2:1,guide);
        }
        phase-=length;
      }
      for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
        const x=cx+sx*58,y=cy+sy*52;
        if(locked){
          this.line(x,y,x-sx*8,y,"#13553d",4);this.line(x,y,x,y-sy*8,"#13553d",4);
        }
        this.line(x,y,x-sx*8,y,guide,locked?2:1);this.line(x,y,x,y-sy*8,guide,locked?2:1);
      }
      if(locked){
        this.rect(355,49,70,12,"#103b2e");
        this.line(361,55,363,57,guide,2);this.line(363,57,368,52,guide,2);
        this.text("位置已对准",372,51,8,guide);
      }
      const hint={position:"拖动头像进入中央虚线框",identity:k.profile==="deepseek"?"请点 < > 切换到橙假发":"请点 < > 切换为当前角色",
        expression:"等角色正面微笑时按快门！",ready:this.game.touch?"就绪！点击拍照":"就绪！立刻拍照 [Space]"}[status];
      this.rect(312,166,156,13,ready?"#123e2f":"#14202bf2");
      const message=k.step==="snap"?hint:k.step==="approved"?"审核通过":"本轮核验已结束";
      this.text(message,390,169,8,ready?guide:"#f8f3e5","center");
      if(denied && k.step==="snap") {
        this.bevel(329,95,122,33,"#882f35","#eb9187","#51242a");
        this.text("审核失败 / FAILED",390,100,9,"#fff3da","center");
        this.text(k.note,390,115,7,"#ffdbbb","center");
      }
      c.restore();
      this.rect(309,182,162,1,"#59656b");
      for(const [b,label,direction] of [[u.prev,"<",-1],[u.next,">",1]]){
        const down=k.switchDirection===direction && g.time<k.switchUntil;
        const y=b.y+(down?2:0);
        this.bevel(b.x,y,b.w,b.h-(down?2:0),down?"#1d282e":"#2b373e",down?"#172029":"#55636a",down?"#465258":"#172029");
        this.text(label,b.x+b.w/2,y+9,12,down?"#c0c9c1":"#eef0e2","center");
      }
      const sh=u.shutter,hover=g.cardPoint(g.screenPointer.x,g.screenPointer.y);
      const pressed=age<.14;
      if(ready){
        const pulse=1+Math.round(1+Math.sin(g.time*5));
        this.disk(sh.x,sh.y,19+pulse,"#298060");
        this.disk(sh.x,sh.y,19,guide);
      }else this.disk(sh.x,sh.y+1,19,"#060d13");
      this.disk(sh.x,sh.y,18,"#f9f9ed");
      this.disk(sh.x,sh.y,16,"#253039");
      this.disk(sh.x,sh.y+(pressed?2:0),pressed?11:13,pressed?"#9ca7a7":Dario.kycRules.onShutter(hover.x,hover.y)?"#ffffff":"#e4e8dd");
      this.text(g.touch?"点快门或金色拍照键":"快门  SPACE / ENTER",390,234,7,"#dde5da","center");
      this.rect(371,250,38,2,"#88949b");
      if(k.step==="approved"){
        c.save();c.translate(390,123);c.scale(.77,.77);c.translate(-240,-141);
        this.approvalStamp(g.time-k.approvedAt);c.restore();
      }
      if(k.step==="ban" || k.step==="retry"){
        const ban=k.step==="ban";
        this.bevel(311,85,158,61,"#772c34","#ffab8d","#471e2b");
        this.text("审核失败 / FAILED",390,91,10,"#ffeccd","center");
        this.text(ban?"异常身份核验次数超限":"核验失败 3 次",390,111,9,"#fff7e9","center");
        this.text(ban?"账号已被永久停用":"请重新提交身份卡片",390,129,8,"#ffdac1","center");
      }
    }

    flag(code,x,y) {
      if(code==="CN"){
        const c=this.ctx;
        this.rect(x,y,16,10,"#cc2a28");
        c.save();
        c.translate(pixel(x),pixel(y));
        c.scale(1/3,1/3);
        const gold=[null,"#ffdc52"];
        this.tile(c,["0000001000000","0000001000000","0000011100000","0000011100000",
          "1111111111111","0111111111110","0001111111000","0000111110000",
          "0001111111000","0001110111000","0011000001100","0010000000100"],gold,3,4);
        const small=["00100","11111","01110","01010"];
        for(const [sx,sy] of [[18,2],[23,6],[23,12],[18,17]])this.tile(c,small,gold,sx,sy);
        c.restore();
        return;
      }
      this.rect(x,y,16,10,"#b63d3d");
      for(let i=1;i<10;i+=2)this.rect(x,y+i,16,1,"#f8e9d7");
      this.rect(x,y,7,6,"#344c74");
      for(const [dx,dy] of [[1,1],[4,1],[2,3],[5,4]])this.rect(x+dx,y+dy,1,1,"#fff5df");
    }

    idCard(card) {
      const {x,y}=card,{cardW:w,cardH:h}=KYC_UI;
      this.rect(x+1,y+2,w,h,"#766f63");this.rect(x,y,w,h,"#5b625d");
      this.bevel(x,y,w,h,"#f8f0dc","#fffbed","#ac9f89");
      this.grain(x+2,y+2,w-4,h-4);
      this.sprite(Dario.kycRules.identities[card.avatar].sheet,x+2,y+3,25,25,{frame:0});
      this.flag(card.flag,x+30,y+4);
      this.text(card.flag,x+37,y+18,7,"#3f5055","center");
      if(card.altered){
        this.text("DeepSeek",x+3,y+29,7,"#736a66");
        this.line(x+2,y+33,x+32,y+30,"#a44238",1);
        // Pen correction on the original ID, with irregular handwritten strokes.
        const letters=[[[5,0],[2,0],[0,3],[0,6],[4,6]],[[0,6],[2,0]],[[4,3],[2,2],[0,4],[0,6],[2,6],[4,2],[3,6]],[[0,2],[0,5],[1,6],[4,2],[3,6]],[[3,2],[1,3],[0,5],[1,6],[3,5],[5,0],[3,6]],[[0,5],[4,4],[3,2],[1,3],[0,6],[4,6]]];
        let at=x+6;
        for(const [index,path] of letters.entries()){
          const baseY=y+36-Math.floor(index/2);
          for(let i=1;i<path.length;i++)this.line(at+path[i-1][0],baseY+path[i-1][1],at+path[i][0],baseY+path[i][1],"#9e372e");
          at+=6;
        }
      }else this.text(card.name,x+w/2,y+32,card.name==="DeepSeek"?7:9,"#303d46","center");
    }

    approvalStamp(age) {
      const c = this.ctx;
      const impact = clamp(age / .10, 0, 1);
      c.save();
      c.translate(240, pixel(141 - (1 - impact) * 22));
      for (let yy = -23; yy <= 23; yy++) {
        const corner = Math.max(0, Math.abs(yy) - 15);
        const half = 93 - corner;
        this.rect(-half, yy, half * 2, 1, "#164b35");
        if (Math.abs(yy) < 21) this.rect(-half + 3, yy, half * 2 - 6, 1, "#d9efd8");
        if (Math.abs(yy) < 19) {
          this.rect(-half+5, yy, 1, 1, "#68a66b");
          this.rect(half-6, yy, 1, 1, "#68a66b");
        }
      }
      this.rect(-83, -18, 166, 1, "#68a66b");
      this.rect(-83, 18, 166, 1, "#68a66b");
      this.rect(-74, -12, 21, 24, "#368656");
      this.line(-70, 0, -65, 5, "#efffe9", 2);
      this.line(-65, 5, -57, -5, "#efffe9", 2);
      this.text("审核通过", 12, -17, 14, "#195939", "center");
      this.text("确认不是达里奥", 12, 1, 11, "#226040", "center");
      c.restore();
    }



    win() {
      const g = this.game, t = clamp(g.resultTime / .35, 0, 1);
      this.rect(0, 0, W, H, "#101725");
      const remaining = (1-t) ** 2;
      this.popup(this.frontPage, 1-.75*remaining, 1-.75*remaining, -2*Math.PI*remaining);
    }

    newspaperPhoto(name, frame, box) {
      if (!images[name]) return;
      const sheet = newspaperInk(name, frame, box);
      const c = this.ctx;
      c.save();
      c.globalCompositeOperation = "multiply";
      c.drawImage(sheet, box.x, box.y, box.w, box.h);
      c.restore();
    }

    frontPage() {
      const g = this.game, { photo, chart } = art.winPaper;
      this.sprite("winPaper", 0, 0, W, H);
      const issue=g.closingIssue, paper="#2a1d17", red="#8f2d21", gray="#4a372d";
      this.text("PRICE: $"+g.stock.toFixed(2),447,35,5,paper,"right");
      this.text(issue.headline,32,44,31,red);
      this.text(issue.subhead,246,47,globalThis.DarioLocale?.en?10:12,paper);
      this.text(issue.english,247,66,7,gray);
      this.newspaperPhoto(issue.photo, issue.frame, photo);
      this.font.draw(this.ctx, translate(issue.caption), photo.x + photo.w / 2, 700 / RENDER_SCALE, 6, gray, "ink-center");
      const {quote,dataX,dataY}=art.winPaper;
      this.text("日内分时 · INTRADAY TAPE",193,89,8,paper);
      this.text("开盘 $"+OPEN_PRICE.toFixed(2)+" / 收盘 $"+g.stock.toFixed(2),quote.x,quote.y,7,gray,"right");
      this.stockGraph(chart.x,chart.y,chart.w,chart.h,true);
      issue.wire.forEach((line,i)=>this.text(line,193,181+11*i,globalThis.DarioLocale?.en?7:8,paper));
      const sec=Math.floor(g.time);
      const clock=Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0");
      this.text("做空用时",dataX[0],210,7,gray);
      this.text("连空纪录",dataX[1],210,7,gray);
      this.text(clock,dataX[0],dataY,12,paper);
      this.text(g.bestCombo,dataX[1],dataY,12,paper);
      if(g.stamped)this.ratingStamp(issue.rating,g.resultTime-.5);
    }

    ratingStamp(frame, age) {
      const box = art.winPaper.rating;
      // The plate hits with the audio cue. A short rebound ends on native pixels.
      const t = clamp(age / .105, 0, 1);
      const impact = (1-t) ** 2;
      const w = pixel(box.w * (1 + .075*impact)), h = pixel(box.h * (1 - .09*impact));
      if(globalThis.DarioLocale?.en){
        const [,title,detail]=Dario.RATING_COPY[frame],x=box.x+box.w/2;
        const ink=frame>=4?"#226040":"#952c1f";
        this.text(title,x,box.y+box.h-h+1,14,ink,"center");
        this.text(detail,x,box.y+box.h-12,7,ink,"center");
        return;
      }
      this.sprite("stockRating", box.x + pixel((box.w-w)/2), box.y + box.h-h, w, h, { frame });
    }

    lose() {
      const t = clamp(this.game.resultTime / .25, 0, 1);
      if (t < 1) this.battle();
      this.rect(0, 0, W, H, "rgba(27,39,35," + t + ")");
      const remaining = 1 - Dario.easeOutBack(t);
      this.popup(this.mail, 1-.05*remaining, 1-.28*remaining, 0, 143*remaining);
    }

    mail() {
      const g = this.game;
      const ink = "#263333", gray = "#576661";
      this.rect(19, 9, 447, 226, "#19231f");
      this.bevel(16,6,447,226,"#f7f4e9","#fffff6","#97a49c");
      this.grain(18,41,443,188);
      this.rect(16, 6, 447, 19, "#304440");
      this.text("MAIL   /   收件箱", 28, 10, 9, "#f3efe4");
      this.text("player@short-dario.local", 451, 11, 7, "#d3dbd1", "right");
      this.bevel(16,25,447,16,"#e5e5d8","#faf9ea","#b4beaf");
      const icons = [
        ["00010000","00100000","01111110","00100000","00010000"],
        ["11111110","10000010","01111100","01000100","01111100"],
        ["00111000","11111110","01000100","01010100","01111100"]
      ];
      icons.forEach((rows,i) => this.tile(this.ctx, rows, [null, gray], 29+i*18, 31));
      this.text("Policy Enforcement", 451, 29, 7, "#974933", "right");
      this.text("Notice: Your account has been disabled", 28, 46, 13, ink);
      this.rect(28, 65, 21, 22, "#b45d42");
      this.text("A", 38, 69, 12, "#fff5e5", "center");
      this.text("Trust & Safety <trust-and-safety@a-corp.ai>", 56, 65, 8, ink);
      this.text("To: player@short-dario.local", 56, 78, 7, gray);
      this.rect(28, 91, 422, 1, "#c7cdc1");
      this.text("尊敬的玩家，", 29, 97, 9, ink);
      this.text("经自动化安全对齐与风控系统复核，您的账户触发高频做空及可疑非人类瞄准行为。", 29, 112, 8, ink);
      this.text("您的账户已被永久停用 (permanently disabled)。", 29, 125, 9, "#873b2c");
      this.text("为保护安全对齐与风控机制，我们无法披露具体触发原因。", 29, 144, 8, ink);
      this.text("此决定为最终判定。剩余算力额度不予退还。感谢您的理解。", 29, 157, 8, ink);
      this.rect(28, 175, 422, 1, "#c7cdc1");
      this.text("Anthropic-Style Trust & Safety Team", 29, 182, 8, ink);
      this.text("Case ID: #A-429-8300", 29, 196, 7, gray);
      this.text("Appeal (Unavailable)", 29, 212, 7, "#80877e");
      this.rect(29, 220, 76, 1, "#afb3a9");
      if (g.stamped) {
        const slam = clamp((g.resultTime - .5) / .17, 0, 1);
        const lift = (1 - slam) ** 2;
        const width = pixel(149 + 29 * lift);
        this.sprite("banned", 447-width, 177-41*lift, width, width*68/232);
      }
    }

    cameraFlash() {
      const age=this.game.time-this.game.flashAt;
      if(age>=0 && age<.18){
        this.ctx.fillStyle="rgba(255,255,255,"+(.96*(1-age/.18)**2)+")";
        this.ctx.fillRect(0,0,W,H);
      }
    }

    render() {
      const g = this.game;
      const c = this.ctx;
      c.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
      c.imageSmoothingEnabled = false;
      c.save();
      const strike=g.mode==="arena" && !g.kyc && g.lastStrike && g.time-g.lastStrike.at<.15;
      const color=strike?(g.lastStrike.kill?"#94ffb9":g.lastStrike.critical?"#ffda4e":"#e5faff"):null;
      if(color!==this.strikeColor){
        this.strikeColor=color;
        if(this.aimMarker)this.paintTo(this.aimMarker,()=>this.reticle(7,7));
      }
      const split=g.mode==="arena" && (g.kyc || g.closingPhone);
      if (!g.reduced && (g.shake>0 || g.frog?.kick) && !split) {
        this.rect(0, 0, W, H, "#181c26");
        this.frogShake();
        const time = g.mode === "arena" ? g.time : g.resultTime;
        c.translate(Math.round(Math.sin(time * 104) * g.shake * 12), Math.round(Math.cos(time * 95) * g.shake * 9));
      }
      if (g.mode === "menu") {
        this.titlePainter ??= new Dario.TitleRenderer(this.font);
        this.titlePainter.draw(c,g,this);
      } else if (g.mode === "intro") this.intro();
      else if (g.mode === "win") this.win();
      else if (g.mode === "lose") this.lose();
      else if(split) {
        const v=g.battleViewport();
        this.paintTo(this.battleSurface,()=>{
          this.rect(0,0,W,H,"#172228");
          this.frogShake();
          if(!g.reduced && g.shake>0)this.ctx.translate(pixel(Math.sin(g.time*104)*g.shake*12),pixel(Math.cos(g.time*95)*g.shake*9));
          this.battle();
        });
        this.rect(0,0,W,H,"#182329");
        this.ctx.drawImage(this.battleSurface,v.x,v.y,W*v.scale,H*v.scale);
      } else this.battle();
      if (!g.reduced && g.flash > 0 && g.mode === "arena") {
        c.fillStyle = "rgba(248,57,39," + g.flash * .22 + ")";
        c.fillRect(0, 0, W, H);
      }
      c.restore();
      if (g.kyc || g.closingPhone) this.kyc();
      if (g.crt) c.drawImage(this.crtOverlay, 0, 0, W, H);
      if(!g.reduced)this.cameraFlash();
    }
  }

  Dario.ArenaRenderer = ArenaRenderer;
})();
