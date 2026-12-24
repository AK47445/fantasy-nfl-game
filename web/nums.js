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

  /* ---------- every scoring rule, drawn ---------- */
  // what one of each stat is worth: bars grow right from zero for points, left for points lost
  var RATES = NBA
    ? [['1 point scored', 1], ['1 rebound', 1.2], ['1 assist', 1.5], ['1 steal', 3], ['1 block', 3], ['1 turnover', -1]]
    : [['25 passing yards', 1], ['10 rushing or receiving yards', 1], ['1 catch (the \u201cPPR\u201d)', 1], ['1 two-point conversion', 2], ['1 passing TD', 4], ['1 rushing or receiving TD', 6], ['1 interception thrown', -2], ['1 fumble lost', -2]];
  var top = Math.max.apply(null, RATES.map(function (r) { return Math.abs(r[1]); }));
  function rateChart(title, list) {
    return '<div class="rl"><h4>' + title + '</h4><div class="rl-rates">' + list.map(function (r) {
      var w = Math.abs(r[1]) / top * 100, neg = r[1] < 0;
      return '<div class="rr' + (neg ? ' neg' : '') + '"><span class="rr-what">' + esc(r[0]) + '</span><span class="rr-axis"><i style="width:' + w * 0.75 + '%"></i></span><b>' + (neg ? '\u2212' : '+') + Math.abs(r[1]) + '</b></div>';
    }).join('') + '</div></div>';
  }
  var rulesHTML;
  if (NBA) {
    rulesHTML = rateChart('What each stat is worth', RATES);
  } else {
    var PA = [['0', 10], ['1\u20136', 7], ['7\u201313', 4], ['14\u201320', 1], ['21\u201327', 0], ['28\u201334', -1], ['35+', -4]];
    rulesHTML = rateChart('Players: what each stat is worth', RATES) +
      '<div class="rl"><h4>Kickers: longer kicks pay more</h4>' +
        '<div class="kick"><div class="kick-field"><span style="flex:40"><b>+3</b><small>under 40 yds</small></span><span style="flex:10"><b>+4</b><small>40\u201349</small></span><span style="flex:14"><b>+5</b><small>50+</small></span></div>' +
        '<div class="kick-yds"><i>0</i><i style="left:62.5%">40</i><i style="left:78.1%">50</i><i style="left:100%">64</i></div></div>' +
        '<div class="chips"><span class="up">Extra point <b>+1</b></span><span class="down">Missed kick <b>\u22121</b></span></div></div>' +
      '<div class="rl"><h4>Defense &amp; special teams</h4>' +
        '<div class="chips"><span class="up">Sack <b>+1</b></span><span class="up">Interception, fumble recovery, safety or blocked kick <b>+2</b></span><span class="up">Defensive or return TD <b>+6</b></span></div>' +
        '<p class="rl-sub">Plus points for how few the other team scores, every game:</p>' +
        '<div class="pa">' + PA.map(function (x) {
          var h = Math.abs(x[1]) / 10 * 100;
          return '<div class="pa-col' + (x[1] < 0 ? ' neg' : x[1] === 0 ? ' zero' : '') + '"><div class="pa-up">' + (x[1] > 0 ? '<b>+' + x[1] + '</b><i style="height:' + x[1] * 8.4 + 'px"></i>' : '') + '</div>' +
            '<div class="pa-down">' + (x[1] < 0 ? '<i style="height:' + -x[1] * 8.4 + 'px"></i><b>\u2212' + Math.abs(x[1]) + '</b>' : x[1] === 0 ? '<b>0</b>' : '') + '</div><small>' + x[0] + '</small></div>';
        }).join('') + '</div><p class="rl-sub center">Points allowed in the game</p></div>';
  }
  function swap(grid) { if (!grid) return; var d = document.createElement('div'); d.className = 'rules'; d.innerHTML = rulesHTML; grid.replaceWith(d); }
  swap(document.querySelector('#how .score-grid'));

  var rules = sec.querySelector('details');
  if (rules) swap(rules.querySelector('.score-grid'));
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
