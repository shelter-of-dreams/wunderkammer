/* Three presents on the floor. Untied, the lid comes off and the thing rises out at its own size; then it is laid in a Christmas
   card that tells its story. Ten things in all: each box works through its own list, one further every time it is opened.
   The room keeps Christmas in turn (window.NOEL_ACT, kept in curio-noel-v1): whichever box is opened first holds the stag's
   wreath, which flies to its head while the wall takes the red; the second holds the carol, which goes onto the gramophone;
   the third and every one after, a gift. */
(function () {
  'use strict';
  if (!window.NOEL || !document.documentElement.classList.contains('roommode')) return;   // at Christmas, in the room only
  var HERE = 'img/xmas/', CM = 2.4, FLOOR = 868, KEY = 'curio-gifts-v1', AKEY = 'curio-noel-v1', EKEY = 'curio-noel-boxes';
  // NOEL_ACT: 0 nothing yet, 1 the wreath, 2 the carol, 3 a first gift. Until then the boxes emptied stay open and empty (EKEY)
  var emptied = []; try { emptied = JSON.parse(localStorage.getItem(EKEY)) || []; } catch (e) {}
  function setAct(n) { window.NOEL_ACT = n; try { localStorage.setItem(AKEY, n); } catch (e) {} if (window.__gifts) window.__gifts.forEach(function (o) { o.label(); }); }
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]reduced\b/.test(location.search);
  // x: left edge in the room; w, h: the box; top, lid, bow: as cut by 사진상자.py from photographs of 1830s bandboxes (Cooper Hewitt), at their own size; lean: the side the lid is propped on
  var SHAPE = {"stag": {"base": [1.58, 88.96], "w": 91.17, "h": 74.5, "lid": 17.17, "bow": 9.0, "pad": 6.0, "rim": 13.31, "ul": 13.56},
    "squirrel": {"base": [1.46, 104.42], "w": 106.83, "h": 89.67, "lid": 21.33, "bow": 9.0, "pad": 6.0, "rim": 16.1, "ul": 16.75},
    "damask": {"base": [1.82, 78.13], "w": 80.33, "h": 70.83, "lid": 18.67, "bow": 9.0, "pad": 6.0, "rim": 15.36, "ul": 12.86}};
  var A = ['diana', 'eye', 'bottle'], B = ['ball', 'jug', 'rattle', 'nut'], C = ['netsuke', 'vinaigrette', 'ship'];
  var BOXES = [
    { k: 'stag', x: 358, lean: 1, has: A },
    { k: 'squirrel', x: 1031, lean: -1, has: B },
    { k: 'damask', x: 1176, lean: 1, has: C }];
  BOXES.forEach(function (b) { var m = SHAPE[b.k]; for (var i in m) b[i] = m[i]; });
  // cm: height of the picture, in life. en / ko: title, date, story, how (what to do with it), made, material, size
  var G = {
    diana: { id: 193623, cm: 37.5, gal: 520, credit: 'Gift of J. Pierpont Morgan, 1917 (17.190.746)', size: '37.5 × 24.1 cm',
      en: ['Diana and the Stag', 'about 1620', 'Wound with a key, she rolled along the table on hidden wheels. Where she stopped, the nearest guest had to lift the stag, take off its head and drink what was inside. About twenty of her kind are known.', '', 'Joachim Friess, Augsburg', 'Silver, partly gilt, enamel and jewels; iron and wood inside'],
      ko: ['사슴을 탄 디아나', '1620년경', '열쇠로 태엽을 감으면 안쪽에 숨겨진 바퀴로 식탁 위를 움직입니다. 멈춘 곳에서 가장 가까운 손님이 사슴을 들어 머리를 떼고, 몸통에 든 술을 마셔야 했습니다. 이런 형태의 자동인형은 현재 스무 점쯤 알려져 있습니다.', '', '요아힘 프리스, 아우크스부르크', '은(일부 금도금), 에나멜, 보석, 속은 쇠와 나무'] },
    eye: { id: 19568, cm: 6.4, gal: '099', credit: 'Dale T. Johnson Fund, 2024 (2024.227)', size: '6.4 × 4.6 cm',
      en: ['Lover’s eye locket', 'about 1840', 'A portrait of one eye and no more, so that only the wearer knew whose it was. The fashion is said to have begun when the Prince of Wales, later George IV, sent Maria Fitzherbert a picture of his own. This one looks down out of the clouds.', '', 'Probably Britain', 'Watercolour on ivory; gold, enamel, seed pearls, stones, hair'],
      ko: ['연인의 눈 로켓', '1840년경', '한쪽 눈만 그린 초상입니다. 누구의 눈인지는 지닌 사람만 알았습니다. 훗날 조지 4세가 된 영국 왕세자가 마리아 피츠허버트에게 자기 눈 그림을 보낸 데서 유행이 시작됐다고 합니다. 이 눈은 구름 사이에서 내려다봅니다.', '', '영국으로 추정', '상아에 수채, 금, 에나멜, 작은 진주, 보석, 머리카락'] },
    bottle: { id: 546079, cm: 15, gal: 130, credit: 'Gift of Mrs. Edward S. Harkness, 1940 (40.9.5)', size: '15 × 11.8 × 7.7 cm',
      en: ['New Year’s bottle', '664–332 BC', 'In Egypt the year turned when the Nile began to flood, and flasks like this were given as presents. They are thought to have held water from the river. Many are inscribed with good wishes for the year to come.', '', 'Egypt', 'Faience'],
      ko: ['새해 병', '기원전 664~332년', '이집트의 새해는 나일강이 넘치기 시작할 때 왔고, 그때 이런 병을 선물했습니다. 안에는 나일강 물을 담았으리라 짐작합니다. 새해의 복을 비는 글을 새긴 병도 많습니다.', '', '이집트', '파이앙스(석영 가루를 주원료로 빚어 유약을 입힌 재료)'] },
    ball: { id: 196666, cm: 16, gal: '', credit: 'The Sylmaris Collection, Gift of George Coe Graves, 1930 (30.120.277)', size: '지름 14 cm|14 cm across',
      en: ['Glass ball', '18th–19th century', 'The museum calls it simply a ball. Glass balls like it were hung in windows to turn away evil and bad luck, and came to be known as witch balls. The name may once have been “watch ball”, since they kept watch over the house.', '', '', 'Glass, copper'],
      ko: ['유리공', '18~19세기', '미술관 기록에는 그저 ‘공’이라고만 적혀 있습니다. 이런 유리공은 나쁜 기운과 불운을 쫓으려고 창가에 걸었고, 마녀의 공이라 불렸습니다. 집을 지켜 준다고 여겨, 원래는 ‘집을 지키는 공(watch ball)’이라고 불렀을지도 모릅니다.', '', '', '유리, 구리'] },
    jug: { id: 196568, cm: 17.8, gal: '', credit: 'Gift of Frank Stoner, 1930 (30.70.3)', size: '높이 17.8 cm|17.8 cm high',
      en: ['Puzzle jug', '18th century', 'The verse on its belly bets that you cannot drink without spilling, and the neck is cut full of holes to make sure of it. Jugs like this were a joke for the inn.', 'The trick: a hidden tube runs up the handle and round the rim. Stop every spout but one, feel under the handle for one more hole, and suck.', '', 'Tin-glazed earthenware'],
      ko: ['수수께끼 주전자', '18세기', '몸통에 적힌 시는 흘리지 않고 마실 수 있겠느냐며 내기를 겁니다. 목에는 구멍을 숭숭 뚫어 놓아, 마시면 흘릴 수밖에 없게 했습니다. 주막에서 손님을 놀리던 물건입니다.', '비결: 손잡이와 테두리 속에 관이 숨어 있습니다. 주둥이를 하나만 남기고 막고, 손잡이 밑을 더듬어 숨겨진 구멍을 하나 더 찾고, 그 구멍도 막은 뒤 열어 둔 주둥이로 빨아 마십니다.', '', '주석 유약 도기'] },
    rattle: { id: 2255, cm: 15.6, gal: 704, credit: 'Rogers Fund, 1947 (47.70)', size: '길이 15.6 cm|15.6 cm long',
      en: ['Rattle, whistle and bells', '1755–68', 'Bells to shake, a whistle to blow and a branch of coral to bite on. Since ancient times coral had been thought to keep off sickness and evil, so this was toy, teether and charm in one, made in gold for a very lucky baby.', '', 'Nicholas Roosevelt, New York', 'Gold, coral'],
      ko: ['딸랑이·호루라기·방울', '1755~68년', '방울은 흔들어 소리를 내고, 호루라기는 불고, 산호 가지는 이가 날 때 깨물도록 만든 물건입니다. 산호는 예부터 병과 악귀를 막는다고 여겼으니 장난감이자 치발기이자 부적입니다. 그것도 무척 복 많은 아기를 위해 금으로 만든 물건입니다.', '', '니컬러스 루스벨트, 뉴욕', '금, 산호'] },
    nut: { id: 468742, cm: 8.7, gal: 307, credit: 'Gift of Irwin Untermyer, 1968 (68.141.1)', size: '14 × 4.5 × 1.6 cm',
      en: ['Nutcracker', 'early 15th century', 'Six hundred years old, and it would still do its work tonight. Little beasts cling to the place where the arms cross, with the best view of every nut.', '', 'Germany or the southern Netherlands', 'Copper alloy'],
      ko: ['호두까기', '15세기 초', '육백 살이 넘었지만 오늘 밤에도 제 일을 할 것 같습니다. 두 팔이 엇갈리는 자리에 작은 짐승들이 매달려, 깨지는 호두를 가장 가까이서 구경합니다.', '', '독일 또는 남네덜란드', '구리 합금'] },
    netsuke: { id: 59897, cm: 3.2, gal: '', credit: 'Gift of Mrs. Russell Sage, 1910 (10.211.261)', size: '3.2 × 4.8 × 2.5 cm',
      en: ['Daruma, a mermaid and an octopus', '19th century', 'Daruma, the monk who is said to have sat in meditation for nine years until he lost the use of his legs, has broken off to scold a mermaid for pouring sake for an octopus. All of it is under five centimetres wide, and hung as a toggle from a belt.', '', 'Japan', 'Ivory'],
      ko: ['달마와 인어와 문어', '19세기', '아홉 해 동안 좌선하다 다리를 쓰지 못하게 되었다는 승려 달마가 명상을 멈추고, 문어에게 사케를 따라 주는 인어를 나무라고 있습니다. 이 소동이 모두 너비가 5cm도 안 되는 상아 조각에 담겨 있습니다. 허리띠에 매단 물건이 빠지지 않도록 끈을 고정하는 장식입니다.', '', '일본', '상아'] },
    vinaigrette: { id: 207463, cm: 1.9, gal: '', credit: 'Gift of Herbert K. Reis, in memory of Rose-Frances K. Reis, 1983 (1983.575.56)', size: '길이 2.5 cm|2.5 cm long',
      en: ['Vinaigrette', '1811', 'Not for salad. Boxes like this held a scrap of sponge soaked in scented vinegar, under a pierced inner lid. One sniff covered the smell of the street, or brought round someone who had fainted.', '', 'William Pugh', 'Silver, agate'],
      ko: ['비네그레트', '1811년', '샐러드에 뿌리는 것이 아닙니다. 이런 상자에는 구멍 뚫린 속뚜껑 아래 향을 낸 식초를 적신 해면이 들어 있었습니다. 그 향을 한 번 맡아 거리의 악취를 가리거나, 기절한 사람이 정신을 차리게 했다고 합니다.', '', '윌리엄 퓨', '은, 마노'] },
    ship: { id: 197151, cm: 11.1, gal: '', credit: 'The Friedsam Collection, Bequest of Michael Friedsam, 1931 (32.100.312)', size: '11.1 × 9.5 cm',
      en: ['Pendant in the form of a ship', 'probably late 19th century', 'It looks like a jewel of the 1500s and is some three hundred years younger. Alfred André of Paris mended old treasures and made new ones so well that six of his “Renaissance” jewels hung in the National Gallery in Washington for decades before they were found out.', '', 'Alfred André, Paris', 'Gold, enamel, gems, a baroque pearl, rock crystal'],
      ko: ['배 모양 펜던트', '19세기 말로 추정', '1500년대 보석처럼 보이지만 삼백 년쯤 어립니다. 파리의 알프레드 앙드레는 옛 보물을 고치면서 새 보물도 감쪽같이 만들었습니다. 그가 만든 ‘르네상스’ 보석 여섯 점은 후대에 만든 작품이라는 사실이 드러나기 전까지, 수십 년 동안 워싱턴 국립미술관에 르네상스 시대의 진품으로 전시되어 있었습니다.', '', '알프레드 앙드레, 파리', '금, 에나멜, 보석, 바로크 진주, 수정'] }
  };
  var ko = document.documentElement.lang === 'ko', L = ko ? 'ko' : 'en', t = function (e, k) { return ko ? k : e; };
  function el(tag, cls, par) { var e = document.createElement(tag); if (cls) e.className = cls; if (par) par.appendChild(e); return e; }
  function pic(cls, src, css, par) { var i = el('img', cls, par); i.alt = ''; i.draggable = false; i.src = HERE + src; i.style.cssText = css; return i; }
  function go(e, frames, ms, delay, ease) { return e.animate(frames, { duration: calm ? 1 : ms, delay: calm ? 0 : delay || 0, easing: ease || 'ease', fill: 'both' }).finished.catch(function () {}); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  var idx = {}; try { idx = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  var shown = null;

  function Box(b, world) {
    var s = { b: b, open: false, busy: false }, at = 'px;', w = b.w, h = b.h;
    var btn = s.el = el('button', 'gift', world); btn.type = 'button'; btn.dataset.k = b.k; btn.style.cssText = 'left:' + b.x + 'px;top:' + (FLOOR - h) + 'px;width:' + w + 'px;height:' + h + 'px';
    el('span', 'foot', btn);
    var back = pic('g-back', 'box/' + b.k + '_back.webp', 'left:0;bottom:0;width:' + w + 'px;height:' + h + at, btn);
    var lid = pic('g-lid', 'box/' + b.k + '_lid.webp', 'left:0;top:0;width:' + w + 'px;height:' + b.lid + at, btn);
    var well = el('span', 'well', btn), thing = s.thing = el('img', 'thing', well); thing.alt = '';
    pic('', 'box/' + b.k + '_front.webp', 'left:0;bottom:0;width:' + w + 'px;height:' + h + at, btn);
    lid.style.transformOrigin = '50% ' + b.ul / 2 + 'px'; lid.style.zIndex = 1; btn.lastChild.style.zIndex = 0;
    var cord = pic('g-cord', 'box/' + b.k + '_cord.webp', 'left:' + -b.pad + 'px;bottom:0;width:' + (w + 2 * b.pad) + 'px;height:' + (h + b.bow) + 'px;z-index:2;transform-origin:50% 100%', btn);
    var loose = pic('g-loose', 'box/' + b.k + '_loose.webp', 'left:' + -w * .01 + 'px;bottom:-6px;width:' + w * 1.02 + 'px;z-index:3', btn), tag = el('span', 'tag', btn);
    // only what can be seen is drawn: shut, the inside and the fallen string; open, the knot
    function parts(open) { back.style.visibility = loose.style.visibility = open ? '' : 'hidden'; cord.style.visibility = ''; }
    function label() { var n = s.empty ? (window.NOEL_ACT >= 3 ? t('An empty box: tie it up again', '빈 상자: 새 선물로 다시 포장하기') : t('An empty box', '빈 상자')) : s.open ? G[s.g][L][0] : t('A present', '선물'); tag.textContent = n; btn.setAttribute('aria-label', s.open ? n : t('A present: untie it', '선물: 끈을 풀어 열기')); }
    // the thing stands in the box with its foot a little under the rim; a tall one is sunk deeper
    function seat() { var H = G[s.g].cm * CM; return -(h - b.rim - Math.min((h - b.rim) * .6, H * .24)); }
    s.load = function () {
      // each visitor finds a box's things in an order of their own, shuffled once and kept
      var O = idx.order = idx.order || {};
      if (!O[b.k] || O[b.k].length !== b.has.length) { var o = b.has.map(function (_, i) { return i; }); for (var i = o.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = o[i]; o[i] = o[j]; o[j] = x; } O[b.k] = o; try { localStorage.setItem(KEY, JSON.stringify(idx)); } catch (e) {} }
      s.g = b.has[O[b.k][(idx[b.k] || 0) % b.has.length]]; var g = G[s.g]; thing.src = HERE + g.id + '.webp'; thing.style.height = g.cm * CM + 'px'; thing.style.visibility = 'hidden';
      [lid, cord, loose, thing].forEach(function (e) { e.getAnimations().forEach(function (a) { a.cancel(); }); }); lid.style.zIndex = 1; s.open = false; parts(false); label();
    };
    s.show = function (on) { thing.style.visibility = on ? 'visible' : 'hidden'; };
    function propped() {
      var a = 66 * Math.PI / 180, hb = h - b.rim + 1, d = hb / Math.tan(a), c = Math.cos(a), n = Math.sin(a), ha = b.ul / 2, edge = b.lean > 0 ? b.base[1] : b.base[0];
      var fx = edge + b.lean * (d + 1), px = fx + b.lean * (-w / 2 * c + ha * n), py = h - (w / 2 * n + ha * c), dx = px - w / 2, dy = py - b.ul / 2;
      return 'translate(' + dx + 'px,' + dy + 'px) rotate(' + 66 * b.lean + 'deg)';
    }
    // an emptied box, as it was left: open, its lid propped against it, the string fallen
    s.leftOpen = function () { parts(true); cord.style.visibility = 'hidden'; loose.style.opacity = 1; lid.style.transform = propped(); s.open = s.empty = true; label(); };
    async function untie(H, slow) {
      // the lid is propped against the box: one end on the floor, its underside resting on the rim
      var gift = !H; H = H || G[s.g].cm * CM; var end = propped();
      parts(true);
      go(loose, [{ opacity: 0 }, { opacity: 1 }], 160, 330);
      await go(cord, [{ transform: 'none', opacity: 1 }, { transform: 'scale(1.03,.97)', opacity: 1, offset: .25 }, { transform: 'scale(1.12,.1)', opacity: 1, offset: .9 }, { transform: 'scale(1.14,.06)', opacity: 0 }], 520, 0, 'cubic-bezier(.5,0,.8,.6)'); cord.style.visibility = 'hidden';
      var lift = 'translate(' + b.lean * 5 + 'px,' + -(h * .42) + 'px) rotate(' + b.lean * 5 + 'deg)';
      go(lid, [{ transform: 'none' }, { transform: lift, offset: .42, easing: 'ease-in-out' }, { transform: end }], 950, 60, 'ease-out');
      s.show(true); await thing.decode().catch(function () {});
      await go(thing, [{ transform: 'translate(-50%,' + (H - h * .8) + 'px)' }, { transform: 'translate(-50%,' + -(h + 8) + 'px)', offset: .8 }, { transform: 'translate(-50%,' + -(h + 6) + 'px)' }], slow ? 1300 : 1100, slow ? 220 : 480, slow ? 'cubic-bezier(.25,.1,.3,1)' : 'cubic-bezier(.3,.1,.3,1)');
      s.open = true; if (!gift) return; idx[b.k] = (idx[b.k] || 0) + 1; try { localStorage.setItem(KEY, JSON.stringify(idx)); } catch (e) {}
      label();
    }
    // the first two boxes opened: what is in them goes where it belongs, and the box is left open and empty
    async function act(n) {
      var A = n === 1 ? Wreath() : Disc(); if (!A) return false;
      // in the box it rises no wider than the box, so nothing shows past its sides; it takes its own size on the way
      var hIn = Math.min(A.h, w * .86 / A.ar);
      thing.src = A.src; thing.style.height = hIn + 'px'; thing.style.visibility = 'hidden';
      await untie(hIn, true); await A.fly(thing, function () { s.show(false); });
      s.empty = true; emptied.push(b.k); try { localStorage.setItem(EKEY, JSON.stringify(emptied)); } catch (e) {}
      setAct(n); return true;
    }
    s.press = async function () {
      if (shown || window.__gifts.some(function (o) { return o.busy; })) return; s.busy = true;   // one box at a time: two at once would both take the same step
      // an emptied box is tied up again, with a gift inside, only once a gift has come out of another: until then the next
      // thing is in a box not yet opened
      if (s.empty) { if (window.NOEL_ACT >= 3) { s.empty = false; s.load(); } }
      else if (!s.open && window.NOEL_ACT < 2 && await act(window.NOEL_ACT + 1)) {}
      else { if (!s.open) await untie(); if (window.NOEL_ACT < 3) setAct(3); Card(s); }
      s.busy = false;
    };
    s.rest = function () { var T = getComputedStyle(thing).transform; s.show(true); go(thing, [{ transform: T }, { transform: 'translate(-50%,' + seat() + 'px)' }], 420, 0, 'ease-in-out'); };
    btn.onclick = s.press; s.label = label; s.load(); if (window.NOEL_ACT < 3 && emptied.indexOf(b.k) >= 0) s.leftOpen(); return s;
  }

  // ---------- the card ----------
  function Card(s) {
    var g = G[s.g], d = g[L], size = g.size.split('|')[ko ? 0 : 1] || g.size.split('|')[0], m = el('div', calm ? 'xm calm' : 'xm'), url = 'https://www.metmuseum.org/art/collection/search/' + g.id;
    function row(k, v) { return v ? '<dt>' + k + '</dt><dd>' + esc(v) + '</dd>' : ''; }
    m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', d[0]);
    m.innerHTML = '<div class="xbook shut"><div class="xpage xright"><div class="xtext"><div class="mid"><p class="to">' + t('To whoever untied the string,', '이 상자를 연 당신에게') + '</p><p>' + esc(d[2]) + '</p>' + (d[3] ? '<p class="how">' + esc(d[3]) + '</p>' : '') +
      '<dl>' + row(t('Origin', '제작지'), d[4]) + row(t('Material', '재질'), d[5]) + row(t('Size', '크기'), size) + row(t('Kept at', '소장처'), 'The Metropolitan Museum of Art, New York') + row(t('On view', '전시'), g.gal ? 'Gallery ' + g.gal : t('Not currently on view', '현재 전시하지 않음')) +
      '<dt>' + t('Record', '기록') + '</dt><dd><a href="' + url + '" target="_blank" rel="noopener">' + t('The museum’s record', '미술관 기록') + '</a></dd></dl>' +
      '<p class="lic">' + t('Public domain', '퍼블릭 도메인') + ' · ' + esc(g.credit) + '</p><div class="xacts"><button type="button" data-a="x">' + t('Close the card', '카드 닫기') + '</button><button type="button" data-a="again">' + t('Tie up the box again, with something else inside', '새 선물로 다시 포장하기') + '</button></div></div></div></div>' +
      '<div class="xleaf"><div class="xpage xcover"><img src="' + HERE + 'holly.webp" alt=""><b>A Merry Christmas</b><i>from the Cabinet of Curiosities</i></div><div class="xpage xin"><div class="xslot"></div><div><h2>' + esc(d[0]) + '</h2><p>' + esc(d[1]) + '</p></div></div></div></div>';
    document.body.appendChild(m); shown = m;
    var book = m.firstChild, slot = m.querySelector('.xslot'), r0 = s.thing.getBoundingClientRect(), ar = s.thing.naturalWidth / s.thing.naturalHeight;
    var fly = el('img', 'xfly', document.body); fly.src = s.thing.src; fly.alt = ''; s.show(false);
    // where it lies on the left-hand page once the card is open (worked out from the page, which is still folded)
    function place() { var B = book.getBoundingClientRect(), W = B.width / 2, x0 = innerWidth / 2 - W, y0 = innerHeight / 2 - B.height / 2, sw = W - 84, sh = slot.offsetHeight - 14, k = Math.min(sw / ar, sh, 400), hh = k; return { h: hh, w: hh * ar, x: x0 + (W - hh * ar) / 2, y: y0 + 42 + (sh - hh) / 2 }; }
    function tf(r, p) { return 'translate(' + r.x + 'px,' + r.y + 'px) scale(' + r.height / p.h + ')'; }
    var p = place(); fly.style.width = p.w + 'px'; fly.style.height = p.h + 'px'; fly.style.transform = tf({ x: r0.x, y: r0.y, height: r0.height }, p);
    var still = false, gone = false;
    (async function () {
      m.offsetWidth; m.classList.add('on');
      await new Promise(function (f) { setTimeout(f, calm ? 0 : 1050); }); if (gone) return;
      book.classList.remove('shut');
      await go(fly, [{ transform: tf(r0, p) }, { transform: 'translate(' + p.x + 'px,' + p.y + 'px)' }], 1150, 120, 'cubic-bezier(.45,.05,.25,1)'); if (gone) return;
      still = true; m.querySelector('[data-a=x]').focus({ preventScroll: true }); m.classList.add('ready');
    })();
    function refit() { if (!still) return; var q = place(); fly.getAnimations().forEach(function (a) { a.cancel(); }); fly.style.width = q.w + 'px'; fly.style.height = q.h + 'px'; fly.style.transform = 'translate(' + q.x + 'px,' + q.y + 'px)'; p = q; }
    async function close(again) {
      if (gone) return; gone = true; removeEventListener('keydown', key, true); removeEventListener('resize', refit);
      var now = getComputedStyle(fly).transform, r = s.thing.getBoundingClientRect(); m.classList.remove('on');
      await go(fly, [{ transform: now }, { transform: tf(r, p) }], 620, 0, 'cubic-bezier(.45,.05,.25,1)');
      fly.remove(); m.remove(); shown = null; if (again) s.load(); else s.rest(); s.el.focus({ preventScroll: true });
    }
    function key(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
      if (e.key === 'Tab') { var f = m.querySelectorAll('a,button'), i = [].indexOf.call(f, document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); } e.stopPropagation(); }
    addEventListener('keydown', key, true); addEventListener('resize', refit);
    ['pointerdown', 'pointermove', 'wheel'].forEach(function (n) { m.addEventListener(n, function (e) { e.stopPropagation(); }); });
    m.addEventListener('click', function (e) { e.stopPropagation(); var a = e.target.closest('button'); if (a) close(a.dataset.a === 'again'); else if (e.target === m) close(); });
  }
  // ---------- what the first two boxes hold ----------
  // flight: from the thing in the box to a place on the screen, over an arc; the flyer is a copy laid over the room
  function flight(from, src, to, ms, top) {
    // drawn at the size it leaves at (sharp), and brought to the size and shape it arrives at
    var r = from.getBoundingClientRect(), f = el('img', 'xfly', document.body); f.src = src; f.alt = '';
    f.style.width = r.width + 'px'; f.style.height = r.height + 'px';
    function at(x, y, sx, sy, a) { return 'translate(' + x + 'px,' + y + 'px) rotate(' + (a || 0) + 'deg) scale(' + sx + ',' + sy + ')'; }
    // a low arc: the middle of the way lifted by 'arc' px, no higher
    var kx = to.w / r.width, ky = to.h / r.height, km = (1 + kx) / 2, mx = (r.left + to.x) / 2 - r.width * km / 2 + to.w / 2, my = (r.top + to.y) / 2 - (top || 40);
    var anim = go(f, [{ transform: at(r.left, r.top, 1, 1) }, { transform: at(mx, my, km, km, -2), offset: .5 }, { transform: at(to.x, to.y, kx, ky) }], ms, 0, 'cubic-bezier(.45,.1,.35,1)');
    return { el: f, done: anim };
  }
  // the wreath, as it lies on the stag's photograph (cut by 화환만.py: left, top, width, height of the picture)
  function Wreath() {
    var img = document.querySelector('#world>.piece img[src*="wc_43853297"]'); if (!img) return null;
    var host = img.parentNode, B = [.0391, .2461, .9266, .2539], wW = host.offsetWidth * B[2], wH = host.offsetHeight * B[3];
    return { src: HERE + 'wreath.webp', h: wH, ar: wW / wH, fly: async function (thing, hide) {
      var S = window.__stag; if (S) S.rest();
      var R = host.getBoundingClientRect(), to = { x: R.left + R.width * B[0], y: R.top + R.height * B[1], w: R.width * B[2], h: R.height * B[3] };
      var F = flight(thing, thing.src, to, 2300, 60); hide(); await F.done;
      img.src = img.src.replace(/wc_43853297\.webp/, 'wc_43853297.noel.webp');
      if (S && S.wear) await S.wear('img/stag/stag_noel.webp').catch(function () {});
      F.el.remove();
      await new Promise(function (ok) { setTimeout(ok, calm ? 0 : 350); });
      if (window.noelWall) window.noelWall();
    } };
  }
  // the carol: a ten-inch record, drawn (as the gramophone is), standing on its edge in the box
  function Disc() {
    var G2 = window.Gramophone; if (!G2 || !G2.where) return null;
    var D = 25 * CM, c = document.createElement('canvas'), n = 256, x = c.getContext('2d'); c.width = c.height = n;
    var R = n / 2; x.translate(R, R);
    x.fillStyle = '#141110'; x.beginPath(); x.arc(0, 0, R - 1, 0, 7); x.fill();
    for (var i = 0; i < 46; i++) { x.strokeStyle = i % 2 ? 'rgba(255,240,220,.05)' : 'rgba(0,0,0,.35)'; x.beginPath(); x.arc(0, 0, R * .36 + i * R * .0135, 0, 7); x.stroke(); }
    var sh = x.createLinearGradient(-R, -R, R, R); sh.addColorStop(.35, 'rgba(255,245,230,0)'); sh.addColorStop(.5, 'rgba(255,245,230,.16)'); sh.addColorStop(.65, 'rgba(255,245,230,0)');
    x.fillStyle = sh; x.beginPath(); x.arc(0, 0, R - 1, 0, 7); x.fill();
    x.fillStyle = '#8c2a22'; x.beginPath(); x.arc(0, 0, R * .33, 0, 7); x.fill();
    x.strokeStyle = 'rgba(230,200,140,.7)'; x.lineWidth = 1.5; x.beginPath(); x.arc(0, 0, R * .29, 0, 7); x.stroke();
    x.fillStyle = '#e8d7b0'; x.beginPath(); x.arc(0, 0, R * .035, 0, 7); x.fill();
    return { src: c.toDataURL(), h: D, ar: 1, fly: async function (thing, hide) {
      G2.lift();
      var P = G2.where(), to = { x: P.x - P.w / 2, y: P.y - P.h / 2, w: P.w, h: P.h };
      var F = flight(thing, thing.src, to, 1800, 50); hide(); await F.done;
      await go(F.el, [{ opacity: 1 }, { opacity: 0 }], 300);
      F.el.remove(); G2.carol();
    } };
  }

  function mount() { var w = document.getElementById('world'); if (!w || document.querySelector('.gift')) return; if (window.NOEL_ACT < 3 && emptied.length >= BOXES.length) setAct(3); window.__gifts = BOXES.map(function (b) { return Box(b, w); }); }
  if (document.readyState === 'complete') setTimeout(mount, 200); else addEventListener('load', function () { setTimeout(mount, 200); });
})();
