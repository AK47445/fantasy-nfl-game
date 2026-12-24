/* Roll & Draft: which sport this page is playing, NFL or NBA. Loaded first, before the teams and the engine.
   The choice comes from ?sport= in the link, then the last one picked on this phone, then NFL.
   Switching sports reloads the page (RND_SPORT_SWITCH), so every file below sees one sport from the start.
   For the NBA it sets the roster rules the engine reads (FNG_RULES), and stands in for the football-only animations. */
(function () {
  'use strict';
  var q = null;
  try { q = new URLSearchParams(location.search).get('sport'); } catch (e) {}
  var saved = null;
  try { saved = localStorage.getItem('rnd-sport'); } catch (e) {}
  var sport = (q || saved || 'nfl').toLowerCase() === 'nba' ? 'nba' : 'nfl';
  try { localStorage.setItem('rnd-sport', sport); } catch (e) {}
  window.RND_SPORT = sport;
  var NBA = sport === 'nba';
  document.documentElement.setAttribute('data-sport', sport);
  // Safari (and every browser on iPhone) redraws the whole page on each frame of the color fade, which makes it stutter,
  // so there colors switch instantly and the slow drift between team colors is off.
  window.RND_WEBKIT = navigator.vendor === 'Apple Computer, Inc.' || /iP(hone|ad|od)/.test(navigator.userAgent);
  if (window.RND_WEBKIT) document.documentElement.classList.add('webkit');
  // The curtain: a plain screen with the new sport's ball spinning on it. It covers the old menu before the page reloads,
  // is already up when the new page first draws, and lifts once the new menu is ready, so nothing half-built is ever seen.
  var SPIN = 900, BALL = {
    nfl: '<g transform="rotate(-35 50 50)"><path d="M4 50C18 22 36 16 50 16s32 6 46 34C82 78 64 84 50 84S18 78 4 50z" fill="#8A4B2A"/><path d="M20 29.500q9 20.5 0 41M80 29.500q-9 20.5 0 41" fill="none" stroke="#fff" stroke-width="5"/><path d="M34 50h32M40 43v14M46.7 43v14M53.3 43v14M60 43v14" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/></g>',
    nba: '<circle cx="50" cy="50" r="44" fill="#E8772E"/><path d="M50 6v88M6 50h88M19 19q25 31 0 62M81 19q-25 31 0 62" fill="none" stroke="#2A1408" stroke-width="3.5"/>'
  };
  function curtain(to, bg, began, up) {
    var c = document.createElement('div');
    c.className = 'curtain' + (up ? ' up' : ''); c.setAttribute('aria-hidden', 'true'); c.style.background = bg;
    // the spin picks up from where the last page left it
    c.innerHTML = '<svg viewBox="0 0 100 100" style="animation-delay:-' + Math.max(0, Date.now() - began) % SPIN + 'ms">' + BALL[to] + '</svg>';
    document.documentElement.appendChild(c);
    return c;
  }
  // Just switched sports: no title screen again, straight back to the menu.
  try {
    var from = JSON.parse(sessionStorage.getItem('rnd-switch'));
    if (from) {
      sessionStorage.removeItem('rnd-switch');
      document.documentElement.classList.add('skip-intro'); window.RND_SKIP_INTRO = true;
      var cover = curtain(sport, from.bg, from.began, true), lifted = false;
      var lift = function () {
        if (lifted) return; lifted = true;
        cover.classList.add('lift'); setTimeout(function () { cover.remove(); }, 400);
      };
      // home.js calls this when the menu is built. Fonts get a moment to arrive, and two frames let the menu draw underneath.
      window.RND_MENU_READY = function () {
        var go = function () { requestAnimationFrame(function () { requestAnimationFrame(lift); }); };
        setTimeout(go, 1200);
        if (document.fonts) document.fonts.ready.then(go, go); else go();
      };
      setTimeout(lift, 8000); // whatever happens, never leave it covering the page
    }
  } catch (e) {}

  // Every file the game loads that belongs to one sport: [NFL path, NBA path]
  var FILES = {
    teams: ['web/teams.js?v=2', 'web/nba/teams.js?v=1'],
    players: ['web/players.js?v=2', 'web/nba/players.js?v=1'],
    seasons: ['web/data/seasons.js?v=5', 'web/nba/seasons.js?v=1'],
    lines: ['web/data/statlines.js?v=1', 'web/nba/statlines.js?v=1']
  };
  // Writes the script tag for one of FILES. The players file changes daily, so its address changes every hour.
  window.RND_LOAD = function (name, hourly) {
    document.write('<script src="' + src(name, NBA ? 1 : 0) + '"><\/script>');
  };

  var switching = false;
  window.RND_SPORT_SWITCH = function (to) {
    if (to === sport) return;
    if (switching) return; switching = true;
    var bg = getComputedStyle(document.body).backgroundColor, began = Date.now();
    try { localStorage.setItem('rnd-sport', to); sessionStorage.setItem('rnd-switch', JSON.stringify({ bg: bg, began: began })); } catch (e) {}
    var u = new URL(location.href);
    u.searchParams.delete('sport');
    var c = curtain(to, bg, began);
    c.offsetWidth; c.classList.add('up'); // measured first, so it fades in instead of appearing
    // Leaves once the curtain fully covers the menu. An address that didn't change (or has a #) needs reload to load again.
    setTimeout(function () {
      if (u.href === location.href) location.reload(); else location.replace(u.href);
    }, 240);
  };
  // Saved things that mean something different in each sport (daily results, stats) get their own names in the NBA.
  function src(k, i) { return FILES[k][i] + ((k === 'players' || k === 'lines') ? '&h=' + Math.floor(Date.now() / 36e5) : ''); }
  // This sport's data files start downloading together right now, instead of one after another as the page reaches them.
  Object.keys(FILES).forEach(function (k) {
    var l = document.createElement('link'); l.rel = 'preload'; l.as = 'script'; l.href = src(k, NBA ? 1 : 0);
    document.head.appendChild(l);
  });
  // Once the menu is up, quietly download the other sport's files into the cache, so switching doesn't wait on them.
  window.addEventListener('load', function () {
    setTimeout(function () {
      var other = NBA ? 0 : 1, list = Object.keys(FILES).map(function (k) { return src(k, other); });
      if (NBA) list.push('web/scenes.js?v=22', 'web/animals.js?v=8');
      list.forEach(function (u) { try { fetch(u, { credentials: 'same-origin' }).catch(function () {}); } catch (e) {} });
    }, 2000);
  });
  window.RND_KEY = function (k) { return NBA ? k.replace(/^rnd-/, 'rnd-nba-') : k; };
  window.RND_LOGO = function (t) { return NBA ? 'web/nba/logos/' + t + '.webp' : 'web/logos/' + t + '.webp'; };

  if (!NBA) return;
  // 8 spots, the usual fantasy basketball lineup: three guards, three forwards, a center, and a UTIL anyone can fill.
  // UTIL is called FLEX inside the engine, so everything built around FLEX works the same.
  window.FNG_RULES = {
    slots: ['G1', 'G2', 'G3', 'F1', 'F2', 'F3', 'C', 'FLEX'],
    eligible: { G: ['G1', 'G2', 'G3', 'FLEX'], F: ['F1', 'F2', 'F3', 'FLEX'], C: ['C', 'FLEX'] },
    stars: { G: 30, F: 30, C: 12 },
    labels: { G1: 'G', G2: 'G', G3: 'G', F1: 'F', F2: 'F', F3: 'F', FLEX: 'UTIL' }
  };
  // The roll animations and team sounds are football teams' (and CLE, MIA, DAL mean other teams here), so none play.
  window.FNG_SCENES = { preload: function () {}, prepare: function (t) { return t; }, play: function () { return null; }, LAND: {}, AFTER: 0 };
})();
