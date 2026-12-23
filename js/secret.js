/* The crowned key loads the passage only when approached. */
(() => {
  if (!document.documentElement.classList.contains('roommode')) return;
  // The standalone passage already handles its own framed room.
  if (window.frameElement?.id === 'room' && parent.document.querySelector('canvas#pass')) return;
  const piece = document.querySelector('#world .piece img[src*="met_190455"]')?.closest('.piece');
  if (!piece) return;

  const hit = document.createElement('span');
  hit.style.cssText = 'position:absolute;inset:-18px -12px -45px -8px';
  piece.append(hit);
  for (const el of [piece, hit, ...piece.querySelectorAll('img')])
    el.style.setProperty('cursor', 'url("img/cursor/pointer.svg") 8 8,pointer', 'important');
  piece.setAttribute('role', 'button');
  piece.tabIndex = 0;

  let loading, pending;
  function load() {
    if (!loading) loading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '../wunderkammer-dot/js/door.js';
      script.onload = () => window.__door?.prepare ? resolve(window.__door) : reject();
      script.onerror = () => { script.remove(); reject(); };
      document.head.append(script);
    }).catch(() => { loading = null; });
    return loading;
  }
  const warm = () => load().then(door => door?.prepare()).catch(() => {});
  async function enter() {
    if (pending || document.body.classList.contains('zoomed')) return;
    const request = pending = {};
    const door = await load();
    if (pending !== request) return;
    pending = null;
    door?.begin(piece);
  }
  addEventListener('keydown', e => { if (e.key === 'Escape') pending = null; }, true);
  piece.addEventListener('pointerenter', warm);
  piece.addEventListener('focus', warm);
  piece.addEventListener('click', enter);
  piece.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) enter();
    }
  });
})();
