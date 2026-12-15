/* The collector's room, for wide screens with a mouse.
   The page's own cabinet, card, drawers and settings are moved into a room you enter by drawing a pair of curtains;
   everything they do is still done by the page's own code. Phones and touch screens never run this (html.roommode is not set). */
(function () {
  'use strict';
  var html = document.documentElement;
  if (!html.classList.contains('roommode')) return;
  var $ = function (id) { return document.getElementById(id); };
  var qs = new URLSearchParams(location.search);
  var reduced = (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || qs.has('reduced');
  var KEY = 'curio-room-entered';
  var DW = 1440, DH = 900, ZMAX = 4;
  var ARCH = { x0: 360, xt: 66, xb: 96, cord: 120 };   // tied-back curtain edge in room units: under the rod, at the cord, at the floor
  if (qs.has('fresh')) { try { localStorage.removeItem(KEY); } catch (e) {} }
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function el(tag, attrs, inner) { var e = document.createElement(tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (inner != null) e.innerHTML = inner; return e; }
  var body = document.body;

  // ---------- build the room around the page's own pieces ----------
  var RIP = '<pattern id="rrip" width="5" height="3.2" patternUnits="userSpaceOnUse"><path d="M0 1.6 Q1.25 0 2.5 1.6 T5 1.6" fill="none" stroke="rgba(230,205,160,.18)" stroke-width=".7"/></pattern>' +
    '<pattern id="rhatch" width="2.2" height="2.2" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0V2.2" stroke="rgba(60,44,26,.18)" stroke-width=".6"/></pattern>' +
    '<filter id="rengr" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".33 .5 .17 0 0  .3 .46 .15 0 0  .25 .38 .12 0 0  0 0 0 1 0"/><feComponentTransfer><feFuncR type="gamma" exponent="1.25" amplitude="1.15"/><feFuncG type="gamma" exponent="1.25" amplitude="1.12"/><feFuncB type="gamma" exponent="1.25" amplitude="1.05"/></feComponentTransfer></filter>';
  var OBJS =
    '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' + RIP + '</defs></svg>' +
    // I. the printed title page: about the cabinet
    '<button class="obj" id="oAbout" data-act="about" aria-haspopup="dialog"><span class="art"><svg width="156" height="204" viewBox="0 0 156 204" aria-hidden="true">' +
      '<rect width="156" height="204" fill="#17100b"/><rect width="156" height="204" fill="url(#rrip)"/>' +
      '<rect x="6" y="6" width="144" height="192" fill="none" stroke="#3a2a1d" stroke-width="1.4"/><rect x="11" y="11" width="134" height="182" fill="url(#rrip)" stroke="#0b0705" stroke-width="1"/>' +
      '<rect x="15" y="15" width="126" height="174" fill="#e8dfc7"/><rect x="15" y="15" width="126" height="174" fill="url(#rhatch)" opacity=".25"/>' +
      '<rect x="21" y="21" width="114" height="162" fill="none" stroke="#3b2f22" stroke-width=".9"/><rect x="23.5" y="23.5" width="109" height="157" fill="none" stroke="#3b2f22" stroke-width=".4"/>' +
      '<text x="78" y="37" text-anchor="middle" font-family="Fell SC" font-size="8.4" letter-spacing="1.6" fill="#2b2118">MVSÆVM</text>' +
      '<text x="78" y="52" text-anchor="middle" font-family="Fraktur" font-size="11.5" fill="#1c1611">Cabinet of</text><text x="78" y="65" text-anchor="middle" font-family="Fraktur" font-size="11.5" fill="#1c1611">Curiosities</text>' +
      '<path d="M50 71 H106" stroke="#3b2f22" stroke-width=".5"/><ellipse cx="78" cy="116" rx="33" ry="40" fill="none" stroke="#3b2f22" stroke-width=".6"/>' +
      '<image href="img/met_193582.webp" x="58" y="82" width="40" height="67" filter="url(#rengr)" preserveAspectRatio="xMidYMid meet"/>' +
      '<text x="78" y="166" text-anchor="middle" font-family="Fell" font-style="italic" font-size="5.6" fill="#2b2118">Naturalia · Artificialia · Scientifica</text>' +
      '<text x="78" y="176" text-anchor="middle" font-family="Fell SC" font-size="5.4" letter-spacing="1" fill="#2b2118">ANNO MMXXVI</text>' +
    '</svg></span><span class="tag">About the cabinet</span></button>' +
    // II. a printed sheet of directions, pinned to the wall
    '<button class="obj" id="oHow" data-act="how" aria-haspopup="dialog"><span class="art"><svg width="104" height="132" viewBox="0 0 104 132" aria-hidden="true">' +
      '<path d="M3 4 L101 2 L100 128 L4 130 Z" fill="#e6dcc3"/><path d="M3 4 L101 2 L100 128 L4 130 Z" fill="url(#rhatch)" opacity=".22"/>' +
      '<path d="M101 2 L100 128 L96 127 L97 3 Z" fill="rgba(80,62,38,.10)"/>' +
      '<text x="52" y="26" text-anchor="middle" font-family="Fell SC" font-size="10.5" letter-spacing="1.2" fill="#2b2118">Directions</text>' +
      '<path d="M30 32 H74" stroke="#3b2f22" stroke-width=".5"/>' +
      '<g font-family="Fell" font-style="italic" font-size="6.6" fill="#3b3024"><text x="14" y="48">i.  touch an object</text><text x="14" y="61">ii.  open a drawer</text><text x="14" y="74">iii. place it on a shelf</text><text x="14" y="87">iv. turn the wheel</text><text x="14" y="100">v.  take the glass</text></g>' +
      '<path d="M18 112 C40 108 64 116 86 110" stroke="#3b2f22" stroke-width=".4" fill="none"/>' +
      '<circle cx="52" cy="8" r="3.4" fill="#5b4a33"/><circle cx="51" cy="7" r="1.2" fill="#b39a6a"/>' +
    '</svg></span><span class="tag">How to look</span></button>' +
    // III. the reading glass on a ribbon: take it to look closer
    '<button class="obj" id="oLoupe" data-act="loupe" aria-pressed="false"><span class="art" style="width:96px;height:98px"><i class="nail" style="left:45px;top:-30px"></i>' +
    '<svg class="hang" style="left:14px;top:-27px" width="80" height="60"><path d="M34.5 1 C31.5 14 31.5 30 33.5 43 M34.5 1 C37.5 14 37.5 30 35.5 43" stroke="#24382b" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>' +
    '<img src="img/ui/loupe.png" alt="" draggable="false"></span><span class="tag">Look closer</span></button>' +
    // IV. the pattern board: dress the room
    '<button class="obj" id="oRoom" data-act="room" aria-haspopup="dialog"><span class="art"><svg width="186" height="152" viewBox="0 0 186 152" aria-hidden="true">' +
      '<rect width="186" height="152" fill="#17100b"/><rect width="186" height="152" fill="url(#rrip)"/>' +
      '<rect x="6" y="6" width="174" height="140" fill="none" stroke="#3a2a1d" stroke-width="1.4"/><rect x="11" y="11" width="164" height="130" fill="#d9ceb4" stroke="#0b0705"/><rect x="11" y="11" width="164" height="130" fill="url(#rhatch)" opacity=".2"/>' +
      '<svg x="20" y="20" width="34" height="62"><rect width="34" height="62" fill="#93a89a"/><image href="img/wall/stars.webp" x="-10" y="-6" width="90" height="90"/></svg>' +
      '<svg x="58" y="20" width="34" height="62"><rect width="34" height="62" fill="#d7c0b5"/><image href="img/wall/bdamask.webp" x="-14" y="0" width="62" height="37"/><image href="img/wall/bdamask.webp" x="-14" y="37" width="62" height="37"/></svg>' +
      '<svg x="96" y="20" width="34" height="62"><rect width="34" height="62" fill="#dfddd5"/><image href="img/wall/scroll.webp" x="0" y="0" width="23" height="62"/><image href="img/wall/scroll.webp" x="23" y="0" width="23" height="62"/></svg>' +
      '<svg x="134" y="20" width="32" height="62"><rect width="32" height="62" fill="#bccdc6"/><image href="img/wall/ch_1953-134-3.webp" x="0" y="0" width="33.4" height="62"/></svg>' +
      '<g stroke="#2a2119" stroke-width=".5" fill="none"><rect x="20" y="20" width="34" height="62"/><rect x="58" y="20" width="34" height="62"/><rect x="96" y="20" width="34" height="62"/><rect x="134" y="20" width="32" height="62"/></g>' +
      '<g stroke="rgba(40,34,24,.6)" stroke-width=".6"><circle cx="36" cy="100" r="7" fill="#ced2b4"/><circle cx="59" cy="100" r="7" fill="#cddbd5"/><circle cx="82" cy="100" r="7" fill="#e4d0c7"/><circle cx="105" cy="100" r="7" fill="#ecebe5"/><circle cx="128" cy="100" r="7" fill="#a3b6a9"/><circle cx="151" cy="100" r="7" fill="#3b2a1f"/></g>' +
      '<rect x="46" y="116" width="94" height="17" fill="#ece4cf" stroke="#3b2f22" stroke-width=".6"/><text x="93" y="128" text-anchor="middle" font-family="Fell SC" font-size="8.6" letter-spacing=".8" fill="#2b2118">Papers &amp; Colours</text>' +
    '</svg></span><span class="tag">Dress the room</span></button>' +
    // V. the key on a brass hook: put everything back
    '<div class="obj rtool" id="oKey" data-act="restore" role="button" tabindex="0" aria-label="Restore the cabinet" aria-expanded="false" aria-controls="keyTag"><span class="art" style="width:46px;height:102px"><svg class="hang" style="left:14px;top:-8px" width="20" height="30"><path d="M4 2 h12 v4 h-12z" fill="#5e4a2a"/><path d="M10 6 v10 c0 6 -6 6 -6 1" stroke="#7a6436" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>' +
    '<img src="img/ui/ui_rijks_bk-kog-2264.webp" alt="" draggable="false"></span><span class="tag" id="keyTag"><a class="act" href="#" tabindex="-1">Restore</a><em>Put everything back as it was</em></span></div>' +
    // VI. the brush on a cord: sweep the shelves into the drawers
    '<div class="obj rtool" id="oBrush" data-act="empty" role="button" tabindex="0" aria-label="Empty the shelves" aria-expanded="false" aria-controls="brushTag"><span class="art" style="width:84px;height:140px"><i class="nail" style="left:39px;top:-4px"></i>' +
    '<svg class="hang" style="left:30px;top:-1px" width="30" height="30"><path d="M12.5 1 C9 6 9 12 12 16 M12.5 1 C16 6 16 12 13 16" stroke="#5a4a2e" stroke-width="1.2" fill="none"/></svg>' +
    '<img src="img/ui/ui_rijks_bk-14913-ix-b.webp" alt="" draggable="false"></span><span class="tag" id="brushTag"><a class="act" href="#" tabindex="-1">Empty</a><em>Sweep every shelf back into the drawers</em></span></div>' +
    // VII. the empty mirror frame, as on the phone: it frames your cabinet as a picture (hung at the wall's own 2.4 px/cm)
    '<div class="obj rtool" id="oMirror" data-act="share" role="button" tabindex="0" aria-label="Share your cabinet" aria-expanded="false" aria-controls="mirrorTag"><span class="art" style="width:96.5px;height:130.8px">' +
    '<img src="img/hang/met_461607.webp" alt="" draggable="false" style="width:96.5px;height:130.8px"></span><span class="tag" id="mirrorTag"><a class="act" href="#" tabindex="-1">Share</a><em>Save your cabinet as a picture</em><small>Mirror frame · c. 1480, The Met</small></span></div>' +
    // VIII. the bell-pull beside the curtain: draw them again
    '<button class="obj" id="oBell" data-act="replay" aria-label="Draw the curtains again"><span class="art"><i class="bellrope"></i><canvas class="bellpull" width="400" height="2270" aria-hidden="true"></canvas>' +
    '</span><span class="tag">Draw the curtains again</span></button>';

  // ---------- the collection hung on the walls around the cabinet ----------
  // [image, frame width in cm (0 = hung bare), frame kind, cm (longest side), width/height, left, top, label, holding institution or documented location, extra, image extension]
  // One true scale for the whole wall, 2.4 px to the cm (the cabinet, 590 px, stands about 2.4 m wide), so a shield is
  // always larger than the reading glass. Prints without a recorded size are given the usual size of their plates.
  // Frames follow the gallery pictures of Frans Francken and Willem van Haecht: rippled ebony with a gilt sight edge for
  // paintings, the odd gilt frame, plain pearwood for prints. The wall is hung edge to edge, behind the curtains too;
  // the things you use (title page, directions, glass, pattern board, key, brush) stay where the tied curtains leave the wall bare.
  var PXCM = 2.4;
  var CANDLES = '<svg class="candles" width="70" height="62" viewBox="0 0 70 62" aria-hidden="true"><defs><linearGradient id="rwax" x1="0" x2="1">' +
    '<stop offset="0" stop-color="#cbbd9c"/><stop offset=".35" stop-color="#f3ead6"/><stop offset=".7" stop-color="#e2d6bb"/><stop offset="1" stop-color="#b3a482"/></linearGradient></defs>' +
    '<g fill="url(#rwax)"><path d="M4.6 62 V8.5 Q7.8 6.6 11 8.5 V62 Z"/><path d="M58.8 62 V10 Q62 8.1 65.2 10 V62 Z"/></g>' +
    '<path d="M10.6 9 q.6 5 -.2 9" stroke="#e9dfc9" stroke-width="1.4" fill="none"/>' +
    '<g stroke="#2a2018" stroke-width="1" stroke-linecap="round"><path d="M7.8 7.6 v-4.4"/><path d="M62 9.1 v-3.6"/></g></svg>';
  var HANG = [
    // Puzzle hang: large anchors, interlocking prints and small gap fillers.
    ['pd_7c3af191', 2.5, 'pw', 67, 1.328, 23.5, 412.69, 'Nautilus shell · Orra White Hitchcock, 1828–40', 'Amherst College Archives'],
    ['pd_a71a89e7', 6, 'gi', 69.6, .812, 104, 55, 'Vase of Flowers · Jan Davidsz de Heem, c. 1660', 'National Gallery of Art, Washington'],
    ['met_24670', 0, '', 27.9, 2.485, 23.65, 182.6, 'Powder horn · 1770', 'The Met'],
    ['wc_43853297', 0, '', 115, .557, 294.44, 175, 'Mounted stag head', 'Schloss Rothestein · documented 2013'],
    ['pd_970804cd', 4, 'pw', 48, .687, -240, 400, 'Metamorphosis of the insects of Surinam · Maria Sibylla Merian, 1705', 'Smithsonian Libraries and Archives'],
    ['pd_9da070e0', 4, 'pw', 48, .711, 97.42, 555.78, 'Ivory-billed woodpecker · Mark Catesby, 1731', 'Smithsonian Libraries and Archives'],
    ['met_9628', 0, '', 17.8, .693, 214, 636, 'Wall pocket · c. 1745', 'The Met'],
    ['pd_312ea94f', 2.5, 'pw', 17, .75, 460, 117.8, 'Peacock · Jacques de Fornazeris, 1594', 'Rijksmuseum'],
    ['pd_bd71a947', 4, 'pw', 34, 1.356, 97.42, 700.18, 'Ferrante Imperato’s museum · 1599', 'Wellcome Collection'],
    ['pd_75d896b1', 2.5, 'pw', 17, .753, 460, 55, 'Barn owl · Jacques de Fornazeris, 1594', 'Rijksmuseum'],
    ['pd_71cd4c17', 4, 'pw', 38, 1.117, -95, 183, 'Ole Worm’s museum · 1655', 'Smithsonian Libraries and Archives'],
    ['met_684911', 0, '', 49, .993, -58, 55, 'Shield · 17th century', 'The Met'],
    ['cma_329319', 4, 'gi', 32, .683, -92, 292, 'Study of a Tulip · c. 1645', 'Cleveland Museum of Art'],
    ['met_438543', 6, 'eb', 59.4, 1.261, 23.2, 260.84, 'Still Life with Shells · late 1620s', 'The Met'],
    // Right block (one botanical print fills a gap in the left block).
    ['met_257613', 0, '', 28.3, .46, 965, 55, 'Mask of Pan · 1st century', 'The Met'],
    ['pd_a64decca', 6, 'eb', 82.6, .655, 1027, 58.04, 'Vanitas Still Life · Jacques de Gheyn II, 1603', 'The Met'],
    ['pd_e56c17d3', 4, 'pw', 40, .719, 1200.31, 180.2, 'Fishes of the Moluccas · Louis Renard, 1754', 'Ernst Mayr Library, Harvard'],
    ['pd_fb7d1a74', 4, 'pw', 40, .72, 1200.21, 55, 'Fishes and a crab · Louis Renard, 1754', 'Ernst Mayr Library, Harvard'],
    ['met_189747', 0, '', 29.2, 1.257, 244, 432, 'Two-light wall bracket · c. 1810', 'The Met', CANDLES],
    ['met_25415', 0, '', 56.5, .989, 1430, 521, 'Shield · c. 1560', 'The Met'],
    ['met_27218', 0, '', 48.3, .968, 1436, 395, 'Shield · first half 17th century', 'The Met'],
    ['pd_682f05f1', 2.5, 'pw', 40, 1.458, 1027, 704, 'A mermaid · Louis Renard, 1754', 'Ernst Mayr Library, Harvard'],
    ['pd_aa48095e', 3, 'pw', 33, .752, 1200.31, 305.4, 'Great Barrier Reef fishes · William Saville-Kent, 1893', 'Collection not identified'],
    ['pd_888f3c82', 2.5, 'gi', 14.2, .804, 965, 132.92, 'Stag beetle · Albrecht Dürer, 1505', 'J. Paul Getty Museum'],
    ['pd_a870edd8', 2.5, 'gi', 16.6, .664, 207, 510, 'Dragonfly, pear and carnation · Joris Hoefnagel, 1561–96', 'J. Paul Getty Museum'],
    ['met_454718', 3, 'pw', 53.7, 1.451, 1145, 704.78, 'Two sides of a Bengal river fish · c. 1804', 'The Met'],
    // Barometers beyond the bell-pull; the botanical prints finish both blocks.
    ['met_206967', 0, '', 116.2, .292, 1334, 55, 'Wall barometer-thermometer · c. 1760', 'The Met'],
    ['met_629573', 0, '', 106.7, .292, 1351.2, 343.88, 'Wheel barometer · c. 1841–45', 'The Met'],
    ['met_697703', 3, 'pw', 38.7, .761, 200.56, 260.84, 'Gloriosa superba · c. 1810', 'The Met'],
    ['met_366733', 3, 'pw', 38.6, .777, 1339.62, 609.96, 'A poppy in three stages of flowering · late 17th century', 'The Met'],
    // Additional pieces on the outer wall; narrow views reveal less behind the curtains.
    ['met_436976', 4, 'eb', 68.3, .77, -58, 612, 'Still Life with Poppy, Insects, and Reptiles · Otto Marseus van Schrieck, c. 1670', 'The Met'],
    ['rijks_bk-16896-a', 0, '', 81.6, .624, -105, 400, 'Gilt-bronze wall light · c. 1750–60', 'Rijksmuseum'],
    ['rijks_bk-1980-26-a', 0, '', 75, .531, 1184, 462, 'Gilt-limewood wall light · c. 1755–70', 'Rijksmuseum'],
    ['rijks_bk-15782-b', 0, '', 60.4, .633, 1436, 664, 'Silver wall sconce · Hendrik Swierinck, 1745', 'Rijksmuseum'],
    // The two gilt wall lights, either side of the cabinet where the tied curtains leave the wall bare, can be lit (js/candlelight.js).
    // Small objects, one to a gap between the larger pieces (never in a group), at the same 2.4 px/cm. The strip between the
    // woodpecker and the gramophone's console (js/gramophone.js) takes the small ones that stood where the console now stands.
    ['met_190455', 0, '', 12.7, 0.393, 244, 580, 'Key with a crowned cipher · c. 1808–13', 'The Met'],
    ['met_186982', 0, '', 14, 3.432, 1042, 666, 'Key · c. 1600–1620', 'The Met'],
    ['cma_94392', 0, '', 7, 2.2, 1224, 668, 'Winged pectoral scarab · Egypt, 664–525 BCE', 'Cleveland Museum of Art'],
    ['met_226426', 0, '', 15.9, 0.695, 207, 574, 'Charles I · Wenceslaus Hollar, 1650–70', 'The Met'],
    ['met_193696', 0, '', 13.7, 0.602, 1158, 322, 'Portrait of a lady · 1560–80', 'The Met'],
    ['cma_140480', 0, '', 5.6, 0.424, 227, 708, 'Spoon with Saint Paul as an athlete · 350–400', 'Cleveland Museum of Art'],
    ['cma_152340', 0, '', 5.8, 0.833, 430, 88, 'Seal of Doge Michele Steno · 1400–09', 'Cleveland Museum of Art'],
    ['cma_154774', 0, '', 12, 2.679, 1062, 792, 'Powder horn · 17th–18th century', 'Cleveland Museum of Art']
  ];
  var HANG_HTML = HANG.map(function (h) {
    var L = h[3] * PXCM, w = h[4] >= 1 ? L : L * h[4], ht = h[4] >= 1 ? L / h[4] : L, f = h[1] * PXCM;
    var edge = h[5] + w + 2 * f > 1240 ? ' end' : h[5] < 200 ? ' start' : '';   // labels near a curtain open away from it
    return '<div class="piece' + (f ? ' framed ' + h[2] : '') + edge + '" style="left:' + h[5] + 'px;top:' + h[6] + 'px' + (f ? ';padding:' + f.toFixed(1) + 'px' : '') + '" role="img" aria-label="' + h[7] + ', ' + h[8] + '">' + (h[9] || '') +
      '<img src="img/hang/' + h[0] + '.' + (h[10] || 'webp') + '" alt="" draggable="false" style="width:' + w.toFixed(1) + 'px;height:' + ht.toFixed(1) + 'px">' +
      (window.candlesFor ? window.candlesFor(h[0], w, ht, PXCM) : '') +
      '<span class="tag">' + h[7] + '<small>' + h[8] + '</small></span></div>';
  }).join('');

  var room = el('div', { id: 'room', 'aria-label': "The collector's room" });
  var world = el('div', { id: 'world' }, '<div class="rwall"></div><div class="rskirt"></div><div class="rfloor"></div><div id="rtitle"><i class="cord l"></i><i class="cord r"></i></div><div id="rcab"></div>' + HANG_HTML + OBJS);
  // the hanging cords (the title's and the bell-pull) in the same twisted gilt rope as the curtain ties, and the bell-pull's tassel
  function dressCords() {
    var PM = window.Passementerie; if (!PM) return;
    var url = 'url(' + PM.ropeVertical() + ')';
    document.querySelectorAll('.cord, .bellrope').forEach(function (c) { c.style.backgroundImage = url; c.classList.add('roped'); });
    bellPull(PM);
  }
  // The bell-pull hangs from a crank in the ceiling: a rope 1002 px (4.2 m at the room's 2.4 px/cm) with the tassel at its foot.
  // Modelled as a chain of short inextensible links with the top held: each step the links fall under real gravity, are pulled
  // back to length weighted by mass (the tassel at the foot weighs as much as B.tassel links), eased where they bend sharply
  // (a twisted cord is stiff) and finally laid to exact length from the top down. A hand passing over the rope pushes the links
  // near it; the push runs down the rope, the heavy foot answers last, and the tassel swings again from that
  // (Passementerie.Swing). A click tugs the
  // crank down and lets its spring take it back. Nothing turns about a centre; nothing is computed once it has all hung still.
  function bellPull(PM) {
    var btn = $('oBell'), cv = btn && btn.querySelector('.bellpull'); if (!cv) return;
    var rope = btn.querySelector('.bellrope'); if (rope) rope.style.display = 'none';
    var g = cv.getContext('2d'), RS = cv.width / 200;                 // canvas px per room px (the canvas is 200 room px wide, the rope 80 in)
    var OX = 80, X0 = 20.5, LEN = 1002, N = 60, SEG = LEN / N, TK = 1.35;
    // part: the hand parts the rope as it passes (links within partR room px are sent away from it at up to partV px/s, matched,
    // never added); grabR: how near a press must land to take the rope in hand; wall: the rope never leaves its canvas
    var B = { g: 2354, air: 1.2, iters: 6, bend: 0.04, tassel: 24, brush: 0.35, brushR: 70, partR: 44, partV: 150, grabR: 12, reachX: 45, throwV: 700, wall: 4, tugV: 240, tugW: 13, tugZ: 0.38, still: 0.25 };
    var grab = 0, gx = 0, gy = 0, gMoved = 0, gStart = null, eatClick = false;   // grab: the link held in hand (0: none)
    var IM = new Float64Array(N + 1); IM.fill(1); IM[N] = 1 / B.tassel;     // inverse masses: rope links 1, the tassel 1/B.tassel
    var x = new Float64Array(N + 1), y = new Float64Array(N + 1), vx = new Float64Array(N + 1), vy = new Float64Array(N + 1);
    var px = new Float64Array(N + 1), py = new Float64Array(N + 1), dX = new Float64Array(N + 2), dY = new Float64Array(N + 2);
    var tug = 0, tugv = 0, raf = 0, last = 0, acc = 0, DT = 1 / 240;
    var sw = new PM.Swing(TK), sz = PM.size();
    for (var i = 0; i <= N; i++) { x[i] = X0; y[i] = i * SEG; }
    window.__bell = { B: B, x: x, y: y, sw: sw, state: function () { return { raf: !!raf, foot: x[N] - X0, tassel: sw.a, fringe: sw.f - sw.a, tug: tug }; }, step: step, kick: push, tug: function () { doTug(); } };
    // the rope as one straight strip, laid once: the drawing then takes it link by link, each turned to its own angle
    var spr = PM.ropeSprite(), strip = document.createElement('canvas'); strip.width = 8 * RS; strip.height = Math.ceil((LEN + 8) * RS);
    (function () {
      var sg = strip.getContext('2d'), tw = spr.width, th = spr.height, sc = strip.width / th, per = tw * sc;
      sg.translate(0, strip.height); sg.rotate(-Math.PI / 2);                  // rope runs along x in the sprite; stood up lit from the left, as ropeVertical
      for (var yy = 0; yy < strip.height; yy += per) sg.drawImage(spr, 0, 0, tw, th, yy, 0, per + 0.5, strip.width);
    })();
    function draw() {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
      for (var i = 0; i < N; i++) {
        var ax = x[i], ay = y[i], bx = x[i + 1], by = y[i + 1], a = Math.atan2(bx - ax, by - ay), c = Math.cos(a), s = Math.sin(a);
        g.setTransform(RS * c, -RS * s, RS * s, RS * c, RS * (ax + OX), RS * ay);
        g.drawImage(strip, 0, i * SEG * RS, strip.width, (SEG + 0.8) * RS, -4, 0, 8, SEG + 0.8);
      }
      var tx = x[N], ty = y[N];
      g.setTransform(RS * TK, 0, 0, RS * TK, RS * (tx + OX), RS * ty);
      PM.drawTassel(g, 0, 0, sw.a, sw.f - sw.a);
    }
    function step(dt) {
      var damp = Math.exp(-B.air * dt), i, it, moving = false;
      // the crank's spring
      if (tug || tugv) {
        var w = B.tugW, aa = -w * w * tug - 2 * B.tugZ * w * tugv; tugv += aa * dt; tug += tugv * dt;
        if (Math.abs(tug) < 0.02 && Math.abs(tugv) < 0.2) { tug = 0; tugv = 0; } else moving = true;
      }
      x[0] = X0; y[0] = tug;
      for (i = 1; i <= N; i++) { px[i] = x[i]; py[i] = y[i]; vx[i] *= damp; vy[i] = vy[i] * damp + B.g * dt; x[i] += vx[i] * dt; y[i] += vy[i] * dt; }
      // a link held in hand goes where the hand is (no nearer the crank than the rope above it allows) and is not moved by the rest
      if (grab) {
        var hx = gx - X0, hy = gy - tug, hl = Math.hypot(hx, hy) || 1, reach = grab * SEG * 0.995;
        if (hl > reach) { hx *= reach / hl; hy *= reach / hl; }
        x[grab] = X0 + hx; y[grab] = tug + hy; moving = true;
      }
      // links back to length, each end moved in proportion to its inverse mass (the crank holds the top; the tassel weighs as
      // much as B.tassel links, so the foot is slow to be thrown about)
      for (it = 0; it < (grab ? B.iters * 3 : B.iters); it++) for (i = 1; i <= N; i++) {
        var wa = i === 1 || i - 1 === grab ? 0 : IM[i - 1], wb = i === grab ? 0 : IM[i], ex = x[i] - x[i - 1], ey = y[i] - y[i - 1], l = Math.hypot(ex, ey) || 1;
        if (!(wa + wb)) continue;
        var k = (l - SEG) / l / (wa + wb); x[i - 1] += ex * k * wa; y[i - 1] += ey * k * wa; x[i] -= ex * k * wb; y[i] -= ey * k * wb;
      }
      // the rope will not bend sharply (stiff twisted cord): sharp corners are eased toward their neighbours
      for (i = 1; i < N; i++) dX[i] = i === grab ? 0 : (x[i - 1] + x[i + 1] - 2 * x[i]) * B.bend;
      for (i = 1; i < N; i++) x[i] += dX[i];
      // and exactly to length from the top down, so the rope never stretches however few the passes (while held, from the hand
      // down: above it the passes have already laid the rope between crank and hand)
      for (i = grab + 1; i <= N; i++) {
        var fx = x[i] - x[i - 1], fy = y[i] - y[i - 1], fl = Math.hypot(fx, fy) || 1;
        x[i] = x[i - 1] + fx / fl * SEG; y[i] = y[i - 1] + fy / fl * SEG;
      }
      // the rope stays within its own canvas (a soft stop: it loses most of its speed against it)
      var wl = -OX + B.wall, wr = cv.width / RS - OX - B.wall;
      for (i = 1; i <= N; i++) if (x[i] < wl || x[i] > wr) { x[i] = x[i] < wl ? wl : wr; px[i] = x[i] + (px[i] - x[i]) * 0.3; }
      var mx = 0;
      for (i = 1; i <= N; i++) {
        vx[i] = (x[i] - px[i]) / dt; vy[i] = (y[i] - py[i]) / dt;
        if (i === grab || Math.abs(vx[i]) > B.throwV) { vx[i] = Math.max(-B.throwV, Math.min(B.throwV, vx[i])); vy[i] = Math.max(-B.throwV, Math.min(B.throwV, vy[i])); }
        mx = Math.max(mx, Math.abs(vx[i]), Math.abs(x[i] - X0) * 4);
      }
      if (mx > B.still) moving = true;
      if (sw.step(x[N], y[N], dt, 1)) moving = true;
      if (!moving) { for (i = 0; i <= N; i++) { x[i] = X0; y[i] = i * SEG; vx[i] = vy[i] = 0; } sw.reset(); }
      return moving;
    }
    function frame(now) {
      var dt = Math.min(0.05, (now - last) / 1000); last = now; acc += dt;
      var moving = true;
      while (acc >= DT) { moving = step(DT); acc -= DT; }
      draw();
      raf = moving ? requestAnimationFrame(frame) : 0;
    }
    function wake() { if (reduced || raf) return; last = performance.now(); acc = 0; sw.px = null; raf = requestAnimationFrame(frame); }
    // a hand moving at v px/s in contact at height hy (room px down the rope): the links near it are brought up to its speed,
    // never past it, the heavy tassel only by its share. Matching rather than adding, so a slow drift (many pointer events)
    // cannot throw the rope further than a quick swipe does.
    function push(hy, v) {
      for (var i = 1; i <= N; i++) {
        var d = (i * SEG - hy) / B.brushR, tv = v * Math.exp(-d * d);
        if (tv > 0 ? vx[i] < tv : vx[i] > tv) vx[i] += (tv - vx[i]) * IM[i];
      }
      wake();
    }
    // a hand passing near the rope parts it: each link within partR of the hand is sent away from it, more the nearer it is, and
    // along with the hand's own sideways speed where it actually meets the rope. Matched, not added, as push().
    function part(lx, ly, hv) {
      var any = false;
      for (var i = 1; i <= N; i++) {
        var ex = x[i] - lx, ey = y[i] - ly, d = Math.hypot(ex, ey); if (d >= B.partR) continue;
        var q = 1 - d / B.partR, w = q * q * (3 - 2 * q);                 // smoothstep: strongest at the hand, nothing at the rim
        var tv = (ex / (d || 1)) * B.partV * w + hv * B.brush * w;
        if (tv > 0 ? vx[i] < tv : vx[i] > tv) { vx[i] += (tv - vx[i]) * IM[i]; any = true; }
      }
      if (any) wake();
    }
    function doTug() { tugv += B.tugV; wake(); }
    function local(e) { var r = cv.getBoundingClientRect(), k = r.height / (cv.height / RS); return [(e.clientX - r.left) / k - OX, (e.clientY - r.top) / k]; }
    var lastE = null;
    // the whole room listens, not only the bell's narrow box: the hand parts the rope before it reaches it
    addEventListener('pointermove', function (e) {
      if (reduced) return;
      var p = local(e), lx = p[0], ly = p[1];
      if (grab) {                                                        // the rope in hand follows it
        gx = Math.max(X0 - B.reachX, Math.min(X0 + B.reachX, lx)); gy = ly; gMoved = Math.max(gMoved, Math.abs(e.clientX - gStart[0]) + Math.abs(e.clientY - gStart[1])); wake(); return;
      }
      var t = performance.now(), prev = lastE;
      var near = ly > -B.partR && ly < LEN + 84 * TK && lx > -OX && lx < cv.width / RS - OX;
      lastE = near ? [lx, t] : null;
      if (!near || !prev || t - prev[1] > 80) return;
      var hv = Math.max(-900, Math.min(900, (lx - prev[0]) / Math.max(0.008, (t - prev[1]) / 1000)));
      if (ly > LEN) {                                                    // through the tassel itself
        if (Math.abs(lx - x[N]) < 11 * TK) { var lo = Math.min(1, Math.max(0, (ly - LEN - 30 * TK) / (50 * TK))); sw.brush(-hv * B.brush / Math.max(24, ly - LEN) * (1 - 0.6 * lo), -hv * B.brush / 40 * (0.4 + lo)); push(LEN, hv * B.brush * 0.3); }
        return;
      }
      part(lx, ly, hv);
    });
    // a press on the rope takes it in hand; let go, it swings from where it was thrown. Only a press that did not move tugs the crank.
    btn.addEventListener('pointerdown', function (e) {
      eatClick = false;
      if (reduced || e.button !== 0) return;
      var p = local(e), i = Math.max(2, Math.min(N - 1, Math.round(p[1] / SEG)));
      if (p[1] < 0 || p[1] > LEN || Math.abs(p[0] - x[i]) > B.grabR) return;
      grab = i; gx = p[0]; gy = p[1]; gMoved = 0; gStart = [e.clientX, e.clientY];
      try { btn.setPointerCapture(e.pointerId); } catch (er) {}
      wake();
    });
    function letGo() { if (!grab) return; eatClick = gMoved > 4; grab = 0; lastE = null; wake(); }
    btn.addEventListener('pointerup', letGo);
    btn.addEventListener('pointercancel', letGo);
    btn.addEventListener('lostpointercapture', letGo);
    // a drag of the rope is not a click on the bell: it neither tugs the crank nor draws the curtains again
    addEventListener('click', function (e) {
      if (!eatClick) return; eatClick = false;
      if (btn.contains(e.target)) { e.stopPropagation(); e.preventDefault(); }
    }, true);
    btn.addEventListener('click', doTug);
    draw();
  }
  room.appendChild(world);
  body.appendChild(room);
  var title = document.querySelector('h1.title');
  $('rtitle').appendChild(title);
  var rcab = $('rcab');
  rcab.appendChild($('cabview')); rcab.appendChild($('loupe'));

  // the same title, hung large on the closed curtain (its ids renamed so the two copies keep their own filters)
  var t2 = title.querySelector('svg').outerHTML.replace(/id="([^"]+)"/g, 'id="$1-i"').replace(/url\(#([^)]+)\)/g, 'url(#$1-i)').replace(/href="#([^"]+)"/g, 'href="#$1-i"');
  var intro = el('div', { id: 'intro' },
    '<div class="intro-title" id="introTitle" aria-hidden="true"><i class="cord l"></i><i class="cord r"></i>' + t2 + '</div>' +
    '<div class="invite" id="invite"><p id="inviteText">Draw the curtains. Discover your curiosities.</p>' +
    '<svg class="fleuron" viewBox="0 0 120 12" aria-hidden="true"><path d="M2 6 H48 M72 6 H118" stroke="#efe5cc" stroke-width=".8"/><path d="M60 1 C56 4 56 8 60 11 C64 8 64 4 60 1 Z M50 6 C53 3 56 4 57 6 C56 8 53 9 50 6 Z M70 6 C67 3 64 4 63 6 C64 8 67 9 70 6 Z" fill="#efe5cc"/></svg>' +
    '<button class="enter" id="enter" type="button">Enter the room</button></div>');
  var footL = el('div', { class: 'rfoot', id: 'footL', hidden: '' }, '<button type="button" id="zIn">Closer</button><button type="button" id="zOut">Farther</button><button type="button" id="zAll">Whole view</button><span class="zl" id="zLvl" aria-live="polite">1×</span>');
  var footR = el('div', { class: 'rfoot', id: 'footR', hidden: '' }, '<button type="button" id="savePic">Save as a picture</button><button type="button" id="again">Draw the curtains again</button>');
  footR.insertBefore($('bDoors'), footR.firstChild);
  var scrim = el('div', { id: 'rscrim', hidden: '' });
  var panel = el('section', { class: 'rpanel', id: 'rpanel', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'pTitle', hidden: '' },
    '<div class="ph"><div class="kick" id="pKick"></div><h2 id="pTitle"></h2><button class="x" id="pX" type="button">Close</button></div><div class="rule"></div>' +
    '<div class="pb" id="pBody" tabindex="0">' +
      '<div class="pg" data-pg="about" hidden></div>' +
      '<div class="pg" data-pg="how" hidden>' +
        '<ol class="dir">' +
        '<li><b>i.</b><span>Touch any object on the shelves: its card opens beside the cabinet. Some lift their lids, spread their wings, or roll their eyes.</span></li>' +
        '<li><b>ii.</b><span>Open a drawer below to see what is kept there. Drag an object onto a shelf, or click it and then one of the lit shelves; <i>Cancel</i> or Escape stops.</span></li>' +
        '<li><b>iii.</b><span>Drag a displayed object off the shelves to put it away again. Tapping the glass opens the doors; the words at the foot of the room close them.</span></li>' +
        '<li><b>iv.</b><span>Turn the wheel to come closer, and back again. When close, drag the bare wall to look about; <i>Whole view</i> returns you to the doorway.</span></li>' +
        '<li><b>v.</b><span>Take the reading glass from its nail to see small pieces larger. Everything works through it; Escape, or the empty nail, puts it back.</span></li>' +
        '<li><b>vi.</b><span>The key puts every object back as it was; the brush sweeps the shelves into the drawers; the gilt mirror frame, or <i>Save as a picture</i> at the foot of the room, keeps your cabinet as an image. The pattern board dresses the room, and the bell-pull draws the curtains again.</span></li>' +
        '</ol>' +
        '<p class="kick" style="margin:16px 0 8px;text-align:center">By the keyboard</p>' +
        '<div class="keys">' +
        '<div class="lead"><span><kbd>Tab</kbd></span><i></i><span>from one thing to the next</span></div>' +
        '<div class="lead"><span><kbd>Enter</kbd></span><i></i><span>open, choose, or enter</span></div>' +
        '<div class="lead"><span><kbd>Esc</kbd></span><i></i><span>close, one thing at a time</span></div>' +
        '<div class="lead"><span><kbd>+</kbd> <kbd>−</kbd></span><i></i><span>closer, farther</span></div>' +
        '<div class="lead"><span><kbd>0</kbd></span><i></i><span>whole view</span></div>' +
        '</div>' +
        '<p class="note">Your arrangement is kept in this browser. The browser’s own zoom is left alone, and the wheel over a page only turns the page.</p>' +
      '</div>' +
      '<div class="pg" data-pg="room" hidden><div class="links" id="roomLinks"><button type="button" data-do="again">Draw the curtains again</button></div>' +
        '<p class="note">The papers are Cooper Hewitt wallpapers (CC0), drawn to the cabinet’s scale. Your choices are kept in this browser.</p></div>' +
    '</div>');
  [room, el('div', { id: 'rceil', 'aria-hidden': 'true' }), el('canvas', { id: 'rcloth', 'aria-hidden': 'true' }), el('div', { id: 'topshade', 'aria-hidden': 'true' }), el('canvas', { id: 'rrod', 'aria-hidden': 'true' }), intro, footL, footR, scrim, panel].forEach(function (n) { body.appendChild(n); });
  try { dressCords(); } catch (e) { }
  // the page's own card, drawer tray and placing note float above the room
  ['card', 'tray', 'placenote'].forEach(function (id) { var n = $(id); if (n) body.appendChild(n); });
  // the about page takes the two paragraphs of the introduction and the credits; the room page takes the settings table
  var about = panel.querySelector('[data-pg="about"]');
  document.querySelectorAll('.sidehead .lede').forEach(function (p) { about.appendChild(p); });
  about.insertAdjacentHTML('beforeend',
    '<div class="lead"><span>Objects</span><i></i><span>166</span></div><div class="lead"><span>Museums</span><i></i><span>8</span></div>' +
    '<p style="margin-top:12px">The title page on the wall bears the Met’s nautilus cup of 1602, a shell from the Indian Ocean set in gilded silver: the kind of marvel such rooms were made to hold.</p>' +
    '<p>Hold the pointer over a wall object to read its title and holding collection. The book illustrations are labelled with the library holding the reproduced volume; an unidentified collection is marked as such.</p>');
  var src = el('div', { class: 'src' }); src.innerHTML = $('foot').innerHTML; about.appendChild(src);
  var roomPg = panel.querySelector('[data-pg="room"]');
  roomPg.insertBefore(document.querySelector('.room'), roomPg.firstChild);

  // ---------- view ----------
  var vw = 0, vh = 0, s0 = 1, z = 1, zT = 1, tx = 0, ty = 0, anchor = null, zAnim = 0, inRoom = false;
  function base() { return { tx: (vw - DW * s0) / 2, ty: (vh - DH * s0) / 2 }; }
  function clampPan() {
    var S = s0 * z, w = DW * S, h = DH * S, cx = (vw - w) / 2, cy = (vh - h) / 2;
    tx = clamp(tx, Math.min(vw - w, cx), Math.max(0, cx));
    ty = clamp(ty, Math.min(vh - h, cy), Math.max(0, cy));
  }
  function apply() {
    clampPan();
    world.style.transform = 'translate(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px) scale(' + (s0 * z).toFixed(5) + ')';
    $('zLvl').textContent = (Math.round(z * 10) / 10).toFixed(1).replace('.0', '') + '×';
    $('zOut').disabled = z <= 1.001; $('zAll').disabled = z <= 1.001; $('zIn').disabled = z >= ZMAX - 0.001;
    room.classList.toggle('can-pan', inRoom && z > 1.001);
  }
  var curtain = null, lastO = 0;
  function layout() {
    var oldS0 = s0;
    vw = window.innerWidth; vh = window.innerHeight;
    s0 = Math.min(vw / DW, vh / DH);
    if (z <= 1.001) { var b = base(); tx = b.tx; ty = b.ty; }
    else { var cxw = (vw / 2 - tx) / (oldS0 * z), cyw = (vh / 2 - ty) / (oldS0 * z); tx = vw / 2 - cxw * s0 * z; ty = vh / 2 - cyw * s0 * z; }
    apply();
    if (curtain) {
      curtain.resize();
      // the curtains hang in the room's own units (frame), so the tied-back arch is given in room units too:
      // its top near the title, the cord low beside the wall objects
      curtain.setTieShape({ x0: ARCH.x0, xt: ARCH.xt, xb: ARCH.xb, pouf: ARCH.xt * 0.5, cord: ARCH.cord });
      var b0 = base(), g = curtain.gather * s0;
      // the lintel runs the full width of the window, and above a short room it closes off the top (the cords end at it)
      var lt = function (f) { return (b0.ty + f * 34 * s0).toFixed(1) + 'px'; };
      $('rceil').style.height = lt(1);
      $('rceil').style.background = 'linear-gradient(180deg,#120c08 ' + lt(0) + ',#21170f ' + lt(0.62) + ',#4a3626 ' + lt(0.70) +
        ',#2a1d13 ' + lt(0.78) + ',#18100a ' + lt(0.9) + ',#0e0905 ' + lt(1) + ')';
      $('rceil').style.boxShadow = '0 ' + (6 * s0).toFixed(1) + 'px ' + (8 * s0).toFixed(1) + 'px rgba(10,6,3,.4)';
      footL.style.left = (g * 1.32 + 22) + 'px'; footR.style.right = (g * 1.32 + 22) + 'px';
      $('card').style.right = (g * 1.1 + 26) + 'px';
    }
    placeIntro(lastO);
  }
  function zoomTo(target, ax, ay) {
    zT = clamp(target, 1, ZMAX); anchor = [ax, ay];
    if (reduced) { stepZoom(1); return; }
    if (!zAnim) zAnim = requestAnimationFrame(zoomFrame);
  }
  function stepZoom(k) {
    var S = s0 * z, wx = (anchor[0] - tx) / S, wy = (anchor[1] - ty) / S;
    z = z + (zT - z) * k; if (Math.abs(zT - z) < 0.0005) z = zT;
    var S2 = s0 * z; tx = anchor[0] - wx * S2; ty = anchor[1] - wy * S2;
    apply();
  }
  function zoomFrame() { zAnim = 0; stepZoom(0.2); if (z !== zT) zAnim = requestAnimationFrame(zoomFrame); }
  function wholeView(done) {
    if (zAnim) { cancelAnimationFrame(zAnim); zAnim = 0; }
    var z0 = z, x0 = tx, y0 = ty, b = base(), t0 = performance.now(), dur = reduced ? 0 : 520;
    zT = 1;
    if (z0 <= 1.001 && Math.abs(x0 - b.tx) < 0.5 && Math.abs(y0 - b.ty) < 0.5) { z = 1; tx = b.tx; ty = b.ty; apply(); if (done) done(); return; }
    (function f(now) {
      var t = dur ? clamp((now - t0) / dur, 0, 1) : 1, e = 1 - Math.pow(1 - t, 3);
      z = z0 + (1 - z0) * e; tx = x0 + (b.tx - x0) * e; ty = y0 + (b.ty - y0) * e; apply();
      if (t < 1) requestAnimationFrame(f); else if (done) done();
    })(t0);
  }
  // an open drawer tray floats over the foot of the window: the room itself never moves for it
  var tray = $('tray');

  // ---------- the curtain and the way in ----------
  // The title hangs large on the closed curtain and settles into its place above the cabinet as the curtains part.
  function placeIntro(o) {
    lastO = o;
    var b0 = base(), it = $('introTitle');
    var rx = b0.tx + 500 * s0, ry = b0.ty + 40 * s0, rsc = s0;
    var csc = Math.min(660, vw * 0.47) / 440, cx = vw / 2 - 220 * csc, cy = vh * 0.22;
    // the invitation reads as the caption of the hanging title: a fixed gap under the title as it hangs on the closed curtain
    $('invite').style.top = Math.round(cy + it.offsetHeight * csc + 56) + 'px';
    var t = reduced ? (o > 0.5 ? 1 : 0) : smooth(0.03, 0.8, o);
    var x = cx + (rx - cx) * t, y = cy + (ry - cy) * t, sc = csc + (rsc - csc) * t;
    it.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + sc.toFixed(4) + ')';
    var hang = (y + 14 * sc - (b0.ty + 20 * s0)) / sc;   // the cords end at the rod, which hangs with the room
    it.querySelectorAll('.cord').forEach(function (c) { c.style.top = (-hang + 14) + 'px'; c.style.height = hang + 'px'; });
  }
  function setRoom(on) {
    inRoom = on;
    body.classList.toggle('in-room', on);
    room.inert = !on;
    intro.hidden = on;
    $('rtitle').style.visibility = on ? 'visible' : 'hidden';
    footL.hidden = !on; footR.hidden = !on;
    apply();
  }
  window.DAMASK = 'img/wall/bdamask.webp';
  curtain = new window.Curtain($('rcloth'), $('rrod'), {
    reduced: reduced,
    frame: function () { var b = base(); return { x: 0, y: b.ty, w: (vw || window.innerWidth) / s0, h: DH, s: s0, cw: DW }; },   // at room scale, hung wall to wall: the outer edges meet the window's sides
    tieback: true,                                   // fully open, each curtain is tied back with a cord into the tall arch
    onProgress: function (o) {
      placeIntro(o);
      var k = 1 - smooth(0.012, 0.11, o);
      $('invite').style.opacity = k.toFixed(3);
      $('enter').style.visibility = k < 0.05 ? 'hidden' : 'visible';
    },
    onState: function (st) {
      if (st === 'open') { if (!inRoom) setRoom(true); store(KEY, '1'); }
      else if (st === 'closing' || st === 'closed') { if (inRoom) { leaveAll(); wholeView(); setRoom(false); } }
    }
  });
  function enter(side) {
    if (inRoom || curtain.state === 'opening') return;
    if (reduced) {   // no travelling cloth: the room simply appears with the curtains tied back
      var c = $('rcloth'), r = $('rrod');
      c.style.transition = r.style.transition = 'none'; c.style.opacity = r.style.opacity = '0';
      curtain.setOpen(1);
      requestAnimationFrame(function () { c.style.transition = r.style.transition = 'opacity .25s'; c.style.opacity = r.style.opacity = '1'; });
      return;
    }
    curtain.open(side || 'L');
  }
  // close whatever is open in the room: page, card, drawer, placing, reading glass
  function leaveAll() {
    closeTools(null);
    closePanel(true);
    if (document.querySelector('.placenote:not([hidden])')) { var px = $('pnX'); if (px) px.click(); }
    if (tray && tray.classList.contains('show')) { var tx_ = $('trayX'); if (tx_) tx_.click(); }
    if ($('card').classList.contains('has')) $('cX').click();
    if (body.classList.contains('zoomed')) $('bZoom').click();
  }
  function replay() {
    leaveAll();
    wholeView(function () {
      setRoom(false);
      if (reduced) { curtain.setOpen(0); $('invite').style.opacity = 1; }
      else curtain.close();
      setTimeout(function () { $('enter').focus({ preventScroll: true }); }, reduced ? 0 : 1200);
    });
  }

  // ---------- pointer ----------
  var last = null, pan = null, suppressClick = false, overCloth = false;
  var FLOAT = '.rfoot, .enter, .rpanel, #rscrim, #card, #tray, #placenote, .wpm, .toast';
  function isBare(t) { return t === room || t === world || (t.closest && t.closest('.rwall, .rskirt, .rfloor, #rtitle, .piece')); }
  function setCloth(on) { if (on !== overCloth) { overCloth = on; body.classList.toggle('over-cloth', on); } }
  addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || e.pointerType === 'touch') return;
    last = [e.clientX, e.clientY];
    if (!panel.hidden) return;
    var t = e.target;
    if (t.closest && t.closest(FLOAT)) return;
    if (curtain.down(e.clientX, e.clientY)) {
      body.classList.add('grabbing'); e.preventDefault(); e.stopPropagation();
      try { html.setPointerCapture(e.pointerId); } catch (er) {}
      return;
    }
    if (inRoom && z > 1.001 && isBare(t)) {
      pan = { x: e.clientX, y: e.clientY, tx: tx, ty: ty, moved: 0 };
      room.classList.add('panning'); e.preventDefault();
      try { html.setPointerCapture(e.pointerId); } catch (er) {}
    }
  }, true);
  addEventListener('pointermove', function (e) {
    var dx = last ? e.clientX - last[0] : 0, dy = last ? e.clientY - last[1] : 0;
    last = [e.clientX, e.clientY];
    if (curtain.dragging) { curtain.move(e.clientX, e.clientY, dx, dy); return; }
    if (pan) {
      if (zAnim) { cancelAnimationFrame(zAnim); zAnim = 0; zT = z; }
      tx = pan.tx + (e.clientX - pan.x); ty = pan.ty + (e.clientY - pan.y);
      pan.moved = Math.max(pan.moved, Math.abs(e.clientX - pan.x) + Math.abs(e.clientY - pan.y));
      apply(); return;
    }
    if (!panel.hidden || (e.target.closest && e.target.closest(FLOAT)) || body.classList.contains('dragging')) { setCloth(false); return; }
    var over = curtain.move(e.clientX, e.clientY, dx, dy) || !!curtain.hit(e.clientX, e.clientY);
    setCloth(over);
  });
  function up() {
    if (curtain.dragging) { curtain.up(); body.classList.remove('grabbing'); }
    if (pan) { if (pan.moved > 5) suppressClick = true; pan = null; room.classList.remove('panning'); }
  }
  addEventListener('pointerup', up);
  // a cancelled pointer or a lost window lets the curtain fall back to where it was: it never confirms an entrance
  function cancel() {
    if (curtain.dragging) { curtain.up(true); body.classList.remove('grabbing'); }
    if (pan) { pan = null; room.classList.remove('panning'); }
  }
  addEventListener('pointercancel', cancel);
  addEventListener('blur', cancel);
  document.addEventListener('mouseleave', function () { setCloth(false); });
  // Only the link in an open tool label may reset or empty the cabinet.
  function closeTools(except, returnFocus) {
    world.querySelectorAll('.rtool').forEach(function (p) {
      if (p === except) return;
      var focused = p.contains(document.activeElement);
      p.classList.remove('on'); p.setAttribute('aria-expanded', 'false');
      p.querySelector('a.act').tabIndex = -1;
      if (returnFocus && focused) p.focus({ preventScroll: true });
    });
  }
  function toggleTool(p, focusLink) {
    var open = !p.classList.contains('on');
    closeTools(null);
    if (!open) return;
    p.classList.add('on'); p.setAttribute('aria-expanded', 'true');
    var a = p.querySelector('a.act'); a.tabIndex = 0;
    if (focusLink) a.focus({ preventScroll: true });
  }
  room.addEventListener('click', function (e) {
    if (suppressClick) { suppressClick = false; e.stopPropagation(); e.preventDefault(); return; }
    var b = e.target.closest && e.target.closest('.obj'); if (!b) return;
    if (b.classList.contains('rtool')) {
      var a = e.target.closest('a.act');
      if (a) {
        e.preventDefault(); e.stopPropagation();
        if (!b.classList.contains('on')) return;
        closeTools(null, true);
        $({ restore: 'bReset', empty: 'bClear', share: 'bCode' }[b.dataset.act]).click();
      } else toggleTool(b, e.detail === 0);
      return;
    }
    closeTools(null);
    act(b.dataset.act, b);
  }, true);
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('.rtool')) closeTools(null);
  });
  function act(a, b) {
    if (a === 'replay') return replay();
    if (a === 'loupe') return $('bZoom').click();
    if ($('card').classList.contains('has')) $('cX').click();
    openPanel(a, b);
  }
  // the reading glass leaves its nail while it is in use
  var lo = $('oLoupe');
  function syncLoupe() { var on = body.classList.contains('zoomed'); lo.classList.toggle('lifted', on); lo.setAttribute('aria-pressed', String(on)); lo.querySelector('.tag').textContent = on ? 'Put the glass back' : 'Look closer'; }
  new MutationObserver(syncLoupe).observe(body, { attributes: true, attributeFilter: ['class'] });
  // an object's card and a wall page are never open together
  new MutationObserver(function () { if ($('card').classList.contains('has')) closePanel(true); }).observe($('card'), { attributes: true, attributeFilter: ['class'] });

  addEventListener('wheel', function (e) {
    if (e.ctrlKey || e.metaKey) return;                                   // leave the browser's own zoom alone
    var t = e.target;
    if (t.closest && t.closest('.rpanel, #card, #tray, .wpm, #placenote')) return;   // pages and trays scroll themselves
    if (body.classList.contains('zoomed') && t.closest && t.closest('#cabview')) return;  // the reading glass scrolls itself
    e.preventDefault();
    if (!inRoom || !panel.hidden) return;
    var d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? vh : 1);
    zoomTo(zT * Math.exp(-clamp(d, -240, 240) * 0.0017), e.clientX, e.clientY);
  }, { passive: false });

  $('enter').addEventListener('click', function () { enter('L'); });
  $('zIn').addEventListener('click', function () { zoomTo(zT * 1.5, vw / 2, vh / 2); });
  $('zOut').addEventListener('click', function () { zoomTo(zT / 1.5, vw / 2, vh / 2); });
  $('zAll').addEventListener('click', function () { wholeView(); });
  $('again').addEventListener('click', replay);
  $('savePic').addEventListener('click', function () { $('bCode').click(); });

  // ---------- keyboard (runs before the page's own Escape handling, so one key does one thing) ----------
  function busy() { return !!(document.querySelector('.placenote:not([hidden])') || (tray && tray.classList.contains('show')) || $('card').classList.contains('has')); }
  addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;                       // browser shortcuts stay the browser's
    var wpm = $('wpm'); if (wpm && !wpm.hidden) return;                   // the picture dialog handles its own keys
    if (!panel.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closePanel(); }
      else if (e.key === 'Tab') trap(e);
      return;
    }
    var tool = e.target.closest && e.target.closest('.rtool');
    if (e.key === 'Escape' && world.querySelector('.rtool.on')) {
      e.preventDefault(); e.stopImmediatePropagation(); closeTools(null, true); return;
    }
    if (tool && e.target === tool && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault(); e.stopImmediatePropagation(); toggleTool(tool, true); return;
    }
    var a = document.activeElement, free = !a || a === body || a === html || (a.classList && a.classList.contains('obj'));
    if (!inRoom) {
      if ((e.key === 'Enter' || e.key === ' ') && (!a || a === body || a === html)) { e.preventDefault(); enter('L'); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); enter('L'); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); enter('R'); }
      return;
    }
    var k = e.key;
    if (k === 'Escape') {
      if (busy()) return;                                                  // the page closes its own things first
      if (body.classList.contains('zoomed')) { e.preventDefault(); e.stopImmediatePropagation(); $('bZoom').click(); lo.focus({ preventScroll: true }); return; }
      if (z > 1.001) { e.preventDefault(); wholeView(); }
      return;
    }
    if (a && a.closest && a.closest('#card, #tray, .rpanel, input, textarea, select')) return;
    if (k === '+' || k === '=') { e.preventDefault(); zoomTo(zT * 1.4, vw / 2, vh / 2); }
    else if (k === '-' || k === '_') { e.preventDefault(); zoomTo(zT / 1.4, vw / 2, vh / 2); }
    else if (k === '0') { e.preventDefault(); wholeView(); }
    else if (free && z > 1.001 && /^Arrow/.test(k)) {
      e.preventDefault();
      var step = 80;
      tx += k === 'ArrowLeft' ? step : k === 'ArrowRight' ? -step : 0;
      ty += k === 'ArrowUp' ? step : k === 'ArrowDown' ? -step : 0;
      apply();
    }
  }, true);

  // ---------- pages from the wall ----------
  var opener = null;
  var PAGES = { about: ['Plate I', 'Of this Cabinet'], how: ['Plate II', 'How to Look'], room: ['Plate III', 'Dress the Room'] };
  $('roomLinks').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b && b.dataset.do === 'again') replay(); });
  function openPanel(a, btn, instant) {
    closeTools(null);
    opener = btn;
    $('pKick').textContent = PAGES[a][0]; $('pTitle').textContent = PAGES[a][1];
    panel.querySelectorAll('.pg').forEach(function (p) { p.hidden = p.dataset.pg !== a; });
    $('pBody').scrollTop = 0;
    var g = curtain.gather * 1.1 * s0, w = Math.min(420, vw - 2 * g - 48);
    panel.style.width = w + 'px';
    panel.hidden = false; scrim.hidden = false;
    var r = btn.getBoundingClientRect(), leftSide = r.left + r.width / 2 < vw / 2;
    var left = leftSide ? g + 30 : vw - g - 30 - w;
    var h = panel.offsetHeight, top = Math.max(46, (vh - h) / 2);
    panel.style.left = left + 'px'; panel.style.top = top + 'px';
    requestAnimationFrame(function () { scrim.classList.add('on'); });
    var cx = r.left + r.width / 2, cy = r.top + Math.min(r.height, 220) / 2;
    var dx = cx - (left + w / 2), dy = cy - (top + h / 2);
    if (!instant && panel.animate) {
      panel.animate(reduced ? [{ opacity: 0 }, { opacity: 1 }] : [
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.28) rotate(' + (leftSide ? -5 : 5) + 'deg)', opacity: 0 },
        { opacity: 1, offset: 0.3 },
        { transform: 'none', opacity: 1 }
      ], { duration: reduced ? 140 : 520, easing: 'cubic-bezier(.2,.8,.25,1)' });
    }
    panel._from = [dx, dy, leftSide];
    setTimeout(function () { $('pX').focus({ preventScroll: true }); }, instant ? 0 : 60);
  }
  function closePanel(instant) {
    if (panel.hidden) return;
    var back = opener, f = panel._from || [0, 0, true];
    scrim.classList.remove('on');
    var done = function () { panel.hidden = true; scrim.hidden = true; if (back && !instant) back.focus({ preventScroll: true }); };
    if (instant || !panel.animate) return done();
    var an = panel.animate(reduced ? [{ opacity: 1 }, { opacity: 0 }] : [
      { transform: 'none', opacity: 1 },
      { opacity: 1, offset: 0.6 },
      { transform: 'translate(' + f[0] + 'px,' + f[1] + 'px) scale(.3) rotate(' + (f[2] ? -4 : 4) + 'deg)', opacity: 0 }
    ], { duration: reduced ? 120 : 320, easing: 'cubic-bezier(.5,0,.75,.4)' });
    an.onfinish = done;
  }
  function trap(e) {
    var f = [].slice.call(panel.querySelectorAll('button, a[href], [tabindex="0"]')).filter(function (x) { return x.offsetParent !== null; });
    if (!f.length) return;
    var i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  }
  $('pX').addEventListener('click', function () { closePanel(); });
  scrim.addEventListener('click', function () { closePanel(); });

  // ---------- start ----------
  addEventListener('resize', layout);
  layout();
  var entered = false;   // the curtains are drawn on every entry, as on phones
  setRoom(false);
  curtain.setOpen(entered ? 1 : 0);
  // the page measured its cabinet before it was moved into the room: let it measure again
  requestAnimationFrame(function () { dispatchEvent(new Event('resize')); });
  // crossing the line between the room and the plain page (a window made narrow, a tablet turned) starts the page afresh

  // (the reload on crossing that line is set up in index.html's head, so a page that opened plain also comes back to the room)
  window.__room = { curtain: curtain, replay: replay, enter: enter, view: function () { return { z: z, tx: tx, ty: ty, s0: s0 }; }, zoomTo: zoomTo, wholeView: wholeView, openPanel: function (a) { openPanel(a, document.querySelector('.obj[data-act="' + a + '"]')); } };
})();
