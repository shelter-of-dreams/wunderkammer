/* Curtain: two hanging cloths on a rod, drawn with WebGL.
   Each curtain is a mesh whose columns are fabric (u: 0 = outer edge, 1 = leading edge) and whose rows hang from the rod (v: 0 top, 1 hem).
   The leading edge of every row follows its neighbour with a critically damped lag (see "motion model"), so a grip drags the
   cloth around it, the hem comes last and nothing swings back. Rings slide on the rod with friction and gather from the leading
   edge outward; fold depth comes from how much cloth is squeezed into each pixel. A brush of the pointer leaves a broad dent that
   fades without travelling. Nothing animates when nothing touches it. */
(function () {
  'use strict';

  var K = 13;              // folds and rings per curtain
  var COLS = 132, ROWS = 110;   // ~8 px per row at 900 px: the leading edge reads as a curve, not as straight pieces
  var PR = 26;             // physics rows (spring chain)
  var WM = 56, WN = 26;    // wave field
  var FIXED = 1 / 240;
  // While the cloth moves it is painted with at most this many pixels, and stretched over its place; at rest it is always painted
  // in full. A 4K window has four times the pixels of a 1080p one, too many for a modest graphics card at every frame.
  var MOVING = 2560 * 1440;

  var VS = [
    'attribute vec2 aPos; attribute vec4 aFab;',
    'uniform vec2 uRes;',
    'varying vec4 vFab;',
    'void main(){ vFab = aFab; vec2 p = aPos / uRes * 2.0 - 1.0; gl_Position = vec4(p.x, -p.y, 0.0, 1.0); }'
  ].join('\n');

  var FS = [
    '#extension GL_OES_standard_derivatives : enable',
    'precision highp float;',
    'varying vec4 vFab;',            // u, v, compression, wave
    'uniform float uDir, uK, uFabW, uFabH, uSeed, uTex; uniform vec2 uRes; uniform float uDpr; uniform float uTie;',
    'uniform sampler2D uDam;',
    'float hash(float n){ return fract(sin(n) * 43758.5453123); }',
    'float hash2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    'float noise1(float x){ float i = floor(x); float f = fract(x); f = f*f*(3.0-2.0*f); return mix(hash(i + uSeed), hash(i + 1.0 + uSeed), f); }',
    'float vnoise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);',
    '  return mix(mix(hash2(i), hash2(i+vec2(1.,0.)), f.x), mix(hash2(i+vec2(0.,1.)), hash2(i+vec2(1.,1.)), f.x), f.y); }',
    'void main(){',
    '  float u = vFab.x, v = vFab.y, c = max(vFab.z, 1.0), w = vFab.w;',
    '  float topPx = v * uFabH, hemPx = (1.0 - v) * uFabH, leadPx = (1.0 - u) * uFabW;',
    // fold phase: rings at the crests, folds wander a little as they fall
    '  float drift = 0.30 * sin(u * uK * 3.7 + uSeed) * v + 0.12 * sin(v * 5.0 + u * 9.0);',
    '  float uw = u + 0.020 * sin(u * 17.0 + uSeed * 3.0) + 0.011 * sin(u * 43.0 + uSeed) + 0.006 * sin(u * 71.0 + v * 2.0);',
    '  float th = 6.2831853 * (uK * uw + 0.25) + drift + w * 0.075;',
    '  float amp = 0.45 + 0.95 * noise1(u * uK * 0.9) * (0.8 + 0.4 * noise1(u * 5.0 + 11.0));',
    '  float m = clamp(sqrt(max(c * c - 1.0, 0.0)) * 1.2, 0.0, 6.5) * amp * (0.82 + 0.36 * v);',
    '  m *= mix(0.45, 1.0, smoothstep(0.0, 34.0, topPx));',      // stiff heading tape
    '  float fw = fwidth(th);',
    '  float aa = clamp(1.6 - fw * 0.9, 0.0, 1.0);',              // fade folds that fall below a pixel
    '  float slope = m * cos(th) * aa + 0.16 * sin(th * 2.3 + v * 6.0 + uSeed) * aa;',
    '  slope += w * 0.012;',
    '  vec3 n = normalize(vec3(-slope * uDir, 0.10 * sin(v * 3.0 + u * 4.0) - 0.25 * (1.0 - smoothstep(0.0, 26.0, topPx)), 1.0));',
    '  float z = sin(th);',
    '  float ao = mix(1.0, mix(0.42, 1.0, 0.5 + 0.5 * z), clamp(m / 2.6, 0.0, 1.0) * aa);',
    '  ao = mix(ao, 0.78, (1.0 - aa) * clamp(m / 3.0, 0.0, 1.0));',
    // damask: figure in satin, ground in matte, mapped on the cloth itself (approximate arc length)
    '  float s = u + (m * m / (4.0 + m * m)) * sin(2.0 * th) / (12.566 * uK);',
    '  vec2 tc = vec2(s * uFabW / 236.0, topPx / 142.0 + uSeed * 0.37);',
    '  float fig = uTex > 0.5 ? texture2D(uDam, tc).a : 0.0;',
    '  fig = smoothstep(0.25, 0.75, fig);',
    '  vec3 L = normalize(vec3(-0.48, -0.52, 0.72));',
    '  float diff = max(dot(n, L), 0.0);',
    '  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));',
    '  float nh = max(dot(n, H), 0.0);',
    '  float spec = pow(nh, mix(10.0, 26.0, fig));',
    '  vec3 ground = vec3(0.092, 0.168, 0.120);',
    '  vec3 figure = vec3(0.122, 0.205, 0.134);',
    '  vec3 base = mix(ground, figure, fig);',
    '  float grain = (vnoise(vec2(s * uFabW * 0.9, topPx * 0.35)) - 0.5) * 0.10 + (hash2(floor(vec2(s * uFabW * 1.3, topPx * 1.3))) - 0.5) * 0.05;',
    '  base *= 1.0 + grain;',
    '  vec3 sheen = vec3(0.56, 0.62, 0.44);',
    '  vec3 col = base * (0.20 + 1.05 * diff) * ao;',
    '  col += sheen * spec * mix(0.10, 0.42, fig) * ao * (0.6 + 0.4 * aa);',
    '  col += sheen * pow(1.0 - n.z, 2.2) * 0.16 * (0.4 + 0.6 * diff) * ao;',
    // rod shadow at the top, deeper toward the hem
    '  vec2 sp = gl_FragCoord.xy / (uRes * uDpr); sp.y = 1.0 - sp.y;',
    '  col *= 0.80 + 0.36 * vnoise(vec2(u * 2.6 + uSeed, v * 1.4));',
    '  col *= 1.12 - 0.30 * clamp(length((sp - vec2(0.32, 0.18)) * vec2(1.0, 1.25)), 0.0, 1.2);',
    '  col *= mix(0.50, 1.0, smoothstep(0.0, 46.0, topPx));',
    '  col *= mix(1.0, 0.72, smoothstep(0.55, 1.0, v));',
    // tied back, the lining turns out along the leading edge, most where the cord gathers it
    '  float tb = uTie * (1.5 + 14.0 * exp(-pow((v - 0.55) / 0.07, 2.0)) + 5.0 * smoothstep(0.56, 1.0, v));',
    '  float lp = leadPx / max(c, 1.0);   // on screen, the squeezed cloth is narrower than the flat fabric',
    '  if (uTie > 0.01 && lp < tb + 7.0) {',
    '    float lw = 1.0 - smoothstep(tb + 5.5, tb + 7.0, lp);',
    '    vec3 lin = vec3(0.58, 0.42, 0.37) * (0.32 + 0.80 * diff) * mix(1.0, ao, 0.6);',
    '    lin *= 0.88 + 0.22 * vnoise(vec2(topPx * 0.06, leadPx * 0.25 + uSeed));',
    '    col = mix(col, lin * mix(1.0, 0.72, smoothstep(0.55, 1.0, v)), lw);',
    '  }',
    // leading edge: a narrow braided galloon
    '  if (leadPx < 7.0) {',
    '    float b = fract((topPx + leadPx * 1.2) / 5.0);',
    '    vec3 gal = vec3(0.24, 0.215, 0.12) * (0.55 + 0.45 * smoothstep(0.0, 0.5, abs(b - 0.5)));',
    '    gal *= 0.35 + 0.95 * diff;',
    '    float e = smoothstep(5.5, 7.0, leadPx);',
    '    col = mix(gal, col * 0.7, e);',
    '    if (leadPx < 1.2) col *= 0.55;',
    '  }',
    // hem: woven border then a short fringe
    '  if (hemPx < 40.0) {',
    '    if (hemPx > 18.0) {',
    '      float band = smoothstep(18.0, 19.5, hemPx) * (1.0 - smoothstep(38.5, 40.0, hemPx));',
    '      float stripe = step(0.5, fract(hemPx / 4.0)) * 0.25 + step(0.82, fract((s * uFabW + hemPx) / 6.0)) * 0.35;',
    '      vec3 bc = mix(vec3(0.075, 0.12, 0.085), vec3(0.34, 0.27, 0.14), stripe) * (0.3 + 0.9 * diff) * ao;',
    '      col = mix(col, bc, band);',
    '    } else {',
    '      float x = s * uFabW / 2.6;',
    '      float id = floor(x);',
    '      float len = 11.0 + 6.0 * hash(id * 1.37 + uSeed);',
    '      float t = abs(fract(x) - 0.5);',
    '      if (hemPx < 18.0 - len || t > 0.36) discard;',
    '      col = vec3(0.30, 0.235, 0.12) * (0.35 + 0.8 * diff) * (0.75 + 0.5 * hash(id)) * (1.0 - t);',
    '    }',
    '  }',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n');

  var SHADOW_FS = [
    'precision mediump float;',
    'varying vec4 vFab;',
    'uniform float uAlpha;',
    'void main(){ float t = vFab.x; float a = (1.0 - t) * (1.0 - t) * uAlpha * (0.7 + 0.3 * vFab.y); gl_FragColor = vec4(0.06, 0.05, 0.03, 1.0) * a; }'
  ].join('\n');

  function compile(gl, type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function program(gl, vs, fs) {
    var p = gl.createProgram();
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'aPos'); gl.bindAttribLocation(p, 1, 'aFab');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smin(a, b, k) { var h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return lerp(b, a, h) - k * h * (1 - h); }

  function Side(sign, seed) {
    this.sign = sign;          // +1 left, -1 right
    this.seed = seed;
    this.o = new Float32Array(PR); this.ov = new Float32Array(PR);
    this.target = 0;
    this.grab = null;          // {row, o0, x0}
    this.h = new Float32Array(WM * WN); this.hv = new Float32Array(WM * WN);
    this.energy = 0;
    this.verts = new Float32Array(COLS * ROWS * 6);
    this.shadow = new Float32Array(2 * ROWS * 6);
    this.topX = new Float32Array(COLS);
    this.edge = new Float32Array(ROWS);
    this.meshO = new Float32Array(PR);
  }

  function Curtain(glCanvas, rodCanvas, opts) {
    this.c = glCanvas; this.rc = rodCanvas; this.opts = opts || {};
    this.L = new Side(1, 3.1); this.R = new Side(-1, 7.7);
    this.sides = [this.L, this.R];
    this.reduced = !!this.opts.reduced;
    this.awake = false; this.acc = 0; this.last = 0;
    this.state = 'closed';
    this.hover = null;
    this._frame = this._frame.bind(this);
    this.rctx = rodCanvas.getContext('2d');
    this._initGL();
    this.resize();
  }

  Curtain.prototype._initGL = function () {
    var gl = null;
    try { gl = this.c.getContext('webgl', { antialias: true, premultipliedAlpha: true, alpha: true }) || this.c.getContext('experimental-webgl'); } catch (e) { gl = null; }
    this.gl = gl;
    if (!gl) { this.ctx2d = this.c.getContext('2d'); return; }
    gl.getExtension('OES_standard_derivatives');
    try {
      this.prog = program(gl, VS, FS);
      this.sprog = program(gl, VS, SHADOW_FS);
    } catch (e) { console.warn(e); this.gl = null; this.c.style.display = 'none'; return; }
    this.sides.forEach(function (s) {
      s.vbo = gl.createBuffer(); s.sbo = gl.createBuffer();
    });
    var idx = [];
    for (var i = 0; i < ROWS - 1; i++) for (var j = 0; j < COLS - 1; j++) {
      var a = i * COLS + j, b = a + 1, c = a + COLS, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    this.nIdx = idx.length;
    this.ibo = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    var sidx = [];
    for (var r = 0; r < ROWS - 1; r++) { var p = r * 2; sidx.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); }
    this.nSIdx = sidx.length;
    this.sibo = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.sibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(sidx), gl.STATIC_DRAW);
    this.loc = {
      dpr: gl.getUniformLocation(this.prog, 'uDpr'), tie: gl.getUniformLocation(this.prog, 'uTie'),
      res: gl.getUniformLocation(this.prog, 'uRes'), dir: gl.getUniformLocation(this.prog, 'uDir'), k: gl.getUniformLocation(this.prog, 'uK'),
      fw: gl.getUniformLocation(this.prog, 'uFabW'), fh: gl.getUniformLocation(this.prog, 'uFabH'), seed: gl.getUniformLocation(this.prog, 'uSeed'),
      tex: gl.getUniformLocation(this.prog, 'uTex'), dam: gl.getUniformLocation(this.prog, 'uDam'),
      sres: gl.getUniformLocation(this.sprog, 'uRes'), salpha: gl.getUniformLocation(this.sprog, 'uAlpha')
    };
    this.hasTex = false;
    var self = this;
    if (window.DAMASK) {
      var img = new Image();
      img.onload = function () {
        var cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
        cv.getContext('2d').drawImage(img, 0, 0, 512, 256);
        var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
        self.tex = t; self.hasTex = true; self.draw();
      };
      img.src = window.DAMASK;
    }
  };

  // ---------- geometry ----------
  Curtain.prototype.resize = function () {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    // The curtains are an object of fixed size: the room may give a frame (left, top, width and height in its own units, and
    // the scale of those units on screen), and everything here is laid out in those units. Without a frame they fill the window.
    var f = this.opts.frame ? this.opts.frame() : { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight, s: 1 };
    var W = f.w, H = f.h, k = f.s;
    this.L.meshValid = this.R.meshValid = false;
    this.W = W; this.H = H; this.k = k; this.fx = f.x; this.fy = f.y; this.dpr = dpr * k;
    [this.c, this.rc].forEach(function (cv) {
      cv.width = Math.round(W * k * dpr); cv.height = Math.round(H * k * dpr);
      cv.style.width = (W * k) + 'px'; cv.style.height = (H * k) + 'px'; cv.style.left = f.x + 'px'; cv.style.top = f.y + 'px';
    });
    this.fullW = this.c.width; this.fullH = this.c.height;
    this._fit(this.awake);
    this.rodY = 19;
    this.fabTop = 33;
    this.bottom = H + 2;
    this.outer = -16;
    this.closedL = W / 2 + 7;
    this.gather = clamp((f.cw || W) * 0.074, 88, 132);   // the tied bundle is sized to one room (cw), however wide the window
    this.closedW = this.closedL - this.outer;
    this.fabW = this.closedW * 1.32;
    this.fabH = this.bottom - this.fabTop;
    this.draw();
  };
  // the cloth's own pixels: all of them at rest, no more than MOVING in motion. True if the canvas changed (and so was cleared)
  Curtain.prototype._fit = function (moving) {
    var q = moving ? Math.min(1, Math.sqrt(MOVING / (this.fullW * this.fullH))) : 1, w = Math.round(this.fullW * q), h = Math.round(this.fullH * q);
    this.clothDpr = this.dpr * q;
    if (this.c.width === w && this.c.height === h) return false;
    this.c.width = w; this.c.height = h; return true;
  };
  Curtain.prototype.openL = function (v) { return this.gather * (1 + 0.34 * Math.pow(v, 1.5)); };

  Curtain.prototype.toScreen = function (s, x) { return s.sign > 0 ? x : this.W - x; };
  Curtain.prototype.toLocal = function (s, X) { return s.sign > 0 ? X : this.W - X; };

  Curtain.prototype._waveAt = function (s, u, v) {
    var x = u * (WM - 1), y = v * (WN - 1);
    var i = Math.min(WM - 2, Math.floor(x)), j = Math.min(WN - 2, Math.floor(y)), fx = x - i, fy = y - j;
    var h = s.h;
    return lerp(lerp(h[j * WM + i], h[j * WM + i + 1], fx), lerp(h[(j + 1) * WM + i], h[(j + 1) * WM + i + 1], fx), fy);
  };



  // ---------- drawing ----------
  Curtain.prototype.draw = function () {
    var self = this;
    for (var n = 0; n < this.sides.length; n++) {
      var s = this.sides[n];
      prepare(s);
      // Reuse a side only when every mesh input matches. Waves always redraw.
      var changed = !s.meshValid || s.tie !== s.meshTie || s.energy > 0;
      for (var i = 0; !changed && i < PR; i++) changed = s.meshO[i] !== s.o[i];
      s.meshChanged = changed;
      if (changed) {
        self._build(s);
        s.meshO.set(s.o); s.meshTie = s.tie; s.meshValid = !(s.energy > 0);
      }
    }
    if (this.gl) this._drawGL(); else if (this.ctx2d) this._draw2D();
    this._drawRod();
  };

  Curtain.prototype._attribs = function (gl) {
    gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 8);
  };

  Curtain.prototype._drawGL = function () {
    var gl = this.gl, L = this.loc, self = this;
    gl.viewport(0, 0, this.c.width, this.c.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    // shadows first
    gl.useProgram(this.sprog);
    gl.uniform2f(L.sres, this.W, this.H);
    this.sides.forEach(function (s) {
      var openness = Math.max(0, Math.min(1, s.o[0] * 4));
      gl.uniform1f(L.salpha, 0.34 * openness);
      gl.bindBuffer(gl.ARRAY_BUFFER, s.sbo); if (s.meshChanged) gl.bufferData(gl.ARRAY_BUFFER, s.shadow, gl.DYNAMIC_DRAW);
      self._attribs(gl);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, self.sibo);
      gl.drawElements(gl.TRIANGLES, self.nSIdx, gl.UNSIGNED_SHORT, 0);
    });
    gl.useProgram(this.prog);
    gl.uniform2f(L.res, this.W, this.H);
    gl.uniform1f(L.dpr, this.clothDpr);
    gl.uniform1f(L.k, K); gl.uniform1f(L.fw, this.fabW); gl.uniform1f(L.fh, this.fabH);
    gl.uniform1f(L.tex, this.hasTex ? 1 : 0);
    if (this.hasTex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.uniform1i(L.dam, 0); }
    // the right curtain overlaps the left at the seam
    [this.L, this.R].forEach(function (s) {
      gl.uniform1f(L.dir, s.sign); gl.uniform1f(L.seed, s.seed); gl.uniform1f(L.tie, clamp(s.tie || 0, 0, 1));
      gl.bindBuffer(gl.ARRAY_BUFFER, s.vbo); if (s.meshChanged) gl.bufferData(gl.ARRAY_BUFFER, s.verts, gl.DYNAMIC_DRAW);
      self._attribs(gl);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, self.ibo);
      gl.drawElements(gl.TRIANGLES, self.nIdx, gl.UNSIGNED_SHORT, 0);
    });
  };

  // Plain 2D fallback when WebGL is unavailable: flat-shaded fold strips
  Curtain.prototype._draw2D = function () {
    var x = this.ctx2d, dpr = this.clothDpr, self = this;
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, this.W, this.H);
    [this.L, this.R].forEach(function (s) {
      var V = s.verts;
      for (var j = 0; j < COLS - 1; j++) {
        var u = j / (COLS - 1), th = 6.2831853 * (K * u + 0.25), mid = (Math.floor(ROWS / 2) * COLS + j) * 6;
        var m = Math.min(6, Math.sqrt(Math.max(V[mid + 4] * V[mid + 4] - 1, 0)) * 1.2);
        var sh = 0.55 + 0.45 * Math.max(-1, Math.min(1, -Math.cos(th) * m * s.sign * 0.5));
        x.fillStyle = 'rgb(' + Math.round(24 * sh + 6) + ',' + Math.round(43 * sh + 8) + ',' + Math.round(31 * sh + 6) + ')';
        x.beginPath();
        for (var i = 0; i < ROWS; i += 3) { var o = (i * COLS + j) * 6; x.lineTo(V[o], V[o + 1]); }
        for (i = ROWS - 1; i >= 0; i -= 3) { o = (i * COLS + j + 1) * 6; x.lineTo(V[o] + s.sign * 0.6, V[o + 1]); }
        x.fill();
      }
    });
  };

  Curtain.prototype._drawRod = function () {
    var x = this.rctx, W = this.W, dpr = this.dpr, y = this.rodY, self = this;
    x.setTransform(dpr, 0, 0, dpr, 0, 0); // With no tiebacks the rest of this transparent canvas is empty.
    var ties = this.L.tie >= .02 || this.R.tie >= .02;
    // in the room the empty part is left off, so that it is not laid over the whole window at every frame
    var rh = ties || !this.opts.frame ? this.fullH : Math.min(this.fullH, Math.ceil(48 * dpr));
    if (this.rc.height !== rh) { this.rc.height = rh; this.rc.style.height = this.H * this.k * rh / this.fullH + 'px'; x.setTransform(dpr, 0, 0, dpr, 0, 0); }
    x.clearRect(0, 0, W, ties || this.hadTies ? this.H : 48);
    this.hadTies = ties;
    // the lintel of the doorway: a dark beam with a small ovolo along its foot
    var lg = x.createLinearGradient(0, 0, 0, 34);
    lg.addColorStop(0, '#120c08'); lg.addColorStop(0.62, '#21170f'); lg.addColorStop(0.70, '#4a3626'); lg.addColorStop(0.78, '#2a1d13'); lg.addColorStop(0.9, '#18100a'); lg.addColorStop(1, '#0e0905');
    x.fillStyle = lg; x.fillRect(0, 0, W, 34);
    var sh = x.createLinearGradient(0, 34, 0, 44); sh.addColorStop(0, 'rgba(10,6,3,.45)'); sh.addColorStop(1, 'rgba(10,6,3,0)');
    x.fillStyle = sh; x.fillRect(0, 34, W, 10);
    // rings: each hangs round the pole with its inner top resting on it. The far half is drawn before the pole and the
    // near half after, so the pole passes through the ring. Seen from the middle of the room, a ring's near side faces the centre.
    var rings = [];
    this.sides.forEach(function (s) {
      for (var k = 0; k < K; k++) {
        var u = (k + 0.25) / K, f = u * (COLS - 1), j = Math.min(COLS - 2, Math.floor(f)), t = f - j;
        rings.push(self.toScreen(s, lerp(s.topX[j], s.topX[j + 1], t)));
      }
    });
    var rrx = 5.2, rry = 9.5, rcy = y - 6 + rry - 1.3;
    function ringArc(X, near) {
      var d = X < W / 2 ? 1 : -1, toward = near ? d : -d;
      var a0 = toward > 0 ? -Math.PI / 2 : Math.PI / 2, a1 = a0 + Math.PI;
      x.lineWidth = 2.6; x.strokeStyle = near ? '#6a5430' : '#4a3a20';
      x.beginPath(); x.ellipse(X, rcy, rrx, rry, 0, a0, a1); x.stroke();
      if (near) {
        x.lineWidth = 0.9; x.strokeStyle = 'rgba(206,178,112,.6)';
        x.beginPath(); x.ellipse(X - d * 0.4, rcy, rrx, rry, 0, a0 + 0.5, a0 + 1.4); x.stroke();
      }
    }
    rings.forEach(function (X) {
      x.strokeStyle = 'rgba(30,22,12,.8)'; x.lineWidth = 1.2;      // the eye below the ring and the hook down into the heading
      x.beginPath(); x.moveTo(X, rcy + rry); x.lineTo(X, self.fabTop + 3); x.stroke();
      x.fillStyle = '#4a3a20'; x.beginPath(); x.arc(X, rcy + rry + 1.4, 1.7, 0, Math.PI * 2); x.fill();
      ringArc(X, false);
    });
    this._drawTies(x);
    // pole: dark walnut, turned finials at both ends, small brackets
    var g = x.createLinearGradient(0, y - 7, 0, y + 7);
    g.addColorStop(0, '#3a2a1e'); g.addColorStop(0.28, '#6a4d38'); g.addColorStop(0.5, '#342418'); g.addColorStop(1, '#120b07');
    x.fillStyle = g; x.fillRect(18, y - 6, W - 36, 12);
    x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(18, y + 6, W - 36, 2);
    [26, W - 26].forEach(function (cx, n) {
      var d = n ? -1 : 1;
      x.fillStyle = '#1d130d'; x.fillRect(cx + d * 30 - 3, y + 4, 6, 16);
      var rg = x.createRadialGradient(cx - 3, y - 4, 1, cx, y, 13);
      rg.addColorStop(0, '#7b5a40'); rg.addColorStop(0.6, '#3a281b'); rg.addColorStop(1, '#140c07');
      x.fillStyle = rg;
      x.beginPath(); x.ellipse(cx, y, 9, 11, 0, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.ellipse(cx - d * 11, y, 3.5, 8, 0, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.ellipse(cx + d * 5, y - 12, 4, 3, 0, 0, Math.PI * 2); x.fill();
    });
    rings.forEach(function (X) { ringArc(X, true); });
  };

  // The tieback that holds the tied shape: a twisted cord from a hook in the wall, round the gathered cloth at the tie height,
  // with a tassel in front. It is drawn in as the tie takes hold and lets go as the cloth is taken in hand, so the tied shape
  // is never held by something you cannot see.
  // where the cord runs round the tied waist this moment (frame units): Xw where it comes out of the folds or the wall, Xc its
  // end, where the tassel hangs (drawn in from Xw as the tie takes hold)
  Curtain.prototype._tieCord = function (s) {
    var tv = (Curtain.PHYSICS && Curtain.PHYSICS.tieV) || 0.6, y = this.fabTop + tv * this.fabH, a = clamp(s.tie || 0, 0, 1);
    // the cord shows only round the front of the gathered waist: it comes out from between the folds a short way in from the
    // leading edge (the room sets that length, t.cord); without it, it runs from the wall hook at the window edge
    var eL = this.edgeAt(s, tv) + 5, span = this.tieShape && this.tieShape.cord ? this.tieShape.cord : eL + 4;
    var Xw = this.toScreen(s, Math.max(-4, eL - span)), Xe = this.toScreen(s, eL);
    return { y: y, tucked: eL - span > -4, Xw: Xw, Xc: Xw + (Xe - Xw) * Math.min(1, a * 1.15) };
  };
  Curtain.prototype._drawTies = function (x) {
    var self = this;
    this.sides.forEach(function (s) {
      var a = clamp(s.tie || 0, 0, 1); if (a < 0.02) return;
      var tc = self._tieCord(s), y = tc.y, tucked = tc.tucked, d = s.sign, Xw = tc.Xw, Xc = tc.Xc;
      x.save(); x.globalAlpha = Math.min(1, a * 1.6); x.lineCap = 'round';
      function fade(c0, c1) {        // tucked in, the cord darkens into the fold it comes out of
        if (!tucked) return c1;
        var gr = x.createLinearGradient(Xw, 0, Xw + 22 * d, 0); gr.addColorStop(0, c0); gr.addColorStop(1, c1); return gr;
      }
      // the cord's shadow on the cloth, then the cord itself: a twisted gilt rope laid along the curve slice by slice
      x.strokeStyle = fade('rgba(12,8,4,0)', 'rgba(12,8,4,.32)'); x.lineWidth = 8;
      x.beginPath(); x.moveTo(Xw, y + 3.5); x.quadraticCurveTo((Xw + Xc) / 2, y + 10.5, Xc, y + 4.5); x.stroke();
      // the tassel tugs the end of the cord it hangs from: as the head swings, the last of the cord is drawn a little after it
      var sa = Math.sin(s.tasselA || 0), kx = (Xw + Xc) / 2 - sa * 5, ky = y + 7 + Math.abs(sa) * 3;
      drawCord(x, function (t) { var mt = 1 - t; return [mt * mt * Xw + 2 * mt * t * kx + t * t * Xc, mt * mt * y + 2 * mt * t * ky + t * t * (y + 1)]; },
        tucked ? 18 : 0, d);
      if (a > 0.6) { x.globalAlpha = Math.min(1, (a - 0.6) / 0.3); drawTassel(x, Xc - 6 * d, y + 2, s.tasselA || 0, s.fringeA || 0); }
      x.restore();
    });
  };

  // ---------- cord and tassel: antique gilt passementerie ----------
  // Painted once into sprites, from height fields lit from the upper left (like the frames on the walls): a three-ply rope whose
  // strands are each spun of fine threads, and a tassel in separate parts (knot and netted head on one pivot, the fringe on a second
  // pivot at the skirt) so each can be swung on its own. Old gold, not bright: dull threads, dirt in the grooves, a soft sheen.
  var PASS = null, PS = 4;   // sprites at 4 px per room px
  var GOLDP = [[0, 30, 22, 10], [0.3, 82, 62, 28], [0.56, 138, 108, 54], [0.8, 186, 154, 92], [1, 226, 202, 146]];
  function goldAt(b, out) {
    b = clamp(b, 0, 1);
    for (var i = 1; i < GOLDP.length; i++) if (b <= GOLDP[i][0]) {
      var A = GOLDP[i - 1], B = GOLDP[i], k = (b - A[0]) / (B[0] - A[0]);
      out[0] = A[1] + (B[1] - A[1]) * k; out[1] = A[2] + (B[2] - A[2]) * k; out[2] = A[3] + (B[3] - A[3]) * k; return out;
    }
    return out;
  }
  function hsh(x, y) { var h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  var LX = -0.34, LY = -0.78, LZ = 0.52, LN = Math.hypot(LX, LY, LZ); LX /= LN; LY /= LN; LZ /= LN;
  var HX = LX, HY = LY, HZ = LZ + 1, HN = Math.hypot(HX, HY, HZ); HX /= HN; HY /= HN; HZ /= HN;
  function shadeGold(nx, ny, nz, ao, fib, out, green) {
    var df = Math.max(0, nx * LX + ny * LY + nz * LZ), sp = Math.pow(Math.max(0, nx * HX + ny * HY + nz * HZ), 18);
    goldAt((0.1 + 0.72 * Math.pow(df, 1.25)) * ao * fib + 0.28 * sp * ao, out);
    if (green) { var g = green; out[0] += (26 * (0.4 + df) - out[0]) * g; out[1] += (44 * (0.4 + df) - out[1]) * g; out[2] += (30 * (0.4 + df) - out[2]) * g; }
    return out;
  }
  function makePass() {
    if (PASS) return PASS;
    PASS = {};
    // the rope: one repeat of the twist, seamless along its length
    var D = 6.2, P = 8.4, w = Math.round(P * PS), h = Math.round(D * PS) + 2, c = document.createElement('canvas');
    c.width = w; c.height = h; var g = c.getContext('2d'), im = g.createImageData(w, h), dd = im.data, col = [0, 0, 0];
    var H = new Float32Array(w * h), S = new Float32Array(w * h), X, Y, i;
    for (Y = 0; Y < h; Y++) for (X = 0; X < w; X++) {
      var yy = ((Y + 0.5) / h) * 2 - 1, cyl = 1 - yy * yy; i = Y * w + X;
      if (cyl <= 0) { H[i] = -1; continue; }
      var u = 3 * (X + 0.5) / w + yy * 0.95, uf = u - Math.floor(u), lobe = Math.sqrt(Math.max(0, 1 - Math.pow(2 * uf - 1, 2)));
      H[i] = Math.sqrt(cyl) * (0.72 + 0.28 * lobe); S[i] = lobe + 0.001 * Math.floor(u);
    }
    for (Y = 1; Y < h - 1; Y++) for (X = 0; X < w; X++) {
      i = Y * w + X; if (H[i] < 0) continue;
      var xl = Y * w + (X + w - 1) % w, xr = Y * w + (X + 1) % w, hu = H[i - w] < 0 ? 0 : H[i - w], hd = H[i + w] < 0 ? 0 : H[i + w];
      var nx = -(H[xr] - H[xl]) * PS * 0.9, ny = -(hd - hu) * PS * 0.9, nn = Math.hypot(nx, ny, 1);
      var lobe2 = S[i] - Math.floor(S[i] * 1000) / 1000, uq = 3 * (X + 0.5) / w + (((Y + 0.5) / h) * 2 - 1) * 0.95;
      // threads within a strand run along it: fine stripes across the strand's own direction
      var fib = 0.8 + 0.28 * hsh(Math.floor((uq - Math.floor(uq)) * 14) + Math.floor(uq) * 31, 7) * (0.6 + 0.4 * Math.sin((uq - Math.floor(uq)) * 44));
      var ao = 0.45 + 0.55 * Math.pow(Math.min(1, S[i] % 1 + 0.0001), 0.7);
      shadeGold(nx / nn, ny / nn, 1 / nn, ao, fib, col);
      var al = clamp((1 - Math.abs(((Y + 0.5) / h) * 2 - 1)) * h * 0.5, 0, 1), j = i * 4;
      dd[j] = col[0]; dd[j + 1] = col[1]; dd[j + 2] = col[2]; dd[j + 3] = 255 * al;
    }
    g.putImageData(im, 0, 0);
    PASS.rope = c; PASS.ropeP = P; PASS.ropeD = D;

    // knot and head, on one sprite hung from its top centre: a rope knot, a bead, the netted bulb, a ring and the bullion skirt
    var TW = 22, TH = 34, tw = TW * PS, th = TH * PS, hc = document.createElement('canvas'); hc.width = tw; hc.height = th;
    var hg = hc.getContext('2d'), him = hg.createImageData(tw, th), hd2 = him.data;
    // radius of the surface of revolution at height yy (room px from the pivot), and which part it is
    function prof(yy) {
      if (yy < 0) return [0, 0];
      if (yy < 5.6) return [Math.sqrt(Math.max(0, 1 - Math.pow((yy - 2.8) / 2.8, 2))) * 3.3, 1];   // the knot
      if (yy < 7.2) return [1.5, 2];                                                                   // neck
      if (yy < 9.6) return [Math.sqrt(Math.max(0, 1 - Math.pow((yy - 8.4) / 1.2, 2))) * 2.4 + 0.8, 3];  // bead
      if (yy < 21.5) { var t = (yy - 9.6) / 11.9; return [1.4 + 5.0 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.9) * (0.75 + 0.25 * t), 4]; } // netted bulb
      if (yy < 23.6) return [5.9 + 0.9 * Math.sqrt(Math.max(0, 1 - Math.pow((yy - 22.55) / 1.05, 2))), 5];  // ring
      if (yy < 33.2) { var q = (yy - 23.6) / 9.6; return [5.7 + 3.3 * Math.pow(Math.sin(q * Math.PI / 2), 1.3), 6]; }   // bell-shaped              // bullion skirt
      return [0, 0];
    }
    for (Y = 0; Y < th; Y++) {
      var wy = (Y + 0.5) / PS, pr = prof(wy), r = pr[0], part = pr[1];
      if (!part) continue;
      var r1 = prof(wy - 0.25)[0], r2 = prof(wy + 0.25)[0], dr = (r2 - r1) / 0.5;
      for (X = 0; X < tw; X++) {
        var wx = (X + 0.5) / PS - TW / 2, ax = Math.abs(wx);
        if (ax >= r) continue;
        var sn = wx / r, cz = Math.sqrt(1 - sn * sn), phi = Math.asin(sn);
        var nx2 = sn, ny2 = -dr * cz, nz2 = cz, fib2 = 1, ao2 = 1, grn = 0, bump = 0;
        if (part === 1) {   // the knot: three crossing turns of rope
          var kn = Math.sin(phi * 3 + wy * 1.9), kn2 = Math.sin(-phi * 3 + wy * 1.9);
          bump = Math.max(kn, kn2); ao2 = 0.6 + 0.4 * (bump * 0.5 + 0.5); fib2 = 0.85 + 0.2 * Math.sin(wy * 9 + phi * 6);
        } else if (part === 4) {   // a net of gilt cord over a thread-wound bulb (the wound bulb shows dark green between)
          var na = (phi * 4.4 + wy * 0.62), nb = (phi * 4.4 - wy * 0.62);
          var la = Math.abs(na - Math.round(na)), lb = Math.abs(nb - Math.round(nb)), net = Math.max(0, 1 - Math.min(la, lb) / 0.12);
          var wound = 0.82 + 0.18 * Math.sin(wy * PS * 2.1);
          bump = net; ao2 = 0.62 + 0.38 * net; fib2 = net > 0.05 ? 0.95 : wound; grn = net > 0.05 ? 0 : 0.62;
        } else if (part === 6) {   // bullion: coiled loops hanging side by side
          var lp = phi * 11, lf = lp - Math.floor(lp), loop = Math.sqrt(Math.max(0, 1 - Math.pow(2 * lf - 1, 2)));
          if (wy > 31.4 + 1.8 * loop) continue;   // each loop hangs lowest at its middle: a scalloped hem
          bump = loop; ao2 = 0.4 + 0.6 * loop; fib2 = 0.8 + 0.25 * Math.sin(wy * PS * 2.6 + lf * 3);
          nx2 = sn * 0.6 + (lf - 0.5) * 0.9 * cz;
        } else if (part === 5 || part === 3) { fib2 = 0.92 + 0.12 * Math.sin(phi * 30); }
        else fib2 = 0.9;
        var nn2 = Math.hypot(nx2, ny2, nz2);
        shadeGold(nx2 / nn2, ny2 / nn2, nz2 / nn2, ao2 * (0.7 + 0.3 * cz), fib2 * (0.9 + 0.1 * bump), col, grn);
        var edge = clamp((r - ax) * PS, 0, 1), j2 = (Y * tw + X) * 4;
        hd2[j2] = col[0]; hd2[j2 + 1] = col[1]; hd2[j2 + 2] = col[2]; hd2[j2 + 3] = 255 * edge;
      }
    }
    hg.putImageData(him, 0, 0);
    PASS.head = hc; PASS.headW = TW; PASS.headH = TH; PASS.skirtY = 32.4;

    // the fringe: a back layer in shadow, then the front threads; gilt with some dark green silk among them, uneven ends
    var FW = 26, FH = 50, fc = document.createElement('canvas'); fc.width = FW * PS; fc.height = FH * PS;
    var fg = fc.getContext('2d'); fg.scale(PS, PS); fg.lineCap = 'round';
    for (var layer = 0; layer < 2; layer++) {
      var n = layer ? 58 : 40;
      for (i = 0; i < n; i++) {
        var q2 = (i + hsh(i, 3 + layer) * 0.8) / n - 0.5, top = FW / 2 + q2 * 16.5, bot = FW / 2 + q2 * 23 + (hsh(i, 9 + layer) - 0.5) * 2.2;
        var len = FH - 4 - Math.abs(q2) * 7 - Math.pow(hsh(i, 5 + layer), 2) * 6, green = hsh(i, 11 + layer) < 0.22;
        var lit = layer ? 0.3 + 0.42 * (0.5 - q2) * (0.6 + 0.4 * hsh(i, 13)) : 0.1 + 0.1 * hsh(i, 15);
        goldAt(lit, col); if (green) { col[0] = 22 + 30 * lit; col[1] = 40 + 46 * lit; col[2] = 28 + 30 * lit; }
        fg.strokeStyle = 'rgb(' + (col[0] | 0) + ',' + (col[1] | 0) + ',' + (col[2] | 0) + ')'; fg.lineWidth = layer ? 0.5 : 0.7;
        var wob = (hsh(i, 21 + layer) - 0.5) * 1.6;   // threads are not combed straight
        fg.beginPath(); fg.moveTo(top, 0); fg.bezierCurveTo(top + q2 * 2 + wob, len * 0.35, bot - q2 * 1.5 - wob, len * 0.7, bot, len); fg.stroke();
        if (layer && !green) {   // a glint down each lit thread
          goldAt(Math.min(1, lit + 0.3), col); fg.strokeStyle = 'rgba(' + (col[0] | 0) + ',' + (col[1] | 0) + ',' + (col[2] | 0) + ',.55)'; fg.lineWidth = 0.25;
          fg.beginPath(); fg.moveTo(top - 0.1, len * 0.05); fg.bezierCurveTo(top + q2 * 2 - 0.1, len * 0.35, bot - q2 * 1.5 - 0.1, len * 0.6, bot - 0.1, len * 0.8); fg.stroke();
        }
      }
    }
    // a band of shadow just under the skirt, where the threads crowd in
    var sg = fg.createLinearGradient(0, 0, 0, 6); sg.addColorStop(0, 'rgba(15,10,4,.55)'); sg.addColorStop(1, 'rgba(15,10,4,0)');
    fg.globalCompositeOperation = 'source-atop'; fg.fillStyle = sg; fg.fillRect(0, 0, FW, 6); fg.globalCompositeOperation = 'source-over';
    PASS.fringe = fc; PASS.fringeW = FW; PASS.fringeH = FH;
    return PASS;
  }
  // the same rope stood upright (lit from the left), for cords that hang straight down: the room's title and the bell-pull
  var ropeUp = null;
  function ropeVertical() {
    if (ropeUp) return ropeUp;
    var P = makePass(), c = document.createElement('canvas'); c.width = P.rope.height; c.height = P.rope.width;
    var g = c.getContext('2d'); g.translate(0, c.height); g.rotate(-Math.PI / 2); g.drawImage(P.rope, 0, 0);
    ropeUp = c.toDataURL('image/png'); return ropeUp;
  }
  // ---------- tassel swing ----------
  // A tassel is two pendulums, one hung from the other: the knot and head swing about the end of the cord (a), the fringe about
  // the skirt (f, an angle in the room; drawn relative to the head as f - a). Neither is ever pushed by a clock or a script: each is
  // driven only by the real acceleration of the point it hangs from, so it answers a move the cloth or the rope really made, a
  // little late, and the fringe later again, because it hangs from a point that is itself swinging. The air and the threads damp
  // both, so the swing dies away within two or three seconds of the cloth coming to rest. step() says when it has: then nothing is
  // computed until the pivot moves again or a hand brushes it.
  //   pendulum about a moving pivot (canvas axes, y down; the bob at L(-sin a, cos a)):
  //   a'' = (ax cos a - (g - ay) sin a) / L - 2 zeta w a'
  var SW = {
    g: 2354,             // room px/s^2: 9.81 m/s^2 at 2.4 px/cm, the scale every object in the room is drawn at
    L1: 40,              // px: knot and head with the fringe under them, as a stiff pendulum (period about 0.82 s)
    L2: 30,              // px: the fringe (50 px of loose threads) about the skirt (period about 0.71 s)
    z1: 0.17, z2: 0.26,  // damping ratios: air, and the threads rubbing (the fringe loses more per swing)
    max: 0.5,            // rad: the head never swings further than this (it lies against the cloth or the wall)
    aMax: 6000,          // px/s^2: pivot accelerations are clipped here (a cord end jumping when it changes shape is not a push)
    aLag: 0.012          // s: the measured pivot acceleration is smoothed over about three steps
  };
  function Swing(k) { this.k = k || 1; this.reset(); }   // k: the tassel drawn k times its sprite size (longer, so slower)
  Swing.prototype.reset = function () { this.a = 0; this.av = 0; this.f = 0; this.fv = 0; this.px = null; this.vx = 0; this.vy = 0; this.ax = 0; this.ay = 0; this.still = true; };
  Swing.prototype.kick = function (wa, wf) { this.av += wa; this.fv += wf; this.still = false; };
  // a hand in contact: it can bring the head and the fringe up to its own speed, never past it, however long it lingers
  // (adding a push per pointer event would make a slow drift, with many events, swing harder than a quick swipe)
  Swing.prototype.brush = function (wa, wf) {
    if (wa > 0 ? this.av < wa : this.av > wa) this.av = wa;
    if (wf > 0 ? this.fv < wf : this.fv > wf) this.fv = wf;
    this.still = false;
  };
  // one step with the pivot at (px, py); `drive` scales how much of the pivot's acceleration reaches the tassel (1: hanging free)
  Swing.prototype.step = function (px, py, dt, drive) {
    if (this.px === null) { this.px = px; this.py = py; }
    var vx = (px - this.px) / dt, vy = (py - this.py) / dt, d = drive == null ? 1 : drive;
    var rx = clamp((vx - this.vx) / dt, -SW.aMax, SW.aMax) * d, ry = clamp((vy - this.vy) / dt, -SW.aMax, SW.aMax) * d;
    var kA = 1 - Math.exp(-dt / SW.aLag); this.ax += (rx - this.ax) * kA; this.ay += (ry - this.ay) * kA;
    this.px = px; this.py = py; this.vx = vx; this.vy = vy;
    var g = SW.g, ax = this.ax, ay = this.ay;
    if (this.still && Math.abs(ax) < 2 && Math.abs(ay) < 2) return false;
    var L1 = SW.L1 * this.k, L2 = SW.L2 * this.k, w1 = Math.sqrt(g / L1), w2 = Math.sqrt(g / L2), a = this.a, c = Math.cos(a), s = Math.sin(a);
    var aa = (ax * c - (g - ay) * s) / L1 - 2 * SW.z1 * w1 * this.av;
    this.av += aa * dt; this.a = clamp(a + this.av * dt, -SW.max, SW.max); if (Math.abs(this.a) === SW.max) this.av *= 0.5;
    // the skirt rides on the swinging head, so the fringe is driven by the pivot and by the head's own swing
    var Ls = 32.4 * this.k, sx = ax + Ls * (-c * aa + s * this.av * this.av), sy = ay + Ls * (-s * aa - c * this.av * this.av);
    var f = this.f, fa = (sx * Math.cos(f) - (g - sy) * Math.sin(f)) / L2 - 2 * SW.z2 * w2 * this.fv;
    this.fv += fa * dt; this.f = clamp(f + this.fv * dt, this.a - 0.6, this.a + 0.6);
    this.still = Math.abs(this.a) < 6e-4 && Math.abs(this.av) < 4e-3 && Math.abs(this.f) < 6e-4 && Math.abs(this.fv) < 4e-3 &&
      Math.abs(vx) < 0.5 && Math.abs(vy) < 0.5 && Math.abs(ax) < 2 && Math.abs(ay) < 2;
    if (this.still) { this.a = this.av = this.f = this.fv = this.ax = this.ay = 0; }
    return !this.still;
  };
  Curtain.Swing = Swing; Curtain.SWING = SW;

  window.Passementerie = { ropeVertical: ropeVertical, Swing: Swing, ropeSprite: function () { return makePass().rope; }, drawTassel: function (x, tx, ty, a, f) { drawTassel(x, tx, ty, a, f); }, size: function () { var P = makePass(); return { headW: P.headW, headH: P.headH, skirtY: P.skirtY, fringeW: P.fringeW, fringeH: P.fringeH }; } };
  // lay the rope along a curve, one thin slice per room px; `fadeIn` px at the start darken into the fold the cord comes out of
  function drawCord(x, at, fadeIn, d) {
    var P = makePass(), B = x.getTransform ? x.getTransform() : null, len = 0, pts = [], k, N = 48;
    for (k = 0; k <= N; k++) pts.push(at(k / N));
    for (k = 1; k <= N; k++) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
    var steps = Math.max(2, Math.ceil(len / 0.9)), D = P.ropeD, tw = P.rope.width, th = P.rope.height, per = P.ropeP, sw = 0.9 / per * tw;
    var dark = x.globalAlpha;
    for (k = 0; k < steps; k++) {
      var t = (k + 0.5) / steps, p = at(t), q = at(Math.min(1, t + 0.01)), r0 = at(Math.max(0, t - 0.01));
      var ang = Math.atan2(q[1] - r0[1], q[0] - r0[0]), s0 = ((k * 0.9 * d) % per + per) % per / per * tw;
      var ca = Math.cos(ang), sa = Math.sin(ang);
      if (B) x.setTransform(B.a * ca + B.c * sa, B.b * ca + B.d * sa, -B.a * sa + B.c * ca, -B.b * sa + B.d * ca, B.a * p[0] + B.c * p[1] + B.e, B.b * p[0] + B.d * p[1] + B.f);
      else { x.save(); x.translate(p[0], p[1]); x.rotate(ang); }
      var along = t * len;
      x.globalAlpha = dark * (fadeIn ? clamp(along / fadeIn, 0, 1) * 0.85 + 0.15 : 1);
      x.drawImage(P.rope, Math.min(tw - sw, s0), 0, sw, th, -0.55, -D / 2, 1.1, D);
      if (fadeIn && along < fadeIn) { x.globalAlpha = dark * (1 - along / fadeIn) * 0.8; x.fillStyle = '#0c0804'; x.fillRect(-0.55, -D / 2, 1.1, D); }
      if (!B) x.restore();
    }
    if (B) x.setTransform(B); x.globalAlpha = dark;
  }
  // the tassel hangs from (tx, ty): ang swings the knot and head about that point, fang the fringe about the skirt
  function drawTassel(x, tx, ty, ang, fang) {
    var P = makePass();
    x.save(); x.translate(tx, ty); x.rotate(ang || 0);
    // its soft shadow on the cloth behind
    x.fillStyle = 'rgba(10,7,3,.22)'; x.beginPath(); x.ellipse(2.2, 46, 9, 34, 0, 0, Math.PI * 2); x.fill();
    x.save(); x.translate(0, P.skirtY); x.rotate(fang || 0);
    x.drawImage(P.fringe, -P.fringeW / 2, -1.2, P.fringeW, P.fringeH);
    x.restore();
    x.drawImage(P.head, -P.headW / 2, 0, P.headW, P.headH);
    x.restore();
  }

  // ---------- physics ----------


  Curtain.prototype.wake = function () {
    if (this.awake) return;
    this.awake = true; this.carMoving = true; this.last = performance.now(); this.acc = 0;
    requestAnimationFrame(this._frame);
  };
  Curtain.prototype._frame = function (now) {
    this._fit(true);
    var dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.acc += dt;
    var any = true;
    while (this.acc >= FIXED) { any = this._step(FIXED); this.acc -= FIXED; }
    this.draw();
    this._report();
    if (!this.carMoving) this._settle();
    if (any || this.L.grab || this.R.grab) requestAnimationFrame(this._frame);
    else { this.awake = false; if (this._fit(false)) this.draw(); }
  };
  Curtain.prototype.openness = function () { return Math.max(this.L.o[0], this.R.o[0], this.L.o[PR >> 1], this.R.o[PR >> 1]); };
  Curtain.prototype._report = function () { if (this.opts.onProgress) this.opts.onProgress(this.openness(), this); };
  Curtain.prototype._settle = function () {
    var st = (this.L.target === 1 && this.R.target === 1) ? 'open' : (this.L.target === 0 && this.R.target === 0 ? 'closed' : this.state);
    if (st !== this.state) { this.state = st; if (this.opts.onState) this.opts.onState(st); }
  };

  // ---------- public controls ----------




  // which cloth is under a screen point
  // pointer positions arrive in window pixels; the cloth works in frame units
  Curtain.prototype._ux = function (X) { return (X - (this.fx || 0)) / (this.k || 1); };
  Curtain.prototype._uy = function (Y) { return (Y - (this.fy || 0)) / (this.k || 1); };
  Curtain.prototype.hit = function (X, Y) { return this._hit(this._ux(X), this._uy(Y)); };
  Curtain.prototype._hit = function (X, Y) {
    if (Y < this.fabTop - 14) return null;
    var v = clamp((Y - this.fabTop) / this.fabH, 0, 1);
    // right cloth is drawn on top at the seam
    var r = this.toLocal(this.R, X); if (r < this.edgeAt(this.R, v) + 6) return this.R;
    var l = this.toLocal(this.L, X); if (l < this.edgeAt(this.L, v) + 6) return this.L;
    return null;
  };


  // ---------- motion model (drape-3) ----------
  // An art-directed approximation, not a cloth solver. What is modelled and what is only drawn is written up in README.md.
  // State per curtain: o[i] = how far the leading edge of physics row i has travelled (0 closed at the seam, 1 gathered at the
  // finial) and ov[i], its rate. Every row is a critically damped follower, stepped with the exact solution, so no row can ring
  // at any time step:
  //   - the hand drives the rows it holds; rows above follow the row below them up to the rings, rows below follow the row above
  //     down to the hem. With no hand the rings lead and every row follows the one above it.
  //   - lags are given in seconds over the whole drop, not per row, so changing PR does not change how heavy the cloth feels.
  // A chain of critically damped stages has a non-negative impulse response, so after any input the cloth only catches up: it
  // cannot overshoot, swing back or bounce. The rings stop dead at the finial and at the seam. There are no springs that pull the
  // cloth back to a shape, no forced sway and no vertical lift: every residual motion is the lag of a move that really happened.
  // Stand-in constraints instead of collisions: the edge may not shear more than M.shear px per px of drop (the cloth does not
  // stretch), the stack never packs tighter than openL(v) and the tied waist keeps M.tieWaist of the stack width (fold volume).
  var M = {
    gripLag: 0.035,      // s: the hand to the rows it holds
    hand: 1.2,           // rows (sigma) held directly by the hand
    lagDown: 0.22,       // s over the full drop: leading row to hem, growing toward the hem (the free cloth answers last)
    lagUp: 0.12,         // s over the full drop: gripped row up to the rings
    ringStick: 0.012,    // travel the cloth must pull before the rings slide (rod friction)
    ringLag: 0.20,       // s: rings behind the hand once sliding (they are pulled through the cloth, not held)
    ringW: 6.2,          // 1/s: rings running along the pole on their own (critically damped)
    ringMax: 2.0,        // travel/s: top speed of the rings on the pole
    shear: 1.5,          // max |dx| of the leading edge per px of drop (a safety stop; the S profile stays well inside it)
    bendRadius: 0.28,   // minimum bend radius as a fraction of the drop; geometric, independent of render resolution
    tieV: 0.56,          // tie height as a fraction of the drop (the room's tall arch is drawn to this height)
    tieIn: 4.2, tieOut: 6,  // 1/s: gathering into the tie, letting go of it (about 0.45 s: the cord never flings the cloth)
    tieWaist: 0.62,      // tied waist width / stack width at the top
    wave: 0.10, waveMax: 4, waveD: 14, waveDecay: 7, // hover: a broad, overdamped bulge (no travelling ripples)
    releaseWindow: 100, staleVelocity: 100, // ms: velocity samples older than this are ignored at release
    flingFrac: 0.14,     // a fling must have moved at least this share of the row's travel (about 85 px at 1440, 80 at 1366)
    flingSpeed: 1.1, openFraction: 0.30,
    tasselDrive: 0.55,   // share of the cord end's acceleration that reaches the tassel (it lies against the gathered cloth)
    tasselBrush: 0.10    // share of a passing hand's speed given to a tassel it brushes (matched, not added: 40 px/s about 3.5 deg, 900 px/s about 26 deg)
  };
  Curtain.PHYSICS_VERSION = 'drape-3-continuous';
  Curtain.PHYSICS = M;
  function smooth01(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  // exact step of x'' = -w^2 (x - target) - 2w x' over dt with the target held still
  function follow(o, ov, i, target, w, dt) {
    var d = o[i] - target, v = ov[i], e = Math.exp(-w * dt), q = (v + w * d) * dt;
    o[i] = target + (d + q) * e; ov[i] = (v - w * q) * e;
  }
  // travel at height v between the physics rows, drawn as a curve rather than as a chain of straight pieces
  function oAt(o, v) {
    // Uniform cubic B-spline: C2 across the physics rows. Interpolating every control point
    // preserves the sharp knee of a shear-limited chain, even with a C1 monotone cubic.
    // Extrapolated end controls preserve the ring and hem positions exactly. Sampling this
    // same curve for picking and rendering keeps a re-grab on the visible cloth.
    var f = clamp(v, 0, 1) * (PR - 1), i = Math.min(PR - 2, Math.floor(f)), t = f - i;
    var a = i ? o[i - 1] : 2 * o[0] - o[1], b = o[i], c = o[i + 1];
    var d = i + 2 < PR ? o[i + 2] : 2 * o[PR - 1] - o[PR - 2];
    var t2 = t * t, t3 = t2 * t;
    return ((1 - 3*t + 3*t2 - t3)*a + (4 - 6*t2 + 3*t3)*b + (1 + 3*t + 3*t2 - 3*t3)*c + t3*d) / 6;
  };

  var wDown = new Float64Array(PR), wUp = 2 / (M.lagUp / (PR - 1));
  // The lag of each row grows toward the hem as x^1.5 (it grew in a straight line before). A chain of followers with equal steps
  // drags behind rings running at a steady speed as a straight slant; growing steps make the trailing edge a curve, the cloth near
  // the rings close behind them and the hem swinging wide. The steps still add up to M.lagDown, so the cloth weighs the same.
  for (var ri0 = 0; ri0 < PR; ri0++) wDown[ri0] = 2 / (M.lagDown / (PR - 1) * (0.2 + 1.6 * Math.pow(ri0 / (PR - 1), 1.5)) / 0.84);
  var tieBuf = new Float64Array(2), tieRate = new Float64Array(2);
  function prepare(s) {
    if (s._drape3) return;
    s._drape3 = true; s.meshX = new Float64Array(COLS);
    s.tie = 0; s.tieRate = 0; s.tieEnabled = null; s.tieHold = false; s.pending = null;
    s.swing = new Swing(); s.tasselA = 0; s.fringeA = 0; s._tp = null;
  }

  // ---------- tied shape ----------
  Curtain.prototype._tieGoal = function (s) {
    var on = s.tieEnabled === null ? !!this.opts.tieback : s.tieEnabled;
    return on && s.tieHold && s.target === 1 && !s.grab && s.pending === null ? 1 : 0;
  };
  Curtain.prototype.setTieback = function (enabled, side) {
    var self = this;
    this.sides.forEach(function (s) {
      if (side && (side === 'L') !== (s === self.L)) return;
      prepare(s); s.tieEnabled = !!enabled;
      if (self.reduced) { s.tie = self._tieGoal(s); s.tieRate = 0; }
    });
    if (this.reduced) this.draw(); else this.wake();
  };
  // Tied: the top stays on the rings (gather), the cloth is held at the waist with its folds' width kept, bulges a little
  // between rod and cord where the gathered cloth has to go, and falls from the cord to the hem.
  Curtain.prototype._tieEdge = function (v) {
    var t = this.tieShape;
    if (t) {
      // the room's tall arch: from near the middle of the rod almost straight down to the cord; the cloth droops a little
      // over the cord, then falls nearly straight to the floor (setTieShape gives the three widths so it fits the walls)
      // the droop over the cord is sized by the room (t.pouf), not by xt, which includes the margin beside the room on wide screens
      var vt = M.tieV, pouf = (t.pouf != null ? t.pouf : t.xt * 0.5) *Math.exp(-Math.pow((v - (vt - 0.035)) / 0.075, 2));
      if (v < vt) return t.xt + (t.x0 - t.xt) * Math.pow(1 - v / vt, 0.85) + pouf;
      return t.xt + (t.xb - t.xt) * Math.pow((v - vt) / (1 - vt), 1.3) + pouf;
    }
    var g = this.gather, pin = Math.max(56, g * M.tieWaist), hem = g * 1.42;
    if (v < M.tieV) return lerp(g, pin, smooth01(0, M.tieV, v)) + g * 0.2 * Math.sin(Math.PI * v / M.tieV);
    return lerp(pin, hem, smooth01(M.tieV, 1, v));
  };
  Curtain.prototype.setTieShape = function (t) { this.tieShape = t; this.L.meshValid = this.R.meshValid = false; this.draw(); };
  Curtain.prototype._skirt = function (v) { return Math.pow(smooth01(M.tieV, 1, v), 1.25); };
  Curtain.prototype._pointX = function (s, u, v, o) {
    var outer = this.outer, cw = this.closedW, oL = this.openL(v), E = lerp(this.closedL, oL, o), cmin = (oL - outer) / cw;
    var normal = lerp(smin(outer + u * cw, E - (1 - u) * cw * cmin, 30), outer + u * (E - outer), 0.30 + 0.55 * v);
    return lerp(normal, outer + u * (this._tieEdge(v) - outer), s.tie);
  };
  // Tied, the cloth drawn sideways to the cord droops between the rings and the cord and its hem is taken up at the leading
  // edge by the same cloth. Both follow the tie amount only, which changes smoothly.
  Curtain.prototype._pointY = function (s, u, v) {
    var upper = v < M.tieV ? Math.sin(Math.PI * v / M.tieV) : 0;
    var sag = Math.min(39, this.fabH * 0.045) * upper * Math.pow(u, 1.4);
    var hemUp = Math.min(34, this.fabH * 0.04) * this._skirt(v) * (0.25 + 0.75 * u);
    return this.fabTop + v * this.fabH + s.tie * (sag - hemUp);
  };
  Curtain.prototype.edgeAt = function (s, v) {
    prepare(s); return this._pointX(s, 1, v, oAt(s.o, v));
  };

  // ---------- mesh ----------
  var colU = new Float64Array(COLS), colP14 = new Float64Array(COLS), colWave = new Float64Array(COLS);
  for (var cj = 0; cj < COLS; cj++) { colU[cj] = cj / (COLS - 1); colP14[cj] = Math.pow(colU[cj], 1.4); colWave[cj] = 0.35 + 0.65 * colU[cj]; }
  // Interpolation weights depend only on mesh resolution.
  var waveI = new Uint16Array(COLS), waveF = new Float64Array(COLS);
  for (var wi = 0; wi < COLS; wi++) {
    var wx = colU[wi] * (WM - 1);
    waveI[wi] = Math.min(WM - 2, Math.floor(wx)); waveF[wi] = wx - waveI[wi];
  }
  Curtain.prototype._build = function (s) {
    prepare(s);
    var V = s.verts, X = s.meshX, outer = this.outer, cw = this.closedW, tie = s.tie, fabW = this.fabW;
    var sagMax = Math.min(39, this.fabH * 0.045), hemMax = Math.min(34, this.fabH * 0.04);
    var waves = s.energy > 0, i, j, u;
    for (i = 0; i < ROWS; i++) {
      var v = i / (ROWS - 1), o = oAt(s.o, v);
      var wy = v * (WN - 1), row = Math.min(WN - 2, Math.floor(wy)), fy = wy - row, h = s.h;
      var oL = this.openL(v), E = lerp(this.closedL, oL, o), cmin = (oL - outer) / cw, st = 0.30 + 0.55 * v;
      var te = this._tieEdge(v), sk = this._skirt(v);
      var upper = v < M.tieV ? Math.sin(Math.PI * v / M.tieV) : 0, sag = sagMax * upper, hem = hemMax * sk;
      var y0 = this.fabTop + v * this.fabH;
      // the hover bulge fades out toward the heading and where the cord holds the cloth
      var wRow = (0.3 + 0.7 * v) * smooth01(0, 0.06, v) * (1 - tie * Math.exp(-0.5 * Math.pow((v - M.tieV) / 0.055, 2)));
      for (j = 0; j < COLS; j++) {
        u = colU[j];
        var normal = lerp(smin(outer + u * cw, E - (1 - u) * cw * cmin, 30), outer + u * (E - outer), st);
        X[j] = lerp(normal, outer + u * (te - outer), tie);
      }
      s.edge[i] = X[COLS - 1];
      for (j = 0; j < COLS; j++) {
        u = colU[j];
        var a = j > 0 ? j - 1 : 0, b = j < COLS - 1 ? j + 1 : COLS - 1;
        var dxdu = (X[b] - X[a]) / ((b - a) / (COLS - 1));
        var w = 0;
        if (waves) {
          var base = row * WM + waveI[j], fx = waveF[j];
          w = lerp(lerp(h[base], h[base+1], fx), lerp(h[base+WM], h[base+WM+1], fx), fy);
        }
        var x = X[j] + w * colWave[j] * wRow, ix = (i * COLS + j) * 6;
        V[ix] = this.toScreen(s, x);
        V[ix + 1] = y0 + tie * (sag * colP14[j] - hem * (0.25 + 0.75 * u));
        V[ix + 2] = u; V[ix + 3] = v; V[ix + 4] = fabW / Math.max(dxdu, 1); V[ix + 5] = w;
        if (i === 0) s.topX[j] = x;
      }
      var so = i * 12, ex = V[(i * COLS + COLS - 1) * 6], ey = V[(i * COLS + COLS - 1) * 6 + 1], sw = 26 + 30 * v;
      s.shadow[so] = ex - s.sign * 2; s.shadow[so + 1] = ey; s.shadow[so + 2] = 0; s.shadow[so + 3] = v; s.shadow[so + 4] = 0; s.shadow[so + 5] = 0;
      s.shadow[so + 6] = ex + s.sign * sw; s.shadow[so + 7] = ey; s.shadow[so + 8] = 1; s.shadow[so + 9] = v; s.shadow[so + 10] = 0; s.shadow[so + 11] = 0;
    }
  };

  // ---------- step ----------
  Curtain.prototype._travel = function (i) { return this.closedL - this.openL(i / (PR - 1)); };
  Curtain.prototype._step = function (dt) {
    var self = this, any = false; this.physMoving = false; this.carMoving = false;
    this.sides.forEach(function (s) { if (self._stepSide(s, dt)) any = true; });
    return any;
  };
  Curtain.prototype._stepSide = function (s, dt) {
    prepare(s);
    var o = s.o, ov = s.ov, g = s.grab, i, r = 0, h;
    if (s.pending === 0 && s.tie <= 0.12) { s.pending = null; s.target = 0; }   // closing waits for the cord to let go
    if (g) {
      r = clamp(Math.round(g.row), 0, PR - 1);
      follow(o, ov, r, g.oT, 2 / M.gripLag, dt);
      if (r > 0) {
        // rings: dragged along the rod by the hand, behind it by the rod friction (they stick for small pulls)
        var pull = g.oT - o[0], slip = Math.abs(pull) > M.ringStick ? pull - (pull > 0 ? M.ringStick : -M.ringStick) : 0;
        // the shorter the cloth between rod and hand, the harder it pulls the rings: their lag scales with the grip height,
        // so a grip near the top drags the rings almost at once instead of bending sharply under them
        follow(o, ov, 0, o[0] + slip, 2 / (M.ringLag * clamp(g.v / 0.5, 0.12, 1)), dt);
        // between the rings and the hand the edge is one even curve: a ring is a hinge, so the cloth may leave it at an angle,
        // and it arrives at the hand hanging straight down. The bend is spread evenly over the span (constant curvature)
        // instead of collecting under the rings, which is where an S that also leaves the rod vertically bends hardest
        for (i = r - 1; i >= 1; i--) {
          h = Math.exp(-(i - g.row) * (i - g.row) / (2 * M.hand * M.hand));
          var t = i / r, sc = 1 - (1 - t) * (1 - t);
          follow(o, ov, i, lerp(o[0] + (o[r] - o[0]) * sc, o[r], h), wUp, dt);
        }
      }
      // the rows next to the hand follow the gripped row itself, never run ahead of it to where the hand is going
      for (i = r + 1; i < PR; i++) {
        h = Math.exp(-(i - g.row) * (i - g.row) / (2 * M.hand * M.hand));
        // just under the hand the lag grows from almost nothing over three rows, so the edge leaves the hand bending gradually
        // (no corner) and the full drag of the free cloth builds up further down
        var ramp = Math.max(0.2, Math.min(1, (i - g.row) / 3));
        follow(o, ov, i, lerp(o[i - 1], o[r], h), wDown[i] / ramp, dt);
      }
    } else {
      var p0 = o[0], side0 = p0 - s.target;
      follow(o, ov, 0, s.target, this.reduced ? 30 : M.ringW, dt);
      var lim = M.ringMax * dt * (this.reduced ? 6 : 1);
      if (Math.abs(o[0] - p0) > lim) { o[0] = p0 + (o[0] > p0 ? lim : -lim); ov[0] = clamp(ov[0], -M.ringMax, M.ringMax); }
      if (side0 * (o[0] - s.target) < 0 || side0 === 0) { o[0] = s.target; ov[0] = 0; }   // rings stop at the end, no rebound
      // a row the hand left ahead of the rings waits where it is (its own position as target only brakes it) instead of being
      // pulled back to them: after a release nothing moves away from where the curtain is going
      var up = s.target > 0.5;
      for (i = 1; i < PR; i++) follow(o, ov, i, up ? Math.max(o[i - 1], o[i]) : Math.min(o[i - 1], o[i]), wDown[i], dt);
    }
    // the stack cannot pack tighter than openL, the cloth cannot pass the seam; a stop takes the speed into it away, never reverses it
    for (i = 0; i < PR; i++) {
      if (o[i] > 1) { o[i] = 1; if (ov[i] > 0) ov[i] = 0; }
      if (o[i] < 0) { o[i] = 0; if (ov[i] < 0) ov[i] = 0; }
    }
    // the leading edge does not stretch: limit its slope between rows, working outward from the row that leads
    var dyMax = this.fabH / (PR - 1) * M.shear, Ti, Tn, Ei, En;
    for (i = r + 1; i < PR; i++) {
      Tn = this._travel(i - 1); Ti = this._travel(i); En = Tn * o[i - 1]; Ei = Ti * o[i];
      if (Math.abs(Ei - En) > dyMax) { o[i] = (En + (Ei > En ? dyMax : -dyMax)) / Ti; ov[i] = ov[i - 1] * Tn / Ti; }
    }
    for (i = r - 1; i >= 0; i--) {
      Tn = this._travel(i + 1); Ti = this._travel(i); En = Tn * o[i + 1]; Ei = Ti * o[i];
      if (Math.abs(Ei - En) > dyMax) { o[i] = (En + (Ei > En ? dyMax : -dyMax)) / Ti; ov[i] = ov[i + 1] * Tn / Ti; }
    }
    // Limit turning angle, not merely horizontal shear. Shear alone allows an abrupt
    // transition from a vertical section to a straight diagonal. Project across the whole
    // chain, including above a low grip; the ring and held row are pinned. The radius is
    // measured in drop units so the same cloth shape survives a phone/desktop resize.
    if (!this.reduced) {
      var EB = s._eb || (s._eb = new Float64Array(PR));
      var VB = s._vb || (s._vb = new Float64Array(PR));
      var drop = this.fabH / (PR - 1), turnMax = 1 / ((PR - 1) * M.bendRadius);
      for (i = 0; i < PR; i++) { EB[i] = this.closedL - this._travel(i) * o[i]; VB[i] = -this._travel(i) * ov[i]; }
      for (var it = 0; it < 32; it++) {
        var adjusted = false;
        // Alternate sweeps so neither the top nor the hem gets a directional bias.
        for (var j = 1; j < PR - 1; j++) {
          i = it % 2 ? PR - 1 - j : j;
          var dl = EB[i] - EB[i - 1], dr = EB[i + 1] - EB[i];
          var angle = Math.atan2(dr, drop) - Math.atan2(dl, drop);
          var excess = Math.abs(angle) - turnMax;
          if (excess <= 0.0001) continue;
          adjusted = true;
          var ga = drop / (drop * drop + dl * dl), gc = drop / (drop * drop + dr * dr), gb = -ga - gc;
          var wa = i - 1 !== 0 && (!g || i - 1 !== r) ? 1 : 0;
          var wb = !g || i !== r ? 1 : 0, wc = !g || i + 1 !== r ? 1 : 0;
          var norm = wa*ga*ga + wb*gb*gb + wc*gc*gc;
          if (!norm) continue;
          var correction = -(angle < 0 ? -excess : excess) / norm * 0.8;
          EB[i - 1] += wa * ga * correction; EB[i] += wb * gb * correction; EB[i + 1] += wc * gc * correction;
          // Remove only velocity that tightens an active bend. Never turn the position
          // correction into delta/dt velocity: that would inject energy at a fast reversal.
          var speed = ga*VB[i - 1] + gb*VB[i] + gc*VB[i + 1];
          if (speed * angle > 0) {
            var impulse = -speed / norm;
            VB[i - 1] += wa*ga*impulse; VB[i] += wb*gb*impulse; VB[i + 1] += wc*gc*impulse;
          }
        }
        if (!adjusted) break;
      }
      for (i = 1; i < PR; i++) {
        o[i] = clamp((this.closedL - EB[i]) / this._travel(i), 0, 1);
        ov[i] = -VB[i] / this._travel(i);
        if ((o[i] === 0 && ov[i] < 0) || (o[i] === 1 && ov[i] > 0)) ov[i] = 0;
      }
    }
    // settle: snap once everything is within a hair of rest
    var moving = !!g;
    for (i = 0; i < PR && !moving; i++) if (Math.abs(ov[i]) > 0.002 || Math.abs(o[i] - s.target) > 0.0015) moving = true;
    if (!moving) { o.fill(s.target); ov.fill(0); if (s.target === 1 && s.pending === null) s.tieHold = true; }
    if (Math.abs(o[0] - s.target) > 0.012 || Math.abs(ov[0]) > 0.06 || g || s.pending !== null) this.carMoving = true;
    // the cord: gathers only once the cloth has come to rest fully open, lets go at once when the cloth is taken or closed
    var goal = this._tieGoal(s);
    if (this.reduced) { s.tie = goal; s.tieRate = 0; }
    else if (s.tie !== goal || s.tieRate) {
      tieBuf[0] = s.tie; tieRate[0] = s.tieRate;
      follow(tieBuf, tieRate, 0, goal, goal > s.tie ? M.tieIn : M.tieOut, dt);
      s.tie = clamp(tieBuf[0], 0, 1); s.tieRate = (s.tie === 0 || s.tie === 1) ? 0 : tieRate[0];
      if (Math.abs(s.tie - goal) < 0.0005 && Math.abs(s.tieRate) < 0.002) { s.tie = goal; s.tieRate = 0; }
      else moving = true;
    }
    // hover bulge: diffuses and fades, never travels or swings
    if (s.energy > 0) {
      var hh = s.h, tmp = s.hv, D = M.waveD * dt, k = 1 - M.waveDecay * dt, e = 0;
      for (var y = 0; y < WN; y++) for (var x = 0; x < WM; x++) {
        var id = y * WM + x, hc = hh[id];
        var lap = (x > 0 ? hh[id - 1] : hc) + (x < WM - 1 ? hh[id + 1] : hc) + (y > 0 ? hh[id - WM] : hc) + (y < WN - 1 ? hh[id + WM] : hc) - 4 * hc;
        tmp[id] = (hc + D * lap) * k;
      }
      for (id = 0; id < WM * WN; id++) { hh[id] = tmp[id]; if (Math.abs(hh[id]) > e) e = Math.abs(hh[id]); }
      s.energy = e;
      if (e > 0.04) moving = true; else { hh.fill(0); tmp.fill(0); s.energy = 0; }
    }
    // the tassel: swung by its pivot (the end of the cord) moving as the tie takes hold or lets go, or the waist shifting. Only
    // while it shows; hidden, it hangs straight and costs nothing. At rest step() returns false at once, so the loop may sleep.
    if (!this.reduced && s.tie > 0.6) {
      var tc = this._tieCord(s), tpx = tc.Xc - 6 * s.sign, tpy = tc.y + 2;
      s._tp = [tpx, tpy];
      if (s.swing.step(tpx, tpy, dt, M.tasselDrive)) moving = true;
      s.tasselA = s.swing.a; s.fringeA = s.swing.f - s.swing.a;
    } else if (s._tp) { s.swing.reset(); s.tasselA = s.fringeA = 0; s._tp = null; }
    if (moving) this.physMoving = true;
    return moving;
  };

  // ---------- hover ----------
  Curtain.prototype._hoverMove = function (X, Y, dx, dy) {
    if (this.reduced) return false;
    this._brushTassel(X, Y, dx);
    var h = this._hit(X, Y);
    if (h) {
      var vv = clamp((Y - this.fabTop) / this.fabH, 0, 1);
      var E2 = this.edgeAt(h, vv), lx = this.toLocal(h, X);
      var u = clamp((lx - this.outer) / (E2 - this.outer), 0, 1);
      this.hover = h;
      this._impulse(h, u, vv, clamp(dx * h.sign, -40, 40) * M.wave);
      return true;
    }
    this.hover = null;
    return false;
  };
  // a hand passing through a hanging tassel pushes it with some of its own speed: the head where it is touched near the knot,
  // the fringe more where it is touched lower down. dx is the pointer move since the last event (about one frame).
  Curtain.prototype._brushTassel = function (X, Y, dx) {
    var self = this, t = performance.now(), dt = this._bt ? (t - this._bt) / 1000 : 1 / 60; this._bt = t;
    if (!dx || dt > 0.08) return;                              // a hand arriving, not moving through
    var v = clamp(dx / Math.max(dt, 0.008), -900, 900);       // the hand's own speed, px/s
    this.sides.forEach(function (s) {
      // the room may open already tied back (a return visit): the cord end is then known before the cloth has ever moved
      if (!s._tp && !self.reduced && s.tie > 0.6) { var tc = self._tieCord(s); s._tp = [tc.Xc - 6 * s.sign, tc.y + 2]; }
      var p = s._tp; if (!p) return;
      var r = Y - p[1]; if (r < 0 || r > 84 || Math.abs(X - p[0]) > 13) return;
      var vh = v * M.tasselBrush;                               // px/s of the hand passed on to the threads
      var lo = clamp((r - 30) / 50, 0, 1);                     // 0 at the head, 1 at the foot of the fringe
      s.swing.brush(-vh / Math.max(18, r) * (1 - 0.6 * lo), -vh / 30 * (0.4 + lo));
      self.wake();
    });
  };
  // a brush of the hand dents a broad patch of the cloth (about 70 x 100 px); nothing is added on entering, nothing cascades
  Curtain.prototype._impulse = function (s, u, v, amt) {
    if (!amt) return;
    var cx = u * (WM - 1), cy = v * (WN - 1), hh = s.h, ru = 4, rv = 3;
    for (var y = 0; y < WN; y++) {
      var fy = Math.exp(-(y - cy) * (y - cy) / (2 * rv * rv)); if (fy < 0.02) continue;
      for (var x = 0; x < WM; x++) {
        var w = Math.exp(-(x - cx) * (x - cx) / (2 * ru * ru)) * fy; if (w < 0.02) continue;
        var id = y * WM + x; hh[id] = clamp(hh[id] + amt * w, -M.waveMax, M.waveMax);
      }
    }
    s.energy = Math.max(s.energy, 1);
    this.wake();
  };

  // ---------- hand ----------
  Curtain.prototype._solveU = function (s, X, v) {
    var lo = 0, hi = 1, o = oAt(s.o, v);
    for (var n = 0; n < 22; n++) { var u = (lo + hi) / 2; if (this._pointX(s, u, v, o) < X) lo = u; else hi = u; }
    return (lo + hi) / 2;
  };
  // travel that puts material point (g.u, g.v) of the untied cloth at local x; the stack limit (1) and the seam (0) bound it.
  // The hand drives the untied shape: while the cord lets go the drawn cloth is a blend that can only lag the hand, never outrun it.
  Curtain.prototype._solveO = function (s, g, targetX) {
    var lo = 0, hi = 1, tie = s.tie; s.tie = 0;
    for (var n = 0; n < 24; n++) { var mid = (lo + hi) / 2; if (this._pointX(s, g.u, g.v, mid) > targetX) lo = mid; else hi = mid; }
    s.tie = tie; return (lo + hi) / 2;
  };
  Curtain.prototype.down = function (X, Y) {
    X = this._ux(X); Y = this._uy(Y);
    var s = this._hit(X, Y); if (!s) return false; prepare(s);
    this._transitionToken = (this._transitionToken || 0) + 1;
    s.pending = null; s.tieHold = false;
    var lx = this.toLocal(s, X), v = clamp((Y - this.fabTop) / this.fabH, 0.01, 1), u;
    for (var i = 0; i < 5; i++) { u = this._solveU(s, lx, v); v = clamp(v + (Y - this._pointY(s, u, v)) / this.fabH, 0.01, 1); }
    u = this._solveU(s, lx, v);
    var row = v * (PR - 1), o = oAt(s.o, v), now = performance.now();
    var tie = s.tie; s.tie = 0; var px = this._pointX(s, u, v, o); s.tie = tie;   // offset measured on the untied shape: no jump at the grab
    // the held material point stays the same for the whole drag: moving the pointer up or down does not slide the grip
    s.grab = { row: row, u: u, v: v, startX: lx, offsetX: lx - px, targetX: px, oT: o, hist: [[now, o]], lastMove: now, moved: 0 };
    this.dragging = s; this.state = 'dragging'; if (this.opts.onState) this.opts.onState('dragging');
    this.wake(); return true;
  };
  Curtain.prototype.move = function (X, Y, dx, dy) {
    var k = this.k || 1; X = this._ux(X); Y = this._uy(Y); dx = (dx || 0) / k; dy = (dy || 0) / k;
    var s = this.dragging; if (!s) return this._hoverMove(X, Y, dx, dy);
    var g = s.grab, lx = this.toLocal(s, X), now = performance.now();
    g.targetX = lx - g.offsetX;
    var next = this._solveO(s, g, g.targetX);
    if (Math.abs(next - g.oT) > 1e-5) { g.lastMove = now; g.hist.push([now, next]); }
    g.oT = next;
    g.hist = g.hist.filter(function (p) { return now - p[0] <= M.releaseWindow; });
    g.moved = Math.max(g.moved, Math.abs(lx - g.startX));
    this.wake(); return true;
  };
  Curtain.prototype.up = function (cancelled) {
    var s = this.dragging; if (!s) return null;
    var g = s.grab, now = performance.now(), vel = 0;
    var hist = g.hist.filter(function (p) { return now - p[0] <= M.releaseWindow; });
    if (now - g.lastMove <= M.staleVelocity && hist.length > 1) {
      var a = hist[0], b = hist[hist.length - 1];
      if (b[0] - a[0] > 8) vel = (b[1] - a[1]) / ((b[0] - a[0]) / 1000);
    }
    var row = clamp(Math.round(g.row), 0, PR - 1), o = (s.o[0] + s.o[row] + g.oT) / 3, wasOpen = s.target === 1;
    var fling = g.moved >= M.flingFrac * this._travel(row);
    var openIt = cancelled ? wasOpen : (wasOpen ? !(o < 0.62 || (fling && vel < -1.4)) : (o > M.openFraction || (fling && vel > M.flingSpeed && o > 0.06)));
    s.grab = null; this.dragging = null;
    if (openIt) this.open(s === this.L ? 'L' : 'R');
    else if (wasOpen) this.close();
    else { this._aim(s, 0); this.state = 'closed'; this.wake(); if (this.opts.onState) this.opts.onState('closed'); }
    return openIt;
  };

  // ---------- public controls ----------
  Curtain.prototype._aim = function (s, v) {
    prepare(s); s.tieHold = false;
    if (v === 0 && s.tie > 0.12) s.pending = 0; else { s.pending = null; s.target = v; }
  };
  Curtain.prototype.open = function (first) {
    if (this.reduced) { this.setOpen(1); return; }
    var self = this, a = first === 'R' ? this.R : this.L, b = a === this.L ? this.R : this.L;
    var token = this._transitionToken = (this._transitionToken || 0) + 1;
    this.state = 'opening'; if (this.opts.onState) this.opts.onState('opening');
    this._aim(a, 1); this.wake();
    setTimeout(function () { if (self._transitionToken !== token) return; self._aim(b, 1); self.wake(); }, 120);
  };
  Curtain.prototype.close = function () {
    if (this.reduced) { this.setOpen(0); return; }
    var self = this, token = this._transitionToken = (this._transitionToken || 0) + 1;
    this.state = 'closing'; if (this.opts.onState) this.opts.onState('closing');
    this._aim(this.L, 0); this.wake();
    setTimeout(function () { if (self._transitionToken !== token) return; self._aim(self.R, 0); self.wake(); }, 100);
  };
  Curtain.prototype.setOpen = function (v) {
    this._transitionToken = (this._transitionToken || 0) + 1; this.dragging = null;
    var self = this;
    this.sides.forEach(function (s) {
      prepare(s); s.target = v; s.pending = null; s.o.fill(v); s.ov.fill(0); s.grab = null;
      s.tieHold = v === 1; s.tie = self._tieGoal(s); s.tieRate = 0;
      s.h.fill(0); s.hv.fill(0); s.energy = 0;
    });
    this.state = v ? 'open' : 'closed'; this.draw(); this._report(); if (this.opts.onState) this.opts.onState(this.state);
  };

  window.Curtain = Curtain;
})();
