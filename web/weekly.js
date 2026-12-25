/* Roll & Draft weekly league: draft for this week's real NFL games, then watch the points add up live.
   One draft a week: once it's finished that's your team until ESPN moves to the next week, and an unfinished one picks up where it was.
   The draft works like any other, but only teams whose game hasn't kicked off can come up, and the number next to each
   player is his average a game this season. Live points come from ESPN's public box scores and are scored with the
   game's usual PPR rules. Field goal distances aren't in a live box score, so kickers are an estimate until the
   nightly data catches up. */
(function () {
  'use strict';
  var R = window.RND;
  if (!R || !R.app || window.RND_SPORT === 'nba') return; // football only for now
  var H = R.hooks, A = R.app, esc = R.esc, fmt = R.fmt;
  var $ = function (id) { return document.getElementById(id); };
  var API = 'https://site.api.espn.com/apis/site/v2/sports/football/nfl/';
  var ABBR = { LAR: 'LA', WSH: 'WAS' }; // ESPN's team codes that differ from ours
  var LKEY = 'rnd-weekly-v1';
  var week = null, lobbySetup = null, timer = null, drafted = false; // drafted: the results on screen are a weekly draft's

  function ours(a) { return ABBR[a] || a; }
  function getJSON(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }

  /* ---------- this week's games ---------- */
  function loadWeek() {
    return getJSON(API + 'scoreboard').then(function (j) {
      R.liveJson = j; if (R.live) R.live(j);
      var type = j.season && j.season.type; // 2 regular season, 3 playoffs
      var games = (j.events || []).map(function (ev) {
        var c = ev.competitions[0], t = c.competitors;
        return {
          id: ev.id, date: ev.date, state: ev.status.type.state, detail: ev.status.type.shortDetail,
          teams: t.map(function (x) { return ours(x.team.abbreviation); }),
          score: t.reduce(function (o, x) { o[ours(x.team.abbreviation)] = +x.score || 0; return o; }, {})
        };
      });
      week = { season: j.season && j.season.year, week: j.week && j.week.number, type: type, games: games, label: (type === 3 ? 'Playoffs week ' : 'Week ') + (j.week && j.week.number) };
      week.id = week.season + '-' + week.type + '-' + week.week;
      return week;
    });
  }
  function openTeams() { // teams that play this week and haven't kicked off yet
    var t = {};
    week.games.forEach(function (g) { if (g.state === 'pre') g.teams.forEach(function (x) { t[x] = true; }); });
    return t;
  }

  /* ---------- drafting ---------- */
  var prevPool = H.pool;
  H.pool = function () {
    return R.setup.weekly ? R.setup.weekly.rows : prevPool && prevPool();
  };
  function rows() { // fixed when the draft starts, so coming back to it replays the same rolls
    var open = openTeams();
    return (window.FNG_PLAYERS || []).filter(function (r) { return open[r[2]] && r[4] > 0; }).map(function (r) {
      var x = r.slice(); x[3] = Math.round(r[3] / r[4] * 10) / 10; return x; // average a game
    });
  }
  // For resume.js: whose games have started since this draft began, and whether what's left is too little to finish it.
  // shortcut: only checked when you come back, so a draft left paused on screen keeps its teams. Check every turn if people use that.
  H.shut = function () {
    var w = R.setup.weekly; if (!w) return null;
    var open = openTeams(), teams = {};
    w.rows.forEach(function (r) { if (!open[r[2]]) teams[r[2]] = true; });
    return { teams: Object.keys(teams), late: window.FNG.mostPlayers(w.rows.filter(function (r) { return open[r[2]]; })) < R.setup.players.length };
  };
  // This week's team. If there are two (a second device, before signing in), the first one drafted counts.
  // On a shared device, each Google account has its own.
  function mine() { return leagues().filter(function (l) { return l.id === week.id && (!l.uid || !A.signedIn() || l.uid === A.user.uid); }).sort(function (a, b) { return a.made - b.made; })[0]; }
  function unfinished() { var s = R.resume && R.resume.saved(true); return s && s.week === week.id ? s : null; }
  function startWeekly() {
    if (mine()) { openLive(); return; }
    if (unfinished()) { lobbySetup = R.setup; R.resume.go(true); return; }
    var open = Object.keys(openTeams()).length;
    if (open < 6) { R.toast('Too many of this week\'s games have started. Come back for next week.'); return; }
    lobbySetup = R.setup;
    // on your own, like the daily challenge, whatever the main menu's settings are
    R.setup = Object.assign({}, lobbySetup, { players: [{ name: 'You', ai: false }], weekly: { id: week.id, label: week.label, season: week.season, rows: rows() }, daily: null, mode: 'now', game: 'classic', search: false, timer: 30, pts: true, hint: false, hard: false });
    if (R.cantStart(1)) { // late in the week
      R.setup = lobbySetup; lobbySetup = null;
      R.toast('Not enough players left this week. Come back for next week.'); return;
    }
    R.startGame();
  }
  // the number on a pick card is an average this week, not a season total
  new MutationObserver(function () {
    if (!R.setup || !R.setup.weekly) return;
    var b = $('pickBox').querySelector('.pick-pts');
    if (b && !b.dataset.wk) { b.dataset.wk = 1; b.lastChild && b.lastChild.nodeType === 3 && (b.lastChild.textContent = 'points a game this season'); }
  }).observe($('pickBox'), { childList: true, subtree: true });

  var prevFinish = H.finish;
  H.finish = function (st) {
    if (prevFinish) prevFinish(st);
    if (!R.setup.weekly) return;
    var league = {
      id: R.setup.weekly.id, label: R.setup.weekly.label, made: Date.now(),
      teams: st.map(function (r) {
        var p = r.participant;
        return { name: p.name, ai: p.isAi, slots: Object.keys(p.roster.slots).map(function (s) { var x = p.roster.slots[s]; return [s, x.name, x.position, x.team, x.photo || null]; }) };
      })
    };
    saveLeague(league);
    drafted = true;
    $('againBtn').innerHTML = 'Your team<small>' + esc(league.label) + ', live</small>';
    $('lobbyBtn').textContent = 'Main menu';
    if (lobbySetup) { R.setup = lobbySetup; lobbySetup = null; }
    var bar = document.createElement('div');
    bar.className = 'sharebar';
    bar.innerHTML = '<p>This is your team for <b>' + esc(league.label) + '</b>. The numbers above are season averages. The real score comes from this week\'s games. Come back to Weekly league any time to see how it\'s doing.</p><div class="again"><button class="btn" type="button" id="wkFollow">Follow live scores</button></div>';
    $('winner').appendChild(bar);
    $('wkFollow').addEventListener('click', function () { openLive(); });
  };

  var prevStart = H.start;
  H.start = function (G) { if (prevStart) prevStart(G); drafted = false; };
  // There's no rematch after a weekly draft: that button opens your team.
  document.addEventListener('click', function (e) {
    if (!drafted || $('results').hidden || !e.target.closest('#againBtn')) return;
    e.stopImmediatePropagation(); e.preventDefault();
    startWeekly();
  }, true);

  /* ---------- saved leagues (this device, and the account when signed in) ---------- */
  function leagues() { try { return JSON.parse(localStorage.getItem(LKEY)) || []; } catch (e) { return []; } }
  function keep(l) {
    var all = leagues().filter(function (x) { return x.made !== l.made; });
    all.unshift(l);
    all.sort(function (a, b) { return b.made - a.made; });
    try { localStorage.setItem(LKEY, JSON.stringify(all.slice(0, 10))); } catch (e) {}
  }
  function saveLeague(l) { keep(l); renderTile(); }
  // Once signed in: this week's team goes into the account, and onto the leaderboard when the player has a name.
  // Only after the account's own teams have arrived, so a second draft on a new device can't get there first.
  var synced = null, posting = false;
  function publish() {
    var l = A.signedIn() && synced === A.user.uid && mine(), uid = l && A.user.uid;
    if (!l) return;
    if (l.saved !== uid) {
      l.uid = l.saved = uid; keep(l);
      A.fb().then(function (F) { // as text: the database doesn't take lists inside lists
        return F.db.collection('users').doc(uid).collection('weekly').doc(String(l.made)).set({ made: l.made, json: JSON.stringify(l) });
      }).catch(function () { delete l.saved; keep(l); });
    }
    var people = l.teams.filter(function (t) { return !t.ai; }), name = A.name(), look = A.look() || {};
    if (l.posted || posting || !name || people.length !== 1) return; // several people on one team sheet: no telling who's who
    posting = true;
    A.fb().then(function (F) {
      var ref = F.db.collection('weekly').doc(l.id).collection('teams').doc(uid);
      return ref.get().then(function (d) { // the first one posted stays
        return d.exists || ref.set({ name: name, photo: window.RND_PROFILE.pack(look.icon, look.team, A.user.photoURL), picks: people[0].slots.map(function (s) { return [s[0], s[3], s[4] || '', s[1]].join('|'); }), at: F.FieldValue.serverTimestamp() });
      });
    }).then(function () { l.posted = true; keep(l); board.at = 0; refresh(); }).catch(function () {}).then(function () { posting = false; });
  }
  A.onUser(function () {
    renderTile();
    if (!A.signedIn()) return;
    var uid = A.user.uid;
    A.fb().then(function (F) { return F.db.collection('users').doc(uid).collection('weekly').orderBy('made', 'desc').limit(10).get(); }).then(function (q) {
      if (!A.signedIn() || A.user.uid !== uid) return;
      var seen = {};
      leagues().forEach(function (l) { seen[l.made] = true; });
      q.docs.forEach(function (d) { try { var l = JSON.parse(d.data().json); l.uid = l.saved = uid; if (!seen[l.made]) keep(l); } catch (e) {} });
      synced = uid;
      refresh();
    }).catch(function () {});
  });

  function refresh() { renderTile(); if (!$('weekly').hidden && week && mine()) draw(mine()); }
  A.named.push(refresh);

  /* ---------- live scoring ---------- */
  function n(x) { return +x || 0; }
  function split(x) { return String(x || '0/0').split(/[\/-]/).map(n); }
  // athlete id -> points, and team -> D/ST points, from one game's box score
  function scoreGame(sum, game) {
    var out = { players: {}, dst: {} };
    var teams = (sum.boxscore && sum.boxscore.players) || [];
    var t = {}; // per-team counts the other team's defense needs
    teams.forEach(function (side) {
      var abbr = ours(side.team.abbreviation), tt = t[abbr] = { sacked: 0, ints: 0, fumLost: 0, defTd: 0 };
      side.statistics.forEach(function (cat) {
        var k = cat.keys;
        cat.athletes.forEach(function (a) {
          var id = a.athlete.id, v = {}, pts = 0;
          k.forEach(function (key, i) { v[key] = a.stats[i]; });
          switch (cat.name) {
            case 'passing':
              pts = n(v.passingYards) * 0.04 + n(v.passingTouchdowns) * 4 - n(v.interceptions) * 2;
              tt.ints += n(v.interceptions); tt.sacked += split(v['sacks-sackYardsLost'])[0]; break;
            case 'rushing': pts = n(v.rushingYards) * 0.1 + n(v.rushingTouchdowns) * 6; break;
            case 'receiving': pts = n(v.receptions) + n(v.receivingYards) * 0.1 + n(v.receivingTouchdowns) * 6; break;
            case 'fumbles': pts = -2 * n(v.fumblesLost); tt.fumLost += n(v.fumblesLost); break;
            case 'defensive': tt.defTd += n(v.defensiveTouchdowns); break; // ESPN counts interception returns in here too
            case 'kickReturns': tt.defTd += n(v.kickReturnTouchdowns); break;
            case 'puntReturns': tt.defTd += n(v.puntReturnTouchdowns); break;
            case 'kicking': {
              var fg = split(v['fieldGoalsMade/fieldGoalAttempts']), xp = split(v['extraPointsMade/extraPointAttempts']), long = n(v.longFieldGoalMade);
              pts = fg[0] * 3 + (long >= 50 ? 2 : long >= 40 ? 1 : 0) + xp[0] - (fg[1] - fg[0]) - (xp[1] - xp[0]);
              break;
            }
          }
          if (pts) out.players[id] = (out.players[id] || 0) + pts;
        });
      });
    });
    game.teams.forEach(function (abbr) {
      var opp = game.teams.filter(function (x) { return x !== abbr; })[0], o = t[opp] || {}, me = t[abbr] || {}, pa = game.score[opp] || 0;
      var tier = pa === 0 ? 10 : pa <= 6 ? 7 : pa <= 13 ? 4 : pa <= 20 ? 1 : pa <= 27 ? 0 : pa <= 34 ? -1 : -4;
      out.dst[abbr] = n(o.sacked) + 2 * n(o.ints) + 2 * n(o.fumLost) + 6 * n(me.defTd) + (game.state === 'pre' ? 0 : tier);
    });
    return out;
  }
  var boxes = {}; // game id -> its last score sheet. A finished game isn't asked for again, and a failed request keeps the old numbers.
  function scoresFor(w, teams) { // teams: only their games, or every game if left out
    var started = w.games.filter(function (g) { return g.state !== 'pre' && (!teams || g.teams.some(function (t) { return teams.indexOf(t) >= 0; })); });
    return Promise.all(started.map(function (g) {
      var old = boxes[g.id];
      if (old && old.done) return old;
      return getJSON(API + 'summary?event=' + g.id).then(function (s) { var x = scoreGame(s, g); x.done = g.state === 'post'; return boxes[g.id] = x; }).catch(function () { return old || { players: {}, dst: {} }; });
    })).then(function (all) {
      var players = {}, dst = {};
      all.forEach(function (x) { Object.keys(x.players).forEach(function (k) { players[k] = (players[k] || 0) + x.players[k]; }); Object.keys(x.dst).forEach(function (k) { dst[k] = x.dst[k]; }); });
      return { players: players, dst: dst, week: w };
    });
  }
  function liveScores() { return loadWeek().then(function (w) { return scoresFor(w); }); }
  // One spot's points so far, or null if his game hasn't started
  function spotPts(s, live) {
    var g = gameFor(s[3], live.week);
    return !g || g.state === 'pre' ? null : s[2] === 'DST' ? (live.dst[s[3]] || 0) : (live.players[String(s[4])] || 0);
  }
  function gameFor(team, w) { return w.games.filter(function (g) { return g.teams.indexOf(team) >= 0; })[0]; }
  function when(g) {
    if (!g) return 'No game this week';
    if (g.state === 'pre') return new Date(g.date).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' });
    var s = g.teams.map(function (t) { return t + ' ' + g.score[t]; }).join(' · ');
    return (g.state === 'post' ? 'Final · ' : g.detail + ' · ') + s;
  }

  function openLive() {
    var l = mine() || leagues()[0];
    if (!l) return;
    R.show('weekly');
    var box = $('weekly');
    box.innerHTML = '<div class="wk-head"><div><span class="eyebrow">Weekly league</span><h1>' + esc(l.label) + ' live</h1><p class="muted" id="wkNote">Loading this week\'s box scores…</p></div><div class="again"><button class="ghost" type="button" id="wkBack">Main menu</button><button class="btn" type="button" id="wkRefresh">Refresh</button></div></div><div id="wkBody"></div><div id="wkBoard"></div>';
    $('wkBack').addEventListener('click', function () { clearInterval(timer); R.show('lobby'); R.renderLobby(); });
    $('wkRefresh').addEventListener('click', function () { draw(l); });
    clearInterval(timer);
    draw(l);
    timer = setInterval(function () { if (!$('weekly').hidden) draw(l); else clearInterval(timer); }, 60000);
  }
  function draw(l) {
    liveScores().then(function (live) {
      var w = live.week, inWeek = w.id === l.id;
      var people = l.teams.filter(function (t) { return !t.ai; }); // drafts from before it was just you can have CPUs in them
      var teams = (people.length ? people : l.teams).map(function (t) {
        var rows = t.slots.map(function (s) {
          var team = s[3], g = inWeek ? gameFor(team, w) : null;
          var pts = inWeek ? spotPts(s, live) : null;
          return { slot: s[0], name: s[1], pos: s[2], team: team, pts: pts, g: g };
        });
        return { name: t.name, ai: t.ai, rows: rows, total: rows.reduce(function (a, r) { return a + (r.pts || 0); }, 0) };
      }).sort(function (a, b) { return b.total - a.total; });
      var playing = w.games.some(function (g) { return g.state === 'in'; }), begun = w.games.some(function (g) { return g.state !== 'pre'; }), done = w.games.every(function (g) { return g.state === 'post'; });
      $('wkNote').textContent = !inWeek ? 'That week is over. These were the teams.' : done ? 'Every game is final. Kickers are estimated from the box score.' : playing ? 'Games are on. Scores update every minute.' : begun ? 'Scores so far. There are more games to come this week.' : 'Points start counting at kickoff.';
      $('wkBody').innerHTML = teams.map(function (t, i) {
        return '<div class="panel st wk-team"><div class="st-top">' + (teams.length > 1 ? '<span class="place">' + (i + 1) + '</span>' : '') + '<b>' + esc(t.name) + (t.ai ? ' <small>CPU</small>' : '') + '</b><span class="tp">' + fmt(t.total) + '</span></div>' +
          '<div class="wk-rows">' + t.rows.map(function (r) {
            return '<div class="wk-row"><span class="sl">' + R.sl(r.slot) + '</span><span class="who"><b>' + esc(r.name) + '</b><small>' + esc(when(r.g)) + '</small></span><span class="p">' + (r.pts == null ? '–' : fmt(r.pts)) + '</span></div>';
          }).join('') + '</div></div>';
      }).join('');
      if (inWeek) drawBoard(live);
    }).catch(function () { $('wkNote').textContent = 'Couldn\'t reach the live scores. Check your connection and hit Refresh.'; });
  }

  /* ---------- the leaderboard: everyone's team, scored here from the same box scores ---------- */
  // The database only holds who picked whom, so scores move for people who aren't online, and nobody can post a made-up score.
  // shortcut: the first 200 teams it returns, sorted here. Past that, a server has to add up the scores.
  var board = { id: '', at: 0, rows: [] }, GRACE = 60 * 60000;
  function loadBoard(id) {
    if (board.id === id && Date.now() - board.at < 5 * 60000) return Promise.resolve(board.rows);
    return A.fb().then(function (F) { return F.db.collection('weekly').doc(id).collection('teams').limit(200).get(); }).then(function (q) {
      board = { id: id, at: Date.now(), rows: q.docs.map(function (d) { return { uid: d.id, x: d.data() }; }) };
      return board.rows;
    });
  }
  // Someone else's picks: one player a spot, nobody twice, and nobody whose game was well under way when the team was posted.
  function total(x, live) {
    var at = x.at && x.at.toMillis ? x.at.toMillis() : 0, spots = {}, used = {}, sum = 0;
    (Array.isArray(x.picks) ? x.picks : []).forEach(function (t) {
      var p = String(t).split('|'), dst = p[0] === 'DST', who = dst ? p[1] : p[2], g = gameFor(p[1], live.week);
      if (window.FNG.STARTING_SLOTS.indexOf(p[0]) < 0 || spots[p[0]] || used[who]) return;
      spots[p[0]] = used[who] = true;
      if (g && at < Date.parse(g.date) + GRACE) sum += spotPts([p[0], '', dst ? 'DST' : '', p[1], p[2]], live) || 0;
    });
    return sum;
  }
  function drawBoard(live) {
    var id = live.week.id, P = window.RND_PROFILE;
    loadBoard(id).then(function (rows) {
      if (!$('wkBoard')) return;
      var all = rows.map(function (r) { return { me: A.user && r.uid === A.user.uid, x: r.x, pts: Math.round(total(r.x, live) * 10) / 10 }; }).sort(function (a, b) { return b.pts - a.pts; }), place = 0;
      var ask = !A.signedIn() ? '<p class="muted">Sign in with Google to put your team on the leaderboard.</p><button class="btn" type="button" data-wk="sign">Sign in</button>'
        : !A.name() ? '<p class="muted">Pick a player name to put your team on the leaderboard.</p><button class="btn" type="button" data-wk="name">Pick a name</button>' : '';
      $('wkBoard').innerHTML = '<div class="panel st open wk-team"><h2>' + esc(live.week.label) + ' leaderboard</h2>' + (all.length ? '<ol class="lboard">' + all.map(function (r, i) {
        var l = P.row(r.x);
        if (!i || r.pts !== all[i - 1].pts) place = i + 1; // ties share a place
        return '<li' + (r.me ? ' class="me"' : '') + '><span class="rk">' + place + '</span>' + (P.face(l.icon, l.team) || (l.photo ? '<img src="' + esc(l.photo) + '" alt="" referrerpolicy="no-referrer">' : '<i></i>')) + '<b>' + esc(l.name) + '</b>' + P.logo(l.team) + '<span class="pt">' + fmt(r.pts) + '</span></li>';
      }).join('') + '</ol>' : '<p class="muted">Nobody is on it yet this week.</p>') + ask + '<p class="muted">Players whose games were already on when a team joined the leaderboard don\'t count here.</p></div>';
    }).catch(function () { if ($('wkBoard')) $('wkBoard').innerHTML = ''; }); // the database rules for it aren't published yet, or no connection
  }
  $('weekly').addEventListener('click', function (e) {
    var b = e.target.closest('[data-wk]'); if (!b) return;
    if (b.getAttribute('data-wk') === 'sign') A.signIn().catch(function () {}); else A.pickName();
  });

  /* ---------- your players, under the button on the main menu ---------- */
  function renderBar() {
    var bar = $('mWeeklyBar'); if (!bar) return;
    var l = mine(), t = l && (l.teams.filter(function (x) { return !x.ai; })[0] || l.teams[0]);
    function put(live) {
      var sum = 0;
      var html = window.FNG.STARTING_SLOTS.map(function (slot) {
        var s = t && t.slots.filter(function (x) { return x[0] === slot; })[0], pts = s && live ? spotPts(s, live) : null;
        sum += pts || 0;
        return '<span class="wk-p' + (s ? '' : ' free') + '"><small>' + R.sl(slot) + '</small>' + (s ? R.mug({ name: s[1], position: s[2], team: s[3], photo: s[4] }) : '<i></i>') +
          '<b>' + (s ? esc(s[2] === 'DST' ? s[3] : s[1].replace(/^\S+ /, '')) : 'Open') + '</b><em>' + (pts == null ? '–' : fmt(pts)) + '</em></span>';
      }).join('') + '<span class="wk-p sum"><small>Total</small><em>' + (t ? fmt(sum) : '–') + '</em></span>';
      if (bar.drawn !== html) { bar.innerHTML = html; bar.drawn = html; }
    }
    if (!t) { put(); return; }
    if (!bar.drawn || bar.team !== l.made) { bar.team = l.made; put(); }
    scoresFor(week, t.slots.map(function (s) { return s[3]; })).then(function (live) { if (bar.team === l.made && mine()) put(live); });
  }

  /* ---------- the tile on the main screen ---------- */
  var tile = A.extra('weeklyTile', 'Weekly league', 'Draft for this week\'s real games. Points add up live as they\'re played.', 'Draft this week');
  tile.hidden = true;
  tile.querySelector('button').addEventListener('click', startWeekly);
  function renderTile() {
    if (!week) return;
    var open = Object.keys(openTeams()).length, has = !!mine(), going = !has && unfinished();
    tile.hidden = !(open >= 6 || has || going);
    tile.querySelector('b').textContent = 'Weekly league · ' + week.label;
    tile.dataset.week = week.label;
    tile.dataset.live = week.games.some(function (g) { return g.state === 'in'; }) ? '1' : '';
    tile.querySelector('small').textContent = has ? 'Your team is in. See how it\'s doing.' : going ? 'Your draft isn\'t finished. Pick up where you left off.' : 'One draft a week, from the ' + open + ' teams that haven\'t played yet. Points add up live during the games.';
    tile.querySelector('button').textContent = has ? 'See your team' : going ? 'Resume draft' : 'Draft this week';
    renderBar(); publish();
  }
  loadWeek().then(renderTile).catch(function () {});
  setInterval(function () { if (!document.hidden) loadWeek().then(renderTile).catch(function () {}); }, 120000);
})();
