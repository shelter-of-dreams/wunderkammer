/* The room's costliest effects, painted once instead of at every frame: the print grain on the cabinet (#litho in index.html),
   the large shadow the cabinet casts, and the shadows of the pictures and objects on the walls. Without a graphics card each of
   them was worked out again whenever anything near it moved, the curtains above all.
   Nothing here is needed for the room to look right: until a picture is ready, and whenever it goes stale (the window resized,
   another wood chosen), the live effect is what shows. Only in the room (html.roommode); phones keep the live effects. */
(function () {
  'use strict';
  var html = document.documentElement; if (!html.classList.contains('roommode')) return;
  var body = document.body, svg = document.getElementById('art'), cab = document.getElementById('cab'), items = document.getElementById('items'), world = document.getElementById('world');
  if (!svg || !cab || !items || !world) return;

  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function pen(c) { return c.getContext('2d', { willReadFrequently: true }); }   // kept off the graphics card, so each band is really painted when it is asked for
  // a finished canvas as an ordinary picture: a canvas is a layer of its own on the graphics card, and parts everything that lies over it into more
  async function picture(c) { var im = new Image(), url = URL.createObjectURL(await new Promise(function (k) { c.toBlob(k, 'image/png'); })); im.alt = ''; im.src = url; await im.decode(); return im; }
  function drop(im) { if (im) { im.remove(); URL.revokeObjectURL(im.src); } }
  function wait(ms) { return new Promise(function (k) { setTimeout(k, ms); }); }
  function scale() { return world.getBoundingClientRect().width / world.offsetWidth * (window.devicePixelRatio || 1); }   // screen pixels to one px of the room

  // ---------- the grain: one picture for the whole room, one for the reading glass, each at the pixels it is seen at ----------
  var vector = null;
  function drawing() {
    if (vector) return vector;
    var c = svg.cloneNode(true), im = new Image();
    c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', 1000); c.setAttribute('height', 1120); c.removeAttribute('style'); c.removeAttribute('class');
    var url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(c)], { type: 'image/svg+xml' }));
    return vector = new Promise(function (ok, no) { im.onload = function () { ok(im); }; im.onerror = no; im.src = url; }).finally(function () { URL.revokeObjectURL(url); });
  }
  var GLASS = 2;   // the reading glass shows the cabinet twice as large (lensZ in index.html)
  var pics = { room: { n: 1 }, glass: { n: GLASS } };
  function keyOf(p) {
    var k = scale(), r = p.n === 1 ? svg.getBoundingClientRect() : null, d = window.devicePixelRatio || 1;
    return [k.toFixed(5), r ? (r.left * d % 1).toFixed(3) : 0, r ? (r.top * d % 1).toFixed(3) : 0, svg.style.filter].join('|');
  }
  async function grain(name) {
    var p = pics[name], key = keyOf(p); if (p.key === key || p.doing === key) return;
    p.doing = key; p.key = ''; cab.classList.remove('bk-' + name);
    var im = await drawing(), q = key.split('|'), k = +q[0], fx = +q[1], fy = +q[2], w = 590 * p.n * k, h = w * 1.12, W = Math.ceil(w + fx), H = Math.ceil(h + fy), c = canvas(W, H), g = pen(c), B = 160;
    for (var y = 0; y < H; y += B) {
      // the glass can wait: its picture is painted while the curtains are still, unless it is already in hand
      while (p.n !== 1 && window.__room && __room.curtain.awake && !body.classList.contains('zoomed')) await wait(200);
      if (p.doing !== key) return;                                        // something changed meanwhile: another call has taken over
      g.save(); g.beginPath(); g.rect(0, y, W, B); g.clip(); g.filter = q[3] || 'none'; g.drawImage(im, fx, fy, w, h); g.restore(); g.getImageData(0, y, 1, 1);
      await wait(0);
    }
    c = await picture(c);
    if (p.doing !== key) { drop(c); return; }
    // whole pixels and a transform: a size in fractions of a px would be rounded by the layout and blur the dots
    c.className = 'bk bk-of-' + name; c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'width:' + W + 'px;height:' + H + 'px;transform:translate(' + -fx / k + 'px,' + -fy / k + 'px) scale(' + 1 / k + ')';
    drop(p.c); svg.after(c); p.c = c; p.key = key; p.doing = ''; cab.classList.add('bk-' + name);
  }

  // ---------- the cabinet's shadow on the wall: its outline and that of whatever stands on its roof ----------
  var SIG = 18, DROP = 18, INK = 'rgba(20,14,8,.22)', HALF = .5, PAD = 80, TOP = 240, shKey = '', shade = null, shJob = 0;
  function roof() {
    var l = [];
    items.querySelectorAll('.it .ob img').forEach(function (im) {
      var x = 0, y = 0, e = im; while (e && e !== cab) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
      if (y < 55) l.push({ im: im, x: x, y: y, w: im.offsetWidth, h: im.offsetHeight });   // shelves are behind the cornice, and cast nothing on the wall
    });
    return l;
  }
  async function castShade() {
    var my = ++shJob; if (body.classList.contains('zoomed') || !pics.room.c) return;   // the glass casts its own; measured when it is put back
    var l = roof(), key = l.map(function (o) { return [o.im.getAttribute('src'), o.x, o.y, o.w, o.h].join(); }).join(';');
    if (key === shKey && shade) return;
    await Promise.all(l.map(function (o) { return o.im.decode().catch(function () {}); })); if (my !== shJob) return;
    var w = cab.offsetWidth, h = cab.offsetHeight, W = Math.ceil((w + 2 * PAD) * HALF), H = Math.ceil((h + TOP + PAD) * HALF), s = canvas(W, H), g = pen(s), c = canvas(W, H), q = pen(c);
    g.imageSmoothingQuality = 'high'; g.setTransform(HALF, 0, 0, HALF, PAD * HALF, TOP * HALF);
    g.drawImage(await drawing(), 0, 0, w, h); if (my !== shJob) return;
    l.forEach(function (o) { if (!o.im.naturalWidth) return; var f = Math.min(o.w / o.im.naturalWidth, o.h / o.im.naturalHeight), a = o.im.naturalWidth * f, b = o.im.naturalHeight * f; g.drawImage(o.im, o.x + (o.w - a) / 2, o.y + o.h - b, a, b); });
    q.shadowColor = INK; q.shadowBlur = 2 * SIG * HALF; q.shadowOffsetX = 2 * W; q.shadowOffsetY = DROP * HALF; q.drawImage(s, -2 * W, 0);
    c = await picture(c); if (my !== shJob) { drop(c); return; }
    c.className = 'bk bk-of-shade'; c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'left:' + -PAD + 'px;top:' + -TOP + 'px;width:' + W / HALF + 'px;height:' + H / HALF + 'px';
    drop(shade); cab.insertBefore(c, cab.firstChild); shade = c; shKey = key; cab.classList.add('bk-shade');
  }

  // ---------- the walls: each thing's shadow laid behind it as a picture. They never change, so once is enough ----------
  var STAG = 'wc_43853297';   // its head turns (js/stag.js), and its shadow with it
  function load(u) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = u; }); }
  async function hang(p) {
    var im = p.querySelector(':scope>img'); if (!im || p.querySelector(':scope>svg,:scope>canvas') || (im.getAttribute('src') || '').indexOf(STAG) >= 0) return;
    await im.decode(); var R = 1.5, pad = 17, cs = getComputedStyle(p), w = parseFloat(cs.width), h = parseFloat(cs.height), W = Math.ceil((w + 2 * pad) * R), H = Math.ceil((h + 2 * pad) * R), s = canvas(W, H), g = pen(s);
    var fr = p.querySelector(':scope>.frcv'), iw = parseFloat(getComputedStyle(im).width), ih = parseFloat(getComputedStyle(im).height);
    g.imageSmoothingQuality = 'high'; g.setTransform(R, 0, 0, R, pad * R, pad * R);
    if (fr) {
      var fs = getComputedStyle(fr), u = /url\("?(.*?)"?\)/.exec(fs.backgroundImage), pic = fr.tagName === 'CANVAS' ? fr : u && await load(u[1]); if (!pic) return;
      g.drawImage(pic, parseFloat(fs.left), parseFloat(fs.top), parseFloat(fs.width), parseFloat(fs.height));
      if (!p.classList.contains('end')) { g.beginPath(); if (p.classList.contains('fr-ov')) g.ellipse(im.offsetLeft + iw / 2, im.offsetTop + ih / 2, iw / 2, ih / 2, 0, 0, 7); else g.rect(im.offsetLeft, im.offsetTop, iw, ih); g.fill(); }
    } else if (p.classList.contains('framed')) return;
    else g.drawImage(im, im.offsetLeft, im.offsetTop, iw, ih);
    var c = canvas(W, H), q = pen(c);
    q.shadowColor = 'rgba(25,18,10,.32)'; q.shadowBlur = 2 * 4 * R; q.shadowOffsetX = 2 * R + 2 * W; q.shadowOffsetY = 5 * R; q.drawImage(s, -2 * W, 0);
    var url = URL.createObjectURL(await new Promise(function (k) { c.toBlob(k, 'image/png'); })); await load(url);
    var i = document.createElement('i'); i.className = 'bsh'; i.setAttribute('aria-hidden', 'true');
    i.style.cssText = 'left:' + -pad + 'px;top:' + -pad + 'px;width:' + W / R + 'px;height:' + H / R + 'px;background-image:url(' + url + ')';
    p.insertBefore(i, p.firstChild); p.classList.add('bk-hung');
  }
  async function hangAll() {
    while (world.querySelector('.piece.framed:not(.fx)')) await wait(200);   // js/frames.js paints the frames first
    var l = [].slice.call(world.querySelectorAll(':scope>.piece'));
    for (var k = 0; k < l.length; k++) { try { await hang(l[k]); } catch (e) {} if (k % 4 === 3) await wait(0); }
  }

  // ---------- stills: what can move in the room hangs as a picture for as long as it stands still ----------
  // The stag, the bell-pull and the gramophone are canvases. Each says how it stands in canvas.pose (0: moving); its picture is
  // shown only while it stands so, and gives way in the very task that moves it. With them and the labels put away (css/room.css), and
  // behind the curtains the cabinet in front, the room is a few layers for the graphics card to lay at every frame, not eighty.
  var shots = new Map(), taking = false;
  function movers() { return world.querySelectorAll('.piece>canvas:not(.frcv),#rgram canvas,canvas.bellpull'); }
  function poseOf(c) { return 'pose' in c ? c.pose : 'rest'; }   // the gramophone's table says nothing: it never moves
  function hangStill(c) { var s = shots.get(c); c.classList.toggle('stilled', !!(s && s.pose === poseOf(c))); }
  function show() { movers().forEach(hangStill); }
  // from its first picture on, a canvas that says it moves or rests is heard at once
  function listen(c) {
    if (!('pose' in c)) return; var pose = c.pose;
    Object.defineProperty(c, 'pose', { configurable: true, get: function () { return pose; }, set: function (v) { if (v === pose) return; pose = v; hangStill(c); if (v && !c.classList.contains('stilled')) shoot(); } });
  }
  async function take() {
    if (taking) return; taking = true;
    try {
      for (var c of movers()) {
        var s = shots.get(c), pose = poseOf(c); if (!pose || s && s.pose === pose) continue;
        var flat = canvas(c.width, c.height); if (c.redraw) c.redraw();   // a GL picture can be read only in the task that drew it
        flat.getContext('2d').drawImage(c, 0, 0);
        var im = await picture(flat); if (poseOf(c) !== pose) { drop(im); continue; }
        im.decoding = 'sync'; im.className = c.className.replace('stilled', '') + ' still'; im.style.cssText = c.style.cssText; im.setAttribute('aria-hidden', 'true');
        if (s) drop(s.im); else listen(c); c.after(im); shots.set(c, { im: im, pose: pose });
      }
    } catch (e) { if (window.console) console.warn('stills', e); }
    taking = false; show();
    if ([].some.call(movers(), function (c) { return !c.classList.contains('stilled'); })) shoot(1500);   // something is still coming to rest
  }
  // taken when nothing moves: not while the cloth does
  var due = 0;
  function shoot(ms) { clearTimeout(due); due = setTimeout(function () { if (taking || window.__room && __room.curtain.awake) return shoot(); take(); }, ms || 400); }
  shoot();
  // the stag and the gramophone are hung a little after the page has loaded
  new MutationObserver(function (l) { if (l.some(function (m) { return [].some.call(m.addedNodes, function (n) { return n.nodeName === 'CANVAS' || n.querySelector && n.querySelector('canvas'); }); })) shoot(); }).observe(world, { childList: true, subtree: true });

  // ---------- when ----------
  var timer = 0, busy = 0;
  async function update() {
    timer = 0; busy++;
    var glass = body.classList.contains('zoomed');
    try { if (!glass) { await grain('room'); await castShade(); } await grain('glass'); } catch (e) { if (window.console) console.warn('roombake', e); }
    busy--;
  }
  function soon(ms) { clearTimeout(timer); timer = setTimeout(update, ms || 120); }
  // stale pictures step aside at once, and new ones follow when the window has come to rest
  addEventListener('resize', function () {
    if (pics.glass.key !== keyOf(pics.glass)) cab.classList.remove('bk-glass');
    if (!body.classList.contains('zoomed') && pics.room.key !== keyOf(pics.room)) cab.classList.remove('bk-room');
    if (body.classList.contains('zoomed')) cab.classList.remove('bk-room');
    soon(400);   // a hand dragging the window's edge often pauses: painting at every pause would only be thrown away
  });
  var wood = svg.style.filter;
  new MutationObserver(function () { if (svg.style.filter === wood) return; wood = svg.style.filter; cab.classList.remove('bk-room', 'bk-glass'); pics.room.key = pics.glass.key = ''; soon(); }).observe(svg, { attributes: true, attributeFilter: ['style'] });
  new MutationObserver(function () { busy++; requestAnimationFrame(function () { castShade().catch(function () {}).then(function () { busy--; }); }); }).observe(items, { childList: true });
  var was = false;
  new MutationObserver(function () { var on = body.classList.contains('zoomed'); if (on !== was) { was = on; soon(); } }).observe(body, { attributes: true, attributeFilter: ['class'] });
  soon();
  if (document.readyState === 'complete') hangAll(); else addEventListener('load', hangAll);
  window.__bake = { ready: function () { return !timer && !busy; } };
})();
