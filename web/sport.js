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
  // Just switched sports: no title screen again, straight back to the menu.
  try { if (sessionStorage.getItem('rnd-skip-intro')) { sessionStorage.removeItem('rnd-skip-intro'); document.documentElement.classList.add('skip-intro'); window.RND_SKIP_INTRO = true; } } catch (e) {}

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

  window.RND_SPORT_SWITCH = function (to) {
    if (to === sport) return;
    try { localStorage.setItem('rnd-sport', to); sessionStorage.setItem('rnd-skip-intro', '1'); } catch (e) {}
    var u = new URL(location.href);
    u.searchParams.delete('sport');
    document.documentElement.classList.add('switching');
    setTimeout(function () { location.href = u.pathname + u.search + u.hash; }, 60);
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
