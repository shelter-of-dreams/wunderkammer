/* The gramophone on its console table, left of the cabinet in the room (js/room.js), painted in code the way js/frames.js paints the frames:
   each piece is a height field (cm, y up, origin at the middle of its foot) built from simple shapes, lit from the upper left,
   then coloured by material. Seen from the room's eye: straight on, a little from above, so a top face shows as a strip
   K = 0.2 of its depth. The record is its own layer, turned each frame; the tone arm is its own layer, swung about its pivot. */
(function () {
  'use strict';
  var RS = 4.8;            // canvas px per cm (2x the room's 2.4 px/cm; the canvas is shown at half size)
  // the cabinet behind is drawn as a straight elevation (no top face shows anywhere), so tops are kept very thin:
  var K = 0.1;             // the gramophone's lid and record: just enough to read the record turning
  var KC = 0.035;          // console tops: only the marble's edge
  var L = norm([-0.5, 0.55, 0.67]), HV = norm([L[0], L[1], L[2] + 1]);

  function norm(v) { var n = Math.hypot(v[0], v[1], v[2]); return [v[0] / n, v[1] / n, v[2] / n]; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ss(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function hash(x, y, s) { var h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function vn(x, y, s) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, s) { return vn(x, y, s) * 0.55 + vn(x * 2.03, y * 2.03, s + 7) * 0.3 + vn(x * 4.1, y * 4.1, s + 13) * 0.15; }
  function ridged(x, y, s) { return 1 - Math.abs(2 * fbm(x, y, s) - 1); }

  // ---------- shapes ----------
  // A shape: { d(x,y) signed distance in cm (negative inside), h(x,y,o) height in cm (o: the shape's own info), m material, up }
  var M = { brass: 1, brassIn: 2, wood: 3, black: 4, felt: 5, marble: 6, gilt: 7, walnut: 8, nickel: 9, knob: 10, ebony: 11, white: 12 };
  function rect(x0, x1, y0, y1, m, h, up) {
    return { m: m, up: up, d: function (x, y) { return Math.max(x0 - x, x - x1, y0 - y, y - y1); },
      h: function (x, y) { return h((x - x0) / (x1 - x0), (y - y0) / (y1 - y0), x, y); } };
  }
  function ell(cx, cy, rx, ry, m, h, up) {
    return { m: m, up: up, d: function (x, y) { var q = Math.hypot((x - cx) / rx, (y - cy) / ry); return (q - 1) * Math.min(rx, ry); },
      h: function (x, y) { return h(Math.hypot((x - cx) / rx, (y - cy) / ry), x - cx, y - cy); } };
  }
  function region(d, h, m, up) { return { m: m, up: up, d: d, h: h }; }
  // a tube along a smooth curve through pts, radius r(s) (s 0..1 along it); h(s, l, R) gives the height (l: -1..1 across)
  function tube(pts, r, m, h, openEnd) {   // openEnd: no round cap at the far end (the horn ends in its mouth)
    var P = spline(pts, 160), n = P.length;
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, rmax = 0;
    for (var i = 0; i < n; i++) { x0 = Math.min(x0, P[i][0]); x1 = Math.max(x1, P[i][0]); y0 = Math.min(y0, P[i][1]); y1 = Math.max(y1, P[i][1]); rmax = Math.max(rmax, r(i / (n - 1))); }
    var last = { s: 0, dist: 0, side: 0 };
    function near(x, y) {
      var best = 1e9, bs = 0, side = 0;
      for (var i = 0; i < n - 1; i++) {
        var ax = P[i][0], ay = P[i][1], bx = P[i + 1][0], by = P[i + 1][1], ex = bx - ax, ey = by - ay, l2 = ex * ex + ey * ey || 1e-9;
        var t = clamp(((x - ax) * ex + (y - ay) * ey) / l2, 0, 1), qx = ax + ex * t - x, qy = ay + ey * t - y, dd = qx * qx + qy * qy;
        if (dd < best) { best = dd; bs = (i + t) / (n - 1); side = (ex * (y - ay) - ey * (x - ax)) > 0 ? 1 : -1; var past = i === n - 2 && t >= 1; }
      }
      last.s = bs; last.dist = past && openEnd ? 1e9 : Math.sqrt(best); last.side = side; return last;
    }
    return { m: m, box: [x0 - rmax, x1 + rmax, y0 - rmax, y1 + rmax],
      d: function (x, y) { var q = near(x, y); return q.dist - r(q.s); },
      h: function () { var R = r(last.s), l = clamp(last.dist / R, 0, 1) * last.side; return h ? h(last.s, l, R) : Math.sqrt(Math.max(0, 1 - l * l)) * R; } };
  }
  function spline(pts, n) {   // Catmull-Rom through the points
    var out = [], m = pts.length - 1;
    for (var k = 0; k <= n; k++) {
      var t = k / n * m, i = Math.min(m - 1, Math.floor(t)), u = t - i;
      var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(m, i + 2)];
      out.push([0, 1].map(function (c) {
        return 0.5 * ((2 * p1[c]) + (-p0[c] + p2[c]) * u + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * u * u + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * u * u * u);
      }));
    }
    return out;
  }
  function mirror(s) {   // the same shape reflected about x = 0
    var r = { m: s.m, up: s.up, d: function (x, y) { return s.d(-x, y); }, h: function (x, y) { return s.h(-x, y); } };
    if (s.box) r.box = [-s.box[1], -s.box[0], s.box[2], s.box[3]];
    return r;
  }
  function torus(t) { return Math.sqrt(Math.max(0, 1 - Math.pow(2 * t - 1, 2))); }
  function ogee(t) { return t < 0.5 ? 0.6 + 0.4 * Math.sin(Math.PI * t) : 0.6 + 0.4 * Math.sin(Math.PI * t) - 0.5 * ss(0.5, 1, t); }

  // ---------- painting ----------
  function paint(spec) {
    var x0 = spec.box[0], x1 = spec.box[1], y0 = spec.box[2], y1 = spec.box[3];
    var W = Math.ceil((x1 - x0) * RS), H = Math.ceil((y1 - y0) * RS), N = W * H;
    var hg = new Float32Array(N), mt = new Uint8Array(N), al = new Float32Array(N), up = new Uint8Array(N), ux = new Float32Array(N), nm = {};
    var shapes = spec.shapes, px, py, i, j;
    for (py = 0; py < H; py++) {
      var y = y1 - (py + 0.5) / RS;
      for (px = 0; px < W; px++) {
        var x = x0 + (px + 0.5) / RS; i = py * W + px;
        var A = 0, Hh = 0, Mm = 0, Up = 0;
        for (j = 0; j < shapes.length; j++) {
          var s = shapes[j];
          if (s.box && (x < s.box[0] || x > s.box[1] || y < s.box[2] || y > s.box[3])) continue;
          var d = s.d(x, y), c = clamp(0.5 - d * RS, 0, 1); if (c <= 0) continue;
          var h = s.h(x, y);
          Hh = A > 0 && c < 1 ? Hh + (h - Hh) * c : h; if (c >= 0.5 || !A) { Mm = s.m; Up = s.up ? 1 : 0; }
          A = A + c * (1 - A);
          if (s.wall) { var wl = s.wall(x, y); ux[i] = wl[3]; nm[i] = wl; }   // a hollow: its own normal and how much light gets in
        }
        hg[i] = Hh; mt[i] = Mm; al[i] = A; up[i] = Up;
      }
    }
    var blur = boxBlur(hg, W, H, Math.round(1.2 * RS));
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var g = cv.getContext('2d'), im = g.createImageData(W, H), D = im.data, col = [0, 0, 0], st = 2 / RS;
    for (py = 1; py < H - 1; py++) for (px = 1; px < W - 1; px++) {
      i = py * W + px; var a = al[i]; if (a <= 0) continue;
      var nx = -(hg[i + 1] - hg[i - 1]) / st, ny = -(hg[i - W] - hg[i + W]) / st;
      if (al[i + 1] <= 0 || al[i - 1] <= 0) nx = 0; if (al[i - W] <= 0 || al[i + W] <= 0) ny = 0;
      if (up[i]) ny += 1.1;                                   // a top face: it looks up, toward the light
      var nn = Math.hypot(nx, ny, 1); nx /= nn; ny /= nn; var nz = 1 / nn;
      if (mt[i] === M.brassIn && nm[i]) { nx = nm[i][0]; ny = nm[i][1]; nz = nm[i][2]; }
      var diff = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]), nh = Math.max(0, nx * HV[0] + ny * HV[1] + nz * HV[2]);
      var cav = clamp((blur[i] - hg[i]) / 0.8, 0, 1), cvx = clamp((hg[i] - blur[i]) / 0.6, 0, 1);
      var xc = x0 + (px + 0.5) / RS, yc = y1 - (py + 0.5) / RS;
      colour(mt[i], diff, nh, cav, cvx, xc, yc, ux[i], col, up[i]);
      var k = i * 4; D[k] = col[0]; D[k + 1] = col[1]; D[k + 2] = col[2]; D[k + 3] = a * 255;
    }
    g.putImageData(im, 0, 0);
    return { cv: cv, box: spec.box };
  }

  function gold(b, c) {   // a gold ramp (dark umber, warm gold, pale highlight)
    b = clamp(b, 0, 1.4);
    if (b < 0.5) { var t = b / 0.5; c[0] = 52 + (176 - 52) * t; c[1] = 34 + (128 - 34) * t; c[2] = 14 + (56 - 14) * t; }
    else if (b < 1) { t = (b - 0.5) / 0.5; c[0] = 176 + (232 - 176) * t; c[1] = 128 + (196 - 128) * t; c[2] = 56 + (112 - 56) * t; }
    else { t = (b - 1) / 0.4; c[0] = 232 + 22 * t; c[1] = 196 + 44 * t; c[2] = 112 + 98 * t; }
  }
  function colour(m, diff, nh, cav, cvx, x, y, u, c, isUp) {
    var R, G, B, t;
    if (m === M.brass || m === M.brassIn) {
      var bri = 0.12 + 0.75 * Math.pow(diff, 1.7) + 0.55 * Math.pow(nh, 36);
      if (m === M.brassIn) bri = (bri + 0.1) * u;            // deeper into the bell, darker
      bri *= 0.9 + 0.2 * fbm(x * 0.6, y * 0.6, 3);
      gold(bri, c); R = c[0]; G = c[1] * 0.97; B = c[2] * 0.8;
      var tar = 0.25 * ss(0.55, 0.8, fbm(x * 0.25, y * 0.25, 11)); R += (84 - R) * tar; G += (70 - G) * tar; B += (40 - B) * tar;   // tarnish
      if (m === M.brassIn) { t = 0.16 + 0.84 * ss(0, 0.42, u); R *= t; G *= t * (0.94 + 0.06 * t); B *= t; }   // the throat goes to near black
    } else if (m === M.gilt) {
      bri = (0.1 + 0.82 * Math.pow(diff, 2) + 0.45 * Math.pow(nh, 26)) * (0.86 + 0.26 * fbm(x * 0.4, y * 0.4, 5));
      gold(bri, c); R = c[0]; G = c[1]; B = c[2];
      var ol = 0.2 * fbm(x * 0.12, y * 0.12, 21); R += (96 - R) * ol; G += (84 - G) * ol; B += (48 - B) * ol;
      var bole = ss(0.45, 1, cvx) * ss(0.62, 0.78, fbm(x * 0.5, y * 0.5, 9)) * 0.6;   // rubbed through to the red bole
      R += (124 * (0.5 + diff * 0.6) - R) * bole; G += (56 * (0.5 + diff * 0.6) - G) * bole; B += (34 * (0.5 + diff * 0.6) - B) * bole;
    } else if (m === M.nickel) {
      bri = 0.16 + 0.62 * Math.pow(diff, 1.5) + 0.7 * Math.pow(nh, 44);
      t = clamp(bri, 0, 1.3); R = 40 + 170 * t; G = 40 + 168 * t; B = 42 + 162 * t;
    } else if (m === M.black) {
      R = G = B = 14 + 26 * diff; var sp = 0.55 * Math.pow(nh, 30); R += 200 * sp; G += 194 * sp; B += 186 * sp;
    } else if (m === M.felt) {
      R = 62 + 50 * diff; G = 22 + 16 * diff; B = 24 + 16 * diff;
    } else if (m === M.marble) {
      var v = Math.abs(Math.sin(x * 0.18 + y * 0.05 + 5 * fbm(x * 0.06, y * 0.12, 31))), vein = Math.pow(1 - v, 5) * 0.45 + 0.4 * fbm(x * 0.3, y * 0.6, 37);
      R = 168 - 62 * vein; G = 140 - 66 * vein; B = 128 - 60 * vein;                      // a grey marble clouded with red-brown
      var w = Math.pow(1 - Math.abs(Math.sin(x * 0.09 - y * 0.21 + 4 * fbm(x * 0.05, y * 0.05, 41))), 22) * 0.3; R += (222 - R) * w; G += (210 - G) * w; B += (196 - B) * w;
      var sh = 0.45 + 0.7 * diff; R *= sh; G *= sh; B *= sh; sp = 0.35 * Math.pow(nh, 40); R += 230 * sp; G += 226 * sp; B += 218 * sp;
    } else if (m === M.white) {   // white statuary marble: warm white, soft grey veins, a faint cloud
      v = Math.abs(Math.sin(x * 0.16 - y * 0.07 + 6 * fbm(x * 0.05, y * 0.1, 51)));
      var vg = Math.pow(1 - v, 14) * 0.55 + Math.pow(1 - Math.abs(Math.sin(x * 0.31 + y * 0.12 + 3 * fbm(x * 0.09, y * 0.09, 57))), 30) * 0.3, cl = 0.08 * fbm(x * 0.2, y * 0.4, 53);
      R = 228 - 70 * vg - 30 * cl; G = 224 - 68 * vg - 30 * cl; B = 214 - 60 * vg - 28 * cl;
      sh = 0.5 + 0.55 * diff; sp = 0.3 * Math.pow(nh, 40); R = R * sh + 120 * sp; G = G * sh + 118 * sp; B = B * sh + 112 * sp;
    } else if (m === M.ebony) {   // the cabinet's wood: near-black brown, greyish lights, fine dark flecks (sampled from room_none.png: mid 45,35,30, light 75,67,58)
      var fe = 0.9 + 0.2 * fbm(x * 0.2, y * 1.6, 23);
      sh = 0.42 + 0.72 * diff; sp = 0.1 * Math.pow(nh, 18);
      R = 56 * fe * sh + 150 * sp; G = 44 * fe * sh + 140 * sp; B = 38 * fe * sh + 124 * sp;
      lift = cvx * 0.35; R += 30 * lift; G += 28 * lift; B += 24 * lift;
      if (hash(Math.round(x * RS), Math.round(y * RS), 3) < 0.14) { R *= 0.55; G *= 0.55; B *= 0.55; }
    } else {   // woods: case mahogany, carved walnut, knob
      var base = m === M.walnut ? [92, 60, 38] : m === M.knob ? [70, 36, 20] : [104, 52, 30];
      var gr = fbm(x * 0.15, y * (m === M.walnut ? 0.15 : 2.4), 17), fl = 0.78 + 0.34 * gr;
      R = base[0] * fl; G = base[1] * fl; B = base[2] * fl;
      if (isUp) { R *= 0.92; G *= 0.92; B *= 0.95; }
      sh = 0.34 + 0.84 * diff; sp = (m === M.knob ? 0.3 : 0.14) * Math.pow(nh, 20);
      R = R * sh + 230 * sp; G = G * sh + 214 * sp; B = B * sh + 190 * sp;
      var lift = cvx * 0.25 * ss(0.4, 0.7, fbm(x * 0.4, y * 0.4, 4)); R += (R * 1.4 + 18 - R) * lift; G += (G * 1.4 + 12 - G) * lift; B += (B * 1.4 + 6 - B) * lift;
    }
    var dirt = cav * 0.6; c[0] = clamp(R * (1 - dirt), 0, 255); c[1] = clamp(G * (1 - dirt), 0, 255); c[2] = clamp(B * (1 - dirt), 0, 255);
  }
  function boxBlur(src, w, h, r) {
    var a = new Float32Array(src.length), b = new Float32Array(src.length), x, y, acc, n = 2 * r + 1;
    for (y = 0; y < h; y++) { var o = y * w; acc = 0; for (x = -r; x <= r; x++) acc += src[o + clamp(x, 0, w - 1)];
      for (x = 0; x < w; x++) { a[o + x] = acc / n; acc += src[o + Math.min(w - 1, x + r + 1)] - src[o + Math.max(0, x - r)]; } }
    for (x = 0; x < w; x++) { acc = 0; for (y = -r; y <= r; y++) acc += a[clamp(y, 0, h - 1) * w + x];
      for (y = 0; y < h; y++) { b[y * w + x] = acc / n; acc += a[Math.min(h - 1, y + r + 1) * w + x] - a[Math.max(0, y - r) * w + x]; } }
    return b;
  }

  // ---------- the gramophone (an oak-cased disc machine with a flower horn, about 1905) ----------
  var GR = { w: 31, top: 16.3, tz: 31 * K, pc: [0, 16.3 + 31 * K * 0.5], pr: 12.6, rr: 12.3, pivot: [8, 27.6], contact: [-6.8, 16.3 + 31 * K * 0.5 + 0.35] };
  function gramBody() {
    var top = GR.top, back = top + GR.tz, S = [];
    S.push(rect(-16.6, 16.6, 0, 2, M.ebony, function (tx, ty) { return 1.6 + 0.9 * torus(ty); }));                       // plinth
    S.push(rect(-15.6, 15.6, 2, 14.6, M.ebony, function (tx, ty, x, y) {                                               // front, a fielded panel
      var ix = Math.min(Math.abs(x) - 12.2, 0), iy = Math.min(y - 4, 12.6 - y, 0), inP = Math.abs(x) < 12.2 && y > 4 && y < 12.6;
      var e = inP ? Math.min(12.2 - Math.abs(x), y - 4, 12.6 - y) : 0;
      return 1.2 + (inP ? 0.5 * ss(0, 1.1, e) : 0) - (Math.abs(Math.abs(x) - 12.4) < 0.25 || (Math.abs(x) < 12.6 && (Math.abs(y - 3.8) < 0.25 || Math.abs(y - 12.8) < 0.25)) ? 0.25 : 0);
    }));
    S.push(ell(0, 8.3, 2.6, 0.95, M.brass, function (q) { return 1.9 + 0.4 * Math.sqrt(Math.max(0, 1 - q * q)) - (q > 0.82 && q < 0.9 ? 0.15 : 0); }));   // name plate
    S.push(rect(-16.4, 16.4, 14.6, top, M.ebony, function (tx, ty) { return 1.7 + 0.8 * ogee(ty); }));                   // lid moulding
    S.push(rect(-16.0, 16.0, top, back, M.ebony, function () { return 1.4; }, true));                                     // the lid, seen from above
    // the turntable's rim under the record
    S.push(region(function (x, y) { var c = GR.pc, dx = x / GR.pr; if (Math.abs(dx) > 1) return Math.max(Math.abs(x) - GR.pr, Math.abs(y - c[1] + 0.55) - 3.1); var e = GR.pr * K * Math.sqrt(1 - dx * dx); return Math.max(c[1] - 1.1 - e - y, y - (c[1] + e)); },
      function (x) { return 2.2 + 0.4 * Math.sqrt(Math.max(0, 1 - Math.pow(x / GR.pr, 2))); }, M.black));
    // crank on the right side
    S.push(tube([[15.6, 9], [18.6, 9]], function () { return 0.45; }, M.nickel));
    S.push(rect(18.1, 18.9, 4.5, 9.4, M.nickel, function (tx) { return 2.6 + 0.3 * torus(tx); }));
    S.push(ell(18.5, 4.4, 1.05, 1.05, M.knob, function (q) { return 3 + 0.9 * Math.sqrt(Math.max(0, 1 - q * q)); }));
    // the horn's bracket, from the back of the case
    S.push(tube([[11.2, back - 1.2], [11.4, 23.9], [10.6, 26.6], [GR.pivot[0] + 0.4, GR.pivot[1] + 0.4]], function (s) { return 1.15 - 0.25 * s; }, M.brass));
    // the horn: a flower horn of eight panels, from the elbow over the pivot up and to the left
    var hp = [[GR.pivot[0], GR.pivot[1] + 0.8], [3.5, 30.6], [-3, 34], [-8.5, 41], [-11, 47.2]];
    var Rh = function (s) { return 1.05 + 15.6 * Math.pow(s, 2.7); };
    S.push(tube(hp, Rh, M.brass, function (s, l, R) {
      var ph = Math.asin(clamp(l, -1, 1)), dome = Math.sqrt(Math.max(0, 1 - l * l));
      return 3 + dome * R * 0.55 + R * 0.05 * Math.cos(8 * ph) - (Math.abs(s - 0.12) < 0.012 ? -0.25 : 0);
    }, true));
    // the bell's mouth, opening up, left and a little toward us
    var mc = [-11, 47.2], ax = norm([-2.5, 6.2, 0]), maj = 16.8, min = 7.6, cs = ax[1], sn = -ax[0];
    // the inside is a real hollow: the sight line through each point is followed down the flare until it meets the wall.
    // The neck bends away behind, so the throat sinks behind the near lip (lean: how far the axis slides per cm of depth).
    var R0 = maj * 0.93, deep = 30, lean = 0.7, f = min / maj, S1 = Math.sqrt(1 - f * f);
    function flare(t) { return 1.5 + (R0 - 1.5) * Math.pow(1 - clamp(t / deep, 0, 1), 1.9); }
    function wall(x, y) {
      var dx = x - mc[0], dy = y - mc[1], a = dx * cs + dy * sn, b = (-dx * sn + dy * cs) / f, t = 0, e, o = -1;
      for (; t < deep; t += 0.1) { e = Math.hypot(a, b + lean * t) - flare(t); if (e >= 0) { t -= 0.1 * e / Math.max(e - o, 1e-6); break; } o = e; }
      if (t >= deep) return [0, 0, 1, 0];                                                       // down the throat
      t = Math.max(0, t); var v = b + lean * t, r = flare(t), ph = Math.atan2(v, a);
      var sl = (flare(t) - flare(t + 0.1)) / 0.1, pn = 0.16 * Math.sin(8 * ph);                  // eight panels, each a little hollow
      var na = -Math.cos(ph) - pn * Math.sin(ph), nb = -Math.sin(ph) + pn * Math.cos(ph), n = norm([na, nb, sl]);
      // light reaching the wall: less with depth, and none where the bell itself stands in the way
      var la = L[0] * cs + L[1] * sn, lp = -L[0] * sn + L[1] * cs, lb = lp * f - L[2] * S1, lo = lp * S1 + L[2] * f, over = 0;
      for (var k = 0.5; k < 40 && t - k * lo > 0; k += 0.5) over = Math.max(over, Math.hypot(a + la * k, v + lb * k) - flare(t - k * lo));
      var seam = Math.abs(Math.sin(4 * ph)) * r / 4, u = Math.pow(r / R0, 0.95) * (1 - 0.5 * ss(0, 1.6, over)) * (1 - 0.38 * ss(0.3, 0.05, seam));
      var up2 = n[1] * f + n[2] * S1;
      return [n[0] * cs - up2 * sn, n[0] * sn + up2 * cs, -n[1] * S1 + n[2] * f, u * ss(1.5, 3.6, r)];
    }
    var mouth = region(function (x, y) {
      var dx = x - mc[0], dy = y - mc[1], a = dx * cs + dy * sn, b = -dx * sn + dy * cs; return (Math.hypot(a / maj, b / min) - 1) * min;
    }, function () { return 13.5; }, M.brassIn);
    mouth.wall = wall; S.push(mouth);
    S.push(region(function (x, y) { var dx = x - mc[0], dy = y - mc[1], a = dx * cs + dy * sn, b = -dx * sn + dy * cs, q = Math.hypot(a / maj, b / min); return q < 0.9 ? 1 : (q - 1) * min; },
      function (x, y) { var dx = x - mc[0], dy = y - mc[1], a = dx * cs + dy * sn, b = -dx * sn + dy * cs, q = Math.hypot(a / maj, b / min); return 13.5 + 0.9 * torus(clamp((q - 0.9) / 0.1, 0, 1)); }, M.brass));   // the rolled rim
    return paint({ box: [-29.6, 20.2, -0.2, 61.4], shapes: S });
  }
  function gramArm() {
    var c = GR.contact, sb = [c[0], c[1] + 3.35], S = [];
    S.push(ell(GR.pivot[0], GR.pivot[1], 1.5, 1.5, M.nickel, function (q) { return 2 + 1.2 * Math.sqrt(Math.max(0, 1 - q * q)); }));
    S.push(tube([[GR.pivot[0] - 0.6, GR.pivot[1] - 0.4], [3, 26], [-2.5, 23.6], [sb[0] + 1.6, sb[1] + 1.9], [sb[0] + 0.7, sb[1] + 0.6]], function (s) { return 0.82 - 0.3 * s; }, M.nickel));
    S.push(ell(sb[0], sb[1], 2.9, 2.9, M.nickel, function (q) {                                 // the sound box, face on
      return 2.2 + 0.8 * Math.sqrt(Math.max(0, 1 - q * q)) + (Math.abs(q - 0.78) < 0.05 ? 0.25 : 0) - (Math.abs(q - 0.62) < 0.04 ? 0.2 : 0);
    }));
    S.push(ell(sb[0], sb[1], 1.55, 1.55, M.black, function (q) { return 2.6 + 0.15 * q; }));    // mica diaphragm
    S.push(rect(c[0] - 0.13, c[0] + 0.13, c[1], sb[1] - 2.8, M.nickel, function () { return 2.4; }));   // the needle
    return paint({ box: [-10.5, GR.pivot[0] + 1.8, c[1] - 0.2, GR.pivot[1] + 1.8], shapes: S });
  }
  // the record: a disc texture turned each frame, squashed to the turntable's ellipse
  function recordTexture() {
    var R = GR.rr, n = Math.ceil(2 * R * RS), cv = document.createElement('canvas'); cv.width = cv.height = n;
    var g = cv.getContext('2d'), c = n / 2, s = RS;
    g.fillStyle = '#121010'; g.beginPath(); g.arc(c, c, R * s, 0, 7); g.fill();
    for (var r = 4.2; r < R - 0.4; r += 0.055) {                // grooves: a faint shimmer of fine rings, a smooth run-out
      var a = 0.03 + 0.05 * hash(Math.round(r * 100), 1, 7); g.strokeStyle = 'rgba(255,248,236,' + a + ')'; g.lineWidth = 0.6;
      g.beginPath(); g.arc(c, c, r * s, 0, 7); g.stroke();
    }
    g.strokeStyle = 'rgba(255,248,236,.18)'; g.lineWidth = 1.2; g.beginPath(); g.arc(c, c, (R - 0.25) * s, 0, 7); g.stroke();
    g.fillStyle = '#6d1d17'; g.beginPath(); g.arc(c, c, 3.6 * s, 0, 7); g.fill();     // the label
    g.strokeStyle = '#c9a45a'; g.lineWidth = 1.2; g.beginPath(); g.arc(c, c, 3.3 * s, 0, 7); g.stroke();
    g.fillStyle = '#d9b867'; g.font = 'italic ' + (0.62 * s) + 'px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    arcText(g, 'Goldberg-Variationen · Aria', c, c, 2.55 * s, -Math.PI / 2);
    g.font = (0.5 * s) + 'px Georgia, serif'; g.fillText('J. S. BACH', c, c + 1.55 * s);
    g.fillStyle = '#efe0b6'; g.beginPath(); g.arc(c, c, 0.18 * s, 0, 7); g.fill();
    return cv;
  }
  function arcText(g, t, cx, cy, r, mid) {
    var w = g.measureText(t).width, a = mid - w / r / 2;
    for (var i = 0; i < t.length; i++) {
      var cw = g.measureText(t[i]).width; a += cw / r / 2;
      g.save(); g.translate(cx + r * Math.cos(a), cy + r * Math.sin(a)); g.rotate(a + Math.PI / 2); g.fillText(t[i], 0, 0); g.restore(); a += cw / r / 2;
    }
  }

  // ---------- console after Rijksmuseum BK-16855-A: carved and gilt limewood, one leg, a half-round marble top ----------
  function consoleRijks() {
    var S = [], ht = 81.5, dep = 40 * KC, hw = 30.5;
    function fa(x) { return ht + dep - dep * Math.sqrt(Math.max(0, 1 - Math.pow(x / hw, 2))); }   // front edge of the top, seen from above
    S.push(region(function (x, y) { return Math.max(Math.abs(x) - hw, fa(x) - y, y - (ht + dep)); }, function () { return 2; }, M.white, true));
    S.push(region(function (x, y) { return Math.max(Math.abs(x) - hw, fa(x) - 3.6 - y, y - fa(x)); },
      function (x, y) { return 2.6 + 1.5 * torus(clamp((y - fa(x) + 3.6) / 3.6, 0, 1)) * (0.6 + 0.4 * Math.sqrt(Math.max(0, 1 - Math.pow(x / hw, 2)))); }, M.white));
    function aw(y) { return 6.5 + 22.5 * Math.pow(clamp((y - 58) / 20, 0, 1), 1.25); }
    S.push(region(function (x, y) {
      var o = Math.max(Math.abs(x) - aw(y), 58 - y, y - (fa(x) - 3.5));
      var holes = Math.min(Math.hypot((Math.abs(x) - 8.2) / 2.7, (y - 71.5) / 3.6) - 1, 9) * 2.7;
      return Math.max(o, -holes);
    }, function (x, y) {
      var ax = Math.abs(x), h = 2.4 + 1.6 * Math.sqrt(Math.max(0, 1 - Math.pow(x / aw(y), 2)));
      var sr = Math.hypot(x, y - 66.5), ang = Math.atan2(y - 66.5, x);   // the shell: ribs fanning up from its hinge
      if (sr < 9.5 && y > 65.5) h += 1.2 * (0.5 + 0.5 * Math.cos(ang * 18)) * ss(9.5, 7.5, sr) + 1.2;
      h += 1.2 * Math.exp(-Math.pow((Math.hypot(ax - 17, y - 73) - 3.3) / 0.7, 2));          // C-scrolls
      h += 0.9 * ridged(x * 0.3, y * 0.3, 5) * ss(9, 12, ax);
      return h;
    }, M.gilt));
    // the leg: tapering, acanthus at the top and at the foot, a fluted waist
    function lw(y) { return y > 58 ? 7 : y > 12 ? 4.1 + 2.9 * Math.pow((y - 12) / 46, 1.4) : 4.1 + 1.6 * ss(12, 0, y); }
    S.push(region(function (x, y) { return Math.max(Math.abs(x) - lw(y), -y, y - 59); }, function (x, y) {
      var w = lw(y), l = clamp(x / w, -1, 1), h = 2 + Math.sqrt(1 - l * l) * w * 0.8;
      h += 0.7 * Math.cos(l * Math.PI * 2.5) * ss(20, 26, y) * ss(48, 42, y);                       // flutes
      h += 1.0 * ridged(x * 0.35, y * 0.35, 7) * (ss(44, 50, y) + ss(14, 8, y));                      // acanthus
      h += 0.8 * Math.exp(-Math.pow((y - 33) / 0.8, 2));                                               // a ring
      return h;
    }, M.gilt));
    return { p: paint({ box: [-hw - 1, hw + 1, -0.3, ht + dep + 0.3], shapes: S }), top: ht, front: ht + (40 - 31) / 2 * KC };
  }

  // ---------- putting a piece in a scene (scene px: 2.4 per cm, y down; place: origin x and floor y in scene px) ----------
  var SC = 2.4;
  function put(scene, p, ox, oy, z, shadow) {
    var c = p.cv; c.style.cssText = 'position:absolute;z-index:' + z + ';left:' + (ox + p.box[0] * SC) + 'px;top:' + (oy - p.box[3] * SC) + 'px;width:' + (c.width / 2) + 'px;height:' + (c.height / 2) + 'px' + (shadow ? ';filter:drop-shadow(' + shadow + ')' : '');
    scene.appendChild(c); return c;
  }
  function Gramophone(scene, ox, oy, z) {
    var body = gramBody(), arm = gramArm(), tex = recordTexture();
    var bc = put(scene, body, ox, oy, z, '3px 5px 4px rgba(20,14,8,.35)');
    // the record, in a canvas over the turntable
    var rw = (GR.pr + 0.6) * 2, rh = (GR.pr * K + 0.8) * 2;
    var rc = document.createElement('canvas'); rc.width = Math.ceil(rw * RS); rc.height = Math.ceil(rh * RS);
    rc.style.cssText = 'position:absolute;z-index:' + (z + 1) + ';left:' + (ox + (GR.pc[0] - rw / 2) * SC) + 'px;top:' + (oy - (GR.pc[1] + rh / 2) * SC) + 'px;width:' + (rc.width / 2) + 'px;height:' + (rc.height / 2) + 'px';
    scene.appendChild(rc);
    var ac = put(scene, arm, ox, oy, z + 2, '2px 3px 2px rgba(20,14,8,.3)');
    var pvx = (GR.pivot[0] - arm.box[0]) * SC, pvy = (arm.box[3] - GR.pivot[1]) * SC;
    ac.style.transformOrigin = pvx + 'px ' + pvy + 'px';
    var g = rc.getContext('2d'), ang = 0, spin = 0, lift = 1, playing = false, last = 0, raf = 0;
    function drawRecord() {
      var W = rc.width, H = rc.height, cx = W / 2, cy = H / 2, R = GR.rr * RS;
      g.clearRect(0, 0, W, H);
      g.save(); g.translate(cx, cy); g.scale(1, K);
      g.fillStyle = '#3e1416'; g.beginPath(); g.arc(0, 0, GR.pr * RS, 0, 7); g.fill();               // felt
      g.save(); g.rotate(ang); g.drawImage(tex, -tex.width / 2, -tex.height / 2); g.restore();
      // light off the grooves stays where the light is: a bow of sheen to the upper left and the lower right
      if (g.createConicGradient) {
        var cg = g.createConicGradient(-Math.PI * 0.75, 0, 0);
        cg.addColorStop(0, 'rgba(255,246,228,.26)'); cg.addColorStop(0.06, 'rgba(255,246,228,0)'); cg.addColorStop(0.44, 'rgba(255,246,228,0)');
        cg.addColorStop(0.5, 'rgba(255,246,228,.14)'); cg.addColorStop(0.56, 'rgba(255,246,228,0)'); cg.addColorStop(0.94, 'rgba(255,246,228,0)'); cg.addColorStop(1, 'rgba(255,246,228,.26)');
        g.fillStyle = cg; g.beginPath(); g.arc(0, 0, R - 0.3 * RS, 0, 7); g.arc(0, 0, 3.7 * RS, 0, 7, true); g.fill();
      }
      g.fillStyle = '#cfd0cc'; g.beginPath(); g.arc(0, 0, 0.28 * RS, 0, 7); g.fill();                   // spindle
      g.restore();
    }
    function frame(t) {
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
      // as by hand: the turntable comes up to speed, then the needle goes down; on stopping it runs down
      // with the needle still in the groove (the pitch sags), and the arm lifts once it is nearly still
      var target = playing ? 1 : 0; spin += (target - spin) * Math.min(1, dt * (target ? 1.4 : 0.9));
      var down = playing ? spin > 0.8 : spin > 0.25;
      lift += ((down ? 0 : 1) - lift) * Math.min(1, dt * 5);
      ang -= spin * 2 * Math.PI * (78 / 60) * dt;              // 78 turns a minute, clockwise seen from above
      drawRecord();
      ac.style.transform = 'rotate(' + (0.1 * lift) + 'rad)';
      if (snd) snd.set(spin, 1 - lift, dt);
      if (playing || spin > 0.002 || lift < 0.999) raf = requestAnimationFrame(frame); else { raf = 0; last = 0; if (snd) snd.idle(); }
      rc.pose = ac.pose = raf ? 0 : 'at' + ang;   // see js/roombake.js, stills
    }
    var snd = null;
    ac.style.transform = 'rotate(0.1rad)'; drawRecord(); bc.pose = rc.pose = ac.pose = 'rest';
    return { el: [bc, rc, ac], toggle: function () {
      playing = !playing;
      if (playing && !snd && Gramophone.src) snd = Sound(Gramophone.src, Gramophone.gain, Gramophone.surface);
      if (snd) snd.wake();
      if (!raf) raf = requestAnimationFrame(frame); rc.pose = ac.pose = 0; return playing;
    }, get playing() { return playing; },
    // another record on the turntable (the needle must be up): the next play starts it
    change: function () { if (snd) snd.dispose(); snd = null; },
    // where the record lies, on the screen: its middle and the ellipse it makes
    where: function () { var r = rc.getBoundingClientRect(), R = GR.rr * RS * 2; return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width * R / rc.width, h: r.height * R * K / rc.height }; } };
  }

  // ---------- the sound: the recording played through a horn, at the turntable's speed, with surface noise ----------
  // set(spin 0..1, needle 0..1): spin is the playback rate (so starting and stopping bend the pitch), needle the level.
  // gain brings a recording to the level the horn wants; surface is how much groove noise is laid over it.
  var AC = null, BUF = {}, passageOut = null, passageAway = false, passageTimer = 0;
  // The music belongs to the original room: fade as the guest crosses the door, then hold the record's place.
  function passage(away) {
    if (away === passageAway) return;
    passageAway = away;
    if (!AC) return;
    clearTimeout(passageTimer);
    var now = AC.currentTime, level = passageOut.gain;
    if (level.cancelAndHoldAtTime) level.cancelAndHoldAtTime(now);
    else { var current = level.value; level.cancelScheduledValues(now); level.setValueAtTime(current, now); }
    level.linearRampToValueAtTime(away ? 0 : 1, now + 1.2);
    if (away) {
      passageTimer = setTimeout(function () { if (passageAway) AC.suspend().catch(function () {}); }, 1200);
    } else AC.resume().catch(function () {});
  }
  function Sound(url, gain, surface) {
    if (!AC) {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      passageOut = AC.createGain(); passageOut.gain.value = passageAway ? 0 : 1; passageOut.connect(AC.destination);
    }
    var A = AC, out = A.createGain(); out.gain.value = 0; out.connect(passageOut);
    // the horn: no deep bass, no top, a hump around 1.5 kHz, a little edge, mono
    var mono = A.createGain(); mono.channelCount = 1; mono.channelCountMode = 'explicit'; mono.channelInterpretation = 'speakers'; mono.gain.value = gain;   // set just at the horn's edge
    var hp = A.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 260; hp.Q.value = 0.8;
    var pk = A.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 1500; pk.Q.value = 0.9; pk.gain.value = 5;
    var lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4200; lp.Q.value = 0.7;
    var sh = A.createWaveShaper(), cu = new Float32Array(1024); for (var i = 0; i < 1024; i++) { var x = i / 511.5 - 1; cu[i] = Math.tanh(1.6 * x) / Math.tanh(1.6); } sh.curve = cu;
    var music = A.createGain(); music.gain.value = 0.9;
    mono.connect(hp); hp.connect(pk); pk.connect(lp); lp.connect(sh); sh.connect(music); music.connect(out);
    // surface: a soft hiss, ticks and the odd pop, made once (6 s, looped); it slows and quiets with the turntable
    var n = A.sampleRate * 6, nb = A.createBuffer(1, n, A.sampleRate), d = nb.getChannelData(0), seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (i = 0; i < n; i++) d[i] = (rnd() * 2 - 1) * 0.05;
    for (var k = 0; k < 260; k++) { var at = Math.floor(rnd() * (n - 400)), big = rnd() < 0.08, amp = (big ? 0.9 : 0.25 + 0.35 * rnd()) * (rnd() < 0.5 ? -1 : 1), len = big ? 60 + rnd() * 120 : 6 + rnd() * 18;
      for (var j = 0; j < len; j++) d[at + j] += amp * Math.exp(-j / (len / 4)) * (j % 2 ? -0.6 : 1); }
    var surf = A.createBufferSource(); surf.buffer = nb; surf.loop = true;
    var sbp = A.createBiquadFilter(); sbp.type = 'bandpass'; sbp.frequency.value = 2600; sbp.Q.value = 0.6;
    var sg = A.createGain(); sg.gain.value = surface; surf.connect(sbp); sbp.connect(sg); sg.connect(out); surf.start();
    var LEADIN = 1.2;   // seconds of bare groove once the needle is fully down, so its landing never covers the first notes
    var src = null, pos = 0, t = 0, led = 0, buf = null, ready = false;
    (BUF[url] || (BUF[url] = fetch(url).then(function (r) { return r.arrayBuffer(); }).then(function (b) { return new Promise(function (ok, no) { A.decodeAudioData(b, ok, no); }); })))
      .then(function (b) { buf = b; ready = true; });
    function startAt(p, rate) {
      src = A.createBufferSource(); src.buffer = buf; src.loop = true; src.playbackRate.value = rate;
      src.connect(mono); src.start(0, p % buf.duration);
    }
    return {
      wake: function () { if (!passageAway && A.state === 'suspended') A.resume(); },
      set: function (spin, needle, dt) {
        if (A.state !== 'running') return;
        t += dt;
        var wow = 1 + 0.004 * Math.sin(2 * Math.PI * (78 / 60) * t) + 0.0015 * Math.sin(2 * Math.PI * 0.37 * t);   // an off-centre hole, a tired spring
        var rate = Math.max(0.001, spin * wow), now = A.currentTime;
        if (needle < 0.02) led = 0; else if (needle > 0.97) led += dt;
        if (ready && !src && led > LEADIN && spin > 0.9) startAt(pos, rate);
        if (src) { src.playbackRate.setTargetAtTime(rate, now, 0.03); pos += rate * dt; }
        surf.playbackRate.setTargetAtTime(Math.max(0.05, spin), now, 0.05);
        out.gain.setTargetAtTime(0.55 * needle * Math.min(1, spin * 1.5), now, 0.04);
        if (src && needle < 0.02) { var s0 = src; setTimeout(function () { try { s0.stop(); } catch (e) {} }, 200); src = null; }
      },
      idle: function () { out.gain.setTargetAtTime(0, A.currentTime, 0.05); },
      dispose: function () { try { surf.stop(); } catch (e) {} if (src) try { src.stop(); } catch (e) {} out.disconnect(); }
    };
  }
  // ---------- in the room ----------
  // The console stands against the wall left of the cabinet (its right edge 14 px short of the cabinet's 425), feet on the floor
  // line the cabinet's feet stand on (862); the gramophone's case sits in the middle of its top. Painted once the room is up, in idle time.
  var FLOOR = 862, RIGHT = 425 - 14;
  // The record on the turntable: a carol at Christmas (window.NOEL: the first of December to Epiphany), the aria the rest of the year.
  var ARIA = { src: 'audio/goldberg_aria_membeth.mp3', gain: 1.15, surface: 0.12,   // about -21 dB in the horn's band
    label: 'Play the gramophone: J. S. Bach, Aria from the Goldberg Variations, on a digital harpsichord, by Membeth',
    tag: 'J. S. Bach · Aria · digital harpsichord · Membeth, CC0' };
  var CAROL = { src: 'audio/god_rest_carol_singers_1917.mp3', gain: 0.85, surface: 0.04,   // an old cylinder brings its own noise
    label: 'Play the gramophone: God Rest You Merry, Gentlemen, sung by the Carol Singers, an Edison recording of 1917',
    tag: 'God Rest You Merry, Gentlemen · The Carol Singers · Edison, 1917' };
  function record(d) { var m = d.getMonth(); return m === 11 || (m === 0 && d.getDate() <= 6) ? CAROL : ARIA; }
  function mount() {
    var world = document.getElementById('world'); if (!world || document.getElementById('rgram')) return;
    var box = document.createElement('div'); box.id = 'rgram'; world.appendChild(box);
    var c = consoleRijks(), w = (c.p.box[1] - c.p.box[0]) * SC, cx = RIGHT - w / 2;
    put(box, c.p, cx, FLOOR, 1, '4px 6px 5px rgba(20,14,8,.35)');
    var oy = FLOOR - c.front * SC, foot = document.createElement('i'); foot.className = 'gfoot';
    foot.style.cssText = 'left:' + (cx - 17 * SC) + 'px;top:' + (oy - 6) + 'px;width:' + (34 * SC) + 'px';
    box.appendChild(foot);
    var rec = window.NOEL_ACT >= 2 ? CAROL : ARIA; Gramophone.src = rec.src; Gramophone.gain = rec.gain; Gramophone.surface = rec.surface;
    var gm = Gramophone(box, cx, oy, 3);
    var b = document.createElement('button'); b.className = 'gplay'; b.setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-label', rec.label);
    b.style.cssText = 'left:' + (cx - 28 * SC) + 'px;top:' + (oy - 60 * SC) + 'px;width:' + (48 * SC) + 'px;height:' + (60 * SC) + 'px';
    b.innerHTML = '<span class="tag">Play the gramophone<small>' + rec.tag + '</small></span>';
    window.trDom(b);
    function says(on) { b.setAttribute('aria-pressed', on); b.querySelector('.tag').firstChild.nodeValue = T(on ? 'Lift the needle' : 'Play the gramophone'); }
    b.onclick = function () { says(gm.toggle()); };
    // the second present opened at Christmas holds the carol (js/gifts.js): lift the needle, then put it on and play it
    window.Gramophone.lift = function () { if (gm.playing) says(gm.toggle()); };
    window.Gramophone.where = gm.where;
    window.Gramophone.carol = function () {
      if (gm.playing) says(gm.toggle()); gm.change(); Gramophone.src = CAROL.src; Gramophone.gain = CAROL.gain; Gramophone.surface = CAROL.surface;
      b.setAttribute('aria-label', T(CAROL.label)); b.querySelector('.tag small').textContent = T(CAROL.tag); says(gm.toggle());
    };
    box.appendChild(b);
    var t = document.createElement('div'); t.className = 'gtable'; t.setAttribute('role', 'img');
    t.setAttribute('aria-label', 'Console table, drawn after a gilt limewood console of 1750, Rijksmuseum');
    t.style.cssText = 'left:' + (cx - w / 2) + 'px;top:' + (FLOOR - 81.5 * SC) + 'px;width:' + w + 'px;height:' + (81.5 * SC) + 'px';
    t.innerHTML = '<span class="tag">Gilt limewood console table · 1750<small>after the Rijksmuseum’s · drawn</small></span>';
    box.appendChild(t);
  }
  function go() { (window.requestIdleCallback || function (f) { setTimeout(f, 200); })(mount); }
  if (document.readyState === 'complete') go(); else addEventListener('load', go);
  window.Gramophone = { _ac: function () { return AC; }, record: record, passage: passage };
})();
