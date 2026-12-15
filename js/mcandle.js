/* The phone wall's two candle sconces (js/mwall.js) can be lit by a tap, each by itself, as the wall lights are in the room
   (js/candlelight.js). A tap lights the candles and shows the label; the next tap snuffs them.
   The dark is one small canvas laid over the whole page and enlarged, so it scrolls with the wall and needs no blending:
   each of its pixels is a veil, thin near a lit candle and thicker and warmer away from it. It is lighter than the room's dark,
   as a phone is read in daylight and the cabinet is still used under it. Cards, the drawers' tray and the notes stand above it. */
(function () {
  'use strict';
  var frame = document.querySelector('#mwall .mframe'); if (!frame || !window.flamesFor) return;
  var K = 343 / 590 * 2.4;                 // px per cm on the design phone (js/mwall.js)
  var LEFT = .26, FOOT = .64, REACH = 150, CATCH = 180, CELL = 8;   // light left in the dark (0..1), and under the cabinet, where the tools and settings are read; how far a light carries, and how far off a frame or gilding still catches it (design px), page px per canvas pixel
  var body = document.body, root = document.documentElement;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]reduced\b/.test(location.search);

  var dark = document.createElement('canvas'); dark.id = 'mdark'; dark.setAttribute('aria-hidden', 'true');
  var lab = document.createElement('div'); lab.id = 'rdarktag'; lab.className = 'm'; lab.setAttribute('aria-hidden', 'true');
  // both lie in main, whose own layers they share: over the wall and the cabinet, under the card that slides up (it is in main too)
  var main = document.querySelector('main'), ox = 0, oy = 0;
  main.appendChild(dark); main.appendChild(lab);
  var ctx = dark.getContext('2d'), pic = null, left = null;

  // ---------- the two lights ----------
  var lamps = [];
  function anyLit() { return lamps.some(function (l) { return l.lit; }); }
  ['rijks_bk-1980-26-a', 'rijks_bk-15782-b'].forEach(function (id, n) {
    var img = frame.querySelector('.piece img[src*="' + id + '"]'); if (!img) return;
    var piece = img.parentNode, w = parseFloat(img.style.width), h = parseFloat(img.style.height);
    var tips = window.CANDLE_AT[id].map(function (p) { return [p[0] * w, p[1] * h - 20 * K - 2.4 * K * .55]; });
    piece.classList.remove('up');   // the label opens below, clear of the flames
    piece.insertAdjacentHTML('beforeend', window.flamesFor(tips, n, K));
    var L = { piece: piece, fl: piece.querySelectorAll('.fl'), name: piece.getAttribute('aria-label'), lit: false, level: 0, timers: [], x: 0, y: 0, pool: null };
    tips.forEach(function (t) { L.x += t[0] / tips.length; L.y += t[1] / tips.length; });
    lamps.push(L); say(L);
  });
  if (!lamps.length) return;
  function say(L) {
    L.piece.setAttribute('aria-pressed', L.lit);
    L.piece.setAttribute('aria-label', T(L.lit ? 'Snuff the candles' : 'Light the candles') + ': ' + L.name);
  }
  function set(L, on) {
    L.lit = on; L.timers.forEach(clearTimeout); L.timers = [];
    L.fl.forEach(function (f, i) { L.timers.push(setTimeout(function () { f.classList.toggle('on', on); }, reduced ? 0 : i * (on ? 280 : 130))); });
    L.timers.push(setTimeout(light, reduced ? 0 : on ? 620 : 260));
    say(L);
  }

  // ---------- the dark ----------
  function corner() { var m = main.getBoundingClientRect(); ox = m.left + scrollX; oy = m.top + scrollY; }
  function measure() {
    var W = root.clientWidth, H = Math.max(innerHeight, Math.ceil(body.getBoundingClientRect().bottom + scrollY)), s = frame.getBoundingClientRect().width / frame.offsetWidth;
    var cw = Math.ceil(W / CELL), ch = Math.ceil(H / CELL);
    corner(); dark.style.left = -ox + 'px'; dark.style.top = -oy + 'px';
    dark.style.width = W + 'px'; dark.style.height = H + 'px';
    if (dark.width !== cw || dark.height !== ch || !pic) { dark.width = cw; dark.height = ch; pic = ctx.createImageData(cw, ch); }
    var con = document.getElementById('mconsole'), y0 = con ? con.getBoundingClientRect().top + scrollY - 70 : H;
    left = new Float32Array(ch);
    for (var row = 0; row < ch; row++) { var u = Math.max(0, Math.min(1, ((row + .5) * H / ch - y0) / 130)); left[row] = LEFT + (FOOT - LEFT) * u * u * (3 - 2 * u); }
    lamps.forEach(function (L) {
      var r = L.piece.getBoundingClientRect(), x = r.left + scrollX + L.x * s, y = r.top + scrollY + L.y * s, p = L.pool = new Float32Array(cw * ch);
      for (var j = 0, k = 0; j < ch; j++) for (var i = 0; i < cw; i++, k++) {
        var dx = (i + .5) * W / cw - x, dy = (j + .5) * H / ch - y, q = REACH * s;
        p[k] = Math.pow(1 / (1 + (dx * dx + dy * dy) / (q * q)), .9);
      }
    });
  }
  // the veil: black for what all three colours lose, and a little brown for what red and green keep, reckoned on a middling ground
  function paint(now) {
    var d = pic.data, n = pic.width * pic.height, at = lamps.map(function (L, i) {
      return L.level * (reduced ? 1 : 1 + .018 * Math.sin(now / 310 + i * 2) + .014 * Math.sin(now / 127 + i * 5));
    });
    for (var k = 0, o = 0; k < n; k++, o += 4) {
      var dim = 1, low = left[k / pic.width | 0];
      for (var i = 0; i < lamps.length; i++) dim *= 1 - Math.min(1, at[i] * lamps[i].pool[k]);
      var v = 1 - dim, a = low + (1 - low) * v, g = Math.pow(a, 1.16) * (.87 + .1 * v), b = Math.pow(a, 1.32) * (.68 + .2 * v), veil = 1 - b;
      d[o] = 115 * (a - b) / veil; d[o + 1] = 115 * (g - b) / veil; d[o + 2] = 0; d[o + 3] = 255 * veil;
    }
    ctx.putImageData(pic, 0, 0);
  }
  var running = false, last = 0;
  function step(now) {
    if (!running) return;
    var settled = lamps.every(function (L) { return L.level === L.goal; });
    if (now - last >= 40) {
      var dt = Math.min(100, now - last); last = now;
      lamps.forEach(function (L) { var m = reduced ? 1 : dt / 1300; L.level += Math.max(-m, Math.min(m, L.goal - L.level)); });
      // once the light has settled, it only flickers while the wall is in sight
      if (!settled || frame.getBoundingClientRect().bottom > 0) paint(now);
    }
    if (settled && reduced) { paint(now); running = false; return; }
    requestAnimationFrame(step);
  }
  function light() {
    var was = body.classList.contains('candlelit'), now = anyLit();
    if (now) {
      if (!was) measure();
      lamps.forEach(function (L) { L.goal = L.lit ? 1 : 0; if (!was) L.level = L.goal; });   // with the day's light on, a pool comes and goes unseen
      paint(performance.now());
      if (!running) { running = true; last = performance.now(); requestAnimationFrame(step); }
    } else running = false;   // the last light out keeps its pool while the day's light comes back
    lamps.forEach(function (L) {
      if (L.lit && !L.glints) L.glints = window.glintsFor(frame, L.piece.offsetLeft + L.x, L.piece.offsetTop + L.y, CATCH);
      (L.glints || []).forEach(function (g) { g.offsetWidth; g.classList.toggle('on', L.lit); });
    });
    body.classList.toggle('candlelit', now);
    label();
  }
  function again() { if (body.classList.contains('candlelit')) { measure(); paint(performance.now()); label(); } }
  addEventListener('resize', again);
  if (window.ResizeObserver) new ResizeObserver(again).observe(body, { box: 'border-box' });   // the open tray pads the foot of the page

  // ---------- the labels, shown again above the dark ----------
  function label() {
    var t = body.classList.contains('candlelit') && frame.querySelector('.piece.on .tag');
    if (!t) { lab.classList.remove('on'); return; }
    var r = t.getBoundingClientRect(), cs = getComputedStyle(t), k = r.width / t.offsetWidth;
    corner(); lab.innerHTML = t.innerHTML;
    ['font', 'letterSpacing', 'padding', 'textAlign', 'whiteSpace', 'textWrap'].forEach(function (p) { lab.style[p] = cs[p]; });
    lab.style.width = r.width / k + 'px';
    lab.style.transform = 'translate(' + (r.left + scrollX - ox) + 'px,' + (r.top + scrollY - oy) + 'px) scale(' + k + ')';
    lab.classList.add('on');
  }

  // after the wall's own tap (js/mwall.js), which has put the other labels away
  frame.addEventListener('click', function (e) {
    if (document.getElementById('mcur')) return;   // the tap that drew the curtains
    var p = e.target.closest('.piece');
    lamps.forEach(function (L) { if (L.piece === p) { set(L, !L.lit); p.classList.toggle('on', L.lit); } });
  });
  new MutationObserver(label).observe(frame, { attributes: true, attributeFilter: ['class'], subtree: true });
})();
