/* Fantasy NFL Draft: game engine.
   A straight port of backend/app/domain (player.py, roster.py, participant.py, game_engine.py)
   from github.com/arjitnayak/fantasy-nfl-game, so the browser game plays by the same rules.
   No DOM in here: the UI calls these functions, and tests/engine.test.js runs them in Node. */
(function (root) {
  'use strict';

  var STARTING_SLOTS = ['QB', 'RB1', 'RB2', 'WR1', 'WR2', 'TE', 'FLEX', 'DST', 'K'];
  var ELIGIBLE_SLOTS = {
    QB: ['QB'],
    RB: ['RB1', 'RB2', 'FLEX'],
    WR: ['WR1', 'WR2', 'FLEX'],
    TE: ['TE', 'FLEX'],
    DST: ['DST'],
    K: ['K']
  };
  // Another sport's lineup (web/sport.js sets it for the NBA) replaces the football one. It must keep a FLEX slot.
  var RULES = root.FNG_RULES;
  if (RULES) { STARTING_SLOTS = RULES.slots; ELIGIBLE_SLOTS = RULES.eligible; }

  /* ---------- Player ---------- */
  function buildPlayerId(name, position, team, season) {
    var slug = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    return slug + '_' + position.toLowerCase() + '_' + team.toLowerCase() + (season ? '_' + season : '');
  }
  function createPlayer(name, position, team, points, games, season, photo) {
    if (!ELIGIBLE_SLOTS[position]) throw new Error("'" + position + "' is not a valid position");
    return Object.freeze({ id: buildPlayerId(name, position, team, season), name: name, position: position, team: team, points: points, games: games || 0, season: season || null, photo: photo || null });
  }

  /* ---------- Roster ---------- */
  function Roster() {
    this.slots = {};
    for (var i = 0; i < STARTING_SLOTS.length; i++) this.slots[STARTING_SLOTS[i]] = null;
  }
  Roster.prototype.eligibleSlotsFor = function (player) {
    var self = this;
    return ELIGIBLE_SLOTS[player.position].filter(function (s) { return self.slots[s] === null; });
  };
  Roster.prototype.assign = function (player, slot) {
    if (!(slot in this.slots)) throw new Error("'" + slot + "' is not a valid roster slot");
    if (this.slots[slot] !== null) throw new Error("Slot '" + slot + "' is already filled");
    if (this.eligibleSlotsFor(player).indexOf(slot) < 0) throw new Error(player.name + ' (' + player.position + ") is not eligible for slot '" + slot + "'");
    this.slots[slot] = player;
  };
  Roster.prototype.isFull = function () {
    for (var s in this.slots) if (this.slots[s] === null) return false;
    return true;
  };
  Roster.prototype.totalPoints = function () {
    var sum = 0;
    for (var s in this.slots) if (this.slots[s]) sum += this.slots[s].points;
    return Math.round(sum * 10) / 10;
  };
  Roster.prototype.openSlots = function () {
    var self = this;
    return STARTING_SLOTS.filter(function (s) { return self.slots[s] === null; });
  };

  /* ---------- Participant ---------- */
  function createParticipant(id, name, isAi) {
    return { id: id, name: name, isAi: !!isAi, roster: new Roster() };
  }

  // Lobby seats {name, ai}. A name nobody typed follows the seat, so CPU 1 switched to Human stops being called CPU 1.
  function fillDefaultNames(seats) {
    var cpus = 0, humans = seats.filter(function (s) { return !s.ai; }).length;
    seats.forEach(function (s, i) {
      if (s.ai) cpus++;
      if (/^(you|cpu( \d+)?|player \d+)?$/i.test((s.name || '').trim())) s.name = s.ai ? 'CPU ' + cpus : humans === 1 ? 'You' : 'Player ' + (i + 1);
    });
  }

  /* ---------- Turn order ---------- */
  function shuffle(list, rng) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  // Snake: round 1 A,B,C; round 2 C,B,A ... One entry per pick. snake=false keeps the same order every round.
  function buildTurnOrder(participants, opts) {
    opts = opts || {};
    var rng = opts.rng || Math.random;
    var order = opts.shuffle === false ? participants.slice() : shuffle(participants, rng);
    var snake = opts.snake !== false;
    var picks = [];
    for (var r = 0; r < STARTING_SLOTS.length; r++) {
      var round = (snake && r % 2 === 1) ? order.slice().reverse() : order;
      picks = picks.concat(round);
    }
    return picks;
  }

  /* ---------- Engine ---------- */
  function GameEngine(participants, playersByTeam, opts) {
    this.closed = {}; // teams that can't be rolled any more: in the weekly league, their game has started
    opts = opts || {};
    this.participants = participants;
    this.playersByTeam = playersByTeam;
    this.rng = opts.rng || Math.random;
    this.draftedIds = new Set();
    this.pickOrder = opts.pickOrder || buildTurnOrder(participants, { rng: this.rng, snake: opts.snake });
    this.pickNumber = 0;
    this.rolledTeam = null;
    this.rolls = opts.rolls || []; // teams set ahead of time, one per pick
    this.oneTeam = !!opts.oneTeam; // each roster takes at most one player per NFL team
    this.cpu = opts.cpu || 'normal'; // easy, normal or hard
    this.rerolls = opts.rerolls == null ? 1 : opts.rerolls; // re-rolls each person gets per game
    this.rerollsUsed = {};
    this.thrown = []; // teams thrown back by re-rolls this turn
    this.log = [];
    this.steals = !!opts.steals; this.stealsUsed = {};
    this.gone = opts.gone || []; // beating someone's draft: ids the others had already taken from them, one list per pick
    this.takeGone();
  }
  GameEngine.prototype.takeGone = function () { var self = this; (this.gone[this.pickNumber] || []).forEach(function (id) { self.draftedIds.add(id); }); };
  GameEngine.prototype.currentParticipant = function () { return this.pickOrder[this.pickNumber]; };
  // Steals (online drafts): once a draft, instead of rolling, take the player who was just drafted. Whoever lost him goes next.
  // A stolen player is safe after that. canSteal gives the pick that can be taken now, or null.
  GameEngine.prototype.canSteal = function () {
    if (!this.steals || this.rolledTeam || this.isComplete()) return null;
    var e = this.log[this.log.length - 1], who = this.currentParticipant();
    if (!e || e.pick !== this.pickNumber || e.stole || e.participant === who || this.stealsUsed[who.id] || !who.roster.eligibleSlotsFor(e.player).length) return null;
    if (this.oneTeam && STARTING_SLOTS.some(function (s) { return who.roster.slots[s] && who.roster.slots[s].team === e.player.team; })) return null;
    return e;
  };
  GameEngine.prototype.stealPick = function (slot) {
    var e = this.canSteal(), who = this.currentParticipant();
    if (!e) throw new Error('Nobody to steal');
    if (who.roster.eligibleSlotsFor(e.player).indexOf(slot) < 0) throw new Error(e.player.name + ' is not eligible for slot ' + slot);
    e.participant.roster.slots[e.slot] = null; e.void = true; // that pick no longer counts for the one who made it
    who.roster.assign(e.player, slot); this.stealsUsed[who.id] = true;
    this.log.push({ pick: this.pickNumber + 1, round: this.round(), participant: who, player: e.player, slot: slot, team: e.team, next: null, stole: e.participant });
    this.pickOrder.splice(this.pickNumber + 1, 0, e.participant);
    this.advanceTurn();
  };
  GameEngine.prototype.round = function () {
    if (this.steals) { // a stolen pick adds a turn, so count this person's own picks
      var who = this.currentParticipant();
      return Math.min(STARTING_SLOTS.length, this.log.filter(function (e) { return e.participant === who && !e.void; }).length + 1);
    }
    return Math.floor(this.pickNumber / this.participants.length) + 1;
  };
  // who is whoever's turn it is, unless you ask for someone else
  GameEngine.prototype.optionsFor = function (team, who) {
    var roster = (who || this.currentParticipant()).roster, drafted = this.draftedIds;
    if (this.oneTeam && STARTING_SLOTS.some(function (s) { return roster.slots[s] && roster.slots[s].team === team; })) return [];
    return (this.playersByTeam[team] || []).filter(function (p) { return !drafted.has(p.id) && roster.eligibleSlotsFor(p).length > 0; });
  };
  // Teams where nobody fits an open slot are skipped, which is the automatic re-roll.
  GameEngine.prototype.usableTeams = function () {
    var self = this;
    return Object.keys(this.playersByTeam).filter(function (t) { return !self.closed[t] && self.optionsFor(t).length > 0; });
  };
  GameEngine.prototype.rollTeam = function () {
    if (this.isComplete()) throw new Error('The draft is complete');
    if (this.rolledTeam) return { team: this.rolledTeam, options: this.optionsFor(this.rolledTeam), repeat: true };
    var usable = this.usableTeams();
    if (!usable.length) throw new Error('No team has an undrafted player for an open slot');
    var thrown = this.thrown, fresh = usable.filter(function (t) { return thrown.indexOf(t) < 0; });
    if (fresh.length) usable = fresh;
    var set = this.rolls[this.pickNumber];
    this.rolledTeam = usable.indexOf(set) >= 0 ? set : usable[Math.floor(this.rng() * usable.length)];
    return { team: this.rolledTeam, options: this.optionsFor(this.rolledTeam) };
  };
  GameEngine.prototype.makePick = function (player, slot) {
    if (this.rolledTeam === null) throw new Error('Roll a team before picking');
    if (player.team !== this.rolledTeam) throw new Error(player.name + ' is not on the rolled team (' + this.rolledTeam + ')');
    if (this.draftedIds.has(player.id)) throw new Error(player.name + ' has already been drafted');
    var who = this.currentParticipant();
    var next = this.optionsFor(this.rolledTeam).reduce(function (a, p) { return p.id === player.id || ELIGIBLE_SLOTS[p.position].indexOf(slot) < 0 || a && a.points >= p.points ? a : p; }, null);
    who.roster.assign(player, slot);
    this.draftedIds.add(player.id);
    this.log.push({ pick: this.pickNumber + 1, round: this.round(), participant: who, player: player, slot: slot, team: this.rolledTeam, next: next }); // next is the best of the others who could have filled this slot, or null
    this.advanceTurn();
  };
  // A re-roll: throw the team back and roll again, never landing on a team already thrown back this turn.
  GameEngine.prototype.rerollsLeft = function (who) { return Math.max(0, this.rerolls - (this.rerollsUsed[who.id] || 0)); };
  GameEngine.prototype.reroll = function () {
    var who = this.currentParticipant();
    if (this.rolledTeam === null) throw new Error('Roll a team before re-rolling');
    if (this.rerollsLeft(who) < 1) throw new Error(who.name + ' has no re-rolls left');
    this.rerollsUsed[who.id] = (this.rerollsUsed[who.id] || 0) + 1;
    this.thrown.push(this.rolledTeam);
    this.rolledTeam = null;
  };
  // Roll, then pick. Normal takes the highest scorer into its first open slot. Easy sometimes settles for one of the
  // next best. Hard takes whoever is furthest above what's typically left at that position, so it fills scarce spots first.
  /* ---------- How the CPU thinks ----------
     Every open spot will get filled later from a random team. For each spot, the CPU works out what a later roll
     usually gets there: the best player left at that spot on each team, averaged over the teams. A pick is worth
     its points minus what that spot would have got later, so it grabs players who are rare for their spot and puts
     them where they're hardest to replace, and leaves easy spots (and the flexible FLEX) for later.
     easy: grabs one of the 3 biggest names, no planning.  normal: plans, but sometimes goes with its gut.  hard: plans every pick. */
  GameEngine.prototype.expectedLater = function (who) {
    var roster = (who || this.currentParticipant()).roster, drafted = this.draftedIds, pool = this.playersByTeam, open = roster.openSlots(), out = {};
    var teams = Object.keys(pool);
    open.forEach(function (slot) {
      var sum = 0;
      teams.forEach(function (t) {
        var best = 0;
        pool[t].forEach(function (p) { if (!drafted.has(p.id) && ELIGIBLE_SLOTS[p.position].indexOf(slot) >= 0 && p.points > best) best = p.points; });
        sum += best;
      });
      out[slot] = teams.length ? sum / teams.length : 0;
    });
    return out;
  };
  GameEngine.prototype.aiPlan = function (options) {
    var who = this.currentParticipant(), roster = who.roster, later = this.expectedLater(who), self = this;
    var byPts = options.slice().sort(function (a, b) { return b.points - a.points; });
    function bestSlot(p) {
      return roster.eligibleSlotsFor(p).reduce(function (a, s) { return a === null || later[s] < later[a] ? s : a; }, null);
    }
    var plans = byPts.map(function (p) { var s = bestSlot(p); return { player: p, slot: s, gain: p.points - later[s] }; }).filter(function (x) { return x.slot; });
    if (!plans.length) return null;
    var pick;
    if (this.cpu === 'easy') pick = plans[Math.min(plans.length - 1, Math.floor(this.rng() * Math.min(3, plans.length)))];
    else {
      plans.sort(function (a, b) { return b.gain - a.gain; });
      pick = plans[0];
      // normal: a close call between its top two goes either way, like a person's would
      if (this.cpu !== 'hard' && plans[1] && plans[0].gain - plans[1].gain < Math.max(8, Math.abs(plans[0].gain) * 0.15) && this.rng() < 0.4) pick = plans[1];
    }
    pick.why = this.whyText(pick, byPts[0], later, roster);
    return pick;
  };
  function r1(n) { return Math.round(n * 10) / 10; }
  GameEngine.prototype.whyText = function (pick, top, later, roster) {
    var p = pick.player, s = pick.slot, usual = r1(later[s]), lbl = function (x) { return x.replace(/\d$/, ''); };
    if (this.cpu === 'easy') return 'Went with a big name.';
    if (roster.openSlots().length === 1) return 'Last open spot, so it took the best ' + lbl(s) + ' left.';
    if (pick.gain < 0) return 'A later ' + lbl(s) + ' usually gets more (' + usual + '), but ' + p.name + ' was one of the best fits here.';
    if (top && top.id !== p.id) {
      var ts = roster.eligibleSlotsFor(top).reduce(function (a, x) { return a === null || later[x] < later[a] ? x : a; }, null);
      return 'Passed on ' + top.name + ' (' + r1(top.points) + '): ' + lbl(ts) + ' is easy to fill later. ' + p.name + ' is ' + r1(pick.gain) + ' better than the ' + usual + ' a later ' + lbl(s) + ' usually gets.';
    }
    return p.name + ' is ' + r1(pick.gain) + ' better than the ' + usual + ' a later ' + lbl(s) + ' usually gets.';
  };
  // kept for older callers: the player the CPU would take from these options
  GameEngine.prototype.aiChoice = function (options) { var plan = this.aiPlan(options); return plan ? plan.player : options[0]; };
  GameEngine.prototype.makeAiPick = function () {
    var roll = this.rollTeam();
    var plan = this.aiPlan(roll.options);
    var team = roll.team;
    this.makePick(plan.player, plan.slot);
    this.log[this.log.length - 1].why = plan.why;
    return { player: plan.player, slot: plan.slot, team: team, why: plan.why };
  };
  GameEngine.prototype.advanceTurn = function () {
    this.rolledTeam = null; this.thrown = [];
    if (!this.isComplete()) { this.pickNumber += 1; this.takeGone(); }
  };
  GameEngine.prototype.isComplete = function () {
    return this.participants.every(function (p) { return p.roster.isFull(); });
  };
  // Highest total first. Ties share a place (open rule in the overview; we declare a tie).
  GameEngine.prototype.standings = function () {
    var rows = this.participants.map(function (p) { return { participant: p, points: p.roster.totalPoints() }; });
    rows.sort(function (a, b) { return b.points - a.points; });
    var place = 0, last = null;
    rows.forEach(function (r, i) { if (r.points !== last) { place = i + 1; last = r.points; } r.place = place; });
    var top = rows.filter(function (r) { return r.place === 1; });
    rows.tie = top.length > 1;
    return rows;
  };

  /* ---------- Review: how one participant's draft went, worked out from the log ---------- */
  var GRADES = [[0.93, 'A'], [0.85, 'B'], [0.75, 'C'], [0.65, 'D']];
  // Needs a full roster. share is the points scored out of the most these rolls allowed, and sets the grade.
  // missed is the player passed up on a roll who beats whoever ended up in that spot by the most.
  // steal is the pick furthest above typical. worst is the pick furthest below typical: what the average team's best player at that position scored.
  // weak is the pick that beat the fewest teams: beat counts teams whose best player left at that position, when it was made, scored less.
  // S needs a share of 97% and even the weak pick beating S_BEAT of the teams. A share alone can't be rare enough: careful drafts are often perfect.
  var S_SHARE = 0.97, S_BEAT = 2 / 3;
  GameEngine.prototype.review = function (who) {
    var self = this, taken = new Set(), before = new Roster(), rolls = [], missed = null, weak = null, gone = new Set(), teams = Object.keys(this.playersByTeam);
    function tops(position) { // each team's best at a position, leaving out anyone in gone
      return teams.map(function (t) { return self.playersByTeam[t].reduce(function (m, x) { return x.position === position && !gone.has(x.id) ? Math.max(m, x.points) : m; }, -Infinity); });
    }
    var mine = new Set(this.log.filter(function (e) { return e.participant === who && !e.void; }).map(function (e) { return e.player.id; }));
    this.log.forEach(function (e) {
      if (e.void) return; // stolen: it's in the thief's picks
      if (e.participant !== who && (e.participant.apart || who.apart)) return; // two drafts from the same rolls, played at different times
      (self.gone[e.pick - 1] || []).forEach(function (id) { taken.add(id); gone.add(id); });
      if (e.participant !== who) { taken.add(e.player.id); gone.add(e.player.id); return; }
      var beat = tops(e.player.position).filter(function (x) { return x < e.player.points; }).length;
      if (!weak || beat < weak.beat) weak = { player: e.player, beat: beat, need: Math.ceil(teams.length * S_BEAT), of: teams.length };
      gone.add(e.player.id);
      var free = self.playersByTeam[e.team].filter(function (p) { return !taken.has(p.id); }).sort(function (a, b) { return b.points - a.points; });
      free.forEach(function (p) {
        if (mine.has(p.id)) return;
        before.eligibleSlotsFor(p).forEach(function (s) {
          var got = who.roster.slots[s], cost = Math.round((p.points - got.points) * 10) / 10;
          if (cost > (missed ? missed.cost : 0)) missed = { player: p, slot: s, got: got, cost: cost };
        });
      });
      before.assign(e.player, e.slot);
      rolls.push({ team: e.team, free: free });
    });
    var picks = STARTING_SLOTS.map(function (s) { return who.roster.slots[s]; }).sort(function (a, b) { return b.points - a.points; });
    var worst = null, steal = null;
    gone.clear(); // from here on, compare with every player in the game
    picks.forEach(function (p) {
      var all = tops(p.position).filter(isFinite);
      var diff = Math.round((p.points - all.reduce(function (a, b) { return a + b; }, 0) / all.length) * 10) / 10;
      if (!worst || diff < worst.diff) worst = { player: p, diff: diff };
      if (!steal || diff > steal.diff) steal = { player: p, diff: diff };
    });
    var points = who.roster.totalPoints(), best = bestTotal(rolls), share = best > 0 ? Math.min(1, points / best) : 1;
    var grade = share >= S_SHARE && weak.beat >= weak.need ? [0, 'S'] : GRADES.filter(function (g) { return share >= g[0]; })[0];
    return { best: picks[0], worst: worst, steal: steal, weak: weak, missed: missed, bestTotal: best, share: share, grade: grade ? grade[1] : 'F' };
  };
  // The one pick that would have changed the most: someone nobody drafted, on a roll of theirs, who could have been
  // taken instead with everything else the same. {player, got, gain, round}, or null if no swap helps.
  GameEngine.prototype.whatIf = function (who) {
    var self = this, taken = new Set(), before = new Roster(), best = null, n = {};
    STARTING_SLOTS.forEach(function (s) { var p = who.roster.slots[s]; if (p) n[p.position] = (n[p.position] || 0) + 1; });
    this.log.forEach(function (e) {
      if (e.participant !== who || e.void) return;
      (self.gone[e.pick - 1] || []).forEach(function (id) { taken.add(id); });
      (self.playersByTeam[e.team] || []).forEach(function (p) {
        var gain = Math.round((p.points - e.player.points) * 10) / 10, m = Object.assign({}, n);
        if (gain <= (best ? best.gain : 0) || self.draftedIds.has(p.id) || taken.has(p.id) || !before.eligibleSlotsFor(p).length) return;
        m[e.player.position]--; m[p.position] = (m[p.position] || 0) + 1;
        if (fits(m)) best = { player: p, got: e.player, gain: gain, round: e.round };
      });
      before.assign(e.player, e.slot);
    });
    return best;
  };
  // The most points these rolls could have made: one player per roll, filling the whole roster.
  // Rolls of the same team go latest first. Fewer players are left by then, so taking the best one still unused is always right.
  function bestTotal(rolls) {
    var states = { '': { n: {}, used: [], sum: 0 } }, team = null;
    rolls.map(function (r, i) { return { team: r.team, free: r.free, i: i }; }).sort(function (a, b) { return a.team < b.team ? -1 : a.team > b.team ? 1 : b.i - a.i; }).forEach(function (r) {
      var next = {}, sameTeam = r.team === team;
      team = r.team;
      Object.keys(states).forEach(function (k) {
        var s = states[k], used = sameTeam ? s.used : [];
        Object.keys(ELIGIBLE_SLOTS).forEach(function (pos) {
          var n = Object.assign({}, s.n);
          n[pos] = (n[pos] || 0) + 1;
          if (!fits(n)) return;
          var p = r.free.find(function (x) { return x.position === pos && used.indexOf(x.id) < 0; });
          if (!p) return;
          var now = used.concat(p.id).sort(), key = Object.keys(ELIGIBLE_SLOTS).map(function (q) { return n[q] || 0; }) + '|' + now, sum = s.sum + p.points;
          if (!next[key] || sum > next[key].sum) next[key] = { n: n, used: now, sum: sum };
        });
      });
      states = next;
    });
    return Math.round(Math.max.apply(null, Object.keys(states).map(function (k) { return states[k].sum; })) * 10) / 10;
  }
  // Can one roster hold this many of each position? Only one RB, WR or TE goes past their own spots, into FLEX.
  function fits(n) {
    var flex = 0;
    return Object.keys(n).every(function (pos) {
      var slots = ELIGIBLE_SLOTS[pos], own = slots.filter(function (s) { return s !== 'FLEX'; }).length, extra = Math.max(0, n[pos] - own);
      flex += extra;
      return extra <= slots.length - own;
    }) && flex <= 1;
  }

  /* ---------- Loader ---------- */
  // Rows are [name, position, team, points, games, photo, season, rookie]; photo is the ESPN id.
  function loadPlayersByTeam(rows) {
    var byTeam = {};
    rows.forEach(function (r) {
      var p = createPlayer(r[0], r[1], r[2], r[3], r[4], r[6], r[5]);
      (byTeam[p.team] = byTeam[p.team] || []).push(p);
    });
    return byTeam;
  }

  // Past years: every season is its own pick, so 1999 Kurt Warner and 2000 Kurt Warner are two players.
  function rowsForYears(players, years) {
    var rows = [];
    players.forEach(function (p) {
      p[1].forEach(function (s) { if (years.indexOf(s[0]) >= 0) rows.push([p[0], s[1], s[2], s[3], s[4], p[2], s[0], s[0] === p[3]]); });
    });
    return rows;
  }

  /* ---------- Game modes ---------- */
  // Who a mode lets you draft. rookies keeps first-year players, plus every defense. stars keeps each season's top scorers.
  var STARS = RULES && RULES.stars || { QB: 12, RB: 24, WR: 24, TE: 12, DST: 12, K: 12 };
  function rowsForMode(rows, mode) {
    if (mode === 'rookies') return rows.filter(function (r) { return r[7] || r[1] === 'DST'; });
    if (mode !== 'stars') return rows;
    var n = {};
    return rows.slice().sort(function (a, b) { return b[3] - a[3]; }).filter(function (r) {
      var k = r[6] + r[1];
      n[k] = (n[k] || 0) + 1;
      return n[k] <= STARS[r[1]];
    });
  }
  // The most people who can always finish a draft from these rows, even if everyone fills FLEX with the same position.
  function mostPlayers(rows) {
    return Math.min.apply(null, Object.keys(ELIGIBLE_SLOTS).map(function (pos) {
      return Math.floor(rows.filter(function (r) { return r[1] === pos; }).length / ELIGIBLE_SLOTS[pos].length);
    }));
  }

  /* ---------- Daily challenge ---------- */
  // day is 'YYYY-MM-DD'. The same day always gives everyone the same finished season and the same 9 teams, all different.
  // Only teams with someone at every position count, so a set roll always has someone who fits.
  function dailyChallenge(day, players) {
    var seed = 2166136261, years = [], teams = {};
    day.split('').forEach(function (c) { seed = Math.imul(seed ^ c.charCodeAt(0), 16777619); });
    function rng() { // mulberry32
      seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
    players.forEach(function (p) { p[1].forEach(function (s) { if (years.indexOf(s[0]) < 0) years.push(s[0]); }); });
    var year = years.sort()[Math.floor(rng() * years.length)];
    rowsForYears(players, [year]).forEach(function (r) { (teams[r[2]] = teams[r[2]] || {})[r[1]] = true; });
    var full = Object.keys(teams).sort().filter(function (t) { return Object.keys(teams[t]).length === Object.keys(ELIGIBLE_SLOTS).length; });
    return { day: day, year: year, rolls: shuffle(full, rng).slice(0, STARTING_SLOTS.length) };
  }

  /* ---------- Search by name ---------- */
  // "Odell Beckham Jr." -> ['odell', 'beckham']. Accents, periods, apostrophes and suffixes don't count.
  function nameWords(s) {
    return s.normalize('NFD').replace(/[\u0300-\u036f.'’]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
      .replace(/ (jr|sr|ii|iii|iv|v)$/, '').replace(/(^| )(defense|defence|def)$/, '$1dst').split(' ');
  }
  // Letters added, dropped, changed or swapped with a neighbor to turn a into b.
  function typos(a, b) {
    var d = [];
    for (var i = 0; i <= a.length; i++) {
      d.push([i]);
      for (var j = 1; j <= b.length; j++) {
        d[i][j] = !i ? j : Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[a.length][b.length];
  }
  // The names someone means by query. It takes a whole last name, because matching the first few letters would give names away.
  // Correct spelling wins, then a typo or two, then a short first name, as in Pat Mahomes.
  function searchNames(names, query) {
    var q = nameWords(query), typed = q.join(''), last = q.slice(1).join('');
    if (typed.length < 2) return [];
    var list = names.map(function (n) {
      var w = nameWords(n);
      return { name: n, first: w[0], ends: w.map(function (_, i) { return w.slice(i).join(''); }) };
    });
    function near(a, b) {
      var slack = a.length >= 8 ? 2 : a.length >= 5 ? 1 : 0;
      return Math.abs(a.length - b.length) <= slack && typos(a, b) <= slack;
    }
    var tests = [
      function (n) { return n.ends.indexOf(typed) >= 0 || n.ends.indexOf(typed + 'dst') >= 0; },
      function (n) { return n.ends.some(function (e) { return near(typed, e); }); },
      function (n) { return last && n.first.indexOf(q[0].slice(0, 2)) === 0 && n.ends.slice(1).some(function (e) { return near(last, e); }); }
    ];
    for (var i = 0; i < tests.length; i++) {
      var hits = list.filter(tests[i]);
      if (hits.length) return hits.map(function (n) { return n.name; });
    }
    return [];
  }
  // Names to offer while someone types: from 3 letters on, any that have them at the start of a first or last name.
  // With none, a whole last name with a typo in it still works.
  function suggestNames(names, query) {
    var q = nameWords(query), typed = q.join('');
    if (typed.length < 3) return [];
    var hits = names.filter(function (n) {
      var w = nameWords(n.replace(/D\/ST$/, 'defense team')); // so def, defe and defense all work
      return w.some(function (_, i) {
        return w.slice(i).join('').indexOf(typed) === 0 || q.every(function (x, j) { return (w[i + j] || '').indexOf(x) === 0; });
      });
    });
    if (!hits.length) return searchNames(names, query);
    function whole(n) { return nameWords(n).join('') === typed; } // Ty Johnson, typed in full, comes before Tyler Johnson
    return hits.filter(whole).concat(hits.filter(function (n) { return !whole(n); }));
  }

  /* ---------- Team colors ---------- */
  function rgb(hex) { return [1, 3, 5].map(function (i) { return parseInt(hex.substr(i, 2), 16); }); }
  function mix(a, b, share) { // share of a, the rest b
    a = rgb(a); b = rgb(b);
    return '#' + a.map(function (v, i) { return Math.round(v * share + b[i] * (1 - share)).toString(16).padStart(2, '0'); }).join('');
  }
  function luminance(hex) {
    var c = rgb(hex).map(function (v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contrast(a, b) { a = luminance(a); b = luminance(b); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }
  // The site's CSS colors for one team. Bright team colors are darkened until light text reads on them.
  function teamTheme(base, accent) {
    var bg = base;
    while (luminance(bg) > 0.05) bg = mix(bg, '#000000', 0.95);
    return { '--bg': bg, '--panel': mix(base, '#0B0F0D', 0.2), '--panel2': mix(base, '#121815', 0.28), '--line': mix(bg, '#FFFFFF', 0.8), '--turf': accent, '--mute': '#B4BEB8' };
  }

  var api = {
    STARTING_SLOTS: STARTING_SLOTS, ELIGIBLE_SLOTS: ELIGIBLE_SLOTS,
    buildPlayerId: buildPlayerId, createPlayer: createPlayer, Roster: Roster,
    createParticipant: createParticipant, fillDefaultNames: fillDefaultNames, buildTurnOrder: buildTurnOrder,
    GameEngine: GameEngine, loadPlayersByTeam: loadPlayersByTeam, rowsForYears: rowsForYears, rowsForMode: rowsForMode, mostPlayers: mostPlayers, dailyChallenge: dailyChallenge, searchNames: searchNames, suggestNames: suggestNames, contrast: contrast, teamTheme: teamTheme,
    GRADES: GRADES, S_SHARE: S_SHARE
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.FNG = api;
})(typeof window !== 'undefined' ? window : globalThis);
