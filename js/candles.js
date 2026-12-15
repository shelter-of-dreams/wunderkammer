/* Candles for the wall lights that came to us empty. Shared by the room (js/room.js) and the phone wall (js/mwall.js).
   CANDLE_AT gives, per picture, the rim of each socket as a fraction of the picture's width and height: the candle stands on it.
   Tallow and wax candles of the period: about 2.4 cm across and 20 cm tall (k = px per cm on that wall). */
(function () {
  'use strict';
  var AT = {
    'rijks_bk-1980-26-a': [[.112, .236], [.561, .054], [.896, .366]],   // gilt-limewood, three arms
    'rijks_bk-16896-a': [[.088, .315], [.47, .07], [.905, .222]],       // gilt-bronze, three arms: the leaves of the sockets close round the foot
    'rijks_bk-15782-b': [[.497, .868]]                                  // silver sconce, one socket at the foot of the plate, in front of it
  };
  var FRONT = { 'rijks_bk-15782-b': 1 };   // the others stand behind their sockets' rims and leaves
  var n = 0;
  window.CANDLE_AT = AT;
  window.candlesFor = function (id, w, h, k) {
    var s = AT[id]; if (!s) return '';
    var cw = 2.4 * k, ch = 20 * k, g = 'cw' + (++n);
    var out = '<svg class="candles2" aria-hidden="true" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" style="position:absolute;left:0;top:0;overflow:visible;pointer-events:none' + (FRONT[id] ? '' : ';z-index:-1') + '">' +
      '<defs><linearGradient id="' + g + '" x1="0" x2="1"><stop offset="0" stop-color="#cbbd9c"/><stop offset=".35" stop-color="#f3ead6"/><stop offset=".7" stop-color="#e2d6bb"/><stop offset="1" stop-color="#b3a482"/></linearGradient></defs>';
    s.forEach(function (p) {
      var x = p[0] * w, y = p[1] * h, l = x - cw / 2, t = y - ch;
      out += '<path d="M' + l.toFixed(2) + ' ' + (y + cw * .15).toFixed(2) + ' V' + (t + cw * .35).toFixed(2) + ' Q' + x.toFixed(2) + ' ' + (t - cw * .05).toFixed(2) + ' ' + (l + cw).toFixed(2) + ' ' + (t + cw * .35).toFixed(2) + ' V' + (y + cw * .15).toFixed(2) + ' Z" fill="url(#' + g + ')"/>' +
        '<path d="M' + x.toFixed(2) + ' ' + (t + cw * .1).toFixed(2) + ' v' + (-cw * .7).toFixed(2) + '" stroke="#2a2018" stroke-width="' + Math.max(.5, cw * .16).toFixed(2) + '" stroke-linecap="round"/>';
    });
    return out + '</svg>';
  };
  // the flames, 5 cm tall, one on each wick (tips: px from the picture's corner), unlit until .fl has .on (css/room.css). n: a number of its own for each light
  window.flamesFor = function (tips, n, k) {
    var F = 5 * k;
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
  };
})();
