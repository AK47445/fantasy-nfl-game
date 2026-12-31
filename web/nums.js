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

  // Step 1: build a game yourself. Each stat: how many to start with, its name (one, many), points for each, how many a tap adds, the most you can have
  var GAME = NBA
    ? { who: 'a guard', lines: [[28, 'point', 'points', 1, 1, 81], [11, 'rebound', 'rebounds', 1.2, 1, 30], [7, 'assist', 'assists', 1.5, 1, 30], [2, 'steal', 'steals', 3, 1, 11], [1, 'block', 'blocks', 3, 1, 17], [3, 'turnover', 'turnovers', -1, 1, 14]], says: [[70, 'One for the history books'], [55, 'Monster night'], [40, 'Star game'], [25, 'Solid night'], [10, 'Quiet night'], [-99, 'Rough one']] }
    : { who: 'a running back', lines: [[110, 'rushing yard', 'rushing yards', 0.1, 10, 300], [1, 'rushing TD', 'rushing TDs', 6, 1, 6], [4, 'catch', 'catches', 1, 1, 20], [40, 'receiving yard', 'receiving yards', 0.1, 10, 300], [0, 'receiving TD', 'receiving TDs', 6, 1, 5], [0, 'fumble lost', 'fumbles lost', -2, 1, 4]], says: [[45, 'One for the history books'], [32, 'Monster day'], [22, 'Star game'], [12, 'Solid day'], [5, 'Quiet day'], [-99, 'Rough one']] };
  var each = { 0.1: '1 pt per 10', 1: '1 pt each', 1.2: '1.2 pts each', 1.5: '1.5 pts each', 3: '3 pts each', 6: '6 pts each', '-1': '\u22121 pt each', '-2': '\u22122 pts each' };
  var have = GAME.lines.map(function (l) { return l[0]; });
  function gamePts() { return Math.round(have.reduce(function (t, n, i) { return t + n * GAME.lines[i][3]; }, 0) * 10) / 10; }
  function signed(n) { return (n < 0 ? '\u2212' : n > 0 ? '+' : '') + fmt(Math.abs(n)); }
  function verdict(t) { return GAME.says.filter(function (g) { return t >= g[0]; })[0][1]; }

  // Step 2: this season's top scorer
  var star = rows.slice().sort(function (a, b) { return b[3] - a[3]; })[0], avg = star[3] / Math.max(1, star[4]);

  // Step 3: the best player at each spot this season, no one twice
  var used = {}, team = F.STARTING_SLOTS.map(function (s) {
    var p = rows.filter(function (r) { return !used[r[0] + r[2]] && F.ELIGIBLE_SLOTS[r[1]].indexOf(s) >= 0; }).sort(function (a, b) { return b[3] - a[3]; })[0];
    if (p) used[p[0] + p[2]] = 1;
    return { slot: s, p: p };
  }).filter(function (x) { return x.p; });
  var teamTotal = team.reduce(function (s, x) { return s + x.p[3]; }, 0);
  
  // a trading card; Wikipedia photos need their credit beside them, so those show initials here
  function card(r, cls) { return R.card({ name: r[0], position: r[1], team: r[2], points: r[3], photo: Array.isArray(r[5]) ? null : r[5] }, cls, { pts: true }); }
  function board(label, n, note) { return '<div class="nb"><span>' + label + '</span><b data-count="' + n + '">' + fmt(n) + '</b>' + (note ? '<em>' + note + '</em>' : '') + '</div>'; }

  var gameHTML = '<div class="nx-pane" data-pane="0"><div class="ng"><div class="ng-l"><p class="nx-lead"><b>Build a game for ' + GAME.who + '.</b> Tap a stat to add more and watch what it\u2019s worth.</p>' +
    '<div class="nb" id="ngBoard"><span>Fantasy points</span><b id="ngPts" aria-live="polite">' + fmt(gamePts()) + '</b><em id="ngSay">' + verdict(gamePts()) + '</em></div></div>' +
    '<div class="ng-stats">' + GAME.lines.map(function (l, i) {
      return '<div class="ng-s' + (l[3] < 0 ? ' neg' : '') + '" data-stat="' + i + '"><button type="button" class="ng-add" data-add="' + l[4] + '"><b></b><span></span><small>' + each[l[3]] + '</small><em></em></button><button type="button" class="ng-less" data-add="' + -l[4] + '" aria-label="Fewer ' + l[2] + '">\u2212</button></div>';
    }).join('') + '</div></div></div>';

  var seasonHTML = '<div class="nx-pane" data-pane="1" hidden><div class="ns">' + card(star, 'mid') + '<div><p class="nx-lead"><b>Add up every game and you get his season.</b> That\u2019s the big number on a player\u2019s card. ' + esc(star[0]) + ' has the most this season:</p>' +
    '<div class="ns-sum"><div><b>' + star[4] + '</b><span>games</span></div><i>\u00d7</i><div><b>' + fmt(avg) + '</b><span>points a game</span></div></div>' + board('His season', star[3]) +
    '<p class="nx-tip">A big star with a low number? Check his games played. He was probably hurt.</p></div></div></div>';

  var teamHTML = '<div class="nx-pane" data-pane="2" hidden><p class="nx-lead"><b>Fill ' + team.length + ' spots, one player each, and add them up.</b> The highest total wins. This is the best team anyone could draft this season:</p>' +
    '<div class="nt" style="--n:' + team.length + '">' + team.map(function (x) { return card(x.p, 'mini'); }).join('') + '</div>' + board('Team total', teamTotal) + '</div>';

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
    var side = function (p, pick) {
      var s2 = slotOf(p), later = ex.lat[s2], gain = p.points - later, spot = esc(sl(s2).replace(/\d$/, ''));
      return '<div class="nc-s' + (pick ? ' pick' : '') + '">' + R.card({ name: p.name, position: p.position, team: p.team, points: p.points, photo: Array.isArray(p.photo) ? null : p.photo }, 'mini', { pts: true }) +
        '<div><h4>' + (pick ? 'The CPU takes him' : 'The top scorer') + '</h4><p>Wait, and the best ' + spot + ' on a later roll usually has ' + fmt(later) + '.</p><b>' + signed(Math.round(gain * 10) / 10) + '</b><small>better than waiting</small></div></div>';
    };
    exHTML = '<div class="nc">' + side(ex.rows[0], false) + side(ex.plan.player, true) + '</div>';
  }
  var cpuHTML = '<div class="nx-pane" data-pane="3" hidden><p class="nx-lead"><b>It doesn\u2019t just take the highest number.</b> It asks how much better a player is than what it would get at that spot later.' + (ex ? ' Say it rolls the ' + esc(R.teamName(ex.team)) + ':' : '') + '</p>' + exHTML +
    '<h4 class="nx-h4">Who do you want to play?</h4><div class="nx-levels">' + LEVELS.map(function (l) {
      return '<button type="button" class="nx-lv" data-lv="' + l[0] + '" aria-pressed="' + (R.rules().cpu === l[0]) + '"><b>' + l[1] + '</b><span>' + l[2] + '</span><small>' + l[3] + '</small></button>';
    }).join('') + '</div><p class="nx-foot">Tap one to use it in your next game.</p></div>';

  /* the grade tab: a made-up team, graded with the engine's own cutoffs */
  var MINE = NBA ? 18000 : 1800, BEST = NBA ? 20000 : 2000, share = MINE / BEST;
  var letter = F.GRADES.filter(function (g) { return share >= g[0]; })[0][1];
  var bands = [[0, 'F']].concat(F.GRADES.slice().reverse(), [[F.S_SHARE, 'S']]), pct = function (x) { return Math.round(x * 100); };
  var gradeHTML = '<div class="nx-pane" data-pane="4" hidden><p class="nx-lead"><b>Your grade is how well you used your rolls.</b> It compares your team with the best one you could have made from the same ' + F.STARTING_SLOTS.length + ' rolls. Winning or losing doesn\u2019t change it.</p>' +
    '<div class="ns-sum"><div><b>' + MINE.toLocaleString('en-US') + '</b><span>your team</span></div><i>of</i><div><b>' + BEST.toLocaleString('en-US') + '</b><span>the best you could do</span></div><i>=</i><div class="hi"><b>' + pct(share) + '%</b><span>that\u2019s a ' + letter + '</span></div></div>' +
    '<div class="nl">' + bands.map(function (g, k) { return '<div class="nl-' + g[1] + (g[1] === letter ? ' on' : '') + '" style="--k:' + k + '"><b>' + g[1] + '</b><span>' + (k ? pct(g[0]) + '%' + (k === bands.length - 1 ? '+' : '') : 'under ' + pct(bands[1][0]) + '%') + '</span></div>'; }).join('') + '</div>' +
    '<p class="nx-tip"><b>For an S you also need no weak picks:</b> each player has to outscore the best one left at his position on at least two thirds of the teams.</p></div>';

  var TABS = ['One game', 'One season', 'Your team', 'The CPU', 'Your grade'], NEXT = ['Next: a whole season', 'Next: your team', 'Next: how the CPU thinks', 'Next: your grade', 'Back to the start'];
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
    var tab = dg.querySelector('[data-tab="' + i + '"]'), strip = tab.parentNode; strip.scrollLeft = tab.offsetLeft - strip.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2; // on a small phone the tabs scroll sideways
    var n = $n('nxNext'); n.firstChild.textContent = NEXT[i] + ' ';
    var c = dg.querySelector('.nx-pane:not([hidden]) [data-count]'); if (c) countUp(c);
  }
  function $n(id) { return document.getElementById(id); }
  // the game you're building: every tile, then the scoreboard
  function drawGame(tapped) {
    dg.querySelectorAll('[data-stat]').forEach(function (el, i) {
      var l = GAME.lines[i], n = have[i], pts = Math.round(n * l[3] * 10) / 10, add = el.querySelector('.ng-add'), name = n === 1 ? l[1] : l[2];
      add.querySelector('b').textContent = n; add.querySelector('span').textContent = name; add.querySelector('em').textContent = signed(pts);
      add.setAttribute('aria-label', n + ' ' + name + ', ' + signed(pts) + ' points. Add ' + l[4]);
      add.disabled = n >= l[5]; el.querySelector('.ng-less').disabled = n <= 0; el.classList.toggle('none', !n);
    });
    var t = gamePts(), b = $n('ngPts');
    b.textContent = (t < 0 ? '\u2212' : '') + fmt(Math.abs(t)); $n('ngSay').textContent = verdict(t);
    if (tapped) { b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); }
  }
  drawGame();
  dg.addEventListener('click', function (e) {
    var t = e.target.closest('[data-tab]'); if (t) { go(+t.getAttribute('data-tab')); return; }
    if (e.target.closest('#nxNext')) { go((cur + 1) % TABS.length); dg.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
    var ad = e.target.closest('[data-add]');
    if (ad) { var k = +ad.parentNode.getAttribute('data-stat'), l = GAME.lines[k]; have[k] = Math.max(0, Math.min(l[5], have[k] + +ad.getAttribute('data-add'))); drawGame(true); return; }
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
