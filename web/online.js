/* Roll & Draft online rooms: everyone plays on their own phone.
   How it stays in sync: the host picks a random seed when the draft starts, and every phone builds the same game from
   it, so the turn order, every roll and every CPU pick come out the same everywhere. The only things sent between
   phones are each person's own moves (roll, re-roll, pick), stored in order under rooms/{code}/moves and replayed
   on every other phone. Refreshing the page replays the moves so far and picks up where the room is.
   The moves in the room are the truth: a move that fails to send is sent again, every phone drafts from the host's
   player list, and a phone that finds its draft doesn't match the moves rebuilds it from them (catchUp). */
(function () {
  'use strict';
  var R = window.RND;
  if (!R || !R.app) return;
  var H = R.hooks, A = R.app, P = window.RND_PROFILE, esc = R.esc;
  var $ = function (id) { return document.getElementById(id); };

  var room = null, code = null, myUid = null, online = false, unsubRoom = null, unsubMoves = null;
  var moves = {}, landed = false, waitingFor = -1, applying = false, lobbySetup = null, startedRound = -1, replay = false;
  var kicked = null, waitSince = 0, forceFor = -1, behind = false, rebuilds = {}, poolFrom = null, poolRows = null;
  var LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ', NKEY = 'rnd-online-name', RKEY = 'rnd-room';

  function mulberry(seed) {
    return function () { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function pad(n) { return ('00' + n).slice(-3); }
  function key(n, k) { return room.round + '-' + pad(n) + '-' + k; }
  function link(c, sport) { sport = sport || window.RND_SPORT; return location.origin + location.pathname.replace(/index\.html$/, '') + '?room=' + c + (sport === 'nba' ? '&sport=nba' : ''); }
  // A room is one sport. Opening it from the other sport's page reloads into the right one.
  function sportOf(r) { return r && r.sport === 'nba' ? 'nba' : 'nfl'; }
  function goSport(c, sport) { try { localStorage.setItem('rnd-sport', sport); } catch (e) {} location.href = link(c, sport); }
  function seat(p) { var i = Number(String(p.id).slice(1)); return room && room.players[i]; }
  function isHost() { return room && room.host === myUid; }
  // The host picks for someone who wandered off. If it's the host who did, anyone in the room can.
  function canPickFor(cur) { var s = seat(cur); return isHost() || !!(s && s.uid === room.host); }

  R.isOnline = function () { return online; };
  /* ---------- hooks into the game ---------- */
  var prevRng = H.rng;
  H.rng = function () { return online && room && room.seed != null ? mulberry(room.seed + room.round * 7919) : prevRng && prevRng(); };
  // The room says how good the CPUs are, the order and the re-rolls, so every phone gets the same draft.
  var prevRules = H.rules;
  H.rules = function () { return online ? R.setup : prevRules && prevRules(); };
  // Every turn (and every re-roll) gets its own random numbers, so one phone using an extra one can't change later rolls.
  function turnRng(G) {
    var at = null, next = null, seed = room.seed + room.round * 7919;
    return function () {
      var k = G.pickNumber * 16 + (G.rerollsUsed[G.currentParticipant().id] || 0);
      if (k !== at) { at = k; next = mulberry((seed + Math.imul(k + 1, 0x9E3779B1)) | 0); }
      return next();
    };
  }
  // The host's copy of this season's players, sent with the room. Phones that opened the game before and after a daily
  // update would otherwise draft from different lists. Past seasons don't change.
  var prevPool = H.pool;
  H.pool = function () {
    if (!online || !room || !room.pool) return prevPool && prevPool();
    if (poolFrom !== room.pool) { poolRows = JSON.parse(room.pool); poolFrom = room.pool; }
    var s = R.setup, F = window.FNG, live = room.live, past = window.FNG_SEASONS || [], years = s.years;
    if (s.mode === 'now') return F.rowsForMode(poolRows, s.game);
    var done = {};
    past.forEach(function (p) { p[1].forEach(function (y) { done[y[0]] = 1; }); });
    if (s.mode === 'all') years = Object.keys(done).map(Number).concat(live && !done[live] ? live : []);
    if (live && !done[live]) past = past.concat(poolRows.map(function (p) { return [p[0], [[live, p[1], p[2], p[3], p[4]]], p[5], p[7] ? live : 0]; }));
    return F.rowsForMode(F.rowsForYears(past, years), s.game);
  };
  H.away = function (p) { if (!online || !room) return false; var s = seat(p); return !!(s && !s.ai && s.uid !== myUid); };
  function send(n, k, data) {
    if (!online) return;
    data.n = n; data.k = k; data.uid = myUid; data.round = room.round;
    var id = key(n, k), inRoom = code, round = room.round, tries = 0;
    if (moves[id]) return; // already made, by this phone before a refresh or by the host
    (function go() {
      if (!online || code !== inRoom || room.round !== round) return;
      var ref;
      A.fb().then(function (F) {
        data.at = F.FieldValue.serverTimestamp();
        ref = F.db.collection('rooms').doc(inRoom).collection('moves').doc(id);
        return ref.set(data);
      }).catch(function (e) {
        // Moves can't be overwritten, so a refusal can mean one is already there. If so that one counts. If not, try again.
        return (ref ? ref.get() : Promise.reject(e)).then(function (d) {
          if (!d.exists) throw e;
          if (online && code === inRoom && room.round === round) { moves[id] = d.data(); pump(); }
        }).catch(function () {
          console.warn('move not sent, trying again', e);
          if (++tries === 4) R.toast('Trouble reaching the room. Still trying…');
          setTimeout(go, Math.min(1000 * Math.pow(2, tries - 1), 15000));
        });
      });
    })();
  }
  // What I'm looking at while I choose (one spot, or the whole list), so the others can follow along. Only for show, so it's
  // sent once and never again. It's a move because the rules let everyone in the room add those; nothing drafts from it.
  var LOOKS = 40; // a turn, then the others stop following
  H.look = function (only, all) {
    if (!online) return;
    var n = R.G.pickNumber, i = 0, inRoom = code;
    while (i < LOOKS && moves[key(n, 'look' + pad(i))]) i++;
    if (i === LOOKS) return;
    var id = key(n, 'look' + pad(i)), data = { type: 'look', n: n, k: 'look' + pad(i), uid: myUid, round: room.round, team: R.G.rolledTeam, only: only || null, all: !!all };
    moves[id] = data;
    A.fb().then(function (F) { return F.db.collection('rooms').doc(inRoom).collection('moves').doc(id).set(data); }).catch(function (e) { console.warn('look not sent', e); });
  };
  function follow(G, cur, n) {
    for (var i = LOOKS - 1; i >= 0; i--) {
      var l = moves[key(n, 'look' + pad(i))];
      if (!l || l.uid !== (seat(cur) || {}).uid) continue;
      if (l.team === G.rolledTeam) R.remoteLook(l.only, l.all === true);
      return;
    }
  }
  var prevRoll = H.roll;
  H.roll = function (team, cur) { if (prevRoll) prevRoll(team, cur); if (online && !H.away(cur) && !cur.isAi) {
    if (moves[key(R.G.pickNumber, 'look000')]) H.look(null, false); // back after a refresh, with the list as it starts
    send(R.G.pickNumber, 0, { type: 'roll', team: team });
  } };
  var prevReroll = H.reroll;
  H.reroll = function (cur) { if (prevReroll) prevReroll(cur); if (online && !H.away(cur) && !cur.isAi) send(R.G.pickNumber, R.G.thrown.length, { type: 'reroll' }); };
  var prevPick = H.pick;
  H.pick = function (e, cur) {
    if (prevPick) prevPick(e, cur);
    if (online && !cur.isAi && !H.away(cur)) send(e.pick - 1, 9, { type: e.stole ? 'steal' : 'pick', id: e.player.id, slot: e.slot });
    waitingFor = -1; landed = false; hideNudge();
  };
  var prevWaiting = H.waiting;
  H.waiting = function (cur) { if (prevWaiting) prevWaiting(cur); waitingFor = R.G.pickNumber; landed = false; waitSince = Date.now(); pump(); };
  var prevStart = H.start;
  H.start = function (G) {
    if (prevStart) prevStart(G);
    if (!online) return;
    G.rng = turnRng(G);
    if (!replay) return;
    replay = false;
    // catch up: run every finished pick through the engine, quietly
    while (!G.isComplete()) {
      var cur = G.currentParticipant(), n = G.pickNumber, pk = moves[key(n, 9)];
      if (cur.isAi) { G.makeAiPick(); continue; }
      if (!pk) {
        // my own turn, and I'd already re-rolled: the next roll is the re-rolled team
        if (!H.away(cur)) while (rerolled(G)) { G.rollTeam(); G.reroll(); }
        break;
      }
      if (pk.type === 'steal') { try { G.stealPick(pk.slot); } catch (e) { console.warn(e); break; } continue; }
      G.rollTeam();
      while (rerolled(G)) { G.reroll(); G.rollTeam(); }
      var p = findPlayer(G, pk.id);
      if (!p) break;
      G.rolledTeam = p.team; // what was picked wins over what this phone would have rolled
      try { G.makePick(p, pk.slot); } catch (e) { console.warn(e); break; }
    }
    var log = G.log.slice(); G.log = []; // the draft log, filled back in for the picks just replayed
    log.forEach(function (e) { G.log.push(e); R.addLog(e); });
  };
  var prevFinish = H.finish;
  H.finish = function (st) {
    if (prevFinish) prevFinish(st);
    if (online && !isHost()) $('againBtn').innerHTML = 'Rematch<small>The host starts it</small>';
    if (online && R.friends) R.friends.finished(room, st.map(function (r) { var s = seat(r.participant); return { uid: s.uid, points: r.points, picks: window.FNG.STARTING_SLOTS.map(function (x) { return r.participant.roster.slots[x].name; }) }; }));
    if (online && isHost()) A.fb().then(function (F) { F.db.collection('rooms').doc(code).update({ status: 'done' }).catch(function () {}); });
  };

  // Is there another re-roll recorded for this turn? A turn's re-rolls are moves 1, 2 and 3.
  function rerolled(G) { return !!moves[key(G.pickNumber, G.thrown.length + 1)] && G.rerollsLeft(G.currentParticipant()) > 0; }
  function findPlayer(G, id) {
    var hit = null;
    Object.keys(G.playersByTeam).some(function (t) { return (hit = G.playersByTeam[t].filter(function (x) { return x.id === id; })[0]); });
    return hit;
  }
  // Does this phone's draft disagree with the moves in the room? That's a finished pick that isn't the one recorded, or a
  // pick recorded for a turn that's still open here (the host picked for me while I was away).
  function mismatch(G) {
    if (!H.away(G.currentParticipant()) && !G.currentParticipant().isAi && moves[key(G.pickNumber, 9)]) return true;
    return G.log.some(function (e) {
      var m = !e.participant.isAi && moves[key(e.pick - 1, 9)];
      return m && (m.id !== e.player.id || m.slot !== e.slot);
    });
  }
  // Rebuild the draft from the moves. Only between animations, when nothing on screen is about to act on the old one.
  function catchUp() {
    var G = R.G, n = G.pickNumber;
    if (R.busy && waitingFor !== n) return;
    behind = false;
    rebuilds[n] = (rebuilds[n] || 0) + 1;
    if (rebuilds[n] > 3) { if (rebuilds[n] === 4) R.toast('This phone lost track of the draft. Refresh the page to rejoin.'); return; }
    hideNudge(); landed = false; waitingFor = -1; forceFor = -1; replay = true;
    R.startGame();
  }

  // Moves from other phones, applied one at a time, in order, once this phone has caught up to that turn.
  function pump() {
    if (!online || applying || !R.G || R.G.isComplete()) return;
    if (behind || mismatch(R.G)) { catchUp(); return; }
    var G = R.G, cur = G.currentParticipant(), n = G.pickNumber;
    if (!H.away(cur) || waitingFor !== n) return;
    autoTurn(cur);
    if (!G.rolledTeam) {
      var st = moves[key(n, 9)];
      if (st && st.type === 'steal') {
        var got = false; try { got = R.remoteSteal(st.slot); } catch (e) { console.warn(e); }
        if (!got) { behind = true; catchUp(); }
        return;
      }
      if (!moves[key(n, 0)]) { maybeNudge(cur); return; }
      play(R.remoteRoll);
      return;
    }
    if (!landed) return;
    follow(G, cur, n);
    if (rerolled(G)) {
      landed = false; play(R.remoteReroll);
      return;
    }
    var pk = moves[key(n, 9)];
    if (pk) {
      landed = false;
      var ok = false;
      try { ok = R.remotePick(pk.id, pk.slot); } catch (e) { console.warn(e); }
      if (!ok) { behind = true; catchUp(); } // that player isn't on the team this phone rolled
      return;
    }
    if (forceFor === n && canPickFor(cur)) pickFor(cur);
    else maybeNudge(cur);
  }
  function play(move) {
    applying = true;
    var ok = false;
    try { ok = move(function () { landed = true; applying = false; pump(); }); } catch (e) { console.warn(e); behind = true; }
    if (!ok) applying = false;
  }
  setInterval(pump, 700);

  /* ---------- someone stopped playing: the host can pick for them ---------- */
  function maybeNudge(cur) {
    if (!canPickFor(cur) || gone[(seat(cur) || {}).uid] || Date.now() - waitSince < 60000 || $('nudge')) return;
    var b = document.createElement('button');
    b.id = 'nudge'; b.type = 'button'; b.className = 'reroll';
    b.textContent = cur.name + ' seems away. Pick for them';
    b.addEventListener('click', function () {
      var G = R.G, n = G.pickNumber;
      forceFor = n; b.remove();
      if (!G.rolledTeam && !moves[key(n, 0)]) send(n, 0, { type: 'roll', forced: true });
      pump();
    });
    $('hint').insertAdjacentElement('afterend', b);
  }
  function hideNudge() { var b = $('nudge'); if (b) b.remove(); }
  function pickFor(cur) {
    var G = R.G, n = G.pickNumber, opts = G.optionsFor(G.rolledTeam);
    if (!opts.length) return;
    var plan = G.aiPlan(opts);
    forceFor = -1;
    send(n, 9, { type: 'pick', id: plan.player.id, slot: plan.slot, forced: true });
  }

  /* ---------- who's still here ---------- */
  // Each phone keeps one document, rooms/{code}/here/{uid} = {s, n}: 'on' (sent again every 20 seconds), 'off' when the game
  // goes to the background or is closed, 'left' after tapping Leave. Everyone else hears about it at the top of the draft.
  // Phones' clocks disagree, so what counts is when a message arrived here, never the time in it.
  var here = {}, gone = {}, autoFor = {}, stopHere = null, beat = null, wrote = 0, token = null, hereAt = 0;
  var GRACE = 8000, SILENT = 55000;
  function hereDoc(F, c) { return F.db.collection('rooms').doc(c).collection('here').doc(myUid); }
  function tell(s, c) {
    if (!c || !myUid) return;
    var uid = myUid, n = Date.now();
    if (s !== 'on' && token) { // closing the page cuts off the database's own connection; this kind of request still gets out
      fetch('https://firestore.googleapis.com/v1/projects/roll-and-draft/databases/(default)/documents/rooms/' + c + '/here/' + uid, {
        method: 'PATCH', keepalive: true, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: { s: { stringValue: s }, n: { integerValue: String(n) } } })
      }).catch(function () {});
      return;
    }
    A.fb().then(function (F) {
      return hereDoc(F, c).set({ s: s, n: n }).then(function () { wrote = Date.now(); var u = F.auth.currentUser; return u && u.getIdToken ? u.getIdToken().then(function (t) { token = t; }) : null; });
    }).catch(function (e) { console.warn('presence', e); });
  }
  function watchHere(F, c) {
    stopWatching(); here = {}; gone = {}; autoFor = {}; hereAt = Date.now();
    var off = F.db.collection('rooms').doc(c).collection('here').onSnapshot(function (q) {
      q.docChanges().forEach(function (ch) { if (ch.type === 'removed') delete here[ch.doc.id]; else here[ch.doc.id] = { s: ch.doc.data().s, at: Date.now() }; });
      checkHere();
    }, function (e) { console.warn('can\'t see who\'s here', e); });
    var tick = setInterval(checkHere, 2000);
    beat = setInterval(function () { if (!document.hidden && !(room && room.status === 'lobby' && Date.now() - hereAt > 40 * 60000)) tell('on', c); }, 20000);
    stopHere = function () { off(); clearInterval(tick); clearInterval(beat); };
    if (!document.hidden) tell('on', c);
  }
  function stopWatching() { if (stopHere) stopHere(); stopHere = null; hideGone(); }
  function checkHere() {
    if (!room || document.hidden) return;
    var now = Date.now(), playing = online && R.G && !R.G.isComplete() && room.status === 'playing', fine = navigator.onLine !== false && now - wrote < SILENT;
    room.players.forEach(function (p) {
      var h = here[p.uid]; if (p.ai || p.uid === myUid || !h) return;
      var is = h.s === 'left' ? 'left' : h.s === 'off' ? (now - h.at > GRACE ? 'off' : gone[p.uid]) : fine && now - h.at > SILENT ? 'off' : h.s === 'on' && now - h.at <= SILENT ? undefined : gone[p.uid];
      if (is === gone[p.uid]) return;
      var was = gone[p.uid]; gone[p.uid] = is;
      if (!is) { delete autoFor[p.uid]; if (was && playing) R.toast(p.name + ' is back'); }
      else if (is === 'left' || playing) { R.toast(is === 'left' ? p.name + ' left the game' : p.name + ' is away from the game'); if (navigator.vibrate) try { navigator.vibrate(120); } catch (e) {} }
    });
    renderGone(playing);
  }
  function hideGone() { var b = $('goneBar'); if (b) b.remove(); }
  function renderGone(playing) {
    var out = playing ? room.players.filter(function (p) { return !p.ai && gone[p.uid]; }) : [], bar = $('goneBar');
    if (!out.length) { hideGone(); return; }
    if (out.some(function (p) { return p === seat(R.G.currentParticipant()); })) hideNudge(); // this says it better
    var html = out.map(function (p) {
      var left = gone[p.uid] === 'left', can = isHost() || p.uid === room.host;
      return '<div><p><b>' + esc(p.name) + (left ? ' left the game' : ' is away') + '</b><small>' + (autoFor[p.uid] ? 'The CPU is picking for them.' : left ? (can ? 'You can finish without them.' : 'The host can finish without them.') : 'They closed the game or lost their connection. They can still come back.') + '</small></p>' +
        (can && !autoFor[p.uid] ? '<button type="button" class="ghost" data-gone="' + esc(p.uid) + '">Let the CPU pick</button>' : '') + '</div>';
    }).join('');
    if (!bar) { bar = document.createElement('div'); bar.id = 'goneBar'; bar.setAttribute('role', 'status'); $('hint').insertAdjacentElement('afterend', bar); }
    if (bar.drawn !== html) { bar.innerHTML = html; bar.drawn = html; }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-gone]'); if (!b) return;
    autoFor[b.getAttribute('data-gone')] = true; hideNudge(); checkHere(); pump();
  });
  document.addEventListener('visibilitychange', function () {
    if (!code || !stopHere) return;
    if (document.hidden) { tell('off', code); return; }
    Object.keys(here).forEach(function (u) { if (here[u].s === 'on') here[u].at = Date.now(); }); // nothing arrives while this phone sleeps
    tell('on', code);
  });
  addEventListener('pagehide', function () { if (code && stopHere) tell('off', code); });
  // The CPU takes the turns of someone who's gone, once a player here has said so.
  function autoTurn(cur) {
    var s = seat(cur), n = R.G.pickNumber;
    if (!s || !autoFor[s.uid] || !canPickFor(cur) || forceFor === n) return;
    forceFor = n;
    if (!R.G.rolledTeam && !moves[key(n, 0)]) send(n, 0, { type: 'roll', forced: true });
  }

  /* ---------- the room: create, join, wait, start ---------- */
  function myName() {
    if (A.name()) return A.name(); // the one from their profile
    try { var n = localStorage.getItem(NKEY); if (n) return n; } catch (e) {}
    return A.signedIn() ? A.firstName(A.user) : '';
  }
  function show(html) { $('roomIn').innerHTML = html; $('roomBox').hidden = false; }
  function close() { $('roomBox').hidden = true; }
  function nameForm(next, title) {
    show('<h2 id="roomT">' + title + '</h2><label class="field"><span>Your name</span><input id="roomName" maxlength="16" autocomplete="nickname" value="' + esc(myName()) + '" placeholder="What friends call you"' + (A.name() ? ' readonly' : '') + '></label>' +
      (next === 'join' ? '<label class="field"><span>Room code</span><input id="roomCode" maxlength="4" autocapitalize="characters" autocomplete="off" placeholder="ABCD" value="' + esc(code || '') + '"></label>' : '') +
      '<p class="muted" id="roomErr" aria-live="polite"></p><div class="again"><button class="ghost" type="button" data-room="cancel">Cancel</button><button class="btn" type="button" data-room="' + next + '">' + (next === 'join' ? 'Join room' : 'Start room') + '</button></div>');
    var f = $(next === 'join' && !code ? 'roomCode' : 'roomName'); if (f) f.focus();
  }
  function err(t) { var e = $('roomErr'); if (e) e.textContent = t; }
  function readName() {
    var n = ($('roomName').value || '').trim().slice(0, 16);
    if (!n) { err('Add your name so everyone knows who\'s who.'); return null; }
    if (P.bad(n)) { err('That name isn\'t allowed. Try another.'); return null; }
    try { localStorage.setItem(NKEY, n); } catch (e) {}
    return n;
  }
  // A guest can't go by a name that belongs to a signed-in player. Spaces and capitals don't make it a different name.
  function same(n) { return n.toLowerCase().replace(/\s/g, ''); }
  function free(F, name) {
    if (!/^[a-z0-9_]{3,16}$/.test(same(name))) return Promise.resolve();
    return F.db.collection('usernames').doc(same(name)).get().then(function (d) { return d.exists && d.data().uid !== myUid; }, function () { return false; })
      .then(function (taken) { if (taken) throw new Error('That name belongs to another player. Try another.'); });
  }
  function mySeat(name) { return Object.assign({ uid: myUid, name: name, ai: false }, A.look()); }
  function newCode() { var c = ''; for (var i = 0; i < 4; i++) c += LETTERS[Math.floor(Math.random() * LETTERS.length)]; return c; }

  function create() {
    var name = readName(); if (!name) return;
    err('Starting…');
    start(name).catch(function (e) { if (/^That name/.test(e.message)) { err(e.message); return; } console.error(e); err('Couldn\'t start a room. Check your connection and try again.'); });
  }
  function start(name) {
    return A.ensureUser().then(function (u) {
      myUid = u.uid;
      return A.fb().then(function (F) {
        var tries = 0;
        function attempt() {
          var c = newCode(), ref = F.db.collection('rooms').doc(c);
          return F.db.runTransaction(function (tx) {
            return tx.get(ref).then(function (d) {
              if (d.exists) throw new Error('taken');
              tx.set(ref, { code: c, host: myUid, status: 'lobby', sport: window.RND_SPORT, round: 0, seed: null, hard: !!R.setup.hard, players: [mySeat(name)], uids: [myUid], created: F.FieldValue.serverTimestamp(), data: (window.FNG_DATA || {}).updated || '' });
            });
          }).then(function () { return c; }, function (e) { if (e.message === 'taken' && ++tries < 6) return attempt(); throw e; });
        }
        return free(F, name).then(attempt);
      });
    }).then(function (c) { justIn = true; listen(c); return c; });
  }

  function join() {
    var name = readName(); if (!name) return;
    var c = (($('roomCode') && $('roomCode').value) || code || '').trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(c)) { err('Room codes are 4 letters.'); return; }
    err('Joining…');
    enter(c, name);
  }
  function enter(c, name) {
    var back = false;
    A.ensureUser().then(function (u) {
      myUid = u.uid;
      return A.fb().then(function (F) {
        var ref = F.db.collection('rooms').doc(c);
        return free(F, name).then(function () { return F.db.runTransaction(function (tx) {
          return tx.get(ref).then(function (d) {
            if (!d.exists) throw new Error('No room with that code.');
            var r = d.data();
            if (sportOf(r) !== window.RND_SPORT) throw new Error('SPORT:' + sportOf(r));
            back = r.uids.indexOf(myUid) >= 0;
            if (back) return; // already in: just reconnect
            if (r.status !== 'lobby') throw new Error('That draft already started.');
            if (r.players.length >= 12) throw new Error('That room is full.');
            if (r.players.some(function (p) { return same(p.name) === same(name); })) throw new Error('Someone in that room has that name. Try another.');
            tx.update(ref, { players: r.players.concat(mySeat(name)), uids: r.uids.concat(myUid) });
          }); });
        });
      });
    }).then(function () { justIn = !back; listen(c); }).catch(function (e) { if (/^SPORT:/.test(e.message)) { goSport(c, e.message.slice(6)); return; } err(e.message && e.message.length < 60 ? e.message : 'Couldn\'t join. Check the code and your connection.'); });
  }

  function listen(c) {
    code = c;
    try { sessionStorage.setItem(RKEY, c); } catch (e) {}
    history.replaceState(null, '', location.pathname + '?room=' + c + (window.RND_SPORT === 'nba' ? '&sport=nba' : ''));
    A.fb().then(function (F) {
      if (unsubRoom) unsubRoom();
      if (code !== c) return;
      watchHere(F, c);
      unsubRoom = F.db.collection('rooms').doc(c).onSnapshot(function (d) {
        if (!d.exists) { leave('The room closed.'); return; }
        var was = room; room = d.data();
        room.players.forEach(function (p) { if (!p.ai) p.name = P.nice(p.name); }); // someone else's phone may not have checked it
        if (room.uids.indexOf(myUid) < 0) { leave('You\'re not in this room anymore.'); return; }
        if (was && was.status === 'lobby' && room.status === 'lobby') was.players.forEach(function (p) { // someone gave up their seat before the start
          if (!p.ai && p.uid !== kicked && room.uids.indexOf(p.uid) < 0) R.toast(p.name + ' left the room');
        });
        if (room.status === 'lobby') { renderRoom(); welcome(was); }
        else if (room.round !== startedRound) begin(F, !was);
      }, function () { leave('Lost the connection to the room.'); });
    });
  }

  /* ---------- walking in: everyone in the room sees the new player's favorite team's animation. A tap skips it ---------- */
  var justIn = false, walkIns = [], walking = false;
  function welcome(was) {
    room.players.forEach(function (p) {
      if (p.ai || !P.team(p.team)) return;
      if (was ? was.uids.indexOf(p.uid) < 0 : justIn && p.uid === myUid) walkIns.push(p);
    });
    justIn = false; walkIn();
  }
  function walkIn() {
    if (walking) return;
    var p = walkIns.shift();
    if (!p || !room || room.status !== 'lobby' || document.hidden) { walkIns = []; return; }
    walking = true;
    R.showTeam(p.team, P.line(p.line) ? p.name + ': "' + P.line(p.line) + '"' : p.uid === myUid ? 'You\'re in, ' + p.name : p.name + ' is here', function () { walking = false; walkIn(); });
  }
  function renderRoom() {
    var host = isHost(), ps = room.players;
    show('<h2 id="roomT">Room ' + esc(room.code) + '</h2>' +
      '<p class="muted">Friends open the link, or go to the game and tap <b>Join</b> with code <b>' + esc(room.code) + '</b>.</p>' +
      '<div class="roomlink"><input readonly value="' + esc(link(room.code)) + '" aria-label="Room link"><button class="ghost" type="button" data-room="copy">' + (navigator.share && matchMedia('(pointer: coarse)').matches ? 'Share' : 'Copy') + '</button></div>' +
      '<ul class="seats">' + ps.map(function (p, i) {
        return '<li class="' + (p.ai ? '' : (P.ring(p.ring) + P.style(p.style)).trim()) + '"><i style="--c:' + ['#2BD67B', '#7AB8FF', '#FF8A7A', '#F5C451', '#B9A7FF', '#4FD1C5', '#F472B6', '#FB923C', '#A3E635', '#60A5FA', '#E879F9', '#FACC15'][i % 12] + '"></i>' + (p.ai ? '' : P.face(p.icon, p.team) || (R.friends && R.friends.has(p.uid) ? R.friends.face(p.uid) : '')) + '<b>' + esc(p.name) + (!p.ai && P.title(p.title) ? '<em>' + P.title(p.title) + (A.pins(p.pins) ? ' <span class="pins">' + A.pins(p.pins) + '</span>' : '') + '</em>' : '') + '</b>' + (p.ai ? '' : P.logo(p.team)) +
          (p.ai ? '<small>CPU</small>' : p.uid === room.host ? '<small>Host</small>' : '') + (p.uid === myUid && !p.ai ? '<small>You</small>' : '') +
          (host && (p.ai || p.uid !== myUid) ? '<button class="x" type="button" data-room="kick" data-i="' + i + '" aria-label="Remove ' + esc(p.name) + '">×</button>' : '') + '</li>';
      }).join('') + '</ul><div id="roomFriends"></div>' +
      (host ? '<div class="opt room-hard"><div><b>Hard mode</b><small>Everyone types names instead of picking from a list, with no stats until the draft is over. CPUs play at Hard, with 30 seconds a pick, one re-roll and snake order.</small></div><button class="switch" type="button" role="switch" data-room="hard" aria-checked="' + !!room.hard + '" aria-label="Hard mode"></button></div><div class="opt room-hard"><div><b>Steals</b><small>Once a draft, each person can take the player who was just picked.</small></div><button class="switch" type="button" role="switch" data-room="steal" aria-checked="' + (room.steal !== false) + '" aria-label="Steals"></button></div>'
        : (room.steal !== false ? '<p class="room-hard on"><b>Steals are on.</b> Once a draft, you can take the player who was just picked.</p>' : '') + (room.hard ? '<p class="room-hard on"><b>Hard mode is on.</b> You type names instead of picking from a list, with no stats until the draft is over. CPUs play at Hard, with 30 seconds a pick, one re-roll and snake order.</p>' : '')) +
      (host ? '<button class="add" type="button" data-room="cpu"' + (ps.length >= 12 ? ' disabled' : '') + '>Add a CPU</button><p class="muted">The draft uses your game settings. Start when everyone\'s in.</p>' : '<p class="muted">Waiting for the host to start the draft…</p>') +
      '<div class="again"><button class="ghost" type="button" data-room="leave">Leave</button>' + (host ? '<button class="btn" type="button" data-room="go"' + (ps.length < 2 ? ' disabled' : '') + '>Start draft</button>' : '') + '</div>');
    if (R.friends) R.friends.room();
  }

  function update(fields) { return A.fb().then(function (F) { return F.db.collection('rooms').doc(code).update(fields); }); }
  function hostStart() {
    var s = R.setup, keep = {}, why = R.cantStart(room.players.length);
    if (why) { R.toast(why); return; } // these settings would freeze the draft on every phone
    ['snake', 'search', 'pts', 'hint', 'fast', 'timer', 'mode', 'years', 'game', 'cpu', 'rerolls'].forEach(function (k) { if (s[k] !== undefined) keep[k] = s[k]; });
    Object.assign(keep, R.rules());
    keep.hard = !!s.hard; if (keep.hard) { keep.pts = false; keep.hint = false; keep.search = true; } // search: for a phone still on the version where Hard mode had a list
    keep.steal = room.steal !== false;
    keep.fast = true; // nobody wants to sit through CPU animations on someone else's phone
    update({ status: 'playing', seed: Math.floor(Math.random() * 2147483647), setup: keep, pool: JSON.stringify(window.FNG_PLAYERS || []), live: (window.FNG_DATA || {}).season || 0, round: (room.round || 0) + (room.status === 'lobby' ? 0 : 1) }).catch(function (e) { console.error(e); R.toast('Couldn\'t start. Try again.'); });
  }

  // Build the game from the room. fresh is true when this phone is (re)joining a draft already under way.
  function begin(F, fresh) {
    startedRound = room.round;
    if (R.friends) { R.friends.over(code); R.friends.played(room.uids.filter(function (u) { return u !== myUid; })); }
    if (R.reactions) R.reactions.start(F, code, myUid);
    if (R.closeSheet) R.closeSheet(); // puts the normal settings back if a mode's own were open
    if (!lobbySetup) lobbySetup = R.setup;
    var s = {}; Object.keys(lobbySetup).forEach(function (k) { s[k] = lobbySetup[k]; });
    Object.keys(room.setup || {}).forEach(function (k) { s[k] = room.setup[k]; });
    s.players = room.players.map(function (p) { return { name: p.name, ai: !!p.ai }; });
    s.daily = null; s.weekly = null;
    if (!room.setup || room.setup.rerolls == null) s.rerolls = 1; // a room started before this was a setting: never this phone's own number
    moves = {}; landed = false; waitingFor = -1; applying = false; forceFor = -1; behind = false; rebuilds = {};
    var first = true, round = room.round;
    (function watch() {
    if (unsubMoves) unsubMoves();
    unsubMoves = F.db.collection('rooms').doc(code).collection('moves').where('round', '==', room.round).onSnapshot(function (q) {
      q.docChanges().forEach(function (ch) { if (ch.type === 'removed') delete moves[ch.doc.id]; else moves[ch.doc.id] = ch.doc.data(); });
      if (first) {
        first = false;
        online = true; replay = fresh; R.setup = s; close();
        if (walking) $('turnBox').click(); // ends a walk-in still playing
        R.startGame();
      }
      pump();
    }, function (e) { // the connection gave up: open it again, or this phone would wait forever
      console.warn('lost the moves, reconnecting', e);
      setTimeout(function () { if (room && room.round === round) watch(); }, 3000);
    });
    })();
  }

  function leave(msg) {
    if (unsubRoom) unsubRoom(); if (unsubMoves) unsubMoves();
    unsubRoom = unsubMoves = null;
    if (room && room.status !== 'lobby') tell('left', code);
    stopWatching();
    var wasHost = isHost(), c = code, uid = myUid, r = room;
    if (c && R.friends) R.friends.over(c);
    if (R.reactions) R.reactions.stop();
    online = false; room = null; code = null; startedRound = -1; moves = {};
    try { sessionStorage.removeItem(RKEY); } catch (e) {}
    history.replaceState(null, '', location.pathname);
    if (lobbySetup) { R.setup = lobbySetup; lobbySetup = null; }
    close();
    if (msg) R.toast(msg);
    if (msg && !$('draft').hidden) { R.show('lobby'); R.renderLobby(); } // there's nobody left to wait for
    // take my seat back out of a room that hasn't started
    if (c && r && r.status === 'lobby' && uid) A.fb().then(function (F) {
      var ref = F.db.collection('rooms').doc(c);
      if (wasHost) return ref.delete();
      var i = r.uids.indexOf(uid);
      if (i < 0) return;
      return ref.update({ players: r.players.filter(function (p) { return p.uid !== uid; }), uids: r.uids.filter(function (x) { return x !== uid; }) });
    }).catch(function () {});
  }

  $('roomIn').addEventListener('click', function (e) {
    var b = e.target.closest('[data-room]'); if (!b) return;
    var what = b.getAttribute('data-room');
    if (what === 'cancel') { code = null; close(); }
    else if (what === 'create') create();
    else if (what === 'join') join();
    else if (what === 'leave') leave();
    else if (what === 'go') hostStart();
    else if (what === 'hard') {
      R.setup.hard = !room.hard; R.saveSetup(); if (R.home) R.home();
      update({ hard: R.setup.hard }).catch(function () { R.toast('Couldn\'t change that. Try again.'); });
    }
    else if (what === 'steal') update({ steal: room.steal === false }).catch(function () { R.toast('Couldn\'t change that. Try again.'); });
    else if (what === 'cpu') {
      var n = room.players.filter(function (p) { return p.ai; }).length + 1;
      update({ players: room.players.concat({ uid: 'cpu' + Date.now(), name: 'CPU ' + n, ai: true }) });
    } else if (what === 'kick') {
      var i = +b.getAttribute('data-i'), out = room.players[i]; kicked = out.uid;
      update({ players: room.players.filter(function (_, j) { return j !== i; }), uids: room.uids.filter(function (u) { return u !== out.uid; }) });
    } else if (what === 'copy') {
      var url = link(room.code);
      if (navigator.share && matchMedia('(pointer: coarse)').matches) navigator.share({ title: 'Roll & Draft', text: 'Join my Roll & Draft room (' + room.code + ')', url: url }).catch(function () {});
      else (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { R.toast('Link copied'); }, function () { R.toast('Copy the link from the box'); });
    }
  });
  $('roomIn').addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
    var b = $('roomIn').querySelector('.btn[data-room]'); if (b) b.click();
  });
  $('roomBox').addEventListener('click', function (e) { if (e.target === $('roomBox') && (!room || room.status !== 'lobby')) close(); });

  // Rematch and Change players, during an online game
  document.addEventListener('click', function (e) {
    if (!online) return;
    var again = e.target.closest('#againBtn'), lobby = e.target.closest('#lobbyBtn');
    if (!again && !lobby) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (lobby) { leave(); R.show('lobby'); R.renderLobby(); return; }
    if (isHost()) hostStart(); else R.toast('Waiting for the host to start the rematch');
  }, true);

  /* ---------- the tile on the main screen ---------- */
  var t = A.extra('onlineTile', 'Play online with friends', 'Everyone drafts on their own phone. Start a room and send the link.', 'Start a room');
  var joinBtn = document.createElement('button');
  joinBtn.type = 'button'; joinBtn.className = 'ghost'; joinBtn.textContent = 'Join';
  t.appendChild(joinBtn);
  t.querySelector('button').addEventListener('click', function () { code = null; nameForm('create', 'Start a room'); });
  joinBtn.addEventListener('click', function () { code = null; nameForm('join', 'Join a room'); });

  // for friends.js: make a room, or go into one, without the form
  var AUTO = 'rnd-autojoin';
  R.online = {
    room: function () { return room; }, uidOf: function (p) { var s = seat(p); return s && !s.ai ? s.uid : null; }, lookOf: function (p) { return seat(p) || {}; }, name: myName, create: start, leave: leave,
    join: function (c, name, sport) {
      if (sport !== window.RND_SPORT) { try { sessionStorage.setItem(AUTO, c); } catch (e) {} goSport(c, sport); return; }
      code = c; nameForm('join', 'Join room ' + c); $('roomName').value = name; err('Joining…'); enter(c, name);
    }
  };

  // a room link, or a refresh in the middle of a draft
  var fromLink = (new URLSearchParams(location.search).get('room') || '').toUpperCase();
  var saved = null; try { saved = sessionStorage.getItem(RKEY); } catch (e) {}
  var c0 = /^[A-Z]{4}$/.test(fromLink) ? fromLink : saved;
  if (c0) A.fb().then(function (F) {
    var tap = $('tap'); if (tap) tap.click(); // skip the title screen for a room link
    return new Promise(function (ok) { var off = F.auth.onAuthStateChanged(function (u) { off(); ok(u); }); }).then(function (u) {
      if (u) return F.db.collection('rooms').doc(c0).get().then(function (d) {
        if (d.exists && sportOf(d.data()) !== window.RND_SPORT) { goSport(c0, sportOf(d.data())); return true; }
        if (d.exists && d.data().uids.indexOf(u.uid) >= 0) { myUid = u.uid; listen(c0); return true; }
      }).catch(function () {});
    }).then(function (back) { 
      if (back) return;
      var auto = null; try { auto = sessionStorage.getItem(AUTO); sessionStorage.removeItem(AUTO); } catch (e) {}
      if (auto === c0 && myName()) { R.online.join(c0, myName(), window.RND_SPORT); return; } // came from a friend's invite in the other sport
      code = c0; nameForm('join', 'Join room ' + c0);
    });
  });
})();
