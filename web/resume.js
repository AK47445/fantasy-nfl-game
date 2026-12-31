/* Roll & Draft: pick up a draft on this phone where you left off, after closing the tab or the app.
   Works like an online room's catch-up: the game starts from a saved seed, so every roll and CPU pick comes out the same,
   and only the people's own rolls, re-rolls and picks are saved. Coming back replays them quietly, up to your turn.
   The weekly league's draft is kept apart from a normal one, because you only get one a week.
   Not for online rooms (they catch up from the room) or the daily challenge.
   Loaded after app.js and before online.js, so an online game's seed always wins. */
(function () {
  'use strict';
  var R = window.RND;
  if (!R || !R.hooks) return;
  var H = R.hooks, KEY = RND_KEY('rnd-resume-v1'), WEEKLY = RND_KEY('rnd-weekly-draft-v1');
  var seed = null, resuming = null, live = false, game = null;

  function mulberry(a) {
    return function () {
      a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function key() { return R.setup.weekly ? WEEKLY : KEY; }
  function load(weekly) { try { var s = JSON.parse(localStorage.getItem(weekly ? WEEKLY : KEY)); return s && s.sport === window.RND_SPORT && s.moves && fits(s.setup, weekly) ? s : null; } catch (e) { return null; } }
  // A weekly draft is you on your own. One started before December 25, 2026 has CPUs in it and sat with the normal drafts: that can't be picked up any more.
  function fits(setup, weekly) { return weekly ? !!setup.weekly && setup.players.length === 1 && !setup.players[0].ai : !setup.weekly; }
  function save() { if (live && game) try { localStorage.setItem(key(), JSON.stringify(game)); } catch (e) {} }
  function clear() { try { localStorage.removeItem(key()); } catch (e) {} if (R.home) R.home(); }
  function local() { var s = R.setup; return !(R.isOnline && R.isOnline()) && !s.daily && !s.once; }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }

  var prevRng = H.rng;
  H.rng = function () {
    var own = prevRng && prevRng();
    if (own) return own;
    if (!local()) return null;
    seed = resuming ? resuming.seed : Math.floor(Math.random() * 2147483647);
    return mulberry(seed);
  };

  // The CPU level, order and re-rolls have to be what the draft started with, or the replay goes differently. Older saves only have the settings, and maybe the CPU level.
  H.rules = function () { return resuming && (resuming.rules || Object.assign({}, resuming.setup, { cpu: resuming.cpu || resuming.setup.cpu })); };

  var prevStart = H.start;
  H.start = function (G) {
    if (prevStart) prevStart(G);
    live = local() && seed != null;
    if (!live) { game = null; return; }
    if (!resuming) {
      game = { sport: window.RND_SPORT, seed: seed, setup: copy(R.setup), rules: R.play, moves: [], at: Date.now() };
      save(); seed = null;
      return;
    }
    // replay every finished pick through the engine, without animations
    game = resuming; resuming = null; seed = null;
    var done = {};
    game.moves.forEach(function (m) { done[m.n] = m; });
    var kept = [], gone = game.gone = game.gone || {}, late = false; // gone: pick number -> teams that had kicked off when you came back to it
    function close(ts) { ts.forEach(function (t) { G.closed[t] = true; }); }
    while (!G.isComplete()) {
      var cur = G.currentParticipant(), n = G.pickNumber;
      if (gone[n]) close(gone[n]);
      if (cur.isAi) { G.makeAiPick(); continue; }
      var m = done[n];
      if (!m || !m.id) {
        var shut = H.shut && H.shut();
        if (shut && shut.late) { late = true; G.makeAiPick(); continue; } // not enough teams left to choose from
        if (shut) { gone[n] = shut.teams; close(shut.teams); }
        // your own unfinished turn, with re-rolls already used: the next roll is the re-rolled team again
        if (m && m.reroll) { for (var i = 0; i < +m.reroll; i++) { G.rollTeam(); G.reroll(); } kept.push(m); }
        break;
      }
      G.rollTeam();
      for (var j = 0; j < +(m.reroll || 0); j++) { G.reroll(); G.rollTeam(); }
      var p = G.rolledTeam === m.team && (G.playersByTeam[G.rolledTeam] || []).filter(function (x) { return x.id === m.id; })[0];
      if (!p) { G.rolledTeam = null; break; } // the player data changed since: carry on from here
      G.makePick(p, m.slot);
      kept.push(m);
    }
    game.moves = kept; save();
    var log = G.log.slice(); G.log = [];
    log.forEach(function (e) { G.log.push(e); R.addLog(e); });
    R.toast(late ? 'Too many games have started, so the computer picked the rest.' : 'Picked up where you left off');
  };

  function move(n) {
    var m = game.moves.filter(function (x) { return x.n === n; })[0];
    if (!m) { m = { n: n }; game.moves.push(m); }
    return m;
  }
  var prevRoll = H.roll;
  H.roll = function (team, cur) {
    if (prevRoll) prevRoll(team, cur);
    if (live && game && !cur.isAi) { move(R.G.pickNumber).team = team; save(); }
  };
  var prevReroll = H.reroll;
  H.reroll = function (cur) {
    if (prevReroll) prevReroll(cur);
    if (live && game && !cur.isAi) { move(R.G.pickNumber).reroll = R.G.thrown.length; save(); } // how many this turn. Older saves have true, which counts as 1
  };
  var prevPick = H.pick;
  H.pick = function (e, cur) {
    if (prevPick) prevPick(e, cur);
    if (live && game && !cur.isAi) { var m = move(e.pick - 1); m.id = e.player.id; m.slot = e.slot; m.team = e.player.team; save(); }
  };
  var prevFinish = H.finish;
  H.finish = function (st) {
    if (prevFinish) prevFinish(st);
    if (live) clear(); // finishing a daily challenge leaves a saved draft alone
    live = false; game = null;
  };

  // For the main menu: is there a draft to go back to, and go back to it.
  R.resume = {
    saved: function (weekly) {
      var s = load(weekly);
      if (!s) return null;
      var made = s.moves.filter(function (m) { return m.id; }).length;
      return { picks: made, players: s.setup.players.length, at: s.at, week: weekly && s.setup.weekly.id };
    },
    go: function (weekly) {
      var s = load(weekly); if (!s) return;
      resuming = s; R.setup = copy(s.setup);
      R.startGame();
    }
  };
})();
