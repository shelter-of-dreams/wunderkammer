/* The two gilt wall lights either side of the cabinet can be lit, each by itself. The first one lit puts the room's own light out
   and leaves its own pool of light; the second adds to it; when both are out again the room's light comes back.
   The dark is one layer multiplied over the whole room, curtains too. Each light is screened into it: full strength at its
   candles, falling away with distance as light does, and warmer as it goes. A light is drawn small (1000 px for SPAN room px)
   and enlarged, and follows the room's zoom. Cards, pages and the words at the foot stand above the dark; the wall labels are
   shown again above it so that they can be read. */
(function () {
  'use strict';
  var world = document.getElementById('world'); if (!world) return;
  var KCM = 2.4, SPAN = 6000, body = document.body;
  var LEFT = .09;   // the little light left in a dark room (0..1)
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]reduced\b/.test(location.search);
  function rgb(a, v) { return [a, Math.pow(a, 1.16) * (.85 + .1 * v), Math.pow(a, 1.32) * (.6 + .24 * v)]; }
  function css(c) { return 'rgb(' + c.map(function (x) { return Math.round(255 * Math.max(0, Math.min(1, x))); }).join(',') + ')'; }

  // ---------- the dark, and what one light adds to it ----------
  var base = rgb(LEFT, 0), stops = [0, 25, 60, 100, 150, 210, 280, 360, 460, 580, 720, 900, 1150, 1500, 2000, 3000].map(function (d) {
    var v = d === 3000 ? 0 : Math.pow(1 / (1 + Math.pow(d / 330, 2)), .68);   // the inverse square, eased for the screen
    return css(rgb(LEFT + (1 - LEFT) * v, v).map(function (t, i) { return 1 - (1 - t) / (1 - base[i]); })) + ' ' + (d / SPAN * 1000).toFixed(1) + 'px';
  });
  var dark = document.createElement('div'); dark.id = 'rdark'; dark.setAttribute('aria-hidden', 'true'); dark.style.backgroundColor = css(base); body.appendChild(dark);

  // ---------- the flames: about 5 cm tall, blue at the foot, pale at the heart ----------
  var F = 5 * KCM;
  function flames(tips, n) {
    var s = '<svg class="flames" aria-hidden="true" width="10" height="10"><defs>' +
      '<linearGradient id="flO' + n + '" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#4d6fb8" stop-opacity=".55"/><stop offset=".2" stop-color="#f0a040" stop-opacity=".85"/><stop offset=".65" stop-color="#ffcf72"/><stop offset="1" stop-color="#ffb04a" stop-opacity=".75"/></linearGradient>' +
      '<radialGradient id="flH' + n + '"><stop offset="0" stop-color="#ffd58a" stop-opacity=".5"/><stop offset=".35" stop-color="#ffc064" stop-opacity=".17"/><stop offset="1" stop-color="#ffb04a" stop-opacity="0"/></radialGradient></defs>';
    tips.forEach(function (t, i) {
      s += '<g transform="translate(' + t[0].toFixed(2) + ' ' + (t[1] + 1.5).toFixed(2) + ')"><g class="fl" style="--i:' + (i + n * 1.6) + '">' +
        '<circle cy="' + (-F * .5) + '" r="' + (F * 1.7) + '" fill="url(#flH' + n + ')"/>' +
        '<g class="fb"><path d="M0 0 C-' + F * .2 + ' -' + F * .08 + ' -' + F * .24 + ' -' + F * .38 + ' 0 -' + F + ' C' + F * .24 + ' -' + F * .38 + ' ' + F * .2 + ' -' + F * .08 + ' 0 0Z" fill="url(#flO' + n + ')"/>' +
        '<path d="M0 -' + F * .14 + ' C-' + F * .12 + ' -' + F * .22 + ' -' + F * .1 + ' -' + F * .45 + ' 0 -' + F * .74 + ' C' + F * .1 + ' -' + F * .45 + ' ' + F * .12 + ' -' + F * .22 + ' 0 -' + F * .14 + 'Z" fill="#fff6d8"/></g></g></g>';
    });
    return s + '</svg>';
  }

  // ---------- the wall lights ----------
  var lamps = [];
  function anyLit() { return lamps.some(function (l) { return l.lit; }); }
  // tips: the wicks in room px from the picture's corner
  function lamp(id, tipsOf) {
    var img = world.querySelector('.piece img[src*="' + id + '"]'); if (!img) return;
    var piece = img.parentNode, px = parseFloat(piece.style.left), py = parseFloat(piece.style.top), w = parseFloat(img.style.width), h = parseFloat(img.style.height);
    var tips = tipsOf(w, h), n = lamps.length, top = Math.min.apply(null, tips.map(function (t) { return t[1]; })) - F;
    var L = { lit: false, timers: [], x: px, y: py };
    tips.forEach(function (t) { L.x += t[0] / tips.length; L.y += t[1] / tips.length; });
    piece.insertAdjacentHTML('beforeend', flames(tips, n));
    L.fl = piece.querySelectorAll('.fl');
    L.glow = document.createElement('i'); L.glow.style.background = 'radial-gradient(circle at 50% 50%,' + stops.join(',') + ')'; L.glow.style.animationDelay = -2.1 * n + 's';
    dark.appendChild(L.glow);
    var b = L.b = document.createElement('button'); b.className = 'rlight' + (px > 720 ? ' end' : ''); b.type = 'button';
    b.style.cssText = 'left:' + (px - 4) + 'px;top:' + (py + top) + 'px;width:' + (w + 8) + 'px;height:' + (h - top) + 'px';
    b.innerHTML = '<span class="tag"><b></b>' + piece.querySelector('.tag').innerHTML + '</span>';
    b.onclick = function () { set(L, !L.lit); };
    world.appendChild(b); lamps.push(L); say(L);
  }
  function say(L) {
    var t = L.lit ? 'Snuff the candles' : 'Light the candles';
    L.b.setAttribute('aria-pressed', L.lit); L.b.setAttribute('aria-label', t + ': ' + L.b.querySelector('.tag').childNodes[1].nodeValue); L.b.querySelector('b').textContent = t;
  }
  function set(L, on) {
    L.lit = on; L.timers.forEach(clearTimeout); L.timers = [];
    var gap = reduced ? 0 : on ? 280 : 130;
    L.fl.forEach(function (f, i) { L.timers.push(setTimeout(function () { f.classList.toggle('on', on); }, i * gap)); });
    L.timers.push(setTimeout(light, reduced ? 0 : on ? 620 : 260));
    say(L); if (!anyLit()) hideTag();
  }
  // brings the dark and each light's pool up to what is lit. With the room's own light on, a pool comes and goes unseen at once
  function light() {
    var was = body.classList.contains('candlelit'), now = anyLit();
    if (now) lamps.forEach(function (l) { l.glow.style.transition = was ? '' : 'none'; l.glow.style.opacity = l.lit ? 1 : 0; });   // the last light out keeps its pool while the room's light comes back
    body.classList.toggle('candlelit', now);
  }
  lamp('met_189747', function () { return [[7.8, -29.8], [62, -27.5]]; });   // its candles are drawn in room.js (CANDLES)
  lamp('rijks_bk-1980-26-a', function (w, h) { return window.CANDLE_AT['rijks_bk-1980-26-a'].map(function (p) { return [p[0] * w, p[1] * h - 20 * KCM - 2.4 * KCM * .55]; }); });

  function follow() {
    var m = /translate\(([-\d.]+)px, ?([-\d.]+)px\) scale\(([\d.]+)\)/.exec(world.style.transform); if (!m) return;
    var S = +m[3];
    lamps.forEach(function (l) { l.glow.style.translate = (+m[1] + l.x * S - 500) + 'px ' + (+m[2] + l.y * S - 500) + 'px'; l.glow.style.transform = 'scale(' + SPAN / 1000 * S + ')'; });
    hideTag();
  }

  // ---------- the labels, read by candlelight ----------
  var lab = document.createElement('div'), host = null; lab.id = 'rdarktag'; lab.setAttribute('aria-hidden', 'true'); body.appendChild(lab);
  function hideTag() { host = null; if (lab) lab.className = ''; }
  function showTag(e) {
    if (!anyLit()) return;
    var n = e.target.closest && e.target.closest('#world .piece, #world .obj, #rgram .gplay, #rgram .gtable, .rlight'), t = n && n.querySelector('.tag');
    if (!t || (n.classList.contains('rtool') && !n.classList.contains('on'))) { hideTag(); return; }
    if (n === host && e.type !== 'click') return;
    host = n; lab.innerHTML = t.innerHTML; lab.querySelectorAll('a').forEach(function (a) { a.tabIndex = -1; a.removeAttribute('href'); });
    var r = t.getBoundingClientRect(), cs = getComputedStyle(t), k = r.width / t.offsetWidth;
    ['font', 'letterSpacing', 'padding', 'textAlign'].forEach(function (p) { lab.style[p] = cs[p]; });
    lab.style.width = t.offsetWidth + 'px'; lab.style.transform = 'translate(' + r.left + 'px,' + r.top + 'px) scale(' + k + ')';
    lab.className = 'on' + (n.classList.contains('rtool') ? ' tool' : '');
  }
  document.addEventListener('pointerover', showTag);
  document.addEventListener('focusin', showTag);
  document.addEventListener('click', function (e) { if (anyLit()) requestAnimationFrame(function () { showTag(e); }); });

  new MutationObserver(follow).observe(world, { attributes: true, attributeFilter: ['style'] });
  // the curtains drawn again: the candles are put out
  new MutationObserver(function () { if (anyLit() && !body.classList.contains('in-room')) lamps.forEach(function (l) { if (l.lit) set(l, false); }); }).observe(body, { attributes: true, attributeFilter: ['class'] });
  follow();
})();
