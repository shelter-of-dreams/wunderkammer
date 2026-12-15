/* The small sounds of the room: a drawer of wood, the glass doors, the curtains' rings on their rod. They have no switch of their own.
   The gramophone (js/gramophone.js) is the switch: while its needle is down the room is heard, and when it is lifted all is quiet again.
   Drawers and doors are made here from noise and a few struck notes; the curtain is a recording, "Open Close Curtain" by shelbyshark
   (freesound.org/s/521218, CC0). This file only watches the page
   (the gramophone's button, the tray's and the cabinet's classes, the curtain's speed) and changes nothing in it. */
(function () {
  'use strict';
  var LEVEL = 0.8;                       // all of it together, against the gramophone
  var A = null, out = null, heard = false, cloth = null;
  var NOISE = new WeakMap();

  // ---------- what the sounds are made of ----------
  function noise(A) {
    var b = NOISE.get(A); if (b) return b;
    b = A.createBuffer(1, A.sampleRate * 2, A.sampleRate);
    var d = b.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    NOISE.set(A, b); return b;
  }
  // something rubbing: noise in one band from t for len seconds, swelling to amp at the share `top` of the way; f0 to f1 is the band's middle
  function rub(A, to, t, len, f0, f1, q, amp, top) {
    var s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain();
    s.buffer = noise(A); s.loop = true;
    f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.linearRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + len * top); g.gain.linearRampToValueAtTime(0, t + len);
    s.connect(f); f.connect(g); g.connect(to); s.start(t, Math.random() * 1.5); s.stop(t + len + 0.02);
  }
  // something struck: its notes [Hz, level, seconds to die away], never twice quite the same
  function strike(A, to, t, notes, amp) {
    var k = 0.97 + Math.random() * 0.06;
    notes.forEach(function (n) {
      var o = A.createOscillator(), g = A.createGain();
      o.frequency.value = n[0] * k;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp * n[1], t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + n[2]);
      o.connect(g); g.connect(to); o.start(t); o.stop(t + n[2] + 0.02);
    });
  }
  // wood dragged over wood: it catches and lets go, a run of small dull grains over a low rumble
  function drag(A, to, t, len, amp) {
    rub(A, to, t, len, 120, 170, 0.8, amp * 1.6, 0.3);
    for (var at = 0; at < len - 0.03; at += 0.016 + Math.random() * 0.02) {
      var k = Math.sin(Math.PI * (0.12 + 0.8 * at / len)) * (0.4 + 0.6 * Math.random());
      rub(A, to, t + at, 0.028, 260 + Math.random() * 160, 220, 2.2, amp * 2.2 * k, 0.15);
    }
  }
  var WOOD = [[148, 1, 0.13], [236, 0.6, 0.09], [415, 0.35, 0.05], [730, 0.16, 0.03]];
  var PANE = [[1870, 0.5, 0.1], [2930, 0.4, 0.08], [4310, 0.25, 0.05], [5980, 0.12, 0.035]];
  var LATCH = [[1240, 0.5, 0.025], [2260, 0.4, 0.018]];

  // ---------- the sounds ----------
  var S = {
    drawerOpen: function (A, to, t) {
      drag(A, to, t, 0.42, 0.3);
      strike(A, to, t + 0.4, WOOD, 0.13);
    },
    drawerShut: function (A, to, t) {
      drag(A, to, t, 0.24, 0.26);
      strike(A, to, t + 0.22, WOOD, 0.26); rub(A, to, t + 0.22, 0.05, 300, 200, 0.7, 0.3, 0.1);
    },
    // len: how long the doors take to swing
    doorsOpen: function (A, to, t, len) {
      strike(A, to, t, LATCH, 0.2); strike(A, to, t + 0.03, PANE, 0.1);
      if (len) { strike(A, to, t + len * 0.9, PANE, 0.08); strike(A, to, t + len * 0.9 + 0.07, PANE, 0.04); }
    },
    doorsShut: function (A, to, t, len) {
      t += len * 0.86;                                        // the two leaves meet, one just after the other
      strike(A, to, t, WOOD, 0.14); strike(A, to, t, PANE, 0.06);
      strike(A, to, t + 0.05, WOOD, 0.09); strike(A, to, t + 0.055, PANE, 0.045); strike(A, to, t + 0.11, LATCH, 0.07);
    }
  };
  // The curtains: rings on a metal pole, recorded. Each curtain has the same sound to itself, opening and closing alike: it begins
  // when that curtain's rings begin to move and is only as loud as they are quick, so it stops with them.
  var TAKE = 0.75;                       // its length in the file, s
  var PITCH = 0.8;                       // the recording played a little slower, and so lower (1: as recorded)
  var CURTAIN = 0.36;                    // the loudness of one curtain
  function Cloth(A, to, buf) {
    var level = A.createGain(), dull = A.createBiquadFilter(), cur = null, last = -9;
    level.gain.value = 0; dull.type = 'highshelf'; dull.frequency.value = 3500; dull.gain.value = -4;
    dull.connect(level); level.connect(to);
    function take(now) {
      if (cur) { cur.g.gain.setTargetAtTime(0, now, 0.04); cur.s.stop(now + 0.25); }
      var s = A.createBufferSource(), g = A.createGain();
      s.buffer = buf; s.playbackRate.value = PITCH; s.connect(g); g.connect(dull); s.start(now, 0, TAKE);
      cur = { s: s, g: g, end: now + TAKE / PITCH };
    }
    // q: speed of this curtain's rings, openings a second (about 2 at the quickest); held: drawn by hand
    return function (q, held, now) {
      if (q < 0.05) return;
      // only a hand can draw a curtain for longer than the recording lasts: let go, the cloth is all but home by its end
      if (now - last > 0.25 || (now > cur.end - 0.1 && (held || q > 0.8))) take(now);
      last = now;
      level.gain.cancelScheduledValues(now);
      level.gain.setTargetAtTime(CURTAIN * Math.min(1, Math.pow(q / 1.3, 0.6)), now, 0.03);
      level.gain.setTargetAtTime(0, now + 0.12, 0.07);         // no word of it any more: it has come to rest
    };
  }
  window.RoomSounds = { sounds: S, Cloth: Cloth, LEVEL: LEVEL, get heard() { return heard; } };

  function play(name, len) { if (heard && A) S[name](A, out, A.currentTime + 0.01, len); }

  // ---------- the gramophone is the switch ----------
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.gplay'); if (!b) return;
    heard = b.getAttribute('aria-pressed') === 'true';
    if (heard && !A) {
      A = new (window.AudioContext || window.webkitAudioContext)();
      out = A.createGain(); out.gain.value = 0; out.connect(A.destination);
      fetch('audio/curtain_shelbyshark.wav').then(function (r) { return r.arrayBuffer(); }).then(function (b) { return A.decodeAudioData(b); })
        .then(function (b) { cloth = [Cloth(A, out, b), Cloth(A, out, b)]; }).catch(function () {});   // without it the curtain is silent, nothing else
    }
    if (!A) return;
    if (A.state === 'suspended') A.resume();
    out.gain.setTargetAtTime(heard ? LEVEL : 0, A.currentTime, 0.05);
  });

  // ---------- what is listened for ----------
  var tray = document.getElementById('tray'), cab = document.getElementById('cab');
  function drawer() { if (!tray.classList.contains('show')) return -1; var d = document.querySelector('.dr.on'); return d ? +d.dataset.d : -1; }
  if (tray) {
    var was = drawer();
    new MutationObserver(function () { var d = drawer(); if (d === was) return; was = d; play(d < 0 ? 'drawerShut' : 'drawerOpen'); })
      .observe(tray, { attributes: true, attributeFilter: ['class'] });
  }
  if (cab) {
    var open = cab.classList.contains('open');
    new MutationObserver(function () {
      var o = cab.classList.contains('open'); if (o === open) return; open = o;
      play(o ? 'doorsOpen' : 'doorsShut', matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1.1);
    }).observe(cab, { attributes: true, attributeFilter: ['class'] });
  }
  if (window.Curtain) {
    var draw = window.Curtain.prototype.draw;
    window.Curtain.prototype.draw = function () {
      if (heard && cloth) {
        var held = !!this.dragging;                            // ov[0]: the top of the cloth, where the rings are
        this.sides.forEach(function (s, i) { cloth[i](Math.abs(s.ov[0]), held, A.currentTime); });
      }
      return draw.apply(this, arguments);
    };
  }
})();
