/* Roll & Draft themed days: a different kind of draft for each day of the week, with its own settings behind the Settings button on its poster.
   A theme is just its date ('2026-12-26'), so the same day is the same players for everyone, and "Beat my draft" can send one. */
(function () {
  'use strict';
  var R = window.RND, F = window.FNG, daily = document.getElementById('mDaily');
  if (!R || !R.once || !daily) return;
  var H = R.hooks, NBA = window.RND_SPORT === 'nba', TEAMS = window.FNG_TEAMS, BEST = RND_KEY('rnd-theme-best'), OWN = 'rnd-theme-setup';
  var $ = function (id) { return document.getElementById(id); };
  var DIVS = NBA ? { 'Atlantic': 'BOS BKN NY PHI TOR', 'Central': 'CHI CLE DET IND MIL', 'Southeast': 'ATL CHA MIA ORL WSH', 'Northwest': 'DEN MIN OKC POR UTAH', 'Pacific': 'GS LAC LAL PHX SAC', 'Southwest': 'DAL HOU MEM NO SA' }
    : { 'AFC East': 'BUF MIA NE NYJ', 'AFC North': 'BAL CIN CLE PIT', 'AFC South': 'HOU IND JAX TEN', 'AFC West': 'DEN KC LAC LV', 'NFC East': 'DAL NYG PHI WAS', 'NFC North': 'CHI DET GB MIN', 'NFC South': 'ATL CAR NO TB', 'NFC West': 'ARI LA SEA SF' };
  function ok(day) { return typeof day === 'string' && /^20\d\d-\d\d-\d\d$/.test(day) && !isNaN(Date.parse(day + 'T12:00:00Z')); }
  function num(day) { return Math.floor(Date.parse(day + 'T12:00:00Z') / 86400000); }
  function season(y) { return NBA ? y + '-' + String(y + 1).slice(2) : String(y); }
  var years = []; // finished seasons only, so a theme never changes during its day
  window.FNG_SEASONS.forEach(function (p) { p[1].forEach(function (s) { if (years.indexOf(s[0]) < 0) years.push(s[0]); }); });
  years.sort(); if (years[years.length - 1] === (window.FNG_DATA || {}).season) years.pop();
  function all(ys) { return F.rowsForYears(window.FNG_SEASONS, ys); }
  function range(a, b) { return years.filter(function (y) { return y >= a && y <= b; }); }
  // Each franchise's best or worst season: the points of everyone on that team, that year, added up.
  function extremes(worst) {
    var rows = all(years), sum = {}, pos = {}, pick = {};
    rows.forEach(function (r) { var k = r[2] + r[6]; sum[k] = (sum[k] || 0) + r[3]; (pos[k] = pos[k] || {})[r[1]] = 1; });
    var need = Object.keys(F.ELIGIBLE_SLOTS).length, games = {}; // shortened seasons would always look worst, so compare with the rest of that year
    rows.forEach(function (r) { var g = games[r[6]] = games[r[6]] || { sum: 0, teams: {} }; g.sum += r[3]; g.teams[r[2]] = 1; });
    Object.keys(sum).forEach(function (k) {
      var y = +k.slice(-4), t = k.slice(0, -4), v = sum[k] / (games[y].sum / Object.keys(games[y].teams).length);
      if (Object.keys(pos[k]).length === need && TEAMS[t] && (!pick[t] || (worst ? v < pick[t].v : v > pick[t].v))) pick[t] = { v: v, y: y };
    });
    return rows.filter(function (r) { return pick[r[2]] && pick[r[2]].y === r[6]; });
  }
  // drawn like the menu's calendar and trophy: a bin with its lid popping off
  var BIN = '<svg viewBox="0 0 24 24"><path d="M5.5 10.5h13l-1.2 10.5H6.7zM3.8 7.8 19.2 4.2M9 6.5l-.5-2.2 4.9-1.2.5 2.2M10 14l.3 3.5M14 14l-.3 3.5"/></svg>';
  // Sunday first
  var THEMES = [
    { e: '🏆', t: function () { return 'Best teams ever'; }, d: function () { return 'Every team brings its best season since ' + years[0] + '.'; }, rows: function () { return extremes(false); } },
    { e: '⏪', t: function (n) { return 'Throwback: ' + season(year(n)); }, d: function (n) { return 'Only players from the ' + season(year(n)) + ' season.'; }, rows: function (n) { return all([year(n)]); } },
    { e: '📼', t: function () { return 'Old school'; }, d: function () { return 'Only players from ' + years[0] + ' to ' + years[5] + '.'; }, rows: function () { return all(range(years[0], years[5])); } },
    { e: '🗑️', svg: BIN, t: function () { return 'Worst teams ever'; }, d: function () { return 'Every team brings its worst season since ' + years[0] + '. Good luck.'; }, rows: function () { return extremes(true); } },
    { e: '🔥', t: function () { return 'The 2010s'; }, d: function () { return 'Only players from 2010 to 2019.'; }, rows: function () { return all(range(2010, 2019)); } },
    { e: '🍼', t: function () { return 'Rookie Friday'; }, d: function () { return 'Every rookie season since ' + years[0] + ', and nobody else.'; }, rows: function () { return F.rowsForMode(all(years), 'rookies'); } },
    { e: '⚔️', t: function (n) { return 'Just the ' + div(n); }, d: function (n) { return 'Only the ' + DIVS[div(n)].split(' ').length + ' teams in the ' + div(n) + (NBA ? ' division' : '') + ', this season.'; }, rows: function (n) { var on = DIVS[div(n)].split(' '); return window.FNG_PLAYERS.filter(function (r) { return on.indexOf(r[2]) >= 0; }); } }
  ];
  function year(n) { return years[(n * 7919) % years.length]; }
  function div(n) { var k = Object.keys(DIVS); return k[Math.floor(n / 7) % k.length]; }
  function of(day) { return THEMES[(num(day) + 4) % 7]; } // day 0 was a Thursday
  var made = {};
  function rowsFor(day) { return made.day === day ? made.rows : (made = { day: day, rows: of(day).rows(num(day)) }).rows; }

  var prevPool = H.pool;
  H.pool = function () { var t = R.setup && R.setup.theme; return t && ok(t) ? rowsFor(t) : prevPool && prevPool(); };
  R.themes = { ok: ok, name: function (day) { return ok(day) ? of(day).t(num(day)) : ''; }, rows: rowsFor };

  function today() { var t = R.today(); return t.day || t; }
  function best() { try { var b = JSON.parse(localStorage.getItem(BEST)); return b && b.day === today() ? b : null; } catch (e) { return null; } }
  // Its own settings. They start as a copy of the normal ones, and after that neither changes the other.
  var own = null;
  try { own = JSON.parse(localStorage.getItem(OWN)); } catch (e) {}
  if (!own || !own.players) {
    own = JSON.parse(JSON.stringify(R.setup));
    var cpus = own.players.filter(function (p) { return p.ai; }).slice(0, 3);
    Object.assign(own, { players: [{ name: 'You', ai: false }].concat(cpus.length ? cpus : { name: 'CPU 1', ai: true }), mode: 'now', years: [], game: 'classic', search: false, saveAs: OWN });
    try { localStorage.setItem(OWN, JSON.stringify(own)); } catch (e) {}
  }
  var tile = document.createElement('button');
  tile.type = 'button'; tile.className = 'mtile'; tile.id = 'mTheme';
  tile.innerHTML = '<i class="emo" id="thE" aria-hidden="true"></i><span><b id="thT"></b><small id="thD"></small></span><em id="thTag"></em>';
  var poster = document.createElement('div'), gear = document.createElement('button');
  poster.id = 'thBox'; gear.type = 'button'; gear.id = 'thGear'; gear.innerHTML = $('mSettings').querySelector('svg').outerHTML + 'Settings';
  poster.append(tile, gear); daily.insertAdjacentElement('afterend', poster);
  gear.addEventListener('click', function () { R.openSheet(true, { setup: own, title: R.themes.name(today()) + ' settings' }); });
  function put(id, t) { if ($(id).textContent !== t) $(id).textContent = t; }
  function render() {
    var day = today(), t = of(day), n = num(day), b = best();
    if ($('thE').drawn !== t) { $('thE').drawn = t; $('thE').innerHTML = t.svg || t.e; }
    put('thT', t.t(n)); put('thD', t.d(n) + ' ' + (b ? 'Your best today: ' + R.fmt(b.points) + '.' : 'New theme tomorrow.')); put('thTag', b ? '' : 'Today');
    gear.setAttribute('aria-label', t.t(n) + ' settings');
  }
  render(); setInterval(function () { if (!document.hidden && !$('lobby').hidden) render(); }, 60000);
  tile.addEventListener('click', function () {
    var day = today(), ps = own.players, most = F.mostPlayers(rowsFor(day));
    ps = ps.slice(0, Math.max(2, Math.min(ps.length, most))); // one division has fewer kickers and centers to go around
    R.theme(null);
    R.once(Object.assign({}, own, { theme: day, players: ps, mode: 'all', beat: null, saveAs: null }));
  });
  var prevFinish = H.finish;
  H.finish = function (st) {
    if (prevFinish) prevFinish(st);
    var day = R.setup.theme, who = day && !R.setup.beat && H.only && H.only(); if (!who) return;
    var pts = who.roster.totalPoints(), b = best(), h = $('winner').querySelector('h1');
    if (day === today() && (!b || pts > b.points)) try { localStorage.setItem(BEST, JSON.stringify({ day: day, points: pts })); } catch (e) {}
    var tag = document.createElement('p'); tag.className = 'th-line'; tag.textContent = of(day).e + ' ' + R.themes.name(day); h.insertAdjacentElement('beforebegin', tag);
    render();
  };
})();
