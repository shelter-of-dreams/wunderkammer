/* Curtain: two hanging cloths on a rod, drawn with WebGL.
   Each curtain is a mesh whose columns are fabric (u: 0 = outer edge, 1 = leading edge) and whose rows hang from the rod (v: 0 top, 1 hem).
   The leading edge of every row is a node in a vertical spring chain, so a grip pulls the region around it and the hem lags and sways.
   Rings slide on the rod and gather from the leading edge outward; fold depth comes from how much cloth is squeezed into each pixel.
   A small wave field on each cloth carries the ripple when the pointer brushes past. Nothing animates when nothing touches it. */
(function () {
  'use strict';

  var K = 13;              // folds and rings per curtain
  var COLS = 132, ROWS = 64;
  var PR = 26;             // physics rows (spring chain)
  var WM = 56, WN = 26;    // wave field
  var FIXED = 1 / 240;
  var TIEV = 0.56;         // height of the tieback cord, as a fraction of the drop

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
    this.tie = 0; this.tieV = 0; this.tieT = 0;   // tieback: 0 hanging free, 1 tied back at the side
    this.target = 0;
    this.grab = null;          // {row, o0, x0}
    this.h = new Float32Array(WM * WN); this.hv = new Float32Array(WM * WN);
    this.energy = 0;
    this.verts = new Float32Array(COLS * ROWS * 6);
    this.shadow = new Float32Array(2 * ROWS * 6);
    this.topX = new Float32Array(COLS);
    this.edge = new Float32Array(ROWS);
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
    this.vbo = gl.createBuffer(); this.sbo = gl.createBuffer();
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
    var W = window.innerWidth, H = window.innerHeight;
    this.W = W; this.H = H; this.dpr = dpr;
    [this.c, this.rc].forEach(function (cv) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px'; });
    this.rodY = 19;
    this.fabTop = 33;
    this.bottom = H + 2;
    this.outer = -16;
    this.closedL = W / 2 + 7;
    this.gather = clamp(W * 0.074, 88, 132);
    this.closedW = this.closedL - this.outer;
    this.fabW = this.closedW * 1.32;
    this.fabH = this.bottom - this.fabTop;
    this.draw();
  };
  Curtain.prototype.openL = function (v) { return this.gather * (1 + 0.34 * Math.pow(v, 1.5)); };
  Curtain.prototype.edgeAt = function (s, v) { // local x of leading edge at height v
    var f = v * (PR - 1), i = Math.min(PR - 2, Math.floor(f)), t = f - i;
    var o = lerp(s.o[i], s.o[i + 1], t);
    var E = lerp(this.closedL, this.openL(v), o);
    return s.tie > 0.0005 ? lerp(E, this.tieX(v), s.tie) : E;
  };
  // the tied-back shape: spread wide under the rod, pinched at the cord, flaring again to the floor
  Curtain.prototype.tieX = function (v) {
    // a tall arch: from near the middle of the rod almost straight down to the cord; the cloth droops a little over the cord,
    // then falls nearly straight to the floor. The room may set the three widths (setTieShape) so the arch fits its walls.
    var g = this.gather, t = this.tieShape || { x0: this.W * 0.25, xt: g * 0.66, xb: g * 0.95 }, vt = TIEV;
    var pouf = (t.xt * 0.5) * Math.exp(-Math.pow((v - (vt - 0.035)) / 0.075, 2));
    if (v < vt) return t.xt + (t.x0 - t.xt) * Math.pow(1 - v / vt, 0.85) + pouf;
    return t.xt + (t.xb - t.xt) * Math.pow((v - vt) / (1 - vt), 1.3) + pouf;
  };
  Curtain.prototype.setTieShape = function (t) { this.tieShape = t; this.draw();
  };
  Curtain.prototype.freeEdge = function (s, v) {
    var f = v * (PR - 1), i = Math.min(PR - 2, Math.floor(f)), t = f - i;
    return lerp(this.closedL, this.openL(v), lerp(s.o[i], s.o[i + 1], t));
  };
  Curtain.prototype.toScreen = function (s, x) { return s.sign > 0 ? x : this.W - x; };
  Curtain.prototype.toLocal = function (s, X) { return s.sign > 0 ? X : this.W - X; };

  Curtain.prototype._waveAt = function (s, u, v) {
    var x = u * (WM - 1), y = v * (WN - 1);
    var i = Math.min(WM - 2, Math.floor(x)), j = Math.min(WN - 2, Math.floor(y)), fx = x - i, fy = y - j;
    var h = s.h;
    return lerp(lerp(h[j * WM + i], h[j * WM + i + 1], fx), lerp(h[(j + 1) * WM + i], h[(j + 1) * WM + i + 1], fx), fy);
  };

  Curtain.prototype._build = function (s) {
    var V = s.verts, row = new Float32Array(COLS), outer = this.outer, cw = this.closedW;
    for (var i = 0; i < ROWS; i++) {
      var v = i / (ROWS - 1);
      var E = this.edgeAt(s, v);
      s.edge[i] = E;
      var cmin = (Math.min(this.openL(v), E) - outer) / cw;
      var stackT = 0.30 + 0.55 * v;
      for (var j = 0; j < COLS; j++) {
        var u = j / (COLS - 1);
        var a = outer + u * cw;
        var b = E - (1 - u) * cw * cmin;
        var xs = smin(a, b, 30);
        var xu = outer + u * (E - outer);
        row[j] = lerp(xs, xu, stackT);
      }
      for (j = 0; j < COLS; j++) {
        u = j / (COLS - 1);
        var dxdu = (row[Math.min(COLS - 1, j + 1)] - row[Math.max(0, j - 1)]) / ((Math.min(COLS - 1, j + 1) - Math.max(0, j - 1)) / (COLS - 1));
        var comp = this.fabW / Math.max(dxdu, 1);
        var w = this._waveAt(s, u, v);
        var x = row[j] + w * (0.35 + 0.65 * u) * (0.3 + 0.7 * v);
        var o = (i * COLS + j) * 6;
        V[o] = this.toScreen(s, x); V[o + 1] = this.fabTop + v * this.fabH;
        V[o + 2] = u; V[o + 3] = v; V[o + 4] = comp; V[o + 5] = w;
        if (i === 0) s.topX[j] = x;
      }
      // cast shadow strip beside the leading edge
      var so = i * 12, ex = row[COLS - 1] + this._waveAt(s, 1, v) * (0.3 + 0.7 * v);
      var sw = 26 + 30 * v;
      s.shadow[so] = this.toScreen(s, ex - 2); s.shadow[so + 1] = this.fabTop + v * this.fabH; s.shadow[so + 2] = 0; s.shadow[so + 3] = v; s.shadow[so + 4] = 0; s.shadow[so + 5] = 0;
      s.shadow[so + 6] = this.toScreen(s, ex + sw); s.shadow[so + 7] = this.fabTop + v * this.fabH; s.shadow[so + 8] = 1; s.shadow[so + 9] = v; s.shadow[so + 10] = 0; s.shadow[so + 11] = 0;
    }
  };

  // ---------- drawing ----------
  Curtain.prototype.draw = function () {
    var self = this;
    this.sides.forEach(function (s) { self._build(s); });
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
      gl.bindBuffer(gl.ARRAY_BUFFER, self.sbo); gl.bufferData(gl.ARRAY_BUFFER, s.shadow, gl.DYNAMIC_DRAW);
      self._attribs(gl);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, self.sibo);
      gl.drawElements(gl.TRIANGLES, self.nSIdx, gl.UNSIGNED_SHORT, 0);
    });
    gl.useProgram(this.prog);
    gl.uniform2f(L.res, this.W, this.H);
    gl.uniform1f(gl.getUniformLocation(this.prog, 'uDpr'), this.dpr);
    gl.uniform1f(L.k, K); gl.uniform1f(L.fw, this.fabW); gl.uniform1f(L.fh, this.fabH);
    gl.uniform1f(L.tex, this.hasTex ? 1 : 0);
    if (this.hasTex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.uniform1i(L.dam, 0); }
    // the right curtain overlaps the left at the seam
    [this.L, this.R].forEach(function (s) {
      gl.uniform1f(L.dir, s.sign); gl.uniform1f(L.seed, s.seed); gl.uniform1f(gl.getUniformLocation(self.prog, 'uTie'), clamp(s.tie, 0, 1));
      gl.bindBuffer(gl.ARRAY_BUFFER, self.vbo); gl.bufferData(gl.ARRAY_BUFFER, s.verts, gl.DYNAMIC_DRAW);
      self._attribs(gl);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, self.ibo);
      gl.drawElements(gl.TRIANGLES, self.nIdx, gl.UNSIGNED_SHORT, 0);
    });
  };

  // Plain 2D fallback when WebGL is unavailable: flat-shaded fold strips
  Curtain.prototype._draw2D = function () {
    var x = this.ctx2d, dpr = this.dpr, self = this;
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
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, this.H);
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
      var d = X < W / 2 ? 1 : -1, toward = near ? d : -d;           // +1: the arc on the ring's right-hand side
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

  // the tieback: a twisted cord from a hook in the wall, round the gathered cloth, with a tassel hanging in front
  Curtain.prototype._drawTies = function (x) {
    var self = this, y = this.fabTop + TIEV * this.fabH;
    this.sides.forEach(function (s) {
      var a = clamp(s.tie, 0, 1); if (a < 0.02) return;
      var d = s.sign, Xw = self.toScreen(s, -4), Xe = self.toScreen(s, self.edgeAt(s, TIEV) + 5);
      var Xc = Xw + (Xe - Xw) * Math.min(1, a * 1.15);           // the cord is drawn round as the cloth comes in
      x.save(); x.globalAlpha = Math.min(1, a * 1.6);
      x.lineCap = 'round';
      x.strokeStyle = 'rgba(12,8,4,.35)'; x.lineWidth = 8;
      x.beginPath(); x.moveTo(Xw, y + 3); x.quadraticCurveTo((Xw + Xc) / 2, y + 10, Xc, y + 4); x.stroke();
      x.strokeStyle = '#26301f'; x.lineWidth = 6.5;
      x.beginPath(); x.moveTo(Xw, y); x.quadraticCurveTo((Xw + Xc) / 2, y + 7, Xc, y + 1); x.stroke();
      // the twist of the cord
      var n = Math.max(2, Math.floor(Math.abs(Xc - Xw) / 5));
      x.strokeStyle = 'rgba(150,132,84,.55)'; x.lineWidth = 1.1;
      for (var i = 0; i < n; i++) {
        var t = (i + 0.5) / n, px = Xw + (Xc - Xw) * t, py = y + 7 * 2 * t * (1 - t) + t;
        x.beginPath(); x.moveTo(px - 1.6 * d, py - 2.6); x.lineTo(px + 1.6 * d, py + 2.6); x.stroke();
      }
      if (a > 0.6) {                                              // the tassel, hanging from the front of the knot
        var ta = Math.min(1, (a - 0.6) / 0.3), tx = Xc - 7 * d, ty = y + 4, sw = Math.sin(performance.now() / 1000 * 0) * 0;
        x.globalAlpha = ta;
        x.strokeStyle = '#26301f'; x.lineWidth = 2;
        x.beginPath(); x.moveTo(tx, ty); x.lineTo(tx, ty + 12); x.stroke();
        var kg = x.createLinearGradient(tx - 6, 0, tx + 6, 0);
        kg.addColorStop(0, '#1a140b'); kg.addColorStop(0.4, '#5d4a2b'); kg.addColorStop(1, '#17110a');
        x.fillStyle = kg; x.beginPath(); x.ellipse(tx, ty + 18, 5.5, 7, 0, 0, Math.PI * 2); x.fill();
        x.fillStyle = '#2b3524'; x.fillRect(tx - 6, ty + 24, 12, 4);
        for (i = 0; i < 13; i++) {
          var f = i / 12 - 0.5, len = 44 - Math.abs(f) * 10;
          x.strokeStyle = i % 3 ? '#4f4426' : '#6d5d33'; x.lineWidth = 1.3;
          x.beginPath(); x.moveTo(tx + f * 10, ty + 28); x.quadraticCurveTo(tx + f * 13, ty + 28 + len * 0.6, tx + f * 15 + sw, ty + 28 + len); x.stroke();
        }
        x.fillStyle = '#26301f'; x.fillRect(tx - 7, ty + 33, 14, 2.5);
      }
      x.restore();
    });
  };

  // ---------- physics ----------
  Curtain.prototype._step = function (dt) {
    var self = this, any = false; this.physMoving = false; this.carMoving = false;
    this.sides.forEach(function (s) {
      var o = s.o, ov = s.ov, kT = 9000, kS = 30, damp = 5.5;
      if (self.reduced) damp = 40;
      for (var i = 0; i < PR; i++) {
        var f = 0;
        if (i > 0) f += kT * (o[i - 1] - o[i]);
        if (i < PR - 1) f += kT * (o[i + 1] - o[i]);
        f += kS * (o[0] - o[i]);
        f -= damp * ov[i];
        if (i === 0) {
          if (s.grab) f -= 26 * ov[i];                       // rings drag on the pole
          else f = 0;                                          // released: the carriage below leads the rings
        }
        ov[i] += f * dt;
      }
      for (i = 0; i < PR; i++) o[i] += ov[i] * dt;
      if (!s.grab) {                                         // rings run to the end of the pole: a damped spring, a little overshoot
        var kD = self.reduced ? 400 : 46, cD = self.reduced ? 40 : 11.5;
        var a = kD * (s.target - o[0]) - cD * ov[0];
        ov[0] += a * dt; o[0] += ov[0] * dt;
      }
      if (Math.abs(o[0] - s.target) > 0.012 || Math.abs(ov[0]) > 0.06 || s.grab) self.carMoving = true;
      if (s.grab) {
        var g = s.grab, sig = 2.4;
        for (i = 0; i < PR; i++) {
          var wgt = Math.exp(-((i - g.row) * (i - g.row)) / (2 * sig * sig));
          var prev = o[i];
          o[i] = lerp(o[i], g.oT, wgt * 0.5);
          ov[i] = lerp(ov[i], (o[i] - prev) / dt * 0.6 + ov[i] * 0.4, wgt);
        }
      }
      // ends of travel: the rings stop at the finials and at the seam
      for (i = 0; i < PR; i++) {
        if (o[i] > 1.06) { o[i] = 1.06; if (ov[i] > 0) ov[i] *= -0.2; }
        if (o[i] < -0.015) { o[i] = -0.015; if (ov[i] < 0) ov[i] *= -0.15; }
      }
      // wave field
      if (s.energy > 1e-4) {
        var h = s.h, hv = s.hv, c2 = 1100, wd = self.reduced ? 30 : 3.8, e = 0;
        for (var y = 0; y < WN; y++) for (var x = 0; x < WM; x++) {
          var id = y * WM + x, hc = h[id];
          var lap = (x > 0 ? h[id - 1] : hc) + (x < WM - 1 ? h[id + 1] : hc) + (y > 0 ? h[id - WM] : hc) + (y < WN - 1 ? h[id + WM] : hc) - 4 * hc;
          hv[id] += (c2 * lap * 0.6 - wd * hv[id] - 2.0 * hc) * dt;
        }
        for (id = 0; id < WM * WN; id++) { h[id] += hv[id] * dt; e += h[id] * h[id] + hv[id] * hv[id] * 0.002; }
        s.energy = e; if (e > 0.02) any = true; else { h.fill(0); hv.fill(0); s.energy = 0; }
      }
      // tieback: once the rings reach the finial the cord takes the cloth; it lets go before the curtain is drawn or when it is taken in hand
      if (s.grab || s.target < 1 || self.state === 'closing') s.tieT = 0;
      else if (o[0] > 0.985 && Math.abs(ov[0]) < 0.35) s.tieT = 1;
      if (self.reduced) { s.tie = s.tieT; s.tieV = 0; }
      else {
        var ta = (s.tieT ? 70 : 120) * (s.tieT - s.tie) - (s.tieT ? 8.5 : 22) * s.tieV;
        s.tieV += ta * dt; s.tie += s.tieV * dt;
        if (s.tie < 0) { s.tie = 0; s.tieV = 0; }
        if (Math.abs(s.tie - s.tieT) < 0.001 && Math.abs(s.tieV) < 0.01) { s.tie = s.tieT; s.tieV = 0; } else any = true;
      }
      var moving = !!s.grab;
      for (i = 0; i < PR && !moving; i++) if (Math.abs(ov[i]) > 0.002 || Math.abs(o[i] - s.target) > 0.0015) moving = true;
      if (moving) { any = true; self.physMoving = true; } else if (!s.grab) { for (i = 0; i < PR; i++) { o[i] = s.target; ov[i] = 0; } }
    });
    return any;
  };

  Curtain.prototype.wake = function () {
    if (this.awake) return;
    this.awake = true; this.carMoving = true; this.last = performance.now(); this.acc = 0;
    requestAnimationFrame(this._frame);
  };
  Curtain.prototype._frame = function (now) {
    var dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.acc += dt;
    var any = true;
    while (this.acc >= FIXED) { any = this._step(FIXED); this.acc -= FIXED; }
    this.draw();
    this._report();
    if (!this.carMoving) this._settle();
    if (any || this.L.grab || this.R.grab) requestAnimationFrame(this._frame);
    else this.awake = false;
  };
  Curtain.prototype.openness = function () { return Math.max(this.L.o[0], this.R.o[0], this.L.o[PR >> 1], this.R.o[PR >> 1]); };
  Curtain.prototype._report = function () { if (this.opts.onProgress) this.opts.onProgress(this.openness(), this); };
  Curtain.prototype._settle = function () {
    var st = (this.L.target === 1 && this.R.target === 1) ? 'open' : (this.L.target === 0 && this.R.target === 0 ? 'closed' : this.state);
    if (st !== this.state) { this.state = st; if (this.opts.onState) this.opts.onState(st); }
  };

  // ---------- public controls ----------
  Curtain.prototype.setOpen = function (v) {
    var self = this;
    this.sides.forEach(function (s) { s.target = v; s.o.fill(v); s.ov.fill(0); s.grab = null; s.tie = s.tieT = v ? 1 : 0; s.tieV = 0; });
    this.state = v ? 'open' : 'closed';
    this.draw(); this._report();
    if (self.opts.onState) self.opts.onState(this.state);
  };
  Curtain.prototype.open = function (first) {
    var self = this, a = first === 'R' ? this.R : this.L, b = a === this.L ? this.R : this.L;
    this.state = 'opening'; if (this.opts.onState) this.opts.onState('opening');
    a.target = 1; this.wake();
    setTimeout(function () { b.target = 1; self.wake(); }, this.reduced ? 0 : 150);
  };
  Curtain.prototype.close = function () {
    var self = this;
    this.state = 'closing'; if (this.opts.onState) this.opts.onState('closing');
    // the cords let go first, then the cloth runs along the pole
    var tied = !this.reduced && (this.L.tie > 0.05 || this.R.tie > 0.05);
    this.wake();
    setTimeout(function () {
      self.L.target = 0; self.wake();
      setTimeout(function () { self.R.target = 0; self.wake(); }, self.reduced ? 0 : 110);
    }, tied ? 360 : 0);
  };

  // which cloth is under a screen point
  Curtain.prototype.hit = function (X, Y) {
    if (Y < this.fabTop - 14) return null;
    var v = clamp((Y - this.fabTop) / this.fabH, 0, 1);
    // right cloth is drawn on top at the seam
    var r = this.toLocal(this.R, X); if (r < this.edgeAt(this.R, v) + 6) return this.R;
    var l = this.toLocal(this.L, X); if (l < this.edgeAt(this.L, v) + 6) return this.L;
    return null;
  };

  Curtain.prototype.down = function (X, Y) {
    var s = this.hit(X, Y); if (!s) return false;
    var v = clamp((Y - this.fabTop) / this.fabH, 0, 1);
    var E = this.edgeAt(s, v);
    s.grab = { row: v * (PR - 1), x0: this.toLocal(s, X), E0: this.freeEdge(s, v), oT: this._oFor(s, this.freeEdge(s, v), v), t: performance.now(), hist: [] };
    this.dragging = s;
    if (this.state === 'closed' || this.state === 'open') { this.state = 'dragging'; if (this.opts.onState) this.opts.onState('dragging'); }
    this.wake();
    return true;
  };
  Curtain.prototype._oFor = function (s, E, v) {
    var o = (this.closedL - E) / (this.closedL - this.openL(v));
    if (o > 1) o = 1 + (o - 1) * 0.25;             // a little give past the finial
    if (o < 0) o = o * 0.2;
    return o;
  };
  Curtain.prototype.move = function (X, Y, dx, dy) {
    var s = this.dragging;
    if (s) {
      var g = s.grab, v = clamp(g.row / (PR - 1), 0, 1);
      var E = g.E0 + (this.toLocal(s, X) - g.x0);
      g.oT = this._oFor(s, E, v);
      var now = performance.now(); g.hist.push([now, g.oT]); while (g.hist.length > 6) g.hist.shift();
      g.row = lerp(g.row, clamp((Y - this.fabTop) / this.fabH, 0, 1) * (PR - 1), 0.15);
      this.wake();
      return true;
    }
    if (this.reduced) return false;
    var h = this.hit(X, Y);
    if (h) {
      var vv = clamp((Y - this.fabTop) / this.fabH, 0, 1);
      var E2 = this.edgeAt(h, vv), lx = this.toLocal(h, X);
      var u = clamp((lx - this.outer) / (E2 - this.outer), 0, 1);
      var push = clamp(dx * h.sign, -40, 40);
      var entering = this.hover !== h;
      this.hover = h;
      this._impulse(h, u, vv, push * 0.9 + (entering ? 7 * (push >= 0 ? 1 : -1) : 0), entering ? 6 : 2.2, entering);
      return true;
    }
    this.hover = null;
    return false;
  };
  Curtain.prototype._impulse = function (s, u, v, amt, rad, cascade) {
    if (!amt) return;
    var cx = u * (WM - 1), cy = v * (WN - 1), hv = s.hv;
    for (var y = 0; y < WN; y++) {
      var dyy = (y - cy), fall = cascade ? Math.exp(-dyy * dyy / (2 * 64)) : Math.exp(-dyy * dyy / (2 * rad * rad));
      if (fall < 0.02) continue;
      for (var x = 0; x < WM; x++) {
        var dxx = x - cx, w = Math.exp(-dxx * dxx / (2 * rad * rad)) * fall;
        if (w < 0.02) continue;
        hv[y * WM + x] += amt * w * 1.7;
      }
    }
    s.energy = Math.max(s.energy, 1);
    this.wake();
  };
  Curtain.prototype.up = function () {
    var s = this.dragging; if (!s) return null;
    var g = s.grab, vel = 0;
    if (g.hist.length > 1) { var a = g.hist[0], b = g.hist[g.hist.length - 1]; if (b[0] - a[0] > 8) vel = (b[1] - a[1]) / ((b[0] - a[0]) / 1000); }
    var o = (s.o[0] + s.o[PR >> 1] + g.oT) / 3;
    var wasOpen = s.target === 1;
    s.grab = null; this.dragging = null;
    var openIt;
    if (wasOpen) openIt = !(o < 0.62 || vel < -1.4);
    else openIt = o > 0.3 || (vel > 1.1 && o > 0.06);
    if (openIt) { if (!wasOpen || this.state !== 'open') this.open(s === this.L ? 'L' : 'R'); else { s.target = 1; this.wake(); } }
    else if (wasOpen) this.close();
    else { s.target = 0; this.state = 'closed'; this.wake(); if (this.opts.onState) this.opts.onState('closed'); }
    return openIt;
  };

  window.Curtain = Curtain;
})();
