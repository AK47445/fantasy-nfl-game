/* Roll & Draft: a trading card you can hold. R.playCard(player, el) lifts the card el up to full size. Drag it and it follows
   your finger, tilting from where you hold it; let go and it springs back. A tap or a quick flick turns it over: the back
   has the player's season. Closing it puts it back on el. The card is moved with transforms only, so it stays smooth. */
(function () {
  'use strict';
  var R = window.RND; if (!R || !R.card) return;
  var esc = R.esc, box = document.createElement('div');
  box.className = 'modal pc-box'; box.id = 'cardBox'; box.hidden = true;
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Trading card');
  document.body.appendChild(box);
  var KEYS = ['x', 'y', 's', 'rx', 'ry']; // place, size, and the two ways it can turn
  var calm, from, el, shines, path, now, speed, to, hold = null, face, raf = 0, before = 0, closing = 0, moved = 0;

  // p.points is a season total when p.games says over how many games, and an average when it doesn't. p.week is [points or null, the week].
  function facts(p) {
    var f = [];
    if (p.week && p.week[0] != null) f.push([R.fmt(p.week[0]), p.week[1]]);
    if (p.games) f.push([R.fmt(p.points), 'points'], [R.fmt(p.points / p.games), 'average']);
    else if (p.points != null) f.push([R.fmt(p.points), 'average']);
    return f;
  }
  function seasonOf(p) {
    var now = (window.FNG_DATA || {}).season;
    return !p.season || p.season === now ? 'This season' : p.season + (window.RND_SPORT === 'nba' ? '-' + String(p.season + 1).slice(2) : '') + ' season';
  }
  function back(p) {
    var stats = (R.app.lineFor(p) || '').split(' · ').filter(Boolean), games = stats.filter(function (t) { return /^in /.test(t); })[0];
    var rows = stats.filter(function (t) { return t !== games; }).map(function (t) { return t.replace(/^long (\d+)$/, '$1 long').match(/^([\d.,\/]+) (.+)$/) || [t, '', t]; }).map(function (m) { return [m[1], m[2]]; }).concat(p.week ? facts(p).reverse() : facts(p)) // the week under the season
      .filter(function (r) { return !/^-/.test(r[0] || r[1]); }); // no negative numbers on the card
    games = games ? games.slice(3) : p.games ? p.games + ' game' + (p.games === 1 ? '' : 's') : '';
    return '<div class="tc-in' + (rows.length > 6 ? ' many' : '') + '"><img class="pc-logo" src="' + window.RND_LOGO(p.team) + '" alt=""><h2>' + esc(p.position === 'DST' ? R.teamName(p.team) : p.name) + '</h2><p>' + seasonOf(p) + (games ? ', ' + esc(games) : '') + '</p><ul>' +
      rows.map(function (r) { return '<li>' + (r[0] ? '<b>' + esc(r[0]) + '</b> ' : '') + esc(r[1]) + '</li>'; }).join('') + '</ul></div>';
  }
  function home() { // where the small card is, seen from the middle of the big one
    if (!from.isConnected) { // the live scores redrew it
      var k = from.getAttribute('data-open');
      from = [].filter.call(document.querySelectorAll('[data-open]'), function (x) { return k && x.offsetParent && x.getAttribute('data-open') === k; })[0] || from;
      copy();
    }
    var a = from.getBoundingClientRect(), b = el.offsetWidth;
    if (!a.width) return { x: 0, y: 0, s: .2 };
    return { x: a.left + a.width / 2 - innerWidth / 2, y: a.top + a.height / 2 - (el.offsetTop + el.offsetHeight / 2), s: isCard() ? a.width / b : Math.min(a.width / b, a.height / el.offsetHeight) };
  }
  function isCard() { return from.matches('.tc'); } // a small card, and not a row in a list
  // The small card itself, at full size on top of the big one. It fades in while the card flies home, so what lands is exactly what was there.
  function copy() {
    var old = el.querySelector('.pc-copy'), c, s, w = from.offsetWidth;
    if (old) old.remove();
    if (!isCard() || !w) return;
    c = document.createElement('div'); c.className = 'pc-copy' + (from.closest('.wk-bar,.oy') ? ' tiny' : '');
    s = from.cloneNode(true); s.className = s.className.replace(/ (deal|foil|d\d)\b/g, ''); s.style.visibility = ''; ['data-open', 'role', 'tabindex', 'aria-label'].forEach(function (a) { s.removeAttribute(a); });
    s.style.filter = getComputedStyle(from).filter.replace(/([\d.]+)px/g, function (m, n) { return n * el.offsetWidth / w + 'px'; });
    c.setAttribute('aria-hidden', 'true'); c.appendChild(s); el.firstChild.appendChild(c);
  }
  function draw() {
    el.style.transform = 'translate3d(' + now.x + 'px,' + now.y + 'px,0) scale(' + now.s + ') perspective(1100px) rotateX(' + now.rx + 'deg) rotateY(' + now.ry + 'deg)';
    // only the side facing you is shown. Safari ignores backface-visibility here and showed the back in mirror writing
    var front = Math.cos(now.ry * Math.PI / 180) >= 0;
    el.firstChild.style.visibility = front ? '' : 'hidden'; el.lastChild.style.visibility = front ? 'hidden' : '';
    var tilt = Math.max(-40, Math.min(40, now.ry - face));
    shines.forEach(function (i, k) { i.style.transform = 'translate3d(' + (k ? -1 : 1) * tilt * 1.6 + '%,' + now.rx * 1.6 + '%,0)'; });
  }
  function run() { if (!raf && !box.hidden) { before = 0; raf = requestAnimationFrame(frame); } }
  function frame(t) {
    raf = 0; if (box.hidden) return;
    if (closing) { // one even move that ends exactly on the small card
      if (!path) path = { t: t, from: Object.assign({}, now) };
      var k = calm ? 1 : Math.min(1, (t - path.t) / 340), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2;
      KEYS.forEach(function (n) { now[n] = path.from[n] + (to[n] - path.from[n]) * e; });
      draw();
      if (k < 1) raf = requestAnimationFrame(frame); else R.dropCard();
      return;
    }
    var dt = Math.min(.032, before ? (t - before) / 1000 : .016), busy = false; before = t;
    if (hold) { // moving fast tips it over a little more
      to.ry = face + hold.px * 34 + Math.max(-26, Math.min(26, speed.x * .016));
      to.rx = -hold.py * 28 - Math.max(-22, Math.min(22, speed.y * .014));
      if (calm) { to.ry = face; to.rx = 0; }
    }
    KEYS.forEach(function (k) {
      var stiff = hold && (k === 'x' || k === 'y') ? 1100 : 210, damp = 2 * Math.sqrt(stiff) * (hold ? 1 : .62), d = to[k] - now[k];
      if (calm) { now[k] = to[k]; speed[k] = 0; return; }
      for (var i = 0; i < 2; i++) { speed[k] += ((to[k] - now[k]) * stiff - speed[k] * damp) * dt / 2; now[k] += speed[k] * dt / 2; }
      if (Math.abs(d) > (k === 's' ? .002 : .1) || Math.abs(speed[k]) > (k === 's' ? .01 : 1)) busy = true; else { now[k] = to[k]; speed[k] = 0; }
    });
    draw();
    if (busy || hold) raf = requestAnimationFrame(frame);
  }
  function rest() { to.x = to.y = to.rx = 0; to.s = 1; to.ry = face; run(); }
  function flip(way) { face += way * 180; rest(); }

  R.playCard = function (p, small) {
    if (!box.hidden) return;
    calm = matchMedia('(prefers-reduced-motion: reduce)').matches; from = small; face = 0; hold = null; closing = 0;
    var line = R.app.lineFor(p), top = facts(p)[0], name = p.position === 'DST' ? R.teamName(p.team) : p.name;
    box.innerHTML = '<button class="x pc-x" type="button" aria-label="Close">×</button><div class="pc" tabindex="0" role="button" aria-label="' + esc(name + facts(p).map(function (f) { return ', ' + f[0] + ' ' + f[1]; }).join('') + (line ? '. This season: ' + line : '') + '. Turn the card over') + '"><div class="pc-f">' +
      R.card(p, 'big', { big: true, extra: '<div class="pick-team">' + esc(R.teamName(p.team)) + '</div>' + (top ? '<div class="pick-pts"><b>' + top[0] + '</b>' + esc(top[1]) + '</div>' : '') }) + '</div><div class="pc-f pc-b"></div></div><p>Drag it around. Tap it to turn it over.</p>';
    el = box.querySelector('.pc');
    var front = el.querySelector('.tc'), b = document.createElement('div');
    b.className = 'tc big'; b.setAttribute('style', front.getAttribute('style')); b.innerHTML = back(p);
    el.lastChild.appendChild(b);
    el.classList.toggle('row', !isCard());
    shines = [].map.call(el.querySelectorAll('.tc-in'), function (x) { var i = document.createElement('i'); i.className = 'pc-shine'; x.appendChild(i); return i; });
    box.hidden = false; box.classList.add('on'); document.documentElement.classList.add('card-open');
    copy();
    var h = home();
    now = calm ? { x: 0, y: 0, s: 1, rx: 0, ry: 0 } : { x: h.x, y: h.y, s: h.s, rx: 0, ry: -180 }; speed = { x: 0, y: 0, s: 0, rx: 0, ry: 0 }; to = {};
    if (isCard()) from.style.visibility = 'hidden'; // a row in a list stays where it is
    draw(); rest();
    el.focus({ preventScroll: true });
  };
  function close() {
    if (box.hidden || closing) return;
    var h = home(); hold = path = null; face = Math.round(face / 360) * 360;
    to = { x: h.x, y: h.y, s: h.s, rx: 0, ry: face }; box.classList.remove('on');
    closing = setTimeout(R.dropCard, 900); // only if the browser stops drawing
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    run();
  }
  R.dropCard = function () { // at once, for when the page under it changes
    if (box.hidden) return;
    clearTimeout(closing); closing = 0; hold = null;
    from.style.visibility = ''; document.documentElement.classList.remove('card-open');
    box.hidden = true; box.classList.remove('on'); box.innerHTML = '';
    if (from.isConnected && from.offsetParent) from.focus({ preventScroll: true });
  };

  // every player marked with opens(p): tap, Enter or Space
  function openFrom(e) {
    var x = e.target.closest('[data-open]'), p = x && R.opened(x.getAttribute('data-open'));
    if (!p || x.closest('.playing')) return; // while the results play, a tap moves them along
    e.preventDefault(); R.playCard(p, x);
  }
  document.addEventListener('click', openFrom);
  document.addEventListener('keydown', function (e) { if (box.hidden && !e.repeat && (e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-open]')) openFrom(e); });

  box.addEventListener('pointerdown', function (e) {
    if (closing || hold || e.button || !e.target.closest('.pc')) return;
    var r = el.getBoundingClientRect();
    hold = { id: e.pointerId, x: e.clientX - now.x, y: e.clientY - now.y, x0: e.clientX, y0: e.clientY, t: Date.now(), far: 0,
      px: Math.max(-.5, Math.min(.5, (e.clientX - r.left) / r.width - .5)), py: Math.max(-.5, Math.min(.5, (e.clientY - r.top) / r.height - .5)) };
    try { el.setPointerCapture(e.pointerId); } catch (x) {}
    to.s = 1.04; run();
  });
  box.addEventListener('pointermove', function (e) {
    if (closing || !el || box.hidden) return;
    if (hold && e.pointerId === hold.id) {
      hold.far = Math.max(hold.far, Math.hypot(e.clientX - hold.x0, e.clientY - hold.y0));
      to.x = e.clientX - hold.x; to.y = e.clientY - hold.y; run();
    } else if (!hold && e.pointerType === 'mouse' && !calm) { // a mouse passing over it tips it too
      var over = e.target.closest('.pc'), r = el.getBoundingClientRect();
      to.ry = face + (over ? ((e.clientX - r.left) / r.width - .5) * 30 : 0); to.rx = over ? -((e.clientY - r.top) / r.height - .5) * 24 : 0; run();
    }
  });
  function drop(e) {
    if (!hold || e.pointerId !== hold.id) return;
    var h = hold, vx = speed.x; hold = null; moved = Date.now();
    if (e.type === 'pointerup' && h.far < 8 && Date.now() - h.t < 500) flip(h.px < 0 ? -1 : 1);
    else if (e.type === 'pointerup' && Math.abs(vx) > 1300) flip(vx > 0 ? 1 : -1);
    else rest();
  }
  box.addEventListener('pointerup', drop); box.addEventListener('pointercancel', drop);
  box.addEventListener('click', function (e) {
    if (e.target.closest('.pc-x') || !e.target.closest('.pc') && Date.now() - moved > 300) close(); // letting go outside the card isn't a tap on the background
  });
  document.addEventListener('keydown', function (e) {
    if (box.hidden) return;
    if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); } // only the card, not the box under it
    else if ((e.key === 'Enter' || e.key === ' ') && document.activeElement === el) { e.preventDefault(); if (!e.repeat && !closing) flip(1); }
  }, true);
})();
