/* "What the numbers mean" as a diagram: one game, then a season, then your team.
   Step 1 is a made-up but typical game, turned into points line by line.
   Steps 2 and 3 use this season's real players: the top scorer, and the best player at each spot added up.
   Step 5 is the draft grade: a made-up team's share of the best possible, and the grades from the How to play box.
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

  var gameHTML = '<div class="nx-pane" data-pane="0"><p class="nx-lead">' + esc(GAME.who) + '. Every stat turns into points:</p>' +
    '<div class="nx-eq">' + gameLines.map(function (l) {
      return '<div class="nx-row' + (l.pts < 0 ? ' neg' : '') + '"><span class="nx-stat"><b>' + l.n + '</b>' + esc(l.what) + '</span><span class="nx-rule">' + esc(l.rule) + '</span>' +
        '<span class="nx-pts">' + (l.pts > 0 ? '+' : '\u2212') + fmt(Math.abs(l.pts)) + '</span><span class="nx-bar"><i style="width:' + Math.max(4, Math.abs(l.pts) / most * 100) + '%"></i></span></div>';
    }).join('') + '</div>' +
    '<div class="nx-total"><span>Points that game</span><b data-count="' + gameTotal + '">' + fmt(gameTotal) + '</b></div></div>';

  var sp = { name: star[0], position: star[1], team: star[2], points: star[3], photo: star[5] };
  var seasonHTML = '<div class="nx-pane" data-pane="1" hidden><p class="nx-lead">Add up every game he played and you get his season. That\u2019s the big number on a player\u2019s card.</p>' +
    '<div class="nx-card"><span class="face">' + R.mug(sp) + '</span><div><b>' + esc(star[0]) + '</b><small><img src="' + RND_LOGO(star[2]) + '" alt="">' + esc(R.teamName(star[2])) + ' \u00b7 this season\u2019s top scorer</small></div></div>' +
    '<div class="nx-math"><div><b>' + star[4] + '</b><span>games played</span></div><em>\u00d7</em><div><b>' + fmt(avg) + '</b><span>points a game</span></div><em>=</em><div class="hi"><b data-count="' + star[3] + '">' + fmt(star[3]) + '</b><span>fantasy points</span></div></div>' +
    '<p class="nx-tip">The small number on a card is games played. A low one usually means he was hurt or new, so his total is smaller than his talent.</p></div>';

  var maxP = Math.max.apply(null, team.map(function (x) { return x.p[3]; }));
  var teamHTML = '<div class="nx-pane" data-pane="2" hidden><p class="nx-lead">You fill ' + team.length + ' spots, one player each. Your players\u2019 points add up to your team total, and the highest total wins.</p>' +
    '<div class="nx-team">' + team.map(function (x) {
      return '<div class="nx-tr"><span class="nx-slot" style="background:' + COLOR[x.p[1]] + '">' + esc(sl(x.slot)) + '</span><span class="face">' + R.mug({ name: x.p[0], position: x.p[1], team: x.p[2], points: x.p[3], photo: x.p[5] }) + '</span><span class="nx-nm">' + esc(x.p[0]) + '<small>' + esc(R.teamName(x.p[2])) + '</small></span>' +
        '<span class="nx-tb"><i style="width:' + (x.p[3] / maxP * 100) + '%;background:' + COLOR[x.p[1]] + '"></i></span><b>' + fmt(x.p[3]) + '</b></div>';
    }).join('') + '</div>' +
    '<div class="nx-total"><span>Team total<small>the best possible team this season</small></span><b data-count="' + teamTotal + '">' + fmt(teamTotal) + '</b></div></div>';

  /* the CPU tab: what each level does, and a real example of a Hard CPU's first pick */
  var ex = null;
  try {
    var eng = new F.GameEngine([F.createParticipant('c', 'CPU', true)], F.loadPlayersByTeam(rows), { cpu: 'hard' }), lat = eng.expectedLater();
    Object.keys(eng.playersByTeam).some(function (t) {
      eng.rolledTeam = t;
      var opts = eng.optionsFor(t), plan = eng.aiPlan(opts), top = opts.slice().sort(function (a, b) { return b.points - a.points; })[0];
      if (plan && top && plan.player.id !== top.id && plan.gain - (top.points - lat[eng.currentParticipant().roster.eligibleSlotsFor(top).reduce(function (a, x) { return a === null || lat[x] < lat[a] ? x : a; }, null)]) > 15) {
        ex = { team: t, plan: plan, rows: opts.slice().sort(function (a, b) { return b.points - a.points; }).slice(0, 4), lat: lat, roster: eng.currentParticipant().roster };
        return true;
      }
    });
  } catch (e) { ex = null; }
  var LEVELS = [
    ['easy', 'Easy', 'Grabs a big name', 'Picks one of the 3 highest scorers on the team it rolls, at random. No planning, so it often wastes a great player on an easy spot.'],
    ['normal', 'Normal', 'Plans, with a gut feeling', 'Thinks like Hard, but when two picks are close it sometimes goes with the other one, like a person would.'],
    ['hard', 'Hard', 'Plans every pick', 'Always takes the pick that helps its whole team the most.' + (NBA ? ' In basketball every position scores about the same, so planning helps less than in football.' : ' In 1,000 test drafts it beat a CPU that just takes the top scorer about 65% of the time.')]
  ];
  var exHTML = '';
  if (ex) {
    var slotOf = function (p) { return ex.roster.eligibleSlotsFor(p).reduce(function (a, x) { return a === null || ex.lat[x] < ex.lat[a] ? x : a; }, null); };
    exHTML = '<div class="nx-ex"><h4>Watch it think: a Hard CPU\u2019s first pick</h4><p class="nx-ex-roll"><img src="' + RND_LOGO(ex.team) + '" alt="">It rolls the <b>' + esc(R.teamName(ex.team)) + '</b></p>' +
      '<div class="nx-ex-t"><div class="nx-ex-h"><span>Player</span><span>Points</span><span>A later roll usually gets</span><span>Gain</span></div>' +
      ex.rows.map(function (p) {
        var s2 = slotOf(p), later = ex.lat[s2], gain = p.points - later, chosen = p.id === ex.plan.player.id;
        return '<div class="nx-ex-r' + (chosen ? ' pick' : '') + '"><span class="nx-who"><span class="face">' + R.mug(p) + '</span><span><b>' + esc(p.name) + '</b><small>' + esc(sl(p.position)) + '</small></span></span><span>' + fmt(p.points) + '</span><span>' + fmt(later) + ' <small>at ' + esc(sl(s2)) + '</small></span><span class="g">' + (gain >= 0 ? '+' : '\u2212') + fmt(Math.abs(gain)) + (chosen ? '<em>Pick</em>' : '') + '</span></div>';
      }).join('') + '</div>' +
      '<p class="nx-tip">' + esc(ex.rows[0].name) + ' scores the most, but good ' + esc(sl(ex.rows[0].position)) + 's come up on most rolls. ' + esc(ex.plan.player.name) + ' is much better than what a later ' + esc(sl(ex.plan.slot).replace(/\d$/, '')) + ' usually gets, so that\u2019s the pick.</p></div>';
  }
  var cpuHTML = '<div class="nx-pane" data-pane="3" hidden><p class="nx-lead">The computer doesn\u2019t just take the best player. On each roll it asks: <b>how much better is this player than what that spot would get later?</b></p>' +
    '<ol class="nx-steps"><li><b>Look ahead.</b> For every open spot, it checks what the best player there is on each team and averages it. That\u2019s what a later roll usually gets.</li><li><b>Compare.</b> Each player on the rolled team is worth his points minus that number. Rare players for their spot score high; easy-to-find ones score low.</li><li><b>Place him smart.</b> He goes in the spot that\u2019s hardest to fill, so FLEX stays open for anyone.</li></ol>' +
    exHTML +
    '<h4 class="nx-h4">Difficulty</h4><div class="nx-levels">' + LEVELS.map(function (l) {
      return '<button type="button" class="nx-lv" data-lv="' + l[0] + '" aria-pressed="' + (R.rules().cpu === l[0]) + '"><b>' + l[1] + '</b><span>' + l[2] + '</span><small>' + l[3] + '</small></button>';
    }).join('') + '</div><p class="nx-tip">Tap one to use it in your next game. You can also change it under Options.</p>' +
    '<p class="nx-tip">Every CPU pick card shows its reasoning under \u201cCPU\u2019s thinking\u201d. Turn off \u201cShow points\u201d and it stays hidden.</p></div>';

  /* the grade tab: a made-up team, graded with the engine's own cutoffs */
  var MINE = NBA ? 18000 : 1800, BEST = NBA ? 20000 : 2000, share = MINE / BEST;
  var letter = F.GRADES.filter(function (g) { return share >= g[0]; })[0][1];
  var gradeHTML = '<div class="nx-pane" data-pane="4" hidden><p class="nx-lead">Your draft grade shows <b>how well you used your rolls</b>. It compares your team total with the best team you could have made from the same ' + F.STARTING_SLOTS.length + ' rolls. For example:</p>' +
    '<div class="nx-math"><div><b>' + MINE.toLocaleString('en-US') + '</b><span>your team total</span></div><em>\u00f7</em><div><b>' + BEST.toLocaleString('en-US') + '</b><span>best possible</span></div><em>=</em><div class="hi"><b>' + Math.round(share * 100) + '%</b><span>grade: ' + letter + '</span></div></div>' +
    document.getElementById('howGrades').innerHTML.replace(/^<p.*?<\/p>/, '') +
    '<p class="nx-tip">The best possible team only counts players nobody had taken yet when you rolled. Winning or losing doesn\u2019t change your grade.</p></div>';

  var TABS = ['One game', 'One season', 'Your team', 'The CPU', 'Your grade'], NEXT = ['Next: a whole season', 'Next: your team', 'Next: how the CPU thinks', 'Next: your draft grade', 'Start over'];
  var tabsHTML = '<div class="nx-tabs" role="tablist">' + TABS.map(function (t, i) { return '<button type="button" role="tab" data-tab="' + i + '" aria-selected="' + (i === 0) + '"><span>' + (i + 1) + '</span>' + t + '</button>'; }).join('') + '</div>';
  var navHTML = '<button type="button" class="nx-next" id="nxNext">' + NEXT[0] + ' <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>';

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
  dg.className = 'nx';
  dg.innerHTML = tabsHTML + '<div class="nx-panes">' + gameHTML + seasonHTML + teamHTML + cpuHTML + gradeHTML + '</div>' + navHTML;
  sec.insertBefore(dg, rules);
  var cur = 0;
  function countUp(el) {
    var to = +el.getAttribute('data-count'), t0 = performance.now();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    (function step(now) { var x = Math.min(1, (now - t0) / 700); el.textContent = fmt(to * (1 - Math.pow(1 - x, 3))); if (x < 1) requestAnimationFrame(step); })(t0);
  }
  function go(i) {
    cur = i;
    dg.querySelectorAll('[data-lv]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lv') === R.rules().cpu)); });
    dg.querySelectorAll('[data-tab]').forEach(function (b) { b.setAttribute('aria-selected', String(+b.getAttribute('data-tab') === i)); });
    dg.querySelectorAll('.nx-pane').forEach(function (p) { p.hidden = +p.getAttribute('data-pane') !== i; });
    var n = $n('nxNext'); n.firstChild.textContent = NEXT[i] + ' ';
    var c = dg.querySelector('.nx-pane:not([hidden]) [data-count]'); if (c) countUp(c);
  }
  function $n(id) { return document.getElementById(id); }
  dg.addEventListener('click', function (e) {
    var t = e.target.closest('[data-tab]'); if (t) { go(+t.getAttribute('data-tab')); return; }
    if (e.target.closest('#nxNext')) { go((cur + 1) % TABS.length); dg.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
    var lv = e.target.closest('[data-lv]');
    if (lv) {
      if (R.setup.hard) { R.toast('CPUs are always Hard in Hard mode'); return; }
      var o = document.querySelector('#optCpu [data-cpu="' + lv.getAttribute('data-lv') + '"]');
      if (o) o.click(); else { R.setup.cpu = lv.getAttribute('data-lv'); R.saveSetup(); }
      dg.querySelectorAll('[data-lv]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === lv)); });
      if (R.home) R.home();
    }
  });
  if (rules) {
    rules.open = false;
    var s = rules.querySelector('summary'); if (s) s.textContent = 'Every scoring rule';
  }
})();
