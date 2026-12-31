/* Roll & Draft weekly league: draft for this week's real games, then watch the points add up live.
   One draft a week: once it's finished that's your team until ESPN moves to the next week, and an unfinished one picks up where it was.
   The draft works like any other, but only teams whose game hasn't kicked off can come up, and the number next to each
   player is his average a game this season. Live points come from ESPN's public box scores and are scored with the
   game's usual PPR rules. Field goal distances aren't in a live box score, so kickers are an estimate until the
   nightly data catches up.
   NBA teams play two to four times a week. Every game a player has from the draft to the end of the week counts, and
   nobody can draft a game that has already started. */
(function () {
  'use strict';
  var R = window.RND;
  if (!R || !R.app || !window.RND_PROFILE) return;
  var NBA = window.RND_SPORT === 'nba';
  var H = R.hooks, A = R.app, esc = R.esc, fmt = R.fmt;
  var $ = function (id) { return document.getElementById(id); };
  var API = 'https://site.api.espn.com/apis/site/v2/sports/' + (NBA ? 'basketball/nba/' : 'football/nfl/');
  var ABBR = NBA ? {} : { LAR: 'LA', WSH: 'WAS' }; // ESPN's team codes that differ from ours
  var LKEY = RND_KEY('rnd-weekly-v1'), SEEN = RND_KEY('rnd-weekly-seen'); // seen: the last week whose results you've opened
  var week = null, lobbySetup = null, timer = null;

  function ours(a) { return ABBR[a] || a; }
  function getJSON(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }

  /* ---------- this week's games ---------- */
  function game(ev) {
    var t = ev.competitions[0].competitors;
    return {
      id: ev.id, date: ev.date, state: ev.status.type.state, detail: ev.status.type.shortDetail, off: ev.status.type.name === 'STATUS_POSTPONED',
      teams: t.map(function (x) { return ours(x.team.abbreviation); }),
      score: t.reduce(function (o, x) { o[ours(x.team.abbreviation)] = +x.score || 0; return o; }, {})
    };
  }
  function loadWeek() {
    if (NBA) return loadNbaWeek();
    return getJSON(API + 'scoreboard').then(function (j) {
      R.liveJson = j; if (R.live) R.live(j);
      var w = nflWeek(j);
      return (isOver(w) ? afterNfl(w) : Promise.resolve(w)).then(function (x) { return week = x; });
    });
  }
  function nflWeek(j) {
    var type = j.season && j.season.type, n = j.week && j.week.number; // 2 regular season, 3 playoffs
    return { id: (j.season && j.season.year) + '-' + type + '-' + n, season: j.season && j.season.year, week: n, type: type, games: (j.events || []).map(game), label: (type === 3 ? 'Playoffs week ' : 'Week ') + n };
  }
  function getNfl(id) { var p = id.split('-'); return getJSON(API + 'scoreboard?seasontype=' + p[1] + '&week=' + p[2] + '&dates=' + p[0]).then(nflWeek); }
  // A week ends with its last game, a day or so before ESPN moves on. It stays if the next one has no real games yet, like a playoff round nobody has reached.
  function afterNfl(w) {
    return getNfl(w.type === 2 && w.week >= 18 ? w.season + '-3-1' : [w.season, w.type, w.week + 1].join('-')).then(function (x) {
      return x.id !== w.id && x.games.length && x.games.every(function (g) { return g.teams.every(function (t) { return window.FNG_TEAMS[t]; }); }) ? x : w;
    }, function () { return w; });
  }
  // The NBA has no weeks of its own: ours run Monday to Sunday, and end at 10:00 UTC on Monday, after the last West Coast game.
  // ESPN gives one day at a time. A past day that's all final isn't asked for again, and a coming day only every half hour.
  // The id is <year>-4-<week of the year>: 4 is the off-season in football, so it can't be a football week, and the database rules take it.
  var DAY = 86400000, days = {};
  function nbaWeek(now) {
    var today = Math.floor((now - 10 * 3600000) / DAY) * DAY, mon = today - (new Date(today).getUTCDay() + 6) % 7 * DAY, year = new Date(mon + 3 * DAY).getUTCFullYear();
    function text(t) { return new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }); }
    var a = text(mon), b = text(mon + 6 * DAY);
    // Numbered like the NFL's, from the week the season opens: the one with October 23 in it.
    // shortcut: right for every opening night from 2022 to 2026; read it from the schedule if the season ever starts in another week.
    var y = new Date(mon).getUTCFullYear() - (new Date(mon).getUTCMonth() < 8 ? 1 : 0), oct = Date.UTC(y, 9, 23), k = Math.round((mon - oct + (new Date(oct).getUTCDay() + 6) % 7 * DAY) / (7 * DAY)) + 1, dates = a + '–' + (a.slice(0, 3) === b.slice(0, 3) ? b.slice(4) : b);
    return { today: today, monday: mon, id: year + '-4-' + (Math.floor((mon + 3 * DAY - Date.UTC(year, 0, 1)) / (7 * DAY)) + 1), label: k > 0 ? 'Week ' + k : dates, dates: dates, season: window.FNG_DATA.season };
  }
  function loadNbaWeek() {
    return nbaGames(nbaWeek(Date.now())).then(function (w) {
      if (!isOver(w)) return w;
      var next = nbaWeek(w.monday + 7.5 * DAY); next.today = w.today; // the last game is final, so the next week is open
      return nbaGames(next).then(function (x) { return x.games.length ? x : w; }, function () { return w; });
    }).then(function (w) { return week = w; });
  }
  function nbaGames(w) {
    var list = [0, 1, 2, 3, 4, 5, 6].map(function (n) { return w.monday + n * DAY; });
    return Promise.all(list.map(function (d) {
      var old = days[d];
      if (old && (d < w.today ? old.games.every(function (g) { return g.state === 'post'; }) : d > w.today && Date.now() - old.at < 30 * 60000)) return old.games;
      return getJSON(API + 'scoreboard?dates=' + new Date(d).toISOString().slice(0, 10).replace(/-/g, '')).then(function (j) {
        var games = (j.events || []).filter(function (ev) { return ev.season.type !== 1; }).map(game).filter(function (g) { return g.teams.every(function (t) { return window.FNG_TEAMS[t]; }); }); // no preseason or All-Star games
        days[d] = { at: Date.now(), games: games };
        return games;
      });
    })).then(function (all) {
      w.games = [].concat.apply([], all).sort(function (a, b) { return Date.parse(a.date) - Date.parse(b.date); });
      return w;
    });
  }
  // Any week by its id, for the results of one that's over. The current one is always asked for again.
  var past = {};
  function weekById(id) {
    if (!week || week.id === id) return loadWeek().then(function (w) { return w.id === id ? w : pastWeek(id); });
    return pastWeek(id);
  }
  function pastWeek(id) {
    var w;
    if (past[id]) return Promise.resolve(past[id]);
    if (NBA) {
      w = nbaById(id); w.today = nbaWeek(Date.now()).today;
      return nbaGames(w).then(function () { w.over = true; return past[id] = w; });
    }
    return getNfl(id).then(function (x) { x.id = id; x.over = true; return past[id] = x; });
  }
  function nbaMonday(year, k) { // the other way round from nbaWeek: the Monday of the week whose Thursday is in the year's k-th seven days
    var from = Date.UTC(year, 0, 1) + (k - 1) * 7 * DAY;
    return from + (11 - new Date(from).getUTCDay()) % 7 * DAY - 3 * DAY;
  }
  function nbaById(id) { var p = id.split('-').map(Number); return nbaWeek(nbaMonday(p[0], p[2]) + DAY / 2); }
  function openTeams(w) { // teams that play this week and haven't kicked off yet
    var t = {};
    (w || week).games.forEach(function (g) { if (g.state === 'pre') g.teams.forEach(function (x) { t[x] = true; }); });
    return t;
  }

  /* ---------- drafting ---------- */
  var prevPool = H.pool;
  H.pool = function () {
    return R.setup.weekly ? R.setup.weekly.rows : prevPool && prevPool();
  };
  function rows(w) { // fixed when the draft starts, so coming back to it replays the same rolls
    var open = openTeams(w);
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
  function ownTeams() { return leagues().filter(function (l) { return !l.uid || !A.signedIn() || l.uid === A.user.uid; }).sort(function (a, b) { return a.made - b.made; }); }
  function mine(id) { return ownTeams().filter(function (l) { return l.id === (id || week.id); })[0]; }
  // The week before this one, if you played it: its results stay on the menu for two weeks.
  function lastOne() { var l = ownTeams().filter(function (x) { return x.id !== week.id && Date.now() - x.made < 14 * DAY; }).pop(); return l && mine(l.id); }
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
    var steal = R.G.review(st[0].participant).steal, league = {
      sport: window.RND_SPORT, id: R.setup.weekly.id, label: R.setup.weekly.label, made: Date.now(),
      best: Object.keys(st[0].participant.roster.slots).filter(function (s) { return st[0].participant.roster.slots[s] === steal.player; })[0], // the best pick's spot
      teams: st.map(function (r) {
        var p = r.participant;
        return { name: p.name, ai: p.isAi, slots: Object.keys(p.roster.slots).map(function (s) { var x = p.roster.slots[s]; return [s, x.name, x.position, x.team, x.photo || null].concat(NBA ? nextGame(x.team) : []); }) };
      })
    };
    saveLeague(league);
    if (lobbySetup) { R.setup = lobbySetup; lobbySetup = null; }
    showLocked(league, st[0].participant, steal);
  };
  // Cards in a circle: the first one large in the middle, the others moving around it. --k is where on the circle a card starts, from 0 to 1.
  function orbHTML(cards) {
    return '<div class="orb"><div class="orb-mid"><div class="ob">' + cards[0] + '</div><span>Best pick</span></div>' + cards.slice(1).map(function (c, i) { return '<div class="ox" style="--k:' + (i / (cards.length - 1)).toFixed(4) + ';--i:' + i + '"><div class="oy"><div class="ob">' + c + '</div></div></div>'; }).join('') + '</div>';
  }
  // The end of a weekly draft: your players one at a time, lowest average first, while their averages add up to a projected total.
  // Then that total and your best pick. A tap moves to the next player, and Skip goes to the end.
  // steal, from the engine's review, is the best pick: the player furthest above a typical team's best at his position.
  // In the NBA an average counts once for every game he has left in the week, w.
  function showLocked(l, me, steal, sample, w) {
    var slots = me.roster.slots, list = Object.keys(slots).map(function (s) { return { slot: s, p: slots[s], n: NBA && (w || week).games.filter(function (g) { return g.state === 'pre' && g.teams.indexOf(slots[s].team) >= 0; }).length || 1 }; }).sort(function (a, b) { return a.p.points - b.p.points; });
    var calm = matchMedia('(prefers-reduced-motion: reduce)').matches, M = window.FNG_MUSIC, box = $('weekly'), n = 0, sum = 0, next, last = 0;
    function music(what, a, b) { try { M[what](a, b); } catch (e) { console.warn(e); } }
    function climb(el, from, to) { // the number runs up to its new value
      var t0 = performance.now();
      el.textContent = fmt(calm ? to : from);
      if (!calm) requestAnimationFrame(function step(now) {
        var x = Math.min(1, Math.max(0, (now - t0) / 600));
        el.textContent = fmt(from + (to - from) * (1 - Math.pow(1 - x, 3)));
        if (x < 1 && el.isConnected) requestAnimationFrame(step);
      });
    }
    clearInterval(timer); view = null;
    R.theme(null); R.show('weekly'); music('song', 'tense');
    box.innerHTML = '<div class="lk"><div class="lk-bar" aria-hidden="true">' + list.map(function () { return '<i></i>'; }).join('') + '</div><p class="lk-n" id="lkN">Your team for ' + esc(l.label) + '</p><div class="lk-card" id="lkCard" aria-live="polite"></div>' +
      '<div class="lk-sum"><small>Projected points</small><b id="lkSum">0.0</b></div><div class="lk-tray" id="lkTray" aria-hidden="true">' + list.map(function () { return '<span></span>'; }).join('') + '</div><button class="ghost" type="button" id="lkSkip">Skip</button></div>';
    var stage = box.firstChild;
    stage.addEventListener('click', function (e) {
      if (e.target.id === 'lkSkip') { finale(); return; }
      if (Date.now() - last > 250) { last = Date.now(); step(); }
    });
    $('lkSkip').focus({ preventScroll: true });
    next = setTimeout(step, 1000);
    function step() {
      clearTimeout(next);
      if (n === list.length) { finale(); return; }
      var x = list[n], card = { name: x.p.name, position: x.p.position, team: x.p.team, photo: x.p.photo };
      if (n) $('lkTray').children[n - 1].innerHTML = R.card(list[n - 1].p, 'mini');
      stage.querySelectorAll('.lk-bar i')[n].className = 'on';
      R.theme(x.p.team);
      $('lkN').textContent = R.sl(x.slot) + ' · ' + (n + 1) + ' of ' + list.length;
      $('lkCard').innerHTML = R.card(card, 'big deal', { big: true, extra: '<div class="pick-team">' + esc(R.teamName(x.p.team)) + '</div><div class="pick-pts"><b>' + fmt(x.p.points) + '</b>average' + (NBA ? ', ' + x.n + (x.n > 1 ? ' games' : ' game') : '') + '</div>' });
      climb($('lkSum'), sum, sum += x.p.points * x.n);
      music('play', 'row', n);
      n++;
      next = setTimeout(step, n === list.length ? 2200 : 1500);
    }
    function finale() {
      clearTimeout(next);
      var total = list.reduce(function (a, x) { return a + x.p.points * x.n; }, 0), p = steal.player;
      R.theme(p.team);
      var spin = [p].concat(list.filter(function (x) { return x.p !== p; }).reverse().map(function (x) { return x.p; })).map(function (x) { x = Object.assign({}, x, { games: 0 }); return R.card(x, 'mini', { pts: true, opens: x }); }); // no games: these points are already an average
      box.innerHTML = '<div class="lk-end"><span class="wk-when">' + esc(l.label) + '</span><div class="lk-sum"><small>Projected points</small><b id="lkSum"></b></div><p>' + (NBA ? 'Each average, times his games left this week.' : 'Averages added up.') + ' The real points come from their games.</p>' +
        orbHTML(spin) +
        '<p><b>' + esc(R.full(p)) + '</b> averages ' + fmt(p.points) + (steal.diff > 0 ? ', ' + fmt(steal.diff) + ' more than a typical team\'s best ' + R.sl(p.position) : '') + '. Tap any card to play with it.</p>' +
        '<div class="again"><button class="btn" type="button" id="wkFollow">Follow live scores</button><button class="ghost" type="button" id="wkBack">Main menu</button></div><div id="wkAsk"></div></div>';
      climb($('lkSum'), 0, total);
      $('wkFollow').addEventListener('click', function () { if (sample) R.toast('This is a sample team, so it has no live scores.'); else openLive(l); });
      $('wkBack').addEventListener('click', function () { R.theme(null); R.show('lobby'); R.renderLobby(); });
      askNote();
      window.scrollTo({ top: 0 });
      music('song', 'main'); music('play', 'win');
      R.confetti();
    }
  }
  // index.html?ending (&sport=nba): that page with a made-up team, to look at. Nothing is saved or posted, and your own weekly draft isn't touched.
  function sampleEnding() {
    var next = Object.keys(openTeams()).length >= 6 ? Promise.resolve(week) : NBA ? nbaGames(nbaWeek(Date.now() + 7 * DAY)) // too few games left: next week's
      : getNfl([week.season, week.type, week.week + 1].join('-'));
    return next.then(function (w) {
      var F = window.FNG, me = F.createParticipant('sample', 'You', true), G = new F.GameEngine([me], F.loadPlayersByTeam(rows(w)), {});
      while (!G.isComplete()) G.makeAiPick();
      showLocked({ label: w.label + ' (sample)' }, me, G.review(me).steal, true, w);
    }).catch(function (e) { console.warn(e); R.toast('Couldn\'t load the sample. Check your connection and try again.'); });
  }
  function kickoff(g) { return new Date(g.date).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' }); }
  // Joining the leaderboard late leaves out the players who have already played, so it's worth saying now.
  function askNote() {
    var el = $('wkAsk'); if (!el) return;
    var sign = !A.signedIn(), html = sign || !A.name() ? '<p><button type="button" class="linkish" data-wk="' + (sign ? 'sign">Sign in' : 'name">Pick a player name') + '</button> before your first game to be on the leaderboard.</p>' : '';
    if (el.innerHTML !== html) el.innerHTML = html;
  }

  /* ---------- saved leagues (this device, and the account when signed in) ---------- */
  function leagues() { try { return (JSON.parse(localStorage.getItem(LKEY)) || []).map(peopleOnly).filter(Boolean).map(function (l) {
    return NBA ? Object.assign(l, { label: nbaById(l.id).label }) : l; // teams saved before December 29, 2026 were named after the dates
  }); } catch (e) { return []; } }
  // Until December 25, 2026 a weekly draft had the lobby's CPUs in it. Their teams are dropped wherever a saved one is read.
  function peopleOnly(l) {
    var people = l.teams.filter(function (t) { return !t.ai; }), named = people.filter(function (t) { return !/^cpu( \d+)?$/i.test(t.name); });
    return people.length ? Object.assign({}, l, { teams: named.length ? named : people }) : null; // a CPU seat switched to a person can still be called CPU 1
  }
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
  function nine(a) { while (a.length < 9) a.push(''); return a; } // the database rules want nine, and the NBA has eight spots
  function publish() {
    var l = A.signedIn() && synced === A.user.uid && mine(), uid = l && A.user.uid;
    if (!l) return;
    if (l.saved !== uid) {
      l.uid = l.saved = uid; keep(l);
      A.fb().then(function (F) { // as text: the database doesn't take lists inside lists
        return F.db.collection('users').doc(uid).collection('weekly').doc(String(l.made)).set({ made: l.made, json: JSON.stringify(l) });
      }).catch(function () { delete l.saved; keep(l); });
    }
    var people = l.teams, name = A.name(), look = A.look() || {};
    if (l.posted || posting || !name || people.length !== 1) return; // several people on one team sheet: no telling who's who
    posting = true;
    A.fb().then(function (F) {
      var ref = F.db.collection('weekly').doc(l.id).collection('teams').doc(uid);
      return ref.get().then(function (d) { // the first one posted stays
        return d.exists || ref.set({ name: name, photo: window.RND_PROFILE.pack(look.icon, look.team, A.user.photoURL), picks: nine(people[0].slots.map(function (s) { return [s[0], s[3], s[4] || '', s[1], s[5] || ''].join('|'); })), at: F.FieldValue.serverTimestamp() });
      });
    }).then(function () { l.posted = true; keep(l); board.at = 0; refresh(); }).catch(function () {}).then(function () { posting = false; });
  }
  A.onUser(function () {
    renderTile();
    if (!A.signedIn()) { known = true; takeDare(); tellWeek(); return; }
    var uid = A.user.uid;
    A.fb().then(function (F) { return F.db.collection('users').doc(uid).collection('weekly').orderBy('made', 'desc').limit(20).get(); }).then(function (q) {
      if (!A.signedIn() || A.user.uid !== uid) return;
      var seen = {};
      leagues().forEach(function (l) { seen[l.made] = true; });
      q.docs.forEach(function (d) { try { var l = JSON.parse(d.data().json); l.uid = l.saved = uid; if (!seen[l.made] && (l.sport || 'nfl') === window.RND_SPORT) keep(l); } catch (e) {} });
      synced = uid;
      refresh();
    }).catch(function () {}).then(function () { known = true; takeDare(); tellWeek(); });
  });

  function refresh() { renderTile(); askNote(); if (!$('weekly').hidden && view) draw(view); }
  A.named.push(refresh);

  /* ---------- live scoring ---------- */
  function n(x) { return +x || 0; }
  function split(x) { return String(x || '0/0').split(/[\/-]/).map(n); }
  function scoreNba(sum) {
    var out = { players: {}, dst: {}, did: {} }; // did: points, rebounds, assists, steals, blocks, turnovers
    ((sum.boxscore && sum.boxscore.players) || []).forEach(function (side) {
      (side.statistics || []).forEach(function (cat) {
        cat.athletes.forEach(function (a) {
          function v(k) { return n(a.stats[cat.keys.indexOf(k)]); }
          out.players[a.athlete.id] = v('points') + 1.2 * v('rebounds') + 1.5 * v('assists') + 3 * v('steals') + 3 * v('blocks') - v('turnovers');
          if (a.stats.length) out.did[a.athlete.id] = ['points', 'rebounds', 'assists', 'steals', 'blocks', 'turnovers'].map(v);
        });
      });
    });
    return out;
  }
  // athlete id -> points, and team -> D/ST points, from one game's box score. did: the stats behind them, by kind
  function scoreGame(sum, game) {
    var out = { players: {}, dst: {}, did: {} };
    function many(x, one, more) { return n(x) + ' ' + (n(x) === 1 ? one : more); }
    function some(x, what) { return n(x) ? [n(x) + ' ' + what] : []; }
    var teams = (sum.boxscore && sum.boxscore.players) || [];
    var t = {}; // per-team counts the other team's defense needs
    teams.forEach(function (side) {
      var abbr = ours(side.team.abbreviation), tt = t[abbr] = { sacked: 0, ints: 0, fumLost: 0, defTd: 0 };
      side.statistics.forEach(function (cat) {
        var k = cat.keys;
        cat.athletes.forEach(function (a) {
          var id = a.athlete.id, v = {}, pts = 0, did = null;
          k.forEach(function (key, i) { v[key] = a.stats[i]; });
          switch (cat.name) {
            case 'passing':
              pts = n(v.passingYards) * 0.04 + n(v.passingTouchdowns) * 4 - n(v.interceptions) * 2; did = [n(v.passingYards) + ' pass yds', n(v.passingTouchdowns) + ' pass TD', n(v.interceptions) + ' INT'];
              tt.ints += n(v.interceptions); tt.sacked += split(v['sacks-sackYardsLost'])[0]; break;
            case 'rushing': pts = n(v.rushingYards) * 0.1 + n(v.rushingTouchdowns) * 6; did = [n(v.rushingYards) + ' rush yds'].concat(some(v.rushingTouchdowns, 'rush TD')); break;
            case 'receiving': pts = n(v.receptions) + n(v.receivingYards) * 0.1 + n(v.receivingTouchdowns) * 6; did = [many(v.receptions, 'catch', 'catches'), n(v.receivingYards) + ' rec yds'].concat(some(v.receivingTouchdowns, 'rec TD')); break;
            case 'fumbles': pts = -2 * n(v.fumblesLost); tt.fumLost += n(v.fumblesLost); did = some(v.fumblesLost, 'lost fumble'); break;
            case 'defensive': tt.defTd += n(v.defensiveTouchdowns); break; // ESPN counts interception returns in here too
            case 'kickReturns': tt.defTd += n(v.kickReturnTouchdowns); break;
            case 'puntReturns': tt.defTd += n(v.puntReturnTouchdowns); break;
            case 'kicking': {
              var fg = split(v['fieldGoalsMade/fieldGoalAttempts']), xp = split(v['extraPointsMade/extraPointAttempts']), long = n(v.longFieldGoalMade);
              pts = fg[0] * 3 + (long >= 50 ? 2 : long >= 40 ? 1 : 0) + xp[0] - (fg[1] - fg[0]) - (xp[1] - xp[0]); did = [fg.join('/') + ' field goals'].concat(some(long, 'yd long'), xp.join('/') + ' extra points');
              break;
            }
          }
          if (did) (out.did[id] = out.did[id] || {})[cat.name] = did;
          if (pts) out.players[id] = (out.players[id] || 0) + pts;
        });
      });
    });
    game.teams.forEach(function (abbr) {
      var opp = game.teams.filter(function (x) { return x !== abbr; })[0], o = t[opp] || {}, me = t[abbr] || {}, pa = game.score[opp] || 0;
      var tier = pa === 0 ? 10 : pa <= 6 ? 7 : pa <= 13 ? 4 : pa <= 20 ? 1 : pa <= 27 ? 0 : pa <= 34 ? -1 : -4;
      out.dst[abbr] = n(o.sacked) + 2 * n(o.ints) + 2 * n(o.fumLost) + 6 * n(me.defTd) + (game.state === 'pre' ? 0 : tier);
      out.did[abbr] = { game: [many(o.sacked, 'sack', 'sacks'), n(o.ints) + ' INT', many(o.fumLost, 'fumble recovery', 'fumble recoveries'), n(me.defTd) + ' TD', pa + ' points allowed'] };
    });
    return out;
  }
  var boxes = {}; // game id -> its last score sheet. A finished game isn't asked for again, and a failed request keeps the old numbers.
  function scoresFor(w, spots) { // only the games these spots need
    var need = {}, box = {};
    spots.forEach(function (s) { gamesFor(s, w).forEach(function (g) { need[g.id] = g.state !== 'pre' && !g.off; }); });
    var started = w.games.filter(function (g) { return need[g.id]; });
    return Promise.all(started.map(function (g) {
      var old = boxes[g.id];
      if (old && old.done) { box[g.id] = old; return; }
      return getJSON(API + 'summary?event=' + g.id).then(function (s) { var x = NBA ? scoreNba(s) : scoreGame(s, g); x.done = g.state === 'post'; box[g.id] = boxes[g.id] = x; }).catch(function () { box[g.id] = old; });
    })).then(function () { return { box: box, week: w }; });
  }
  // The games a spot counts for. A spot is [slot, name, position, team, ESPN id, first game's id (NBA), when it joined the leaderboard].
  // In the NBA that's every game from the first one on. Weeks before December 28, 2026 keep the rule they were played under: only that one.
  var ALL_FROM = Date.UTC(2026, 11, 28);
  function gamesFor(s, w) {
    var all = w.games.filter(function (g) { return g.teams.indexOf(s[3]) >= 0; }), first = NBA && all.filter(function (g) { return g.id === s[5]; })[0];
    if (NBA) all = !first ? [] : w.monday < ALL_FROM ? [first] : all.filter(function (g) { return Date.parse(g.date) >= Date.parse(first.date); });
    return all.filter(function (g) { return !s[6] || s[6] < Date.parse(g.date) + GRACE; });
  }
  // Each of those games on its own. pts: null until it starts. did: his stats in it, null before that or when the score sheet couldn't be reached.
  function spotGames(s, live) {
    return gamesFor(s, live.week).map(function (g) {
      var on = g.state !== 'pre' && !g.off, x = on && live.box[g.id], who = s[2] === 'DST' ? s[3] : String(s[4]);
      return { g: g, pts: !on ? null : x && (s[2] === 'DST' ? x.dst : x.players)[who] || 0, did: x ? x.did[who] || {} : null };
    });
  }
  // One spot's points so far, or null if he hasn't played yet.
  function spotPts(s, live) { return spotGames(s, live).reduce(function (a, x) { return x.pts == null ? a : (a || 0) + x.pts; }, null); }
  // His stats as a line of text, added up over the games given.
  function didLine(pos, games) {
    games = games.filter(function (x) { return x.did; });
    if (!games.length) return null;
    var none = games.every(function (x) { return x.g.state === 'post'; }) ? 'Didn\'t play' : 'No stats yet';
    if (NBA) {
      games = games.filter(function (x) { return x.did.length; });
      return games.length ? ['pts', 'reb', 'ast', 'stl', 'blk', 'TO'].map(function (t, i) { return games.reduce(function (a, x) { return a + x.did[i]; }, 0) + ' ' + t; }).join(' · ') : none;
    }
    var kinds = pos === 'WR' || pos === 'TE' ? ['receiving', 'rushing', 'passing', 'fumbles'] : ['game', 'passing', 'rushing', 'receiving', 'kicking', 'fumbles'];
    return [].concat.apply([], kinds.map(function (k) { return games[0].did[k] || []; })).join(' · ') || none;
  }
  // The game to talk about now: the one that's on, or the next one, or the last one.
  function nowOf(games) {
    function at(state) { return games.filter(function (x) { return x.g.state === state; }); }
    return (at('in')[0] || at('pre')[0] || at('post').pop() || {}).g;
  }
  // The first NBA game a pick made now counts for. If the week's last one tipped off during the draft, it's that one.
  function nextGame(team) {
    var all = week.games.filter(function (g) { return g.teams.indexOf(team) >= 0; });
    return (all.filter(function (g) { return g.state === 'pre' && Date.parse(g.date) > Date.now(); })[0] || all[all.length - 1] || {}).id || '';
  }
  function whenAll(r) { // an NBA player with several games: how many he has played, and the one that's next
    var n = r.games.length, k = r.games.filter(function (x) { return x.g.state === 'post' && !x.g.off; }).length;
    return n < 2 ? when(r.g) : k === n ? n + ' games played' : k + ' of ' + n + ' games · ' + (r.g.state === 'pre' ? 'Next ' : '') + when(r.g);
  }
  function when(g) {
    if (!g) return 'No game this week';
    if (g.state === 'pre') return kickoff(g);
    var s = g.teams.map(function (t) { return t + ' ' + g.score[t]; }).join(' · ');
    return (g.off ? 'Postponed · ' : g.state === 'post' ? 'Final · ' : g.detail + ' · ') + s;
  }

  // The player behind a spot, with his season average and his points that week, for opening his card.
  // Someone else's picks come from the leaderboard without a name, so he's found by his photo, or his team for a defense.
  function infoOf(s, pts, label) {
    var r = (window.FNG_PLAYERS || []).filter(function (x) { return s[2] === 'DST' ? x[1] === 'DST' && x[2] === s[3] : String(x[5]) === String(s[4]); })[0];
    if (!r && !s[1]) return null;
    return { name: r ? r[0] : s[1], position: r ? r[1] : s[2], team: r ? r[2] : s[3], photo: s[4], points: r && r[4] ? Math.round(r[3] / r[4] * 10) / 10 : null, week: [pts, label] };
  }

  // Trading cards, or a plain list with stats. Remembered on this device.
  var MODE = 'rnd-weekly-view', SWITCH = '<div class="qseg wk-mode" role="group" aria-label="Show your team as"><button type="button" data-wkmode="cards">Trading cards</button><button type="button" data-wkmode="list">List and stats</button></div>';
  function setMode(m) {
    try { if (m) localStorage.setItem(MODE, m); else m = localStorage.getItem(MODE); } catch (e) {}
    $('weekly').classList.toggle('list', m === 'list');
    document.querySelectorAll('[data-wkmode]').forEach(function (b) { b.setAttribute('aria-pressed', String((b.getAttribute('data-wkmode') === 'list') === (m === 'list'))); });
  }
  // Before his game: his average and his season. From then on: his points and what he did in it.
  function rowOf(r, best) {
    var x = r.info, wait = r.pts == null, avg = x && x.points, line = wait ? x && A.lineFor(x) : didLine(r.pos, r.games);
    return '<li><div class="wk-row' + (best ? ' best' : '') + (wait ? ' wait' : '') + '"' + (x ? R.opens(x) : '') + '>' + R.mug({ name: r.name, position: r.pos, team: r.team, photo: r.photo }) +
      '<div><b>' + esc(r.pos === 'DST' ? R.teamName(r.team) : r.name) + '</b><small>' + R.sl(r.slot) + ' · ' + esc(r.team) + ' · ' + esc(whenAll(r)).replace(/([A-Z]) (?=\d)/g, '$1&nbsp;') + '</small></div>' +
      '<em>' + (!wait ? fmt(r.pts) : avg == null ? '–' : fmt(avg)) + '<small>' + (wait ? 'average' : 'points') + '</small></em>' +
      (line ? '<p>' + (wait ? '<span>This season</span>' : r.games.filter(function (x) { return x.pts != null; }).length > 1 ? '<span>In all</span>' : '') + bold(line) + '</p>' : '') + '</div>' + gamesOf(r) + '</li>';
  }
  function bold(line) { return line.split(' · ').map(function (t) { return '<span>' + esc(t).replace(/-?\d[\d.,\/]*/, '<strong>$&</strong>') + '</span>'; }).join(''); }
  // Under an NBA player: a fold with each of his games that week. The ones you opened stay open when the scores redraw the list.
  var unfolded = {};
  function gamesOf(r) {
    if (r.games.length < 2) return '';
    return '<details class="wk-games" data-of="' + esc(r.slot) + '"' + (unfolded[r.slot] ? ' open' : '') + '><summary>Each game</summary><ul>' + r.games.map(function (x) {
      var line = didLine(r.pos, [x]);
      return '<li><b>' + (x.pts == null ? '' : new Date(x.g.date).toLocaleDateString('en-US', { weekday: 'short' }) + ' · ') + esc(when(x.g)) + (x.g.state === 'pre' ? ' · ' + esc(x.g.teams.join(' and ')) : '') + '</b><em>' + (x.pts == null ? '–' : fmt(x.pts)) + '</em>' + (line ? '<p>' + bold(line) + '</p>' : '') + '</li>';
    }).join('') + '</ul></details>';
  }
  $('weekly').addEventListener('toggle', function (e) { var k = e.target.getAttribute('data-of'); if (k) unfolded[k] = e.target.open; }, true);

  var view = null, field = null, tab = null; // the team on screen, that week's leaderboard, and which side of it is picked
  function openLive(l) {
    l = l || mine();
    if (!l) return;
    view = l; field = drawn = rivalNow = null;
    R.show('weekly');
    var box = $('weekly');
    box.innerHTML = '<div class="wk-hero"><span class="wk-when">Weekly league' + (NBA ? ' · ' + nbaById(l.id).dates : '') + '</span><h1 id="wkT">' + esc(l.label) + '</h1><p id="wkNote" aria-live="polite">Loading the box scores…</p><div id="wkFinal"></div><div id="wkOrb"></div><div class="again"><button class="wk-b" type="button" id="wkShare" disabled>Share</button><button class="wk-b" type="button" id="wkRefresh">Refresh</button><button class="wk-b" type="button" id="wkBack">Main menu</button></div></div><div id="wkDuel"></div><div id="wkBody"></div><div id="wkBoard"></div>';
    $('wkBack').addEventListener('click', function () { clearInterval(timer); view = null; R.theme(null); R.show('lobby'); R.renderLobby(); });
    $('wkRefresh').addEventListener('click', function () { draw(l); });
    $('wkShare').addEventListener('click', function () { share(l, drawn); });
    clearInterval(timer);
    draw(l);
    timer = setInterval(function () { if (!$('weekly').hidden) draw(l); else clearInterval(timer); }, 60000);
  }
  // The best pick's spot, for a team saved before it was kept: whose average is furthest above the average team's best at his position.
  function bestSpot(rows, w) {
    function avg(r) { return r[4] ? r[3] / r[4] : 0; }
    function edge(x) {
      var tops = {}, sum = 0, k = 0;
      (window.FNG_PLAYERS || []).forEach(function (r) { if (r[1] === x.pos && w.games.some(function (g) { return g.teams.indexOf(r[2]) >= 0; })) tops[r[2]] = Math.max(avg(r), tops[r[2]] || 0); });
      for (var t in tops) { sum += tops[t]; k++; }
      return (x.info && x.info.points || 0) - (k ? sum / k : 0);
    }
    return rows.reduce(function (a, b) { return edge(b) > edge(a) ? b : a; }).slot;
  }
  // Your players circling your best pick, like at the end of the draft. New points change only the cards, so the circle keeps turning.
  function drawOrb(l, rows, w) {
    var box = $('wkOrb'), best = l.best || bestSpot(rows, w);
    var cards = rows.filter(function (r) { return r.slot === best; }).concat(rows.filter(function (r) { return r.slot !== best; })).map(cardOf);
    if (!box.firstChild) { box.innerHTML = orbHTML(cards); R.theme(rows.filter(function (r) { return r.slot === best; })[0].team); } // the page wears his team's colors, like the end of the draft
    else [].forEach.call(box.querySelectorAll('.ob'), function (el, i) { if (box.drawn[i] !== cards[i]) el.innerHTML = cards[i]; });
    box.drawn = cards;
  }
  function cardOf(r, cls) { return R.card({ name: r.name, position: r.pos, team: r.team, photo: r.photo, points: r.pts }, cls === 'deal' ? 'mini deal' : 'mini', { pts: r.pts != null, opens: r.info }); }
  var drawn = null; // the team on screen, with its points
  function share(l, t) {
    var best = t.rows.reduce(function (a, r) { return (r.pts || 0) > (a ? a.pts : 0) ? r : a; }, null), c = window.FNG_TEAMS[(best || t.rows[0]).team];
    var left = t.rows.filter(function (r) { return !r.g || r.g.state !== 'post'; }).length, pts = fmt(t.total), url = location.origin + location.pathname.replace(/index\.html$/, '') + '?sport=' + window.RND_SPORT;
    var name = (A.signedIn() && A.name()) || (/^you$/i.test(t.name) ? 'My team' : t.name);
    R.showPic({
      name: name, points: pts, place: !left ? (t.finish ? 'Finished ' + t.finish : 'Final score') : left === t.rows.length ? 'Nobody has finished playing yet' : 'So far, with ' + left + ' of ' + t.rows.length + ' still to finish',
      season: 'Weekly league, ' + l.label, colors: window.FNG.teamTheme(c[3], c[4]),
      rows: t.rows.map(function (r) { return { slot: R.sl(r.slot), name: r.name, logo: R.logos[r.team], points: r.pts == null ? '–' : fmt(r.pts), best: r === best }; })
    }, name + ': ' + pts + ' points in the weekly league, ' + l.label, $('wkShare'), 'My ' + (NBA ? 'NBA' : 'NFL') + ' fantasy team for ' + l.label + ' has ' + pts + ' points' + (left ? ' so far' : '') + '. Draft yours: ' + url);
  }
  function draw(l) {
    weekById(l.id).then(function (w) { return scoresFor(w, [].concat.apply([], l.teams.map(function (t) { return t.slots; }))); }).then(function (live) {
      if (view !== l) return; // another week was opened meanwhile
      var w = live.week, done = isOver(w);
      var teams = l.teams.map(function (t) {
        var rows = t.slots.map(function (s) { return { slot: s[0], name: s[1], pos: s[2], team: s[3], photo: s[4], pts: spotPts(s, live), info: infoOf(s, spotPts(s, live), l.label), games: spotGames(s, live) }; });
        rows.forEach(function (r) { r.g = nowOf(r.games); });
        if (t === l.teams[0]) drawOrb(l, rows, w);
        return { name: t.name, rows: rows, total: rows.reduce(function (a, r) { return a + (r.pts || 0); }, 0) };
      }).sort(function (a, b) { return b.total - a.total; });
      teams[0].finish = drawn && drawn.finish; drawn = teams[0]; $('wkShare').disabled = false;
      var playing = w.games.some(function (g) { return g.state === 'in'; }), begun = w.games.some(function (g) { return g.state !== 'pre'; });
      $('wkT').textContent = l.label + (done ? ' results' : playing ? ' live' : '');
      $('wkRefresh').hidden = done;
      $('wkNote').textContent = done ? 'Every game is final.' + (NBA ? '' : ' Kickers are estimated from the box score.') : playing ? 'Games are on. Scores update every minute.' : begun ? 'Scores so far. There are more games to come this week.' : 'Points start counting at ' + (NBA ? 'tip-off.' : 'kickoff.');
      // Your players as cards, dealt once. After that only a change in the numbers redraws them.
      var best = drawn.rows.reduce(function (a, r) { return (r.pts || 0) > (a ? a.pts : 0) ? r : a; }, null), body = $('wkBody');
      var html = teams.map(function (t, i) {
        return '<section class="wk-team"><div class="wk-sec"><h2>' + esc(teams.length > 1 ? i + 1 + '. ' + t.name : 'Your team') + '</h2><b>' + fmt(t.total) + '</b></div>' + (i ? '' : SWITCH) + '<p class="muted wk-tip">Tap a card to pick it up and see their season.</p><div class="wk-cards">' + t.rows.map(function (r, k) {
          var on = r.g && r.g.state === 'in';
          return '<div class="wk-card' + (r === best ? ' best' : '') + (on ? ' on' : '') + '" style="--d:' + k + '">' + cardOf(r, 'deal') +
            '<b>' + R.sl(r.slot) + (r === best ? ' · Top scorer' : '') + '</b><small>' + esc(whenAll(r)).replace(/([A-Z]) (?=\d)/g, '$1&nbsp;') + '</small></div>'; // a score stays on one line
        }).join('') + '</div><ul class="wk-list">' + t.rows.map(function (r) { return rowOf(r, r === best); }).join('') + '</ul></section>';
      }).join('');
      if (body.drawn !== html) { body.innerHTML = body.drawn ? html.replace(/ mini deal/g, ' mini') : html; body.drawn = html; setMode(); }
      if (done) { try { localStorage.setItem(SEEN, l.id); } catch (e) {} }
      if (!field) renderScore(); // until the leaderboard is in
      drawBoard(w);
    }).catch(function (e) { console.warn(e); if (view === l) $('wkNote').textContent = 'Couldn\'t reach the live scores. Check your connection and try again.'; $('wkRefresh').hidden = false; });
  }
  function isOver(w) { return !!w.over || w.games.length > 0 && w.games.every(function (g) { return g.state === 'post' && !g.off; }); }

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
  // Someone else's picks: one player a spot, nobody twice, and nobody without a game that starts after the team was posted, give or take an hour.
  function spotsOf(x, w) {
    var at = x.at && x.at.toMillis ? x.at.toMillis() : 0, spots = {}, used = {};
    return (Array.isArray(x.picks) ? x.picks : []).map(function (t) {
      var p = String(t).split('|'), dst = p[0] === 'DST';
      return [p[0], '', dst ? 'DST' : '', p[1], p[2], p[4], at];
    }).filter(function (s) {
      var who = s[2] ? s[3] : s[4];
      if (window.FNG.STARTING_SLOTS.indexOf(s[0]) < 0 || spots[s[0]] || used[who]) return false;
      spots[s[0]] = used[who] = true;
      return gamesFor(s, w).length > 0;
    });
  }
  function scoreBoard(rows, w) {
    var teams = rows.map(function (r) { return { uid: r.uid, me: !!A.user && r.uid === A.user.uid, look: window.RND_PROFILE.row(r.x), spots: spotsOf(r.x, w) }; });
    return scoresFor(w, [].concat.apply([], teams.map(function (t) { return t.spots; }))).then(function (live) {
      teams.forEach(function (t) { t.pts = Math.round(t.spots.reduce(function (a, s) { return a + (spotPts(s, live) || 0); }, 0) * 10) / 10; });
      return { live: live, teams: standings(teams) };
    });
  }
  function drawBoard(w) {
    var l = view;
    loadBoard(w.id).then(function (rows) {
      return scoreBoard(rows, w);
    }).then(function (f) {
      if (view !== l) return;
      field = f; renderBoard();
      if (rival) { openVs(rival); rival = null; } else if (!box.hidden && rivalNow) openVs(rivalNow); // keep an open match-up live
    }).catch(function (e) { console.warn(e); if (view === l && !field) $('wkBoard').innerHTML = '<p class="muted">The leaderboard couldn\'t load. Check your connection and try again.</p>'; });
  }
  function standings(teams) { // best first; ties share a place
    teams = teams.slice().sort(function (a, b) { return b.pts - a.pts; });
    var place = 0;
    return teams.map(function (t, i) { if (!i || t.pts !== teams[i - 1].pts) place = i + 1; return Object.assign({}, t, { place: place }); });
  }
  function nth(n) { return n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'); }
  function nameOf(t) { var pals = R.friends && R.friends.names(); return pals && pals[t.uid] ? '@' + pals[t.uid] : t.look.name; }
  function faceOf(t) {
    var l = t.look, pals = R.friends && R.friends.names();
    return window.RND_PROFILE.face(l.icon, l.team) || (pals && pals[t.uid] ? R.friends.face(t.uid) : l.photo ? '<img src="' + esc(l.photo) + '" alt="" referrerpolicy="no-referrer">' : '<i class="ava">' + esc((l.name || '?')[0]) + '</i>');
  }
  // Everyone, or you and the friends you've added, with the ones who have no team this week at the end.
  // shortcut: friends are looked for among the 200 teams loadBoard reads. Read them one by one if a week ever has more.
  function renderBoard() {
    var pals = R.friends && R.friends.names(), of = pals ? tab || (Object.keys(pals).length > 1 ? 'friends' : 'all') : 'all', friends = of === 'friends';
    var w = field.live.week, done = isOver(w), all = field.teams, rest = [];
    if (friends) {
      all = standings(all.filter(function (t) { return pals[t.uid]; }));
      rest = Object.keys(pals).filter(function (u) { return !all.some(function (t) { return t.uid === u; }); });
    }
    var me = all.filter(function (t) { return t.me; })[0], everyone = field.teams.filter(function (t) { return t.me; })[0];
    var tabs = pals ? '<div class="qseg board-tabs">' + [['friends', 'Friends'], ['all', 'Everyone']].map(function (t) { return '<button type="button" data-wktab="' + t[0] + '" aria-pressed="' + (t[0] === of) + '">' + t[1] + '</button>'; }).join('') + '</div>' : '';
    var ask = !A.signedIn() ? '<div class="wk-ask"><p class="muted">Sign in with Google to put your team on the leaderboard.</p><button class="ghost" type="button" data-wk="sign">Sign in</button></div>'
      : !A.name() ? '<div class="wk-ask"><p class="muted">Pick a player name to put your team on the leaderboard.</p><button class="ghost" type="button" data-wk="name">Pick a name</button></div>' : '';
    if (done && !me) ask = '<p class="muted">Your team wasn\'t on this week\'s leaderboard, so it has no place.' + (ask ? ' Sign in and pick a player name before next week\'s games to get one.' : '') + '</p>'; // too late to join it now
    renderDuel();
    if (done && drawn && everyone && field.teams.length > 1 && !lateNote(everyone)) drawn.finish = nth(everyone.place) + ' of ' + field.teams.length; // the shared picture always says your place among everyone
    if (done && all.length && !(me && all.length === 1)) renderFinal(all, me, friends); else renderScore(all); // no podium for being the only one
    $('wkBoard').innerHTML = '<div class="panel st open wk-team"><h2>' + (done ? 'Final standings' : esc(view.label) + ' leaderboard') + '</h2>' + tabs + (all.length + rest.length ? '<ol class="lboard">' + all.map(function (t) {
      return '<li' + (t.me ? ' class="me"' : '') + '><span class="rk">' + t.place + '</span>' + faceOf(t) + '<b>' + (t.me ? esc(nameOf(t)) : '<button type="button" class="wk-who" data-vs="' + esc(t.uid) + '" aria-label="' + esc(nameOf(t)) + ' against your team">' + esc(nameOf(t)) + '</button>') + '</b>' + window.RND_PROFILE.logo(t.look.team) + '<span class="pt">' + fmt(t.pts) + '</span></li>';
    }).join('') + rest.map(function (u) {
      return '<li class="wait"><span class="rk">–</span>' + R.friends.face(u) + '<b>@' + esc(pals[u]) + '</b>' + (done || !everyone || u === A.user.uid ? '<small>' + (done ? 'Didn\'t play' : u === A.user.uid ? 'No place yet' : 'No team yet') + '</small>' : '<button type="button" class="ghost wk-dare" data-dare="' + esc(u) + '">Challenge</button>') + '</li>';
    }).join('') + '</ol>' + (friends && Object.keys(pals).length < 2 ? '<p class="muted"><button type="button" class="linkish" data-fr="open">Add friends</button> to see how you did against them.</p>' : '') : '<p class="muted">Nobody ' + (done ? 'was' : 'is') + ' on it ' + (done ? 'that week.' : 'yet this week.') + '</p>') + ask + '<p class="muted">' + (NBA ? 'Games' : 'Players whose games') + (NBA ? ' that' : '') + ' were already on when a team joined the leaderboard don\'t count here.</p></div>';
  }
  // Someone can sign in or pick a name days after drafting. Their team still scores for them, but the leaderboard only counts
  // the players whose games hadn't started when it joined, so its number can be lower. This says so, next to that number.
  function lateNote(me) {
    var all = view.teams[0].slots.length, n = me && me.spots ? all - me.spots.length : 0;
    if (NBA && me && !n && drawn.total - me.pts > .05) return 'On the leaderboard you have ' + fmt(me.pts) + ' points, because games that had started before your team joined it don\'t count there.';
    return n < 1 ? '' : 'On the leaderboard you have ' + fmt(me.pts) + ' points. ' + (n === all ? 'None of your players count' : n + ' of your ' + all + ' players don\'t count') + ' there, because their games had started before your team joined it.';
  }
  // The big number at the top: your team's points, and your place once the leaderboard is in and there's someone to beat.
  function renderScore(all) {
    var me = (all || []).filter(function (t) { return t.me; })[0], begun = drawn.rows.some(function (r) { return r.pts != null; }), late = lateNote(me);
    var html = '<div class="wk-big"><b>' + fmt(drawn.total) + '</b><span>points' + (me && begun && !late && all.length > 1 ? '<em>' + nth(me.place) + ' of ' + all.length + '</em>' : '') + '</span></div>' + (late ? '<p class="wk-late">' + late + '</p>' : '');
    if ($('wkFinal').innerHTML !== html) $('wkFinal').innerHTML = html;
  }
  // Once every game is final: the top three on a podium, and where you finished.
  var partied = null;
  function renderFinal(all, me, friends) {
    var top = all.filter(function (t) { return t.place === 1; }), won = me && me.place === 1;
    $('wkT').textContent = won ? (top.length > 1 ? 'You tied for the win!' : 'You won!') : top.length > 1 ? 'It\'s a tie!' : nameOf(top[0]) + ' won!';
    $('wkNote').textContent = view.label + (friends ? ', you and your friends' : ', everyone') + '. Every game is final.' + (NBA ? '' : ' Kickers are estimated.');
    var html = '<div class="wk-pod n' + Math.min(3, all.length) + '">' + all.slice(0, 3).map(function (t, i) {
      return '<div class="p' + (i + 1) + (t.me ? ' me' : '') + '"><span class="wk-face">' + (t.place === 1 ? '<i aria-hidden="true">👑</i>' : '') + faceOf(t) + '</span><b>' + esc(t.me ? 'You' : nameOf(t)) + '</b><div><em>' + nth(t.place) + '</em><span>' + fmt(t.pts) + '</span></div></div>';
    }).join('') + '</div><p class="wk-you">' + (me ? 'You finished <b>' + nth(me.place) + ' of ' + all.length + '</b> with ' + fmt(me.pts) + ' points' + (won ? '.' : ', ' + fmt(top[0].pts - me.pts) + ' behind.') + (lateNote(me) ? ' Your whole team scored <b>' + fmt(drawn.total) + '</b>. ' + lateNote(me).replace(/^.*?points\. /, '') : '') : 'You scored <b>' + fmt(drawn.total) + '</b> points, but your team isn\'t on this leaderboard.') + '</p>';
    if ($('wkFinal').innerHTML !== html) $('wkFinal').innerHTML = html;
    if (won && all.length > 1 && partied !== view.id) { partied = view.id; if (R.confetti) R.confetti(); }
  }

  /* ---------- your team against one friend's ---------- */
  // Challenging someone sends them a link to this week with your id in it. Whoever opens it gets your team as their
  // opponent, and drafts one first if they haven't. Each phone remembers its own opponent, so nothing new is stored online.
  var VS = RND_KEY('rnd-weekly-vs'), rivalNow = null;
  function rivals() { try { return JSON.parse(localStorage.getItem(VS)) || {}; } catch (e) { return {}; } }
  function setRival(id, uid, name) { var all = rivals(); all[id] = { uid: uid, name: name }; try { localStorage.setItem(VS, JSON.stringify(all)); } catch (e) {} }
  function team(uid) { return field && field.teams.filter(function (t) { return t.uid === uid; })[0]; }
  // My side is what the leaderboard counts. Without a place on it, it's the team on this phone.
  function mySide() {
    return field.teams.filter(function (t) { return t.me; })[0] || { me: true, look: { name: 'You' }, pts: drawn.total, spots: view.teams[0].slots };
  }
  function gap(a, b, done, name) {
    var d = Math.round((a.pts - b.pts) * 10) / 10;
    return !d ? (done ? 'You tied.' : 'You\'re level.') : d > 0 ? (done ? 'You won by ' : 'You\'re ahead by ') + fmt(d) + '.' : name + (done ? ' won by ' : ' is ahead by ') + fmt(-d) + '.';
  }
  function renderDuel() { // this week's opponent, at the top
    var v = rivals()[view.id], t = v && team(v.uid), me = mySide(), done = isOver(field.live.week);
    if (t && t.me) t = v = null;
    $('wkDuel').innerHTML = t ? '<button type="button" class="panel wk-duel" data-vs="' + esc(t.uid) + '"><span><small>You</small><b>' + fmt(me.pts) + '</b></span><i>vs</i><span><small>' + esc(nameOf(t)) + '</small><b>' + fmt(t.pts) + '</b></span><em>' + esc(gap(me, t, done, nameOf(t))) + '</em></button>'
      : v && !done ? '<div class="panel wk-duel wait"><em>You challenged ' + esc(v.name) + '. Waiting for their team.</em><button type="button" class="ghost" data-dare="' + esc(v.uid) + '">Send it again</button></div>' : '';
  }
  var box = document.createElement('div');
  box.className = 'modal'; box.id = 'vsBox'; box.hidden = true;
  box.innerHTML = '<div class="panel" role="dialog" aria-modal="true" aria-labelledby="vsT" tabindex="-1"><h2 id="vsT"></h2><div id="vsIn"></div></div>';
  document.body.appendChild(box);
  function pop(title, html) { $('vsT').textContent = title; $('vsIn').innerHTML = html; if (box.hidden) { box.hidden = false; box.firstChild.focus(); } }
  function openVs(uid) {
    var t = team(uid); if (!t || !view) return;
    var me = mySide(), live = field.live, done = isOver(live.week), names = {}, name = nameOf(t), pals = R.friends && R.friends.names();
    rivalNow = uid;
    (window.FNG_PLAYERS || []).forEach(function (r) { names[r[5]] = r[0]; });
    function side(x, slot) {
      var s = x.spots.filter(function (y) { return y[0] === slot; })[0], p = s && spotPts(s, live), info = s && infoOf(s, p, view.label);
      return '<span' + (info ? R.opens(info) : '') + '><b>' + (s ? esc(s[2] === 'DST' ? s[3] + ' D/ST' : s[1] || names[s[4]] || 'Player') : 'Not counted') + '</b><small>' + (s ? esc(s[3]) + ' · ' : '') + (p == null ? '–' : fmt(p)) + '</small></span>';
    }
    pop('You vs ' + name, '<div class="wk-duel"><span>' + faceOf(me) + '<b>' + fmt(me.pts) + '</b></span><i>vs</i><span>' + faceOf(t) + '<b>' + fmt(t.pts) + '</b></span><em>' + esc(gap(me, t, done, name)) + '</em></div>' + (lateNote(me) ? '<p class="muted">' + lateNote(me) + '</p>' : '') + '<p class="muted">Tap a player to see their card.</p>' +
      window.FNG.STARTING_SLOTS.map(function (slot) { return '<div class="wk-duo">' + side(me, slot) + '<i>' + R.sl(slot) + '</i>' + side(t, slot) + '</div>'; }).join('') +
      '<div class="again"><button class="ghost" type="button" data-wk="close">Close</button>' + (!done && pals && pals[uid] && field.teams.some(function (x) { return x.me; }) ? '<button class="btn" type="button" data-dare="' + esc(uid) + '">Challenge ' + esc(name) + '</button>' : '') + '</div>');
  }
  function sendDare(uid) {
    var pals = R.friends && R.friends.names(), v = rivals()[view.id] || {}, name = pals && pals[uid] ? '@' + pals[uid] : v.uid === uid ? v.name : 'your friend', me = mySide();
    if (!me.uid) return;
    setRival(view.id, uid, name); renderDuel();
    var url = location.origin + location.pathname.replace(/index\.html$/, '') + '?sport=' + window.RND_SPORT + '&wk=' + view.id + '&vs=' + me.uid;
    var text = 'My ' + (NBA ? 'NBA' : 'NFL') + ' team against yours in the weekly league, ' + view.label + '. Can you beat it?';
    if (navigator.share && matchMedia('(pointer: coarse)').matches) navigator.share({ title: 'Weekly league challenge', text: text, url: url }).catch(function () {});
    else (navigator.clipboard ? navigator.clipboard.writeText(text + ' ' + url) : Promise.reject()).then(function () { R.toast('Link copied. Send it to ' + name + '.'); }, function () { R.toast(url); });
  }
  // Opened from a friend's link. It waits until we know who's signed in and which teams they have.
  var dare = null, known, q = new URLSearchParams(location.search), rival = null;
  if (/^20\d\d-[1-4]-\d{1,2}$/.test(q.get('wk') || '') && /^[A-Za-z0-9]{6,128}$/.test(q.get('vs') || '')) {
    dare = { id: q.get('wk'), uid: q.get('vs') };
    var u = new URL(location.href); u.searchParams.delete('wk'); u.searchParams.delete('vs'); history.replaceState(null, '', u.pathname + u.search);
    if ($('tap')) $('tap').click();
  }
  function takeDare() {
    if (!dare || !known || !week) return;
    var d = dare; dare = null;
    if (A.user && d.uid === A.user.uid) { if (mine(d.id)) openLive(mine(d.id)); return; }
    if (d.id !== week.id && !mine(d.id)) { R.toast('That week is over. Draft this week\'s team and challenge them back.'); return; }
    loadBoard(d.id).then(function (rows) {
      var r = rows.filter(function (x) { return x.uid === d.uid; })[0], name = r && window.RND_PROFILE.row(r.x).name;
      if (!r) { R.toast('That team isn\'t on the leaderboard any more.'); return; }
      setRival(d.id, d.uid, name);
      if (mine(d.id)) { rival = d.uid; openLive(mine(d.id)); return; }
      pop(name + ' challenged you', '<p>Draft your own team for ' + esc(week.label) + '. Both teams score from the real games, and the most points at the end of the week wins.</p>' + (A.signedIn() ? '' : '<p>Sign in with Google and pick a player name too, so ' + esc(name) + ' can see your team.</p>') +
        '<div class="again"><button class="ghost" type="button" data-wk="close">Not now</button><button class="btn" type="button" data-wk="draft">' + (unfinished() ? 'Resume draft' : 'Draft my team') + '</button></div>');
    }).catch(function () { R.toast('Couldn\'t load that challenge. Check your connection and open the link again.'); });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('#weekly [data-vs], #weekly [data-dare], #vsBox [data-dare], #vsBox [data-wk]');
    if (e.target === box) box.hidden = true;
    if (!b) return;
    if (b.hasAttribute('data-vs')) openVs(b.getAttribute('data-vs'));
    else if (b.hasAttribute('data-dare')) sendDare(b.getAttribute('data-dare'));
    else { box.hidden = true; if (b.getAttribute('data-wk') === 'draft') startWeekly(); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') box.hidden = true; });

  $('weekly').addEventListener('click', function (e) {
    var m = e.target.closest('[data-wkmode]');
    if (m) { setMode(m.getAttribute('data-wkmode')); return; }
    var t = e.target.closest('[data-wktab]');
    if (t) { tab = t.getAttribute('data-wktab'); renderBoard(); return; }
    var b = e.target.closest('[data-wk]'); if (!b) return;
    if (b.getAttribute('data-wk') === 'sign') A.signIn().catch(function () {}); else A.pickName();
  });

  /* ---------- the week is over: a popup with how you did, once a week on each device ---------- */
  var TOLD = RND_KEY('rnd-weekly-told'), look = /[?&]weekover\b/.test(location.search), telling = false; // look: index.html?weekover (&sport=nba) shows it any time, and saves nothing
  var end = document.createElement('div');
  end.className = 'modal'; end.id = 'wkEnd'; end.hidden = true;
  document.body.appendChild(end);
  function closeEnd() { if (!end.hidden) { end.hidden = true; end.innerHTML = ''; } }
  function tellWeek() {
    if (!week || !known || telling || $('lobby').hidden || $('tap') || document.querySelector('.modal:not([hidden])') || document.body.classList.contains('sheet-open')) return;
    var l = isOver(week) && mine() || lastOne(), told = null, sample = false;
    try { told = localStorage.getItem(TOLD); } catch (e) {}
    if (!look && (!l || told === l.id)) return;
    telling = true;
    (l ? Promise.resolve(l) : (sample = true, sampleLast())).then(function (x) {
      l = x;
      return weekById(l.id);
    }).then(function (w) {
      return scoresFor(w, l.teams[0].slots).then(function (live) {
        if (sample) return { live: live, teams: [] };
        return loadBoard(l.id).then(function (rows) { return scoreBoard(rows, w); }).then(function (b) { return { live: live, teams: b.teams }; }).catch(function () { return { live: live, teams: [] }; });
      });
    }).then(function (f) {
      var fail = l.teams[0].slots.some(function (s) { return spotGames(s, f.live).some(function (x) { return x.pts != null && !x.did; }); });
      if (fail || $('lobby').hidden || document.querySelector('.modal:not([hidden])')) return; // a score sheet is missing, or you're busy: try again later
      if (!look) try { localStorage.setItem(TOLD, l.id); } catch (e) {}
      look = false;
      showEnd(l, f, sample);
    }).catch(function (e) { console.warn(e); if (look) R.toast('Couldn\'t load that week. Check your connection and try again.'); }).then(function () { telling = false; });
  }
  // A made-up team for the last week that's over, only for looking at the popup.
  function sampleLast() {
    return weekById(week.id).then(function (w) {
      if (NBA) return pastWeek(nbaWeek((isOver(w) ? w.monday : w.monday - 7 * DAY) + DAY / 2).id);
      return isOver(w) ? w : pastWeek([w.season, w.type, w.week - 1].join('-'));
    }).then(function (w) {
      var F = window.FNG, me = F.createParticipant('sample', 'You', true), G = new F.GameEngine([me], F.loadPlayersByTeam(rows({ games: w.games.map(function (g) { return { state: 'pre', teams: g.teams }; }) })), {});
      while (!G.isComplete()) G.makeAiPick();
      return { id: w.id, label: w.label, teams: [{ name: 'You', slots: Object.keys(me.roster.slots).map(function (s) {
        var x = me.roster.slots[s];
        return [s, x.name, x.position, x.team, x.photo || null, (w.games.filter(function (g) { return g.teams.indexOf(x.team) >= 0; })[0] || {}).id];
      }) }] };
    });
  }
  function showEnd(l, f, sample) {
    var rows = l.teams[0].slots.map(function (s) {
      var pts = spotPts(s, f.live), info = infoOf(s, pts, l.label), n = spotGames(s, f.live).filter(function (x) { return x.pts != null; }).length;
      return { s: s, pts: pts || 0, info: info, usual: (info && info.points || 0) * n };
    }).sort(function (a, b) { return b.pts - a.pts; }), top = rows[0], low = rows[rows.length - 1];
    function add(k) { return rows.reduce(function (a, r) { return a + r[k]; }, 0); }
    var total = add('pts'), diff = Math.round((total - add('usual')) * 10) / 10, c = window.FNG_TEAMS[top.s[3]], theme = window.FNG.teamTheme(c[3], c[4]);
    var pals = R.friends && R.friends.names(), friends = pals ? standings(f.teams.filter(function (t) { return pals[t.uid]; })) : [];
    function me(all) { return all.filter(function (t) { return t.me; })[0]; }
    function who(r) { return esc(r.s[2] === 'DST' ? R.teamName(r.s[3]) : r.info ? r.info.name : r.s[1]); }
    var all = me(friends) && friends.length > 1 ? friends : f.teams, mineIs = me(all), won = mineIs && mineIs.place === 1 && all.length > 1, first = all[0];
    var place = mineIs && all.length > 1 ? '<p class="we-place">' + (won ? '👑 ' : '') + nth(mineIs.place) + ' of ' + all.length + (all === friends ? ' friends' : '') + '</p>' : '';
    var beat = mineIs && !won && all.length > 1 ? '<li><b>' + esc(nameOf(first)) + '</b> won with ' + fmt(first.pts) + '</li>' : '';
    // the leaderboard can count less than the whole team, when it joined late
    var late = mineIs && total - mineIs.pts > .05 ? '<li><b>' + fmt(mineIs.pts) + '</b> of your points count on the leaderboard, because some games had started before your team joined it</li>' : '';
    end.innerHTML = '<div class="panel" role="dialog" aria-modal="true" aria-labelledby="weT" tabindex="-1" style="' + Object.keys(theme).map(function (k) { return k + ':' + theme[k]; }).join(';') + '">' +
      '<button class="x we-x" type="button" data-end="close" aria-label="Close">×</button><span class="wk-when">' + (sample ? 'Sample team' : 'Weekly league') + '</span>' +
      '<h2 id="weT">' + (won ? 'You won ' + esc(l.label) + '!' : esc(l.label) + ' is over') + '</h2><div class="we-pts"><b>' + fmt(total) + '</b><span>points</span></div>' + place +
      '<div class="we-mid"><div class="we-card">' + R.card({ name: top.s[1], position: top.s[2], team: top.s[3], photo: top.s[4], points: top.pts }, 'mini', { pts: true, opens: top.info }) + '<span>Top scorer</span></div>' +
      '<ul>' + (diff ? '<li><b>' + fmt(Math.abs(diff)) + '</b> ' + (diff > 0 ? 'more' : 'less') + ' than your players usually score</li>' : '') + '<li><b>' + who(top) + '</b> led your team with ' + fmt(top.pts) + '</li><li><b>' + who(low) + '</b> had the fewest, ' + fmt(low.pts) + '</li>' + beat + late + '</ul></div>' +
      '<div class="again"><button class="btn" type="button" data-end="see">See the results</button>' + (!mine() && !isOver(week) && Object.keys(openTeams()).length >= 6 ? '<button class="ghost" type="button" data-end="draft">' + (unfinished() ? 'Resume ' : 'Draft ') + esc(week.label) + '</button>' : '') + '</div></div>';
    end.onclick = function (e) {
      var b = e.target.closest('[data-end]'), what = b && b.getAttribute('data-end');
      if (e.target === end || what) closeEnd();
      if (what === 'draft') startWeekly();
      if (what === 'see') { if (sample) R.toast('This is a sample team, so it has no results page.'); else { openLive(l); renderLast(); } }
    };
    end.hidden = false; end.firstChild.focus({ preventScroll: true });
    if (won || sample) { R.confetti(); try { window.FNG_MUSIC.play('win'); } catch (e) {} }
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('cardBox').hidden) closeEnd(); });
  document.addEventListener('click', function (e) { if (e.target.closest('#tap, #wkBack')) setTimeout(tellWeek, 1500); });

  /* ---------- your players, under the button on the main menu ---------- */
  function renderBar() {
    var bar = $('mWeeklyBar'); if (!bar) return;
    var l = mine(), t = l && l.teams[0];
    function put(live) {
      var sum = 0;
      var html = window.FNG.STARTING_SLOTS.map(function (slot) {
        var s = t && t.slots.filter(function (x) { return x[0] === slot; })[0], pts = s && live ? spotPts(s, live) : null;
        sum += pts || 0;
        if (s) return R.card({ name: s[1], position: s[2], team: s[3], photo: s[4], points: pts }, 'mini', { pts: pts != null, opens: infoOf(s, pts, l.label) });
        return t ? '<span class="wk-p free"><small>' + R.sl(slot) + '</small><i></i><b>Open</b><em>–</em></span>' : '<span class="wk-back"><b>' + R.sl(slot).replace(/\d$/, '') + '</b></span>'; // no team yet: a hand of cards, face down
      }).join('') + (!t ? '' : '<span class="wk-p sum"><small>Total</small><em>' + fmt(sum) + '</em></span>') + '<button type="button" class="wk-go">' + esc($('weeklyTile').querySelector('button').textContent) + '</button>';
      bar.classList.toggle('empty', !t);
      if (bar.drawn !== html) { bar.innerHTML = html; bar.drawn = html; }
    }
    if (!t) { put(); return; }
    if (!bar.drawn || bar.team !== l.made) { bar.team = l.made; put(); }
    scoresFor(week, t.slots).then(function (live) { if (bar.team === l.made && mine()) put(live); });
  }

  /* ---------- the tile on the main screen ---------- */
  var tile = A.extra('weeklyTile', 'Weekly league', 'Draft for this week\'s real games. Points add up live as they\'re played.', 'Draft this week');
  tile.hidden = true;
  tile.querySelector('button').addEventListener('click', startWeekly);
  function renderTile() {
    if (!week) return;
    var open = Object.keys(openTeams()).length, has = !!mine(), going = !has && unfinished();
    tile.hidden = !(open >= 6 || has || going || lastOne());
    tile.querySelector('b').textContent = 'Weekly league · ' + week.label;
    tile.dataset.week = week.label;
    tile.dataset.live = week.games.some(function (g) { return g.state === 'in'; }) ? '1' : '';
    tile.querySelector('small').textContent = has ? (isOver(week) ? 'Every game is final. See who won.' : 'Your team is in. See how it\'s doing.') : open < 6 && !going ? 'This week\'s games are under way. The next draft opens when the week is over.' : going ? 'Your draft isn\'t finished. Pick up where you left off.' : 'One draft a week, from the ' + open + ' teams that ' + (NBA ? 'still play this week. Every game they have left counts.' : 'haven\'t played yet. Points add up live during the games.');
    tile.querySelector('button').textContent = has ? (isOver(week) ? 'See the results' : 'See your team') : going ? 'Resume draft' : open < 6 ? 'Opens next week' : 'Draft this week';
    renderBar(); renderLast(); publish(); tellWeek();
  }
  // Last week's results, under your players: a new week replaces the old team, so this is the way back to how it ended.
  function renderLast() {
    var card = $('wkCard'), b = $('mWeeklyLast'), l = lastOne(), seen = null;
    if (!card) return;
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.id = 'mWeeklyLast'; b.className = 'wk-last';
      b.addEventListener('click', function (e) { e.stopPropagation(); openLive(lastOne()); renderLast(); }); // the rest of the card opens this week
      card.appendChild(b);
    }
    b.hidden = !l; if (!l) return;
    try { seen = localStorage.getItem(SEEN); } catch (e) {}
    var html = '<span>' + esc(l.label) + ' results' + (seen === l.id ? '' : ' are in') + '</span><em>' + (seen === l.id ? 'See them' : 'See who won') + '</em>';
    if (b.innerHTML !== html) b.innerHTML = html;
  }
  R.weekly = { nbaWeek: nbaWeek, nbaMonday: nbaMonday, standings: standings, nth: nth, spotsOf: spotsOf, scoreGame: scoreGame, gamesFor: gamesFor, spotGames: spotGames, spotPts: spotPts, didLine: didLine, peopleOnly: peopleOnly }; // for web/tests/weekly.test.js
  loadWeek().then(function () { renderTile(); takeDare(); if (/[?&]ending\b/.test(location.search)) sampleEnding(); }).catch(function () {});
  setInterval(function () { if (!document.hidden) loadWeek().then(renderTile).catch(function () {}); }, 120000);
})();
