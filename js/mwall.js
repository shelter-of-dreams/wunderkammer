/* The wall for phones and narrow screens (where the room of js/room.js does not run).
   The first screen is a salon wall: part of the room's collection hung edge to edge, the title hung among the pictures, and the
   tools named on a single row below the cabinet: the key on a brass hook (Restore), the brush on a cord (Empty), and the empty mirror
   frame, which frames your cabinet as a picture (Share). A tap on a tool shows its label; the link in the label does the work,
   so a stray tap never empties or restores the cabinet. The guide stores the introduction and credits.
   Laid out on a 375 px phone whose cabinet is 343 px wide, at the room's own scale relative to the cabinet (the room hangs
   2.4 px to the cm beside a 590 px cabinet), and drawn larger or smaller with the cabinet on other widths.
   The hang is fitted by hand like a puzzle: about 5 px between neighbours, the bottom of one frame meeting the tops of the two or
   three below it, small things (keys, a scarab, a seal, a spoon, little portraits) in the gaps, and a straight outer edge.
   Every piece keeps its measured size; only the title's width was chosen to fit.
   The pieces, frames and labels follow HANG in js/room.js (keep the two in step); frame styles come from css/room.css. */
(function () {
  'use strict';
  var html = document.documentElement;
  if (html.classList.contains('roommode')) return;
  var qs = new URLSearchParams(location.search);
  if (qs.has('flat') || qs.has('nowall')) return;
  var mq = window.matchMedia && matchMedia('(max-width:900px)');
  if (!mq) return;
  // crossing the line (a tablet turned) starts the page afresh in the other layout
  if (mq.addEventListener) mq.addEventListener('change', function () { location.reload(); });
  if (!mq.matches) return;

  var DESIGN_W = 375, DESIGN_CAB = 343, MARGIN = 14, Y_TOP = 16, Y_END = 10;
  var K = DESIGN_CAB / 590 * 2.4;   // px per cm on the design phone
  var F = 0.75;                     // the hung tools, drawn at three quarters of their size in the room

  // name: [image, frame cm (0 = bare), frame kind, cm (longest side), width/height, label, holding institution]
  var P = {
    vanitas: ['pd_a64decca', 6, 'eb', 82.6, .655, 'Vanitas Still Life · Jacques de Gheyn II, 1603', 'The Met'],
    stag: ['wc_43853297', 0, '', 115, .557, 'Mounted stag head', 'Schloss Rothestein · documented 2013'],
    heem: ['pd_a71a89e7', 6, 'gi', 69.6, .812, 'Vase of Flowers · Jan Davidsz de Heem, c. 1660', 'National Gallery of Art, Washington'],
    pan: ['met_257613', 0, '', 28.3, .46, 'Mask of Pan · 1st century', 'The Met'],
    durer: ['pd_888f3c82', 2.5, 'gi', 14.2, .804, 'Stag beetle · Albrecht Dürer, 1505', 'J. Paul Getty Museum'],
    owl: ['pd_75d896b1', 2.5, 'pw', 17, .753, 'Barn owl · Jacques de Fornazeris, 1594', 'Rijksmuseum'],
    peacock: ['pd_312ea94f', 2.5, 'pw', 17, .75, 'Peacock · Jacques de Fornazeris, 1594', 'Rijksmuseum'],
    hoef: ['pd_a870edd8', 2.5, 'gi', 16.6, .664, 'Dragonfly, pear and carnation · Joris Hoefnagel, 1561–96', 'J. Paul Getty Museum'],
    tulip: ['cma_329319', 4, 'gi', 32, .683, 'Study of a Tulip · c. 1645', 'Cleveland Museum of Art'],
    horn: ['met_24670', 0, '', 27.9, 2.485, 'Powder horn · 1770', 'The Met'],
    sconce: ['rijks_bk-1980-26-a', 0, '', 75, .531, 'Gilt-limewood wall light · c. 1755–70', 'Rijksmuseum'],
    silver: ['rijks_bk-15782-b', 0, '', 60.4, .633, 'Silver wall sconce · Hendrik Swierinck, 1745', 'Rijksmuseum'],
    sh1: ['met_684911', 0, '', 49, .993, 'Shield · 17th century', 'The Met'],
    sh3: ['met_27218', 0, '', 48.3, .968, 'Shield · first half 17th century', 'The Met'],
    worm: ['pd_71cd4c17', 4, 'pw', 38, 1.117, 'Ole Worm’s museum · 1655', 'Smithsonian Libraries and Archives'],
    shells: ['met_438543', 6, 'eb', 59.4, 1.261, 'Still Life with Shells · late 1620s', 'The Met'],
    baro2: ['met_629573', 0, '', 106.7, .292, 'Wheel barometer · c. 1841–45', 'The Met'],
    baro: ['met_206967', 0, '', 116.2, .292, 'Wall barometer-thermometer · c. 1760', 'The Met'],
    merian: ['pd_970804cd', 4, 'pw', 48, .687, 'Metamorphosis of the insects of Surinam · Maria Sibylla Merian, 1705', 'Smithsonian Libraries and Archives'],
    mermaid: ['pd_682f05f1', 2.5, 'pw', 40, 1.458, 'A mermaid · Louis Renard, 1754', 'Ernst Mayr Library, Harvard'],
    catesby: ['pd_9da070e0', 4, 'pw', 48, .711, 'Ivory-billed woodpecker · Mark Catesby, 1731', 'Smithsonian Libraries and Archives'],
    glor: ['met_697703', 3, 'pw', 38.7, .761, 'Gloriosa superba · c. 1810', 'The Met'],
    poppy: ['met_366733', 3, 'pw', 38.6, .777, 'A poppy in three stages of flowering · late 17th century', 'The Met'],
    fish1: ['pd_e56c17d3', 4, 'pw', 40, .719, 'Fishes of the Moluccas · Louis Renard, 1754', 'Ernst Mayr Library, Harvard'],
    fish2: ['pd_fb7d1a74', 4, 'pw', 40, .72, 'Fishes and a crab · Louis Renard, 1754', 'Ernst Mayr Library, Harvard'],
    nautilus: ['pd_7c3af191', 2.5, 'pw', 67, 1.328, 'Nautilus shell · Orra White Hitchcock, 1828–40', 'Amherst College Archives'],
    river: ['met_454718', 3, 'pw', 53.7, 1.451, 'Two sides of a Bengal river fish · c. 1804', 'The Met'],
    reef: ['pd_aa48095e', 3, 'pw', 33, .752, 'Great Barrier Reef fishes · William Saville-Kent, 1893', 'Collection not identified'],
    wallpocket: ['met_9628', 0, '', 17.8, .693, 'Wall pocket · c. 1745', 'The Met'],
    // the small things that fill the gaps (phone wall only)
    key1: ['met_190455', 0, '', 12.7, .393, 'Key with a crowned cipher · c. 1808–13', 'The Met'],
    key2: ['met_186982', 0, '', 14, 3.432, 'Key · c. 1600–1620', 'The Met'],
    scarab: ['cma_94392', 0, '', 7, 2.2, 'Winged pectoral scarab · Egypt, 664–525 BCE', 'Cleveland Museum of Art'],
    charles: ['met_226426', 0, '', 15.9, .695, 'Charles I · Wenceslaus Hollar, 1650–70', 'The Met'],
    lady: ['met_193696', 0, '', 13.7, .602, 'Portrait of a lady · 1560–80', 'The Met'],
    spoon: ['cma_140480', 0, '', 5.6, .424, 'Spoon with Saint Paul as an athlete · 350–400', 'Cleveland Museum of Art'],
    seal: ['cma_152340', 0, '', 5.8, .833, 'Seal of Doge Michele Steno · 1400–09', 'Cleveland Museum of Art'],
    phorn: ['cma_154774', 0, '', 12, 2.679, 'Powder horn · 17th–18th century', 'Cleveland Museum of Art'],
    marseus: ['met_436976', 4, 'eb', 68.3, .77, 'Still Life with Poppy, Insects, and Reptiles · Otto Marseus van Schrieck, c. 1670', 'The Met'],
    clock: ['met_206992', 0, '', 49.5, 24.1 / 49.5, 'Wall clock (cartel) · Etienne LeNoir, c. 1735–40', 'The Met', 'svg'],
    mirror: ['met_461607', 0, '', 54.5, .738, 'Mirror frame · c. 1480', 'The Met']
  };
  function dims(name) {
    var h = P[name], L = h[3] * K, w = h[4] >= 1 ? L : L * h[4], ht = h[4] >= 1 ? L / h[4] : L, f = h[1] * K;
    return { w: w, h: ht, f: f, W: w + 2 * f, H: ht + 2 * f };
  }
  // the tools: key and brush as hung in the room (css/room.css #oKey, #oBrush), the frame at the wall's scale
  var mirrorD = dims('mirror');
  var TOOL = {
    key: { id: 'bReset', w: 46 * F, h: 102 * F, name: 'Restore', what: 'Put everything back as it was' },
    brush: { id: 'bClear', w: 84 * F, h: 140 * F, name: 'Empty', what: 'Sweep every shelf back into the drawers' },
    share: { id: 'bCode', name: 'Share', what: 'Save your cabinet as a picture' },
    loupe: { id: 'bZoom', name: 'Look closer', what: 'Look closer through the reading glass', direct: true },
    glass: { id: 'bDoors', name: 'Glass doors', what: 'Open or close the glass doors', direct: true }
  };
  var TITLE = { x: 48.5, w: 246.2 };
  TITLE.h = TITLE.w * 220 / 1000;

  // ---------- the hang: top-left corner of each piece (inside the frame) in design px, from the wall's top-left corner ----------
  // The gilt wall light's middle candle rises 25 px above its picture: the space over it is left open.
  var HANG = {
    baro2: [0, 0], baro: [299.7, 0],
    vanitas: [48.5, 59.2], stag: [145.7, 59.2], silver: [240.1, 59.2],
    phorn: [255.4, 149.4], scarab: [280.1, 150.4], seal: [239.5, 170.5],
    heem: [251.4, 167.1], tulip: [0, 153.9],
    worm: [46.7, 196.2], owl: [115.9, 196.2], peacock: [115.9, 231.9], shells: [145.7, 224.6], reef: [-0.6, 214.7],
    mermaid: [48.1, 259.8], hoef: [115, 267], lady: [32, 273.5], wallpocket: [122, 301.5], horn: [45, 309.5],
    marseus: [250.3, 285.5], clock: [240, 471],
    pan: [215, 327], catesby: [143.8, 312.1], river: [55.5, 330.7], fish1: [-0.4, 330.7],
    nautilus: [55.5, 396], merian: [160.9, 396], sh3: [223.1, 396], glor: [1, 402.7], charles: [300, 403], key1: [333, 409],
    sconce: [291.4, 442], fish2: [-0.4, 470], durer: [127.5, 477.5], sh1: [55.5, 478.4], poppy: [164.4, 479.1],
    key2: [0, 541.5], spoon: [283.5, 539.5]
  };
  var TOOL_ORDER = ['key', 'brush', 'share', 'loupe', 'glass'];
  var WALL_H = 547.5;
  var H = Math.round(Y_TOP + WALL_H + Y_END);
  function at(p) { return { x: MARGIN + p[0], y: Y_TOP + p[1] }; }

  // ---------- drawing ----------
  var css = document.createElement('style');
  css.textContent =
    'html.mwall header{display:block;padding:0}' +
    'html.mwall .sidehead{grid-row:4;margin:6px 0 0}html.mwall main .stick{grid-row:5;grid-column:1}' +
    '#mwall{position:relative;margin:0 auto;overflow:visible}' +
    '#mwall .mframe{position:absolute;left:50%;top:0;width:' + DESIGN_W + 'px;height:' + H + 'px;transform-origin:50% 0}' +
    '#mwall h1.title{position:absolute;left:' + (MARGIN + TITLE.x) + 'px;top:' + Y_TOP + 'px;width:' + TITLE.w + 'px;margin:0}' +
    '#mwall h1.title svg{width:100%;height:auto;display:block}' +
    '#mwall .piece{cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '#mwall .piece:focus-visible{outline:1.5px dashed var(--ink);outline-offset:3px}' +
    '#mwall .piece .tag{white-space:normal;width:max-content;max-width:250px;text-wrap:balance}' +
    '#mwall .piece.on{z-index:6}#mwall .piece.on .tag{opacity:1;transform:translate(-50%,0)}' +
    '#mwall .piece.end.on .tag,#mwall .piece.start.on .tag{transform:translate(0,0)}' +
    '#mwall .piece.up .tag{top:auto;bottom:calc(100% + 10px)}' +
    // a tool: the hung thing, no name; its label carries the link that acts
    '#mconsole .mtool{filter:drop-shadow(2px 6px 5px rgba(25,18,10,.35))}' +
    '#mconsole .mtool .inner{position:absolute;left:0;top:0;transform-origin:0 0;transform:scale(' + F + ')}' +
    '#mconsole .mtool .inner img,#mconsole .mtool .inner svg,#mconsole .mtool .inner i{position:absolute}' +
    '#mconsole .mtool.on .tag{pointer-events:auto}' +
    '#mconsole .mtool .tag a{font:italic 15px/1.2 "Fell",Georgia,serif;color:var(--ink);text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px;text-decoration-color:color-mix(in srgb,var(--ink) 45%,transparent);display:inline-block;padding:4px 6px 3px;margin:-4px -6px 1px}' +
    '#mconsole .mtool .tag em{display:block;font-size:12.5px;margin-top:1px}' +
    '#mconsole .mtool.share img{display:block}';
  css.textContent +=
    'html.mwall main{row-gap:12px}html.mwall .sidehead{display:none}html.mwall main .stick{display:contents}' +
    '#mconsole{grid-column:1;grid-row:4;display:grid;gap:12px;width:100%;max-width:360px;margin:0 auto}' +
    '#mconsole .mtoolspace{width:100%}#mconsole .mtoolframe{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}' +
    '#mconsole .piece{position:relative;display:flex;flex-direction:column;align-items:center;min-width:0;padding:0 0 6px;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '#mconsole .tool-art{display:block;position:relative;width:52px;height:66px;pointer-events:none}' +
    '#mconsole .key .inner{left:13.12px;top:6px;transform:scale(.56)}' +
    '#mconsole .brush .inner{left:7.1px;top:1px;transform:scale(.45)}' +
    '#mconsole .share .tool-art img{position:absolute;top:6px;left:50%;transform:translateX(-50%);height:60px;width:auto}' +
    '#mconsole .inspect-tool .tool-art img{position:absolute;top:10px;left:0;width:52px;transform:rotate(0deg)}' +
    '#mconsole .glass .tool-art svg{position:absolute;top:7.5px;left:7px;width:38px;height:57px;overflow:visible}' +
    '#mconsole .tool-name{display:block;font:italic 12px/1.3 "Fell",Georgia,serif;color:var(--ink);text-align:center;margin-top:4px;white-space:nowrap}' +
    '#mconsole .piece:focus-visible{outline:1.5px dashed var(--ink);outline-offset:3px}#mconsole .viewtool[aria-pressed="true"] .tool-name{text-decoration:underline;text-underline-offset:3px}' +
    '#mconsole .piece.on{z-index:6}#mconsole .piece.on .tag{opacity:1;transform:translate(-50%,0)}' +
    '#mconsole .piece .tag{white-space:normal;width:175px;left:50%;right:auto;top:auto;bottom:calc(100% + 8px);max-width:75vw;transform:translate(-50%,4px)}' +
    '#mconsole .key .tag{left:0}#mconsole .key.on .tag{transform:none}' +
    '#mconsole .room{grid-column:1;grid-row:2;display:grid;grid-template-columns:minmax(0,1fr);gap:16px;width:100%;min-width:0;margin:0;align-self:start}' +
    '#mconsole .settings-top{display:grid;grid-template-columns:minmax(0,1fr);column-gap:8px;row-gap:6px;min-width:0}' +
    '#mconsole #viewRow{display:none}#mconsole .settings-top .rl{grid-column:1/-1;justify-self:center;text-align:center}' +
    '#mconsole .sets{grid-column:1;grid-template-columns:repeat(3,minmax(0,1fr));width:calc(100% - 32px);max-width:280px;justify-self:center;column-gap:12px;row-gap:6px;justify-items:center}' +
    '#mconsole .sets button{justify-self:center;width:max-content;max-width:none}' +
    '#mconsole .settings-palette{display:grid;grid-template-columns:40px 170px minmax(0,1fr);column-gap:8px;row-gap:10px;align-items:center;min-width:0}' +
    '#mconsole .settings-palette .rl{grid-column:1}#mconsole .settings-palette .sw{grid-column:2;box-sizing:border-box;padding-left:8px;width:170px;gap:8px;flex-wrap:nowrap;justify-content:flex-start}' +
    '#mconsole .room .rl{font:italic 15px/1.25 "Fell",Georgia,serif;color:var(--mute)}' +
    '#mconsole .settings-palette .guide-plate{grid-column:3;grid-row:1/span 3;justify-self:end;align-self:stretch;box-sizing:border-box;width:min(96px,calc(100% - 16px));min-width:0;min-height:0;margin:0;padding:6px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;position:relative;color:#1d1a16;background:var(--paper);border:1px solid #aaa18f;border-radius:0;box-shadow:none;text-shadow:none}' +
    '#mconsole .guide-plate::after{content:"";position:absolute;right:0;top:0;width:11px;height:11px;background:linear-gradient(45deg,#d4c9b5 0 48%,#f5f0e5 51% 100%);border-left:1px solid #c1b6a2;border-bottom:1px solid #c1b6a2;pointer-events:none}' +
    '#mconsole .guide-title{font:14px/1.2 "Fell SC",Georgia,serif;letter-spacing:.05em}' +
    '#mconsole .guide-credit{display:block;border-top:1px solid #c3baaa;padding-top:7px;width:100%;max-width:60px;font-size:12.5px;font-style:italic}';
  document.head.appendChild(css);

  var header = document.querySelector('main > header');
  var title = document.querySelector('h1.title');
  if (!header || !title) return;
  html.classList.add('mwall');

  // labels open away from the screen's edges, and low on the wall they open upwards, clear of the cabinet
  function sides(x, y, w, h) {
    return (x + w / 2 > DESIGN_W - 120 ? ' end' : x + w / 2 < 120 ? ' start' : '') + (y + h > H - 150 ? ' up' : '');
  }
  function pieceHTML(name) {
    var h = P[name], d = dims(name), p = at(HANG[name]);
    return '<div class="piece' + (d.f ? ' framed ' + h[2] : '') + sides(p.x, p.y, d.W, d.H) + '" tabindex="0" role="button" aria-label="' + h[5] + ', ' + h[6] + '" style="left:' + p.x.toFixed(1) + 'px;top:' + p.y.toFixed(1) + 'px' + (d.f ? ';padding:' + d.f.toFixed(1) + 'px' : '') + '">' +
      '<img src="img/hang/' + h[0] + '.' + (h[7] || 'webp') + '" alt="" draggable="false" style="width:' + d.w.toFixed(1) + 'px;height:' + d.h.toFixed(1) + 'px">' +
      (window.candlesFor ? window.candlesFor(h[0], d.w, d.h, K) : '') +
      '<span class="tag" aria-hidden="true">' + h[5] + '<small>' + h[6] + '</small></span></div>';
  }
  // the room's own drawings of the key on its hook and the brush on its cord, in room pixels, scaled by F
  var ART = {
    key: '<svg style="left:14px;top:-8px" width="20" height="30"><path d="M4 2 h12 v4 h-12z" fill="#5e4a2a"/><path d="M10 6 v10 c0 6 -6 6 -6 1" stroke="#7a6436" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>' +
      '<img src="img/ui/ui_rijks_bk-kog-2264.webp" alt="" draggable="false" style="width:92px;left:-23px;top:38.9px;transform:rotate(-85deg)">',
    brush: '<i class="nail" style="left:39px;top:-4px"></i>' +
      '<svg style="left:30px;top:-1px" width="30" height="30"><path d="M12.5 1 C9 6 9 12 12 16 M12.5 1 C16 6 16 12 13 16" stroke="#5a4a2e" stroke-width="1.2" fill="none"/></svg>' +
      '<img src="img/ui/ui_rijks_bk-14913-ix-b.webp" alt="" draggable="false" style="width:105px;left:-14px;top:36px;transform:rotate(-119deg)">'
  };
  var doorMini = '';   // copied from the live cabinet once its SVG has been drawn
  function toolHTML(k) {
    var t = TOOL[k], hung;
    if (k === 'share') hung = '<img src="img/hang/' + P.mirror[0] + '.webp" alt="" draggable="false">';
    else if (k === 'loupe') hung = '<img src="img/ui/loupe.png" alt="" draggable="false">';
    else if (k === 'glass') hung = doorMini;
    else hung = '<span class="inner">' + ART[k] + '</span>';
    var note = k === 'share' ? '<small>' + P.mirror[5] + ', ' + P.mirror[6] + '</small>' : '';
    return '<div class="piece mtool ' + (k === 'loupe' ? 'inspect-tool' : k) + (t.direct ? ' viewtool' : '') + '" data-tool="' + k + '" tabindex="0" role="button" aria-label="' + t.name + ': ' + t.what + '">' +
      '<span class="tool-art">' + hung + '</span><span class="tool-name">' + t.name + '</span>' +
      (t.direct ? '' : '<span class="tag"><a href="#" class="act" data-tool="' + k + '">' + t.name + '</a><em>' + t.what + '</em>' + note + '</span>') + '</div>';
  }

  var wall = document.createElement('div');
  wall.id = 'mwall';
  var frame = document.createElement('div');
  frame.className = 'mframe';
  wall.appendChild(frame);
  frame.innerHTML = Object.keys(HANG).map(pieceHTML).join('') + TOOL_ORDER.map(toolHTML).join('');
  frame.appendChild(title);
  var consoleBox = document.createElement('div'); consoleBox.id = 'mconsole';
  var toolSpace = document.createElement('div'); toolSpace.className = 'mtoolspace';
  var toolFrame = document.createElement('div'); toolFrame.className = 'mtoolframe';
  toolSpace.appendChild(toolFrame); consoleBox.appendChild(toolSpace);
  frame.querySelectorAll('.mtool').forEach(function (p) { toolFrame.appendChild(p); });
  var settings = document.querySelector('.room');
  if (settings) {
    // The upper catalogue rows and the lower palette share the same outer edges as the tools.
    // The guide occupies the palette's spare right column rather than making another tapering row.
    var topSettings = document.createElement('div'); topSettings.className = 'settings-top';
    var paletteSettings = document.createElement('div'); paletteSettings.className = 'settings-palette';
    Array.from(settings.children).forEach(function (row) {
      (row.id === 'viewRow' || row.querySelector('#sets') ? topSettings : paletteSettings).appendChild(row);
    });
    settings.appendChild(topSettings); settings.appendChild(paletteSettings);
    consoleBox.appendChild(settings);
  }
  document.querySelector('main').appendChild(consoleBox);
  function copyDoorArt() {
    var original = document.querySelector('#doors .door:nth-child(2) svg') || document.querySelector('#doors .door svg');
    if (!original) return;
    toolFrame.querySelector('.glass .tool-art').innerHTML = original.outerHTML
      .replace(/id="([^"]+)"/g, 'id="$1-tool"').replace(/url\(#([^)]+)\)/g, 'url(#$1-tool)');
  }
  copyDoorArt();
  new MutationObserver(copyDoorArt).observe(document.getElementById('doors'), {childList:true,subtree:true});


  // the page's own tool buttons keep their handlers and stay, hidden, in the wall; the links in the labels press them
  var BTN = {};
  Object.keys(TOOL).forEach(function (k) {
    var b = document.getElementById(TOOL[k].id); if (!b) return;
    BTN[k] = b; b.hidden = true; b.style.setProperty('display', 'none', 'important'); frame.appendChild(b);
    var piece = toolFrame.querySelector('[data-tool="' + k + '"]');
    if (TOOL[k].direct) {
      var sync = function () {
        var pressed = b.getAttribute('aria-pressed') === 'true';
        piece.setAttribute('aria-pressed', String(pressed)); piece.setAttribute('aria-label', b.textContent);
        if (k === 'loupe') piece.querySelector('.tool-name').textContent = pressed ? 'Whole view' : 'Look closer';
      };
      new MutationObserver(sync).observe(b, {attributes:true,attributeFilter:['aria-pressed'],childList:true}); sync();
    }
    b.focus = function () { piece.focus(); };   // the share panel hands the focus back to its button when it closes
  });
  header.innerHTML = '';
  header.appendChild(wall);

  // the wall is drawn at the cabinet's scale
  var cab = document.getElementById('cab');
  function fit() {
    if (document.body.classList.contains('zoomed')) return;   // the reading glass draws the cabinet larger: keep the wall as it was
    var cw = (cab && cab.offsetWidth) || Math.min(header.offsetWidth, DESIGN_CAB);
    var s = cw / DESIGN_CAB;
    frame.style.transform = 'translateX(-50%) scale(' + s.toFixed(4) + ')';
    wall.style.height = Math.round(H * s) + 'px';

  }
  fit();
  addEventListener('resize', fit);
  if (window.ResizeObserver && cab) new ResizeObserver(fit).observe(cab);

  // a tap shows a piece's label; another tap, or a tap elsewhere, puts it away. On a tool, the link in the label acts.
  function closeAll(except) { document.querySelectorAll('#mwall .piece.on,#mconsole .piece.on').forEach(function (p) { if (p !== except) p.classList.remove('on'); }); }
  function handleClick(e) {
    if (document.getElementById('mcur')) return;   // the tap that drew the curtains is not a tap on the wall
    var a = e.target.closest('a.act');
    if (a) {
      e.preventDefault();
      var p0 = a.closest('.piece');
      if (!p0.classList.contains('on')) return;
      closeAll(null);
      if (BTN[a.dataset.tool]) BTN[a.dataset.tool].click();
      return;
    }
    var p = e.target.closest('.piece'); if (!p) return;
    if (TOOL[p.dataset.tool] && TOOL[p.dataset.tool].direct) { closeAll(null); BTN[p.dataset.tool].click(); return; }
    closeAll(p); p.classList.toggle('on');
  }
  frame.addEventListener('click', handleClick); toolFrame.addEventListener('click', handleClick);
  function handleKey(e) {
    if (e.target.closest('a.act')) return;
    var p = e.target.closest('.piece');
    if (p && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault(); p.click();
      var a = p.classList.contains('on') && p.querySelector('a.act'); if (a) a.focus();
    }
  }
  frame.addEventListener('keydown', handleKey); toolFrame.addEventListener('keydown', handleKey);
  document.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('#mwall .piece,#mconsole .piece')) closeAll(null); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAll(null); });
})();
