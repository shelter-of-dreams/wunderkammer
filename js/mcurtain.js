/* The curtains for phones and touch screens (where the room of js/room.js does not run).
   The same cloth as the room (js/curtain.js) hangs over the plain page with the title on it. A tap, or a pull on either
   cloth, draws it; once both are gathered at the sides the two bundles slide off the screen and the page is left bare.
   Shown each time the page is entered (also when it is come back to from the history); ?flat and reduced motion skip it.
   Until it is hung, the head of index.html keeps the page hidden (html.mcur-pre), so the page never shows first. */
(function () {
  'use strict';
  var html = document.documentElement;
  function shown() { html.classList.remove('mcur-pre'); }
  if (html.classList.contains('roommode') || !window.Curtain) return shown();
  var qs = new URLSearchParams(location.search);
  if (qs.has('flat') || window.LANG_TURN) return shown();   // also not hung again by a change of language
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return shown();
  // come back to from the history (the page kept as it was left, curtains gone): hang them again
  addEventListener('pageshow', function (e) { if (e.persisted && done) location.reload(); });
  var title = document.querySelector('h1.title svg');

  var css = document.createElement('style');
  css.textContent =
    '#mcur{position:fixed;inset:0;z-index:200;touch-action:none;-webkit-user-select:none;user-select:none;overflow:hidden}' +
    '#mcur canvas{position:absolute;pointer-events:none}' +
    '#mcloth{z-index:1}#mrod{z-index:3;transition:transform .7s cubic-bezier(.55,0,.75,.35) .08s}' +
    '#mcur.gone #mrod{transform:translateY(-100%)}' +
    '#mcur .half{position:absolute;top:0;height:100%;z-index:2;transition:transform .85s cubic-bezier(.55,0,.75,.35);will-change:transform}' +
    '#mcur.gone .half.l{transform:translateX(-102%)}#mcur.gone .half.r{transform:translateX(102%)}' +
    '#mcur .mt{position:absolute;left:50%;width:min(86vw,420px);transform:translateX(-50%);z-index:2;transition:opacity .3s;pointer-events:none}' +
    '#mcur .mt svg{width:100%;height:auto;display:block;overflow:visible}' +
    '#mcur .mt .cord{top:auto;bottom:calc(100% - 14px);z-index:-1}#mcur .mt .cord.roped{width:3.8px;margin-left:-1.15px;background-size:3.8px auto}#mcur .mt .cord.r.roped{margin-left:0;margin-right:-1.15px}' +
    '#mcur .mi{position:absolute;left:0;right:0;z-index:2;text-align:center;color:#efe5cc;transition:opacity .3s;pointer-events:none}' +
    '#mcur .mi p{margin:0 auto;max-width:17em;font:italic 20px/1.35 "Fell",Georgia,serif;text-shadow:0 1px 2px rgba(0,0,0,.65),0 0 18px rgba(0,0,0,.35)}' +
    '#mcur .mi button{all:unset;pointer-events:auto;margin-top:14px;display:inline-block;padding:6px 4px;font:italic 16px/1.2 "Fell",Georgia,serif;color:#efe5cc;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px;text-decoration-color:rgba(239,229,204,.55);text-shadow:0 1px 2px rgba(0,0,0,.7)}' +
    '#mcur .mi button:focus-visible{outline:1.5px dashed #efe5cc;outline-offset:4px}' +
    '#mcur.moving .mt,#mcur.moving .mi{opacity:0}' +
    'html.mcur-on,html.mcur-on body{overflow:hidden}';
  document.head.appendChild(css);

  // the title's ids renamed so this copy keeps its own filters
  var t2 = title ? title.outerHTML.replace(/id="([^"]+)"/g, 'id="$1-m"').replace(/url\(#([^)]+)\)/g, 'url(#$1-m)').replace(/href="#([^"]+)"/g, 'href="#$1-m"') : '';
  var box = document.createElement('div');
  box.id = 'mcur';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'Curtains');
  box.innerHTML = '<canvas id="mcloth"></canvas><canvas id="mrod"></canvas>' +
    '<div class="mt" aria-hidden="true"><i class="cord l"></i><i class="cord r"></i>' + t2 + '</div>' +
    '<div class="mi"><p>Draw the curtains. Discover your curiosities.</p><button type="button">Enter the cabinet</button></div>';
  window.trDom(box);
  document.body.appendChild(box);
  html.classList.add('mcur-on');
  box.style.background = '#0e2017';   // the curtain's colour until the cloth is drawn
  var cloth = box.querySelector('#mcloth'), rod = box.querySelector('#mrod'), mt = box.querySelector('.mt'), mi = box.querySelector('.mi');

  window.DAMASK = window.DAMASK || 'img/wall/bdamask.webp';
  var done = false, leaving = false;
  var cur = new window.Curtain(cloth, rod, {
    tieback: false,
    frame: function () { return { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight + 30, s: 1 }; },   // the fringe hangs just below the screen: the page must not show through it
    onProgress: function (o) { box.classList.toggle('moving', o > 0.015); },
    onState: function (st) {
      if (st === 'dragging' || st === 'closed' || st === 'closing') { watching = leaving = false; watchToken++; }
      else if (st === 'opening' || st === 'open') watch();
    }
  });

  // title hangs from the rod on two cords, the invitation under it
  var DIP = 14;   // how far the cords run down behind the scroll's top edge
  function lay() {
    var H = window.innerHeight, top = Math.round(H * 0.22);
    mt.style.top = top + 'px';
    var hang = top - (cur.rodY || 19) - 2;
    mt.querySelectorAll('.cord').forEach(function (c) { c.style.height = (hang + DIP) + 'px'; });
    mi.style.top = Math.round(top + mt.offsetHeight + 34) + 'px';
  }
  lay();
  requestAnimationFrame(function () { requestAnimationFrame(function () { box.style.background = ''; shown(); }); });
  // the title's cords: the same twisted gilt rope as the room's, running down into the scroll's rolled ends
  if (window.Passementerie) { var rope = 'url(' + window.Passementerie.ropeVertical() + ')'; mt.querySelectorAll('.cord').forEach(function (c) { c.style.backgroundImage = rope; c.classList.add('roped'); }); }
  var rz = 0;
  addEventListener('resize', function () { if (done) return; cancelAnimationFrame(rz); rz = requestAnimationFrame(function () { cur.resize(); lay(); }); });

  // Once gathered, the page is let go at once and scrolling it clears the curtains: over the first SCROLL of a screen height the
  // cloth splits and slides off sideways and the uncut rod canvas rises, step for step with the page (scrolling back brings them
  // back). A page too short to scroll that far has them leave by themselves, as before.
  var SCROLL = 0.25;
  var watching = false, t0 = 0, watchToken = 0;
  function watch() {
    if (watching) return; watching = true; leaving = true; t0 = performance.now();
    var token = ++watchToken;
    (function tick() {
      if (done || token !== watchToken) return;
      var gathered = cur.openness() > 0.9, late = performance.now() - t0 > 3200;
      if (gathered || late) { release(); return; }
      requestAnimationFrame(tick);
    })();
  }
  var L = null, R = null, raf = 0;
  function release() {
    if (done) return; done = true;
    html.classList.remove('mcur-on');
    box.style.pointerEvents = 'none';   // touches now scroll the page beneath
    var D = innerHeight * SCROLL;
    if (document.documentElement.scrollHeight - innerHeight < D) { part(); return; }
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
  function onScroll() { if (!raf) raf = requestAnimationFrame(follow); }
  function follow() {
    raf = 0;
    var p = Math.max(0, Math.min(1, scrollY / (innerHeight * SCROLL)));
    if (p > 0 && !L) split();
    if (!L) return;
    L.style.transform = 'translateX(' + (-102 * p) + '%)'; R.style.transform = 'translateX(' + (102 * p) + '%)';
    rod.style.transform = 'translateY(' + (-100 * p) + '%)';
    if (p >= 1) { removeEventListener('scroll', onScroll); finish(); }
  }
  // the cloth goes on moving until the page is first scrolled; then it is taken as it stands and cut in two
  function split() {
    cur.draw();   // the GL picture is only readable in the same task it was drawn in
    L = half('l'); R = half('r');
    L.style.transition = R.style.transition = rod.style.transition = 'none';
    box.appendChild(L); box.appendChild(R);
    cloth.style.display = 'none';
  }
  function finish() {
    var gl = cur.gl, lose = gl && gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
    box.remove(); css.remove();
  }
  function half(side) {
    var W = cloth.width, H = cloth.height, w = Math.ceil(W / 2);
    var c = document.createElement('canvas'); c.width = w; c.height = H; c.className = 'half ' + side;
    c.style.width = cloth.style.width ? (parseFloat(cloth.style.width) / 2) + 'px' : '50%';
    c.style.left = side === 'l' ? '0' : '50%';
    var g = c.getContext('2d'), sx = side === 'l' ? 0 : W - w;
    g.drawImage(cloth, sx, 0, w, H, 0, 0, w, H);
    return c;
  }
  function part() {   // leaving by themselves (a page too short to scroll)
    cur.draw();
    var l = half('l'), r = half('r');
    box.appendChild(l); box.appendChild(r);
    cloth.style.display = 'none';   // the rod, rings and brackets stay in one independent canvas
    requestAnimationFrame(function () { requestAnimationFrame(function () { box.classList.add('gone'); }); });
    setTimeout(finish, 1000);
  }

  // touch: pull a cloth sideways, or tap to draw both
  var pid = null, sx = 0, sy = 0, pulled = false;
  box.addEventListener('pointerdown', function (e) {
    if (done || pid !== null || e.target.closest('button')) return;
    pid = e.pointerId; sx = e.clientX; sy = e.clientY; pulled = false;
    try { box.setPointerCapture(pid); } catch (err) {}
    pulled = !!cur.down(e.clientX, e.clientY);   // a moving cloth can be caught again before the exit begins
  });
  box.addEventListener('pointermove', function (e) {
    if (e.pointerId !== pid) return;
    if (pulled) cur.move(e.clientX, e.clientY, e.movementX, e.movementY);
  });
  function end(e, cancelled) {
    if (e.pointerId !== pid) return; pid = null;
    var tap = Math.hypot(e.clientX - sx, e.clientY - sy) < 10;
    if (pulled) { pulled = false; if (tap && !cancelled) { cur.up(true); cur.open(e.clientX < innerWidth / 2 ? 'L' : 'R'); } else cur.up(!!cancelled); }
    else if (tap && !cancelled && cur.state !== 'opening' && cur.state !== 'open') cur.open('L');
  }
  box.addEventListener('pointerup', function (e) { end(e, false); });
  box.addEventListener('pointercancel', function (e) { end(e, true); });
  addEventListener('blur', function () { if (pid !== null) { pid = null; if (pulled) { pulled = false; cur.up(true); } } });
  mi.querySelector('button').addEventListener('click', function () { if (!done) cur.open('L'); });
  addEventListener('keydown', function (e) { if (!done && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) { e.preventDefault(); cur.open('L'); } });
})();
