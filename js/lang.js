/* English or Korean. English is the page as written; in Korean the words come from js/ko.js (made from the approved
   manuscript by tools/ko-text.py) and the faces from css/ko.css, and neither is fetched for an English reader.
   T(s) gives a phrase in the chosen language, trDom(root) turns every phrase already standing in the page.
   Choosing the other language starts the page afresh, back where it was and with the curtains already drawn. */
(function () {
  'use strict';
  var KEY = 'curio-lang', TURN = 'curio-lang-turn', lang = 'en';
  try { if (localStorage.getItem(KEY) === 'ko') lang = 'ko'; } catch (e) {}
  window.LANG = lang;
  window.LANG_TURN = null;   // what was open when the language was changed: {y, card, drawer}
  try { window.LANG_TURN = JSON.parse(sessionStorage.getItem(TURN)); sessionStorage.removeItem(TURN); } catch (e) {}
  window.T = function (s) { var u = window.KO && window.KO.ui; return u && Object.prototype.hasOwnProperty.call(u, s) ? u[s] : s; };
  var flat = function (s) { return s.replace(/\s+/g, ' ').trim(); };
  window.trDom = function (root) {
    if (lang !== 'ko' || !root) return;
    (function walk(n) {
      if (n.nodeType === 3) { var s = flat(n.nodeValue), t = s && T(s); if (t && t !== s) n.nodeValue = n.nodeValue.replace(/\S[\s\S]*\S|\S/, function () { return t; }); return; }
      if (n.nodeType !== 1 || n.namespaceURI !== 'http://www.w3.org/1999/xhtml') return;   // words drawn in a picture stay as they are
      ['aria-label', 'title', 'alt'].forEach(function (a) { var v = n.getAttribute(a); if (v && T(v) !== v) n.setAttribute(a, T(v)); });
      var all = flat(n.textContent), ko = all && T(all);
      if (ko && ko !== all && !n.querySelector(':not(i):not(em):not(b)')) { n.textContent = ko; return; }
      [].slice.call(n.childNodes).forEach(walk);
    })(root);
  };
  // the link to the other language, named in that language
  window.langLink = function () {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'langlink'; b.lang = lang === 'ko' ? 'en' : 'ko'; b.textContent = lang === 'ko' ? 'English' : '한국어';
    b.addEventListener('click', function () {
      try {
        var s = window.cabState ? window.cabState() : {}; s.y = window.scrollY;
        localStorage.setItem(KEY, lang === 'ko' ? 'en' : 'ko'); sessionStorage.setItem(TURN, JSON.stringify(s));
      } catch (e) {}
      location.reload();
    });
    return b;
  };
  if (lang === 'ko') {
    document.documentElement.lang = 'ko';
    document.write('<link rel="stylesheet" href="css/ko.css"><script src="js/ko.js"><\/script>');
  }
})();
