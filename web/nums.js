/* "What the numbers mean" as a diagram: one game, then a season, then your team.
   Step 1 is a made-up but typical game, turned into points line by line.
   Steps 2 and 3 use this season's real players: the top scorer, and the best player at each spot added up.
   The full scoring rules stay underneath, folded away. Works for both sports. */
(function () {
  'use strict';
  var R = window.RND, F = window.FNG, sec = document.querySelector('section.nums');
  if (!R || !F || !sec) return;
  var NBA = window.RND_SPORT === 'nba', rows = (window.FNG_PLAYERS || []).slice(), TEAMS = window.FNG_TEAMS;
  if (!rows.length) return;
  var esc = R.esc, fmt = R.fmt, sl = R.sl;
  var COLOR = { QB: '#E5484D', RB: '#13A86E', WR: '#2F80ED', TE: '#E8930C', DST: '#7B5CE6', K: '#6B7A73', G: '#E5484D', F: '#2F80ED', C: '#13A86E' };

  // Step 1: one example game, every stat times what it's worth
  var GAME = NBA
    ? { who: 'A guard\u2019s big night', lines: [['28', 'points', 1], ['11', 'rebounds', 1.2], ['7', 'assists', 1.5], ['2', 'steals', 3], ['1', 'block', 3], ['3', 'turnovers', -1]] }
    : { who: 'A running back\u2019s good Sunday', lines: [['112', 'rushing yards', 0.1], ['1', 'rushing TD', 6], ['4', 'catches', 1], ['38', 'receiving yards', 0.1]] };
  var each = { 0.1: '1 per 10', 1: '1 each', 1.2: '1.2 each', 1.5: '1.5 each', 3: '3 each', 6: '6 each', '-1': '\u22121 each' };
  var gameLines = GAME.lines.map(function (l) { return { n: l[0], what: l[1], rule: each[l[2]], pts: Math.round(+l[0] * l[2] * 10) / 10 }; });
  var gameTotal = Math.round(gameLines.reduce(function (s, l) { return s + l.pts; }, 0) * 10) / 10;
  var most = Math.max.apply(null, gameLines.map(function (l) { return Math.abs(l.pts); }));

  // Step 2: this season's top scorer
  var star = rows.slice().sort(function (a, b) { return b[3] - a[3]; })[0], avg = star[3] / Math.max(1, star[4]);

  // Step 3: the best player at each spot this season, no one twice
  var used = {}, team = F.STARTING_SLOTS.map(function (s) {
    var p = rows.filter(function (r) { return !used[r[0] + r[2]] && F.ELIGIBLE_SLOTS[r[1]].indexOf(s) >= 0; }).sort(function (a, b) { return b[3] - a[3]; })[0];
    if (p) used[p[0] + p[2]] = 1;
    return { slot: s, p: p };
  }).filter(function (x) { return x.p; });
  var teamTotal = team.reduce(function (s, x) { return s + x.p[3]; }, 0);
  function last(n) { var w = n.replace(/ (Jr|Sr|II|III|IV)\.?$/, '').split(' '); return w.length > 1 ? w[w.length - 1] : n; }

  var gameHTML = '<div class="dg-step"><span class="dg-n">1</span><h3>One game</h3><p class="dg-sub">' + esc(GAME.who) + '</p>' +
    '<div class="dg-math">' + gameLines.map(function (l) {
      return '<div class="dg-row' + (l.pts < 0 ? ' neg' : '') + '"><span class="dg-stat"><b>' + l.n + '</b> ' + esc(l.what) + '</span><span class="dg-rule">' + l.rule + '</span>' +
        '<span class="dg-bar"><i style="width:' + Math.max(6, Math.abs(l.pts) / most * 100) + '%"></i></span><span class="dg-pts">' + (l.pts > 0 ? '+' : '') + fmt(l.pts) + '</span></div>';
    }).join('') + '<div class="dg-sum"><span>Points that game</span><b>' + fmt(gameTotal) + '</b></div></div></div>';

  var blocks = '';
  for (var i = 0; i < Math.min(star[4], 82); i++) blocks += '<i></i>';
  var seasonHTML = '<div class="dg-arrow" aria-hidden="true">every game, added up</div>' +
    '<div class="dg-step"><span class="dg-n">2</span><h3>One season</h3><p class="dg-sub">' + esc(star[0]) + ', ' + esc(TEAMS[star[2]] ? TEAMS[star[2]][1] : star[2]) + ': this season\u2019s top scorer</p>' +
    '<div class="dg-games' + (star[4] > 30 ? ' many' : '') + '">' + blocks + '</div>' +
    '<div class="dg-eq"><span><b>' + star[4] + '</b>games</span><em>\u00d7</em><span><b>' + fmt(avg) + '</b>a game</span><em>=</em><span class="big"><b>' + fmt(star[3]) + '</b>fantasy points</span></div>' +
    '<p class="dg-note">That\u2019s the big number on his card. The small number is games played: fewer games usually means hurt or new.</p></div>';

  var teamHTML = '<div class="dg-arrow" aria-hidden="true">one player in each spot</div>' +
    '<div class="dg-step"><span class="dg-n">3</span><h3>Your team</h3><p class="dg-sub">The best possible ' + team.length + ' from this season, for example</p>' +
    '<div class="dg-stack">' + team.map(function (x) {
      return '<span style="flex:' + x.p[3] + ';background:' + COLOR[x.p[1]] + '" title="' + esc(x.p[0]) + ' ' + fmt(x.p[3]) + '"><small>' + esc(sl(x.slot)) + '</small><b>' + esc(last(x.p[0])) + '</b></span>';
    }).join('') + '</div>' +
    '<div class="dg-vs"><div><span>You</span><i style="width:100%"></i><b>' + fmt(teamTotal) + '</b><em>Wins</em></div><div class="lose"><span>Friend</span><i style="width:88%"></i><b>' + fmt(teamTotal * 0.88) + '</b></div></div>' +
    '<p class="dg-note">Your ' + team.length + ' players\u2019 points add up to your team total. Highest total wins.</p></div>';

  var rules = sec.querySelector('details');
  Array.prototype.slice.call(sec.children).forEach(function (c) { if (c.tagName !== 'H2' && c !== rules) c.remove(); });
  var dg = document.createElement('div');
  dg.className = 'dg';
  dg.innerHTML = gameHTML + seasonHTML + teamHTML;
  sec.insertBefore(dg, rules);
  if (rules) {
    rules.open = false;
    var s = rules.querySelector('summary'); if (s) s.textContent = 'Every scoring rule';
  }
})();
