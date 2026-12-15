/* Mobile guide: the existing introduction, directions and credits on one catalogue leaf.
   Desktop is deliberately untouched. Native modal focus/inert handling prevents overlapping panels. */
(function () {
  'use strict';
  if (document.documentElement.classList.contains('roommode') || !matchMedia('(max-width:900px)').matches) return;
  var settings = document.querySelector('.room'), intro = document.getElementById('cBody');
  if (!settings || !intro) return;
  var dialog = document.createElement('dialog'); dialog.id = 'mobileInfo';
  dialog.setAttribute('aria-labelledby', 'mobileInfoTitle');
  dialog.innerHTML = '<div class="info-paper"><div class="no"><span id="mobileInfoTitle">A Guide</span><button class="x" type="button" aria-label="Close the guide">×</button></div><div class="info-reading" tabindex="0"></div></div>';
  var reading = dialog.querySelector('.info-reading');
  document.querySelectorAll('.sidehead .lede').forEach(function (p) { reading.appendChild(p); });
  var directions = document.createElement('section'); directions.innerHTML = intro.innerHTML; reading.appendChild(directions);
  var credits = document.getElementById('foot'); if (credits) reading.appendChild(credits);
  window.trDom(dialog);
  document.body.appendChild(dialog);
  var plate = document.createElement('button'); plate.type = 'button'; plate.className = 'guide-plate';
  plate.textContent = 'A Guide · Credits'; plate.setAttribute('aria-haspopup', 'dialog'); plate.setAttribute('aria-controls', dialog.id);
  var palette = settings.querySelector('.settings-palette');
  if (palette) {
    plate.innerHTML = '<span class="guide-title">A Guide</span><span class="guide-credit">Credits</span>';
    plate.setAttribute('aria-label', 'A Guide · Credits');
    plate.style.backgroundImage = getComputedStyle(document.getElementById('card')).backgroundImage;
    palette.appendChild(plate);
  } else settings.appendChild(plate);
  window.trDom(plate);
  var scroll = 0, focus = null;
  function close() { dialog.close(); }
  plate.addEventListener('click', function () {
    if (!document.getElementById('wpm').hidden || document.getElementById('mcur')) return;
    scroll = window.scrollY; focus = document.activeElement;
    document.documentElement.classList.add('info-open'); dialog.showModal();
    dialog.querySelector('.x').focus({preventScroll:true});
  });
  dialog.querySelector('.x').addEventListener('click', close);
  dialog.addEventListener('click', function (e) { if (e.target === dialog) close(); });
  dialog.addEventListener('close', function () {
    document.documentElement.classList.remove('info-open'); window.scrollTo(0, scroll);
    if (focus && focus.isConnected) focus.focus({preventScroll:true});
  });
  // Stop the existing Escape handlers from closing a drawer or a specimen behind this leaf.
  addEventListener('keydown', function (e) {
    if (dialog.open && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); }
  }, true);
  var style = document.createElement('style');
  style.textContent = `
    @media(max-width:900px){
      html:not(.roommode) .sidehead .lede{display:none}
      .guide-plate{grid-column:1/-1;justify-self:center;cursor:pointer;font:15px/1.3 "Fell",Georgia,serif;color:#302313;min-height:44px;padding:7px 15px;border:1px solid #75603c;border-radius:2px;background:linear-gradient(110deg,#8b7248,#c4ac76 36%,#ae925c 65%,#8f7447);box-shadow:inset 0 0 0 2px #bca16d,inset 0 0 0 3px #80663f;text-shadow:0 1px #d8c18b}
      .guide-plate:focus-visible{outline:2px dashed var(--ink);outline-offset:4px}
      #mobileInfo{position:fixed;inset:auto 10px max(10px,env(safe-area-inset-bottom,0px));margin:0 auto;padding:0;border:0;width:calc(100% - 20px);max-width:560px;max-height:calc(100svh - 36px);overflow:visible;background:transparent;color:#1d1a16}
      #mobileInfo::backdrop{background:rgba(20,18,14,.72)}
      #mobileInfo .info-paper{background:var(--paper);box-shadow:0 0 0 1px #7c7468,0 0 0 5px var(--paper),0 0 0 6px #7c7468;padding:18px;max-height:calc(100svh - 36px);display:flex;flex-direction:column}
      #mobileInfo .no{display:flex;align-items:center;justify-content:space-between;border-bottom:3px double #7c7468;font-variant:small-caps;flex:none}
      #mobileInfo .x{all:unset;cursor:pointer;font:26px Georgia;text-align:center;min-width:44px;min-height:44px}
      #mobileInfo .x:focus-visible{outline:2px solid currentColor}
      #mobileInfo .info-reading{min-height:0;overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;font:16px/1.55 "Fell",Georgia,serif;padding-top:10px}
      #mobileInfo p{margin:0 0 14px;text-align:left}#mobileInfo h2{font:20px "FellSC",Georgia,serif;text-align:center}
      #mobileInfo #foot{padding:14px 0 0;margin:16px 0 0;font-size:13px;color:inherit;border-top:1px solid #7c7468}#mobileInfo #foot a{color:inherit}
      html.info-open,html.info-open body{overflow:hidden}html.info-open #card{visibility:hidden}
    }
    @media(prefers-reduced-motion:no-preference){#mobileInfo[open]{animation:guide-in .25s ease-out}@keyframes guide-in{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}}
  `;
  document.head.appendChild(style);
})();
