/* The stag turns its head toward the hand. One photograph, laid on a grid whose points carry a depth (depth.png): the head is
   turned about the top of the neck as a solid would be, so the muzzle travels far, the ears and antlers the other way; down the
   neck the turn dies away and the shoulders stay on the wall. Nothing is computed while it hangs still. */
(function () {
  'use strict';
  var GW = 98, GH = 175, PW = 782, PH = 1400;            // the grid, and the units of the picture
  var AX = 397, AZ = -70, Y0 = 930, Y1 = 1290;            // the axis it turns on; the turn is whole above Y0 and gone at Y1
  var REACH = 250, HEAD = 0.63;                           // it minds the hand only this near its head (px of the 1440 x 900 room); the head's middle, down the picture
  var PAD = 40;                                          // room at the sides for what swings out
  function load(u) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = u; }); }
  // host: an element the size of the picture on the wall (w x h css px); res: canvas px per css px
  // max: how far it turns (degrees; past 12 the corner of the mouth smears), idle: seconds of a still hand before it looks ahead
  // again, speed: how quickly it follows
  function Stag(host, w, h, base, res) {
    var S = { max: 8, idle: 4, speed: 4.4, angle: 0, target: 0 };
    var cv = document.createElement('canvas'), kx = w / PW, pad = PAD * kx;
    cv.width = Math.round((w + 2 * pad) * res); cv.height = Math.round(h * res);
    cv.style.cssText = 'position:absolute;left:' + -pad + 'px;top:0;width:' + (w + 2 * pad) + 'px;height:' + h + 'px;pointer-events:none';
    var gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true }); if (!gl) return Promise.reject(new Error('no webgl'));
    return Promise.all([load(base + (window.NOEL_ACT >= 1 ? 'stag_noel.webp' : 'stag.webp')), load(base + 'depth.png')]).then(function (im) {
      function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
      var p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec3 a;uniform float th;varying vec2 uv;varying float sh;' +
        'void main(){uv=a.xy/vec2(' + PW + '.,' + PH + '.);float t=th*(1.-smoothstep(' + Y0 + '.,' + Y1 + '.,a.y));float x=a.x-' + AX + '.,z=a.z+' + -AZ + '.;' +
        'float X=x*cos(t)+z*sin(t),Z=z*cos(t)-x*sin(t);' +
        'gl_Position=vec4((X+' + (AX + PAD) + '.)/' + (PW + 2 * PAD) + '.*2.-1.,1.-uv.y*2.,-Z/1200.,1.);}'));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 uv;uniform sampler2D s;void main(){vec4 c=texture2D(s,uv);if(c.a<.02)discard;gl_FragColor=c;}'));
      gl.linkProgram(p); gl.useProgram(p);
      var d = document.createElement('canvas'); d.width = GW; d.height = GH; var g = d.getContext('2d'); g.drawImage(im[1], 0, 0); var dd = g.getImageData(0, 0, GW, GH).data;
      var v = new Float32Array(GW * GH * 3), q = [], x, y, i = 0;
      for (y = 0; y < GH; y++) for (x = 0; x < GW; x++) { v[i++] = x / (GW - 1) * PW; v[i++] = y / (GH - 1) * PH; v[i++] = dd[(y * GW + x) * 4] / 255 * 540 - 220; }
      for (y = 0; y < GH - 1; y++) for (x = 0; x < GW - 1; x++) { var n = y * GW + x; q.push(n, n + 1, n + GW, n + 1, n + GW + 1, n + GW); }
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(q), gl.STATIC_DRAW);
      var la = gl.getAttribLocation(p, 'a'), th = gl.getUniformLocation(p, 'th'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 3, gl.FLOAT, false, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      // brought down to the canvas's own size first (no shimmer)
      var tc = document.createElement('canvas'); tc.width = Math.min(im[0].width, Math.round(w * res * 1.25)); tc.height = Math.round(tc.width * PH / PW);
      var tg = tc.getContext('2d'); tg.imageSmoothingQuality = 'high';
      function skin(pic) { tg.clearRect(0, 0, tc.width, tc.height); tg.drawImage(pic, 0, 0, tc.width, tc.height); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc); }
      skin(im[0]);
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k[0], k[1]); });
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.viewport(0, 0, cv.width, cv.height);
      var wear = 0, worn = 'rest';
      function draw() { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(th, S.angle * Math.PI / 180); gl.drawElements(gl.TRIANGLES, q.length, gl.UNSIGNED_SHORT, 0); cv.pose = S.angle ? 0 : worn; }   // pose: see js/roombake.js, stills
      // ---------- the turning: slow to start, heavy to stop ----------
      var vel = 0, raf = 0, last = 0, idleT = 0;
      function frame(now) {
        var dt = Math.min(.05, (now - last) / 1000), k = S.speed; last = now;
        for (var n = 0; n < 4; n++) { var h4 = dt / 4; vel += (k * k * (S.target - S.angle) - 2 * .92 * k * vel) * h4; S.angle += vel * h4; }
        if (Math.abs(S.target - S.angle) < .01 && Math.abs(vel) < .02) { S.angle = S.target; vel = 0; raf = 0; draw(); return; }
        draw(); raf = requestAnimationFrame(frame);
      }
      function to(a) { S.target = a; if (!raf && Math.abs(a - S.angle) > .01) { last = performance.now(); raf = requestAnimationFrame(frame); } }
      // dx: how far the hand is to the side of the head, in widths of the stag
      S.look = function (dx) { to(S.max * Math.tanh(dx / 1.2)); clearTimeout(idleT); idleT = setTimeout(function () { to(0); }, S.idle * 1000); };
      S.rest = function () { clearTimeout(idleT); to(0); };
      // another photograph of the same head (the wreath put on it at Christmas, js/gifts.js)
      S.wear = function (u) { return load(u).then(function (pic) { skin(pic); worn = 'rest' + ++wear; draw(); }); };
      S.canvas = cv; S.draw = cv.redraw = draw; draw(); host.appendChild(cv); return S;
    });
  }

  // ---------- on the wall: the photograph steps aside for it, and comes back if the drawing cannot be had ----------
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]reduced\b/.test(location.search)) return;
  function mount() {
    var img = document.querySelector('#world>.piece img[src*="wc_43853297"]'); if (!img) return;
    var host = img.parentNode, w = parseFloat(img.style.width), h = parseFloat(img.style.height);
    Stag(host, w, h, 'img/stag/', Math.min(4, 2 * Math.max(1.5, devicePixelRatio || 1))).then(function (S) {
      img.style.opacity = 0;
      S.canvas.addEventListener('webglcontextlost', function () { S.canvas.remove(); img.style.opacity = ''; });
      addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch' || !document.body.classList.contains('in-room')) return;
        var r = host.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height * HEAD;
        if (Math.hypot(dx, dy) > REACH * r.width / host.offsetWidth) S.rest(); else S.look(dx / r.width);
      }, { passive: true });
      document.documentElement.addEventListener('mouseleave', S.rest);
      window.__stag = S;
    }).catch(function () {});
  }
  function go() { (window.requestIdleCallback || function (f) { setTimeout(f, 200); })(mount); }
  if (document.readyState === 'complete') go(); else addEventListener('load', go);
})();
