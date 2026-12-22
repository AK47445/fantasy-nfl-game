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

  /* ---------- Player ---------- */
  function buildPlayerId(name, position, team) {
    var slug = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    return slug + '_' + position.toLowerCase() + '_' + team.toLowerCase();
  }
  function createPlayer(name, position, team, points, games, season) {
    if (!ELIGIBLE_SLOTS[position]) throw new Error("'" + position + "' is not a valid position");
    return Object.freeze({ id: buildPlayerId(name, position, team), name: name, position: position, team: team, points: points, games: games || 0, season: season || null });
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
    opts = opts || {};
    this.participants = participants;
    this.playersByTeam = playersByTeam;
    this.rng = opts.rng || Math.random;
    this.draftedIds = new Set();
    this.pickOrder = opts.pickOrder || buildTurnOrder(participants, { rng: this.rng, snake: opts.snake });
    this.pickNumber = 0;
    this.rolledTeam = null;
    this.log = [];
  }
  GameEngine.prototype.currentParticipant = function () { return this.pickOrder[this.pickNumber]; };
  GameEngine.prototype.round = function () { return Math.floor(this.pickNumber / this.participants.length) + 1; };
  GameEngine.prototype.optionsFor = function (team) {
    var roster = this.currentParticipant().roster, drafted = this.draftedIds;
    return (this.playersByTeam[team] || []).filter(function (p) { return !drafted.has(p.id) && roster.eligibleSlotsFor(p).length > 0; });
  };
  // Teams where nobody fits an open slot are skipped, which is the automatic re-roll.
  GameEngine.prototype.usableTeams = function () {
    var self = this;
    return Object.keys(this.playersByTeam).filter(function (t) { return self.optionsFor(t).length > 0; });
  };
  GameEngine.prototype.rollTeam = function () {
    if (this.isComplete()) throw new Error('The draft is complete');
    if (this.rolledTeam) return { team: this.rolledTeam, options: this.optionsFor(this.rolledTeam), repeat: true };
    var usable = this.usableTeams();
    if (!usable.length) throw new Error('No team has an undrafted player for an open slot');
    this.rolledTeam = usable[Math.floor(this.rng() * usable.length)];
    return { team: this.rolledTeam, options: this.optionsFor(this.rolledTeam) };
  };
  GameEngine.prototype.makePick = function (player, slot) {
    if (this.rolledTeam === null) throw new Error('Roll a team before picking');
    if (player.team !== this.rolledTeam) throw new Error(player.name + ' is not on the rolled team (' + this.rolledTeam + ')');
    if (this.draftedIds.has(player.id)) throw new Error(player.name + ' has already been drafted');
    var who = this.currentParticipant();
    who.roster.assign(player, slot);
    this.draftedIds.add(player.id);
    this.log.push({ pick: this.pickNumber + 1, round: this.round(), participant: who, player: player, slot: slot, team: this.rolledTeam });
    this.advanceTurn();
  };
  // Roll, then take the highest-scoring option into its first open slot.
  GameEngine.prototype.makeAiPick = function () {
    var roll = this.rollTeam();
    var best = roll.options.reduce(function (a, b) { return b.points > a.points ? b : a; });
    var slot = this.currentParticipant().roster.eligibleSlotsFor(best)[0];
    var team = roll.team;
    this.makePick(best, slot);
    return { player: best, slot: slot, team: team };
  };
  GameEngine.prototype.advanceTurn = function () {
    this.rolledTeam = null;
    if (!this.isComplete()) this.pickNumber += 1;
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

  /* ---------- Loader ---------- */
  function loadPlayersByTeam(rows) {
    var byTeam = {};
    rows.forEach(function (r) {
      var p = createPlayer(r[0], r[1], r[2], r[3], r[4], r[5]);
      (byTeam[p.team] = byTeam[p.team] || []).push(p);
    });
    return byTeam;
  }

  // Era drafts: each player counts once, with their best season from the chosen eras.
  // Lists stop at the best few per team and position, or a roll would show over 100 names.
  var ERA_DEPTH = { QB: 5, RB: 8, WR: 8, TE: 5, K: 4, DST: 1 };
  function eraRows(data, eraIds) {
    var spans = data.eras.filter(function (e) { return eraIds.indexOf(e.id) >= 0; });
    var best = {}, count = {};
    data.rows.forEach(function (r) {
      var season = r[6], inEra = spans.some(function (e) { return season >= e.from && season <= e.to; });
      if (inEra && (!best[r[0]] || r[4] > best[r[0]][4])) best[r[0]] = r;
    });
    return Object.keys(best).map(function (id) { return best[id]; })
      .sort(function (a, b) { return b[4] - a[4]; })
      .filter(function (r) { var k = r[3] + r[2]; count[k] = (count[k] || 0) + 1; return count[k] <= ERA_DEPTH[r[2]]; })
      .map(function (r) { return r.slice(1); });
  }

  var api = {
    STARTING_SLOTS: STARTING_SLOTS, ELIGIBLE_SLOTS: ELIGIBLE_SLOTS,
    buildPlayerId: buildPlayerId, createPlayer: createPlayer, Roster: Roster,
    createParticipant: createParticipant, buildTurnOrder: buildTurnOrder,
    GameEngine: GameEngine, loadPlayersByTeam: loadPlayersByTeam, eraRows: eraRows
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.FNG = api;
})(typeof window !== 'undefined' ? window : globalThis);
