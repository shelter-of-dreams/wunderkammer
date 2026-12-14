/* Picture frames, carved and gilded on a canvas (after the baked brass of the Kunstkammer workbench).
   Each frame is a height field: the cross-section of its moulding (fillets, torus, hollow, ogee, sight bead),
   carving laid along the length (leaves, egg-and-dart, bead-and-reel, Dutch ripple), and ornaments on the corners.
   The field is lit from the upper left, then coloured as gilt, ebony, black, walnut, oak or pearwood:
   dirt in the hollows, rubbed high points (red bole showing through the gold), leaf seams, long grain along each mitred side.
   One painting per frame, done once in idle time; the old CSS frames stay as the fallback until it is ready.
   The kind of frame belongs to the picture (FRAME_OF, by image id): the hang lists in room.js and mwall.js give only its width. */
(function () {
  'use strict';

  // ---- which frame for which picture ----
  // gc gilt carved · dc dark carved walnut · eb Dutch ebony ripple · mw plain pearwood moulding
  // ov gilt oval · nh natural-history plate (black, gilt slip) · sc scientific plate (oak) · sm small gilt with bead-and-reel
  var FRAME_OF = {
    pd_a71a89e7: 'gc',   // de Heem, Vase of Flowers: the one showpiece
    met_436976: 'gc',    // Marseus van Schrieck, Still Life with Poppy (outer wall)
    pd_a64decca: 'dc',   // de Gheyn, Vanitas
    met_438543: 'eb',    // Still Life with Shells
    pd_888f3c82: 'ov',   // Dürer, Stag beetle
    cma_329319: 'ov',    // Study of a Tulip
    pd_312ea94f: 'sm', pd_75d896b1: 'sm', pd_a870edd8: 'sm',   // Fornazeris peacock and owl, Hoefnagel
    pd_7c3af191: 'nh', pd_970804cd: 'nh', pd_9da070e0: 'nh', pd_e56c17d3: 'nh', pd_fb7d1a74: 'nh', pd_682f05f1: 'nh',
    pd_bd71a947: 'sc', pd_71cd4c17: 'sc', pd_aa48095e: 'sc',
    met_454718: 'mw', met_697703: 'mw', met_366733: 'mw'
  };
  var LEGACY = { gi: 'sm', eb: 'eb', pw: 'mw' };

  // ---- noise ----
  function hash(x, y, s) { var h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function vn(x, y, s) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, s) { return vn(x, y, s) * 0.55 + vn(x * 2.03, y * 2.03, s + 7) * 0.3 + vn(x * 4.1, y * 4.1, s + 13) * 0.15; }
  function frac(x) { return x - Math.floor(x); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ss(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function dome(q) { return q < 1 ? Math.sqrt(1 - q) : 0; }   // q = squared normalised radius

  // ---- carving along a band: u along the side (world px), tt across the band 0..1, f frame width ----
  var CARVE = {
    // acanthus leaves laid slantwise round a torus, each with a midrib
    leaf: function (u, tt, f) {
      var P = f * 0.5, p = frac(u / P + tt * 0.32), q = (p - 0.5) / 0.5, a = 1 - q * q;
      var lobes = 1 - 0.18 * Math.pow(Math.abs(Math.sin(Math.PI * tt * 3)), 2);   // the leaf's edge breaks into lobes
      var body = Math.pow(Math.max(0, a * lobes), 0.7) * Math.pow(Math.sin(Math.PI * tt), 0.5);
      var rib = Math.exp(-Math.pow(q / 0.12, 2)) * 0.3 - Math.exp(-Math.pow((Math.abs(q) - 0.42) / 0.07, 2)) * 0.25;   // midrib and the cuts between lobes
      return body + rib * body - 0.4;
    },
    // egg-and-dart
    dart: function (u, tt, f) {
      var P = f * 0.46, p = frac(u / P);
      var egg = dome(Math.pow((p - 0.42) / 0.33, 2) + Math.pow((tt - 0.5) / 0.56, 2));
      var dart = Math.max(0, 1 - Math.abs(p - 0.91) / 0.045) * Math.sin(Math.PI * tt) * 0.75;
      return egg + dart - 0.4;
    },
    // bead-and-reel
    bead: function (u, tt, f) {
      var P = f * 0.26, p = frac(u / P), y = Math.pow((tt - 0.5) / 0.5, 2);
      return dome(Math.pow((p - 0.32) / 0.27, 2) + y) + 0.75 * dome(Math.pow((p - 0.7) / 0.07, 2) + y * 1.5) + 0.75 * dome(Math.pow((p - 0.86) / 0.07, 2) + y * 1.5) - 0.3;
    },
    // Dutch ripple: fine parallel ridges along the band, waved
    ripple: function (u, tt, f) { return 0.5 * Math.cos(2 * Math.PI * (tt * 4 + 0.32 * Math.sin(2 * Math.PI * u / (f * 1.5)))); },
    // fine pearls for small frames
    pearl: function (u, tt, f) { var P = f * 0.3, p = frac(u / P); return dome(Math.pow((p - 0.5) / 0.42, 2) + Math.pow((tt - 0.5) / 0.5, 2)) - 0.35; }
  };

  // ---- the frames: the moulding from the outer edge (t 0) to the sight edge (t 1) ----
  // segment: [t0, t1, h0, h1, bulge (+ convex, - hollow), material, carving, amount]; heights in frame widths
  // materials: G burnished gilt, g matte (sanded) gilt, W walnut, E ebony, B black, O oak, P pearwood
  var KIND = {
    gc: { depth: 0.7, margin: 0.3, corner: 'shell', mid: 'shell', segs: [
      [0, 0.05, 0.06, 0.12, 0, 'G'], [0.05, 0.37, 0.12, 0.3, 0.5, 'G', 'leaf', 0.16], [0.37, 0.43, 0.3, 0.26, 0, 'G'],
      [0.43, 0.62, 0.26, 0.15, -0.1, 'g'], [0.62, 0.66, 0.15, 0.2, 0, 'G'], [0.66, 0.86, 0.2, 0.34, 0.1, 'G', 'dart', 0.08],
      [0.86, 0.96, 0.24, 0.24, 0.09, 'G', 'bead', 0.05], [0.96, 1, 0.24, 0.05, 0, 'G']] },
    dc: { depth: 0.5, margin: 0, corner: 'leafboss', segs: [
      [0, 0.08, 0.05, 0.12, 0.03, 'W'], [0.08, 0.44, 0.12, 0.26, 0.42, 'W', 'leaf', 0.17], [0.44, 0.5, 0.2, 0.18, 0, 'W'],
      [0.5, 0.72, 0.18, 0.16, -0.04, 'W'], [0.72, 0.92, 0.16, 0.3, 0.08, 'W', 'dart', 0.07], [0.92, 0.97, 0.22, 0.22, 0.04, 'G'], [0.97, 1, 0.22, 0.06, 0, 'W']] },
    eb: { depth: 0.42, margin: 0, segs: [
      [0, 0.07, 0.04, 0.1, 0.03, 'E'], [0.07, 0.3, 0.12, 0.18, 0.08, 'E', 'ripple', 0.06], [0.3, 0.36, 0.22, 0.22, 0.05, 'E'],
      [0.36, 0.62, 0.2, 0.15, -0.03, 'E'], [0.62, 0.84, 0.15, 0.22, 0.05, 'E', 'ripple', 0.055], [0.84, 0.94, 0.17, 0.17, 0.07, 'G'], [0.94, 1, 0.17, 0.04, 0, 'E']] },
    mw: { depth: 0.4, margin: 0, segs: [
      [0, 0.24, 0.05, 0.2, 0.12, 'P'], [0.24, 0.3, 0.2, 0.17, 0, 'P'], [0.3, 0.62, 0.17, 0.15, 0, 'P'], [0.62, 0.88, 0.15, 0.24, -0.06, 'P'],
      [0.88, 0.95, 0.22, 0.22, 0.05, 'P'], [0.95, 1, 0.22, 0.05, 0, 'P']] },
    ov: { depth: 0.55, margin: 0, oval: true, segs: [
      [0, 0.06, 0.06, 0.12, 0, 'G'], [0.06, 0.48, 0.12, 0.3, 0.42, 'G', 'leaf', 0.15], [0.48, 0.54, 0.26, 0.24, 0, 'G'],
      [0.54, 0.78, 0.24, 0.14, -0.08, 'g'], [0.78, 0.94, 0.2, 0.2, 0.1, 'G', 'bead', 0.06], [0.94, 1, 0.2, 0.05, 0, 'G']] },
    nh: { depth: 0.45, margin: 0, segs: [
      [0, 0.28, 0.05, 0.22, 0.1, 'B'], [0.28, 0.72, 0.22, 0.17, 0, 'B'], [0.72, 0.78, 0.17, 0.13, 0, 'B'],
      [0.78, 0.95, 0.15, 0.15, 0.1, 'G', 'pearl', 0.05], [0.95, 1, 0.15, 0.04, 0, 'B']] },
    sc: { depth: 0.4, margin: 0, segs: [
      [0, 0.12, 0.06, 0.15, 0.06, 'O'], [0.12, 0.17, 0.15, 0.13, 0, 'O'], [0.17, 0.74, 0.13, 0.12, 0, 'O'],
      [0.74, 1, 0.12, 0.04, 0, 'O']] },
    sm: { depth: 0.5, margin: 0.1, corner: 'rosette', segs: [
      [0, 0.32, 0.08, 0.22, 0.12, 'G', 'bead', 0.08], [0.32, 0.38, 0.22, 0.18, 0, 'G'], [0.38, 0.64, 0.18, 0.12, -0.08, 'g'],
      [0.64, 0.92, 0.14, 0.26, 0.14, 'G'], [0.92, 1, 0.22, 0.05, 0, 'G']] }
  };
  var MAT = { G: 0, g: 1, W: 2, E: 3, B: 4, O: 5, P: 6 };

  // corner ornaments, in the corner's own coordinates (a along one side, b along the other, both from the outer corner, world px)
  function ornament(kind, a, b, f) {
    var h = 0, q, r, th, R, k;
    if (kind === 'shell') {
      // a scallop shell opening out across the mitre, an acanthus leaf running off along each side
      var c = f * 0.5, dx = a - c, dy = b - c; r = Math.hypot(dx, dy); R = f * 0.72;
      th = Math.atan2((dy - dx) / Math.SQRT2, -(dx + dy) / Math.SQRT2);   // 0 = pointing out at the corner
      if (Math.abs(th) < 1.25) {
        var rib = Math.abs(Math.cos(4.5 * th)), Rl = R * (0.9 + 0.1 * Math.pow(rib, 0.5));
        q = (r * r) / (Rl * Rl);
        h = Math.max(h, dome(q) * (0.66 + 0.34 * Math.pow(rib, 0.6)) * ss(1.25, 0.95, Math.abs(th)) * (0.6 + 0.4 * ss(0, R * 0.5, r)));
      }
      h = Math.max(h, 0.7 * dome((dx * dx + dy * dy) / (f * f * 0.06)));   // the hinge boss
      for (k = 0; k < 2; k++) {   // leaves running off along each side
        var sa = k ? a : b, sb = k ? b : a, la = (sa - f * 0.62) / (f * 1.1), lb = (sb - f * 0.42) / (f * 0.2 * (1 - la * 0.6));
        if (la > 0 && la < 1) {
          var lv = dome(lb * lb) * Math.pow(Math.sin(Math.PI * Math.pow(la, 0.6)), 0.8);
          lv *= 0.85 + 0.15 * Math.cos(la * 26);   // lobes
          h = Math.max(h, 0.5 * lv * (1 - 0.35 * Math.exp(-lb * lb / 0.04)));
        }
      }
      return h * f * 0.5;
    }
    if (kind === 'leafboss') {
      // three acanthus lobes along the mitre
      for (k = 0; k < 3; k++) {
        var ox = f * (0.3 + k * 0.17), oy = ox, ex = a - ox, ey = b - oy, along = (ex + ey) / Math.SQRT2, across = (ey - ex) / Math.SQRT2;
        var w = f * (0.32 - k * 0.06);
        q = along * along / (w * w * 0.5) + across * across / (w * w);
        var lobe = dome(q) * (0.8 + 0.2 * Math.cos(across / w * 9));
        h = Math.max(h, lobe * (1 - k * 0.15));
      }
      return h * f * 0.3;
    }
    if (kind === 'rosette') {
      var c2 = f * 0.5; r = Math.hypot(a - c2, b - c2); th = Math.atan2(b - c2, a - c2); R = f * 0.46 * (0.82 + 0.18 * Math.cos(8 * th));
      h = dome(r * r / (R * R)) * (0.75 + 0.25 * Math.cos(8 * th)) + 0.5 * dome(r * r / (f * f * 0.02));
      return h * f * 0.32;
    }
    return 0;
  }
  // the cartouche in the middle of each side (gilt carved): a smaller shell pointing out
  function midShell(u, d, f) {
    var dy = d - f * 0.4, r = Math.hypot(u, dy), th = Math.atan2(u, -dy), boss = 0.6 * dome((u * u + dy * dy) / (f * f * 0.04));
    if (Math.abs(th) > 1.3) return boss * f * 0.42;
    var rib = Math.abs(Math.cos(4.5 * th)), Rl = f * 0.56 * (0.9 + 0.1 * Math.pow(rib, 0.5));
    return Math.max(dome(r * r / (Rl * Rl)) * (0.66 + 0.34 * Math.pow(rib, 0.6)) * ss(1.3, 1, Math.abs(th)), boss) * f * 0.42;
  }

  // ---- colour ----
  var GOLD = [[0, 40, 26, 10], [0.33, 112, 78, 30], [0.58, 176, 132, 58], [0.8, 220, 182, 104], [1, 250, 230, 172]];
  function ramp(b, out) {
    b = clamp(b, 0, 1); for (var i = 1; i < GOLD.length; i++) if (b <= GOLD[i][0]) {
      var A = GOLD[i - 1], B = GOLD[i], k = (b - A[0]) / (B[0] - A[0]);
      out[0] = A[1] + (B[1] - A[1]) * k; out[1] = A[2] + (B[2] - A[2]) * k; out[2] = A[3] + (B[3] - A[3]) * k; return;
    }
  }
  var WOOD = { W: [70, 46, 28, 0.55, 3], O: [138, 106, 70, 0.38, 5], P: [118, 76, 46, 0.4, 9], E: [30, 22, 17, 0.25, 11], B: [24, 20, 17, 0.08, 17] };
  function grain(m, u, d, out) {
    var w = WOOD[m], sd = w[4], ph = d * 1.05 + fbm(u * 0.011, d * 0.07, sd) * 10, ring = Math.pow(0.5 + 0.5 * Math.sin(ph), 3);
    var cloud = 0.88 + 0.24 * fbm(u * 0.018, d * 0.02, sd + 3), pore = 1 - 0.14 * ss(0.74, 0.9, vn(u * 0.16, d * 2.6, sd + 5));
    var fleck = m === 'O' && vn(u * 0.06, d * 0.9, sd + 9) > 0.86 ? 1.18 : 1;   // the silver rays of quartered oak
    var k = (1 - w[3] * ring * 0.55) * cloud * pore * fleck;
    out[0] = w[0] * k; out[1] = w[1] * k; out[2] = w[2] * k;
  }

  var L = (function () { var x = -0.34, y = -0.78, z = 0.92, n = Math.hypot(x, y, z); return [x / n, y / n, z / n]; })();
  var HV = (function () { var x = L[0], y = L[1], z = L[2] + 1, n = Math.hypot(x, y, z); return [x / n, y / n, z / n]; })();

  // ---- one frame ----
  function paint(piece) {
    var img = piece.querySelector('img'); if (!img) return;
    var id = (img.getAttribute('src') || '').replace(/^.*\//, '').replace(/\.[a-z]+$/i, '');
    var legacy = (piece.className.match(/\b(gi|eb|pw)\b/) || [])[1];
    var kn = FRAME_OF[id] || LEGACY[legacy] || 'mw', K = KIND[kn];
    var f = parseFloat(getComputedStyle(piece).paddingLeft) || 0; if (f < 2) return;
    var W = piece.offsetWidth, Hh = piece.offsetHeight; if (!W || !Hh) return;
    var m = Math.ceil(f * (K.margin || 0)), key = id + '_' + W + 'x' + Hh;
    // baked: the same picture painted beforehand (?bakeframes) and kept as an image, shown at once
    if (!BAKE && BAKED[key]) {
      var bi = document.createElement('span'); bi.className = 'frcv';   // a span, not an img: the piece's own img is its picture
      place(piece, bi, m, W, Hh, f, kn);
      bi.style.background = 'url(img/frames/' + key + '.webp) 0 0/100% 100% no-repeat'; return;
    }
    var s = BAKE ? 5 : Math.min(5, Math.max(4, (window.devicePixelRatio || 1) * 2.5));
    var CW = Math.ceil((W + 2 * m) * s), CH = Math.ceil((Hh + 2 * m) * s), N = CW * CH, px = 1 / s;
    var hgt = new Float32Array(N), mat = new Uint8Array(N), side = new Uint8Array(N), uu = new Float32Array(N), dd = new Float32Array(N), alpha = new Float32Array(N);
    var segs = K.segs, depth = K.depth * f, A = W / 2, B = Hh / 2, inner = f + 1.5 / s;
    var x, y, i, j, wx, wy, d, u, sd, t, sg, h, tt;

    for (y = 0; y < CH; y++) {
      wy = (y + 0.5) * px - m;
      for (x = 0; x < CW; x++) {
        i = y * CW + x; wx = (x + 0.5) * px - m;
        if (K.oval) {
          var ex = wx - A, ey = wy - B, r = Math.sqrt(ex * ex / (A * A) + ey * ey / (B * B)) || 1e-6, rho = Math.hypot(ex, ey) / r;
          d = rho * (1 - r); u = (Math.atan2(ey, ex) + Math.PI) * (A + B) / 2; sd = 0;
        } else {
          var dl = wx, dt = wy, dr = W - wx, db = Hh - wy; d = dl; sd = 0; u = wy;
          if (dt < d) { d = dt; sd = 1; u = wx; } if (dr < d) { d = dr; sd = 2; u = wy; } if (db < d) { d = db; sd = 3; u = wx; }
        }
        if (d > inner) continue;   // the picture covers it
        uu[i] = u; dd[i] = d; side[i] = sd;
        h = -1; var mt = 0;
        if (d >= 0) {
          t = d / f;
          for (j = 0; j < segs.length; j++) { sg = segs[j]; if (t <= sg[1] || j === segs.length - 1) break; }
          tt = clamp((t - sg[0]) / (sg[1] - sg[0]), 0, 1);
          h = sg[2] + (sg[3] - sg[2]) * tt + sg[4] * Math.sin(Math.PI * tt);
          if (sg[6]) h += CARVE[sg[6]](u, tt, f) * sg[7];
          h *= depth; mt = MAT[sg[5]];
          alpha[i] = d > f ? clamp((inner - d) * s, 0, 1) : clamp(d * s + 0.5, 0, 1);
        }
        // ornaments may stand proud of the moulding and past its outer edge
        if (K.corner && !K.oval) {
          var ca = Math.min(wx, W - wx), cb = Math.min(wy, Hh - wy);
          if (ca < f * 2 && cb < f * 2) {
            var o = ornament(K.corner, ca, cb, f);
            if (o > 0) { var base = f * 0.12; if (base + o > h) { h = base + o; mt = MAT.G === 0 && segs[1][5] === 'W' ? MAT.W : MAT.G; } alpha[i] = Math.max(alpha[i], clamp(o * s * 2, 0, 1)); }
          }
        }
        if (K.mid && !K.oval) {
          var len = (sd === 1 || sd === 3) ? W : Hh, mu = u - len / 2, dm = d;
          if (Math.abs(mu) < f * 0.8 && dm > -f * 0.4 && dm < f * 0.9) {
            var o2 = midShell(mu, dm, f);
            if (o2 > 0) { var b2 = f * 0.14; if (b2 + o2 > h) { h = b2 + o2; mt = MAT.G; } alpha[i] = Math.max(alpha[i], clamp(o2 * s * 2, 0, 1)); }
          }
        }
        if (h < 0) h = 0;
        hgt[i] = h; mat[i] = mt;
      }
    }

    // hollows and high points: compare with a blurred copy
    var blur = boxBlur(hgt, CW, CH, Math.max(2, Math.round(f * 0.16 * s)));
    var ctx, cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; cv.className = 'frcv';
    ctx = cv.getContext('2d'); var im = ctx.createImageData(CW, CH), D = im.data, col = [0, 0, 0], g2 = 2 * px;
    var leaf = 8 * 2.4;   // gold leaf comes in squares of about 8 cm
    for (y = 1; y < CH - 1; y++) for (x = 1; x < CW - 1; x++) {
      i = y * CW + x; var al = alpha[i]; if (al <= 0) continue;
      var nx = -(hgt[i + 1] - hgt[i - 1]) / g2, ny = -(hgt[i + CW] - hgt[i - CW]) / g2, nn = Math.sqrt(nx * nx + ny * ny + 1);
      nx /= nn; ny /= nn; var nz = 1 / nn;
      var diff = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]), nh = Math.max(0, nx * HV[0] + ny * HV[1] + nz * HV[2]);
      var cav = clamp((blur[i] - hgt[i]) / (f * 0.05), 0, 1), cvx = clamp((hgt[i] - blur[i]) / (f * 0.04), 0, 1);
      u = uu[i]; d = dd[i]; var mt2 = mat[i], R, G, Bc;
      if (mt2 <= 1) {   // gilt
        var mot = fbm(u * 0.045, d * 0.045 + side[i] * 17, 5), burn = mt2 === 0;
        var bri = (burn ? 0.08 + 0.84 * Math.pow(diff, 2.2) + 0.5 * Math.pow(nh, 30) : 0.24 + 0.56 * Math.pow(diff, 1.4) + 0.05 * Math.pow(nh, 6)) * (0.88 + 0.22 * mot);
        if (!burn) bri += (hash(x, y, 3) - 0.5) * 0.08;   // sanded: a fine tooth
        ramp(bri, col); R = col[0]; G = col[1]; Bc = col[2];
        var ol = 0.22 * fbm(u * 0.02, d * 0.02, 21); R += (96 - R) * ol; G += (84 - G) * ol; Bc += (48 - Bc) * ol;   // toned, a little olive
        if (burn && frac(u / leaf + 0.37) < 0.6 * px / leaf * 2) { R *= 0.9; G *= 0.9; Bc *= 0.88; }   // leaf seams
        var bole = ss(0.5, 1, cvx) * ss(0.66, 0.8, fbm(u * 0.09, d * 0.09 + side[i] * 31, 9)) * 0.55;   // rubbed through to the red bole
        R += (128 * (0.5 + diff * 0.6) - R) * bole; G += (58 * (0.5 + diff * 0.6) - G) * bole; Bc += (36 * (0.5 + diff * 0.6) - Bc) * bole;
        var dirt = cav * 0.75; R += (46 - R) * dirt; G += (32 - G) * dirt; Bc += (16 - Bc) * dirt;
      } else {
        var mk = 'WEBOP'.charAt(0); mk = ['W', 'E', 'B', 'O', 'P'][mt2 - 2];
        grain(mk, u, d, col);
        var shade = 0.36 + 0.82 * diff, sp = mk === 'E' ? 0.42 * Math.pow(nh, 30) : mk === 'B' ? 0.32 * Math.pow(nh, 24) : 0.1 * Math.pow(nh, 16);
        R = col[0] * shade + 230 * sp; G = col[1] * shade + 214 * sp; Bc = col[2] * shade + 190 * sp;
        var lift = cvx * (mk === 'B' ? 0.35 : 0.22) * ss(0.45, 0.7, fbm(u * 0.1, d * 0.1, 4));   // edges worn by hands and dusters
        var to = mk === 'B' ? [72, 48, 30] : [col[0] * 1.5 + 20, col[1] * 1.5 + 14, col[2] * 1.5 + 8];
        R += (to[0] - R) * lift; G += (to[1] - G) * lift; Bc += (to[2] - Bc) * lift;
        var dirt2 = cav * 0.6; R *= 1 - dirt2; G *= 1 - dirt2; Bc *= 1 - dirt2;
        if (!K.oval) {   // the mitre joint
          var wx2 = (x + 0.5) * px - m, wy2 = (y + 0.5) * px - m, jx = Math.min(wx2, W - wx2), jy = Math.min(wy2, Hh - wy2);
          if (jx < f * 1.05 && jy < f * 1.05) { var jl = 1 - 0.38 * clamp(1 - Math.abs(jx - jy) * s / 1.2, 0, 1); R *= jl; G *= jl; Bc *= jl; }
        }
      }
      var j4 = i * 4; D[j4] = R; D[j4 + 1] = G; D[j4 + 2] = Bc; D[j4 + 3] = al * 255;
    }
    ctx.putImageData(im, 0, 0);
    if (BAKE) bake(cv, key, W, Hh, m);
    place(piece, cv, m, W, Hh, f, kn);
  }
  function place(piece, cv, m, W, Hh, f, kn) {
    cv.style.cssText = 'left:' + (-m) + 'px;top:' + (-m) + 'px;width:' + (W + 2 * m) + 'px;height:' + (Hh + 2 * m) + 'px';
    var old = piece.querySelector('.frcv'); if (old) old.remove();
    piece.insertBefore(cv, piece.firstChild);
    piece.style.setProperty('--f', f + 'px');
    piece.classList.add('fx', 'fr-' + kn);
  }

  // ---- baking (?bakeframes, on a local copy): each frame painted at 5x is saved at 3x as img/frames/<image>_<w>x<h>.webp
  // through a small receiver on localhost:8899; js/frames-baked.js is then written from the file names there. Bake the computer's room and the phone wall
  // (load once at each), and again whenever a frame's kind, size or the painting below changes. ----
  var BAKED = window.FRAMES_BAKED || {}, BAKE = /[?&]bakeframes\b/.test(location.search), baking = 0, baked = {};
  function bake(cv, key, W, Hh, m) {
    var o = document.createElement('canvas'); o.width = Math.round((W + 2 * m) * 3); o.height = Math.round((Hh + 2 * m) * 3);
    var g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, o.width, o.height);
    baking++;
    o.toBlob(function (b) {
      fetch('http://localhost:8899/save?name=' + key + '.webp', { method: 'POST', body: b }).then(function () {
        baked[key] = 1;
        if (--baking === 0 && !queue.length) window.__baked = Object.keys(baked).length;   // then js/frames-baked.js is written from the files in img/frames
      });
    }, 'image/webp', 0.86);
  }

  function boxBlur(src, w, h, r) {
    var a = new Float32Array(src.length), b = new Float32Array(src.length), x, y, acc, n = 2 * r + 1;
    for (y = 0; y < h; y++) { var o = y * w; acc = 0; for (x = -r; x <= r; x++) acc += src[o + clamp(x, 0, w - 1)];
      for (x = 0; x < w; x++) { a[o + x] = acc / n; acc += src[o + Math.min(w - 1, x + r + 1)] - src[o + Math.max(0, x - r)]; } }
    for (x = 0; x < w; x++) { acc = 0; for (y = -r; y <= r; y++) acc += a[clamp(y, 0, h - 1) * w + x];
      for (y = 0; y < h; y++) { b[y * w + x] = acc / n; acc += a[Math.min(h - 1, y + r + 1) * w + x] - a[Math.max(0, y - r) * w + x]; } }
    return b;
  }

  // ---- paint every frame on the page, one per idle moment ----
  var queue = [];
  function run(deadline) {
    while (queue.length && (!deadline || deadline.timeRemaining() > 6)) { var p = queue.shift(); try { paint(p); } catch (e) { if (window.console) console.warn('frame', e); } }
    if (queue.length) idle(run);
  }
  function idle(fn) { if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: 600 }); else setTimeout(function () { fn(null); }, 30); }
  function paintFrames(root) {
    var list = (root || document).querySelectorAll('.piece.framed:not(.fx)');
    for (var k = 0; k < list.length; k++) {
      if (!BAKE && isBaked(list[k])) { try { paint(list[k]); } catch (e) {} continue; }   // a baked frame goes up at once
      if (queue.indexOf(list[k]) < 0) queue.push(list[k]);
    }
    if (queue.length) idle(run);
  }
  function isBaked(piece) {
    var img = piece.querySelector('img'); if (!img) return false;
    var id = (img.getAttribute('src') || '').replace(/^.*\//, '').replace(/\.[a-z]+$/i, '');
    return !!BAKED[id + '_' + piece.offsetWidth + 'x' + piece.offsetHeight];
  }
  window.paintFrames = paintFrames;
  window.FRAME_OF = FRAME_OF;
  // baked frames go up as soon as the pieces are laid out; the rest are painted once the page has loaded
  if (!BAKE) paintFrames();
  if (document.readyState === 'complete') paintFrames(); else addEventListener('load', function () { paintFrames(); });
})();
