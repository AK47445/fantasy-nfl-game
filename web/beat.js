/* Roll & Draft "Beat my draft": finish a draft, send a link, and whoever opens it gets the same teams in the same order and
   tries to beat the score, whenever they like. At the end both teams go head to head in the usual showdown.
   challenges/{id} holds the rolls, the settings, who had already been taken by the others, and the team to beat.
   challenges/{id}/tries/{uid} holds each person's first score. The sender's phone remembers its own links and shows new tries. */
(function () {
  'use strict';
  var R = window.RND, A = R && R.app, P = window.RND_PROFILE, F = window.FNG, home = document.querySelector('.home-menu');
  if (!A || !P || !home) return;
  var H = R.hooks, esc = R.esc, fmt = R.fmt, NBA = window.RND_SPORT === 'nba';
  var $ = function (id) { return document.getElementById(id); };
  var SENT = 'rnd-beat-sent', NKEY = 'rnd-online-name', KEEP = ['mode', 'years', 'game', 'hard', 'search', 'pts', 'timer', 'theme'];
  var ID = /^[A-Za-z0-9]{10}$/, last = null, ready = false, results = {};

  function link(id, sport) { return location.origin + location.pathname.replace(/index\.html$/, '') + '?beat=' + id + (sport === 'nba' ? '&sport=nba' : ''); }
  function newId() { var a = new Uint8Array(10), c = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'; crypto.getRandomValues(a); return Array.from(a).map(function (x) { return c[x % c.length]; }).join(''); }
  function sent() { try { return JSON.parse(localStorage.getItem(SENT)) || []; } catch (e) { return []; } }
  function keep(list) { try { localStorage.setItem(SENT, JSON.stringify(list.slice(0, 8))); } catch (e) {} }
  function myName() { var n = A.name(); if (n) return n; try { n = localStorage.getItem(NKEY); } catch (e) {} return n ? P.nice(n).slice(0, 16) : ''; }

  /* ---------- the pop-up ---------- */
  var box = document.createElement('div');
  box.className = 'modal'; box.id = 'beatBox'; box.hidden = true;
  box.innerHTML = '<div class="panel" role="dialog" aria-modal="true" aria-labelledby="beatT"><h2 id="beatT"></h2><div id="beatIn"></div></div>';
  document.body.appendChild(box);
  function show(title, html) { $('beatT').textContent = title; $('beatIn').innerHTML = html; box.hidden = false; }
  function close() { box.hidden = true; }

  /* ---------- sending one ---------- */
  // What the next person needs to get the same draft: for each of my picks, the team, and who was already gone from teams still to come.
  function pack() {
    var G = R.G, who = H.only(); if (!G || !who || !G.isComplete()) return null;
    var mine = G.log.filter(function (e) { return e.participant === who && !e.void; }), rolls = mine.map(function (e) { return e.team; }), gone = mine.map(function () { return []; }), at = 0, own = R.setup.beat;
    G.log.forEach(function (e) {
      if (e.participant === who) { if (!e.void) at++; return; }
      if (!e.participant.apart && !e.void && at < rolls.length && rolls.indexOf(e.player.team, at) >= 0) gone[at].push(e.player.id);
    });
    if (own && own.gone) own.gone.forEach(function (g, i) { if (gone[i]) gone[i] = gone[i].concat(g); });
    var s = {}; KEEP.forEach(function (k) { if (R.setup[k] !== undefined && R.setup[k] !== null) s[k] = R.setup[k]; });
    return { points: who.roster.totalPoints(), data: { setup: s, rolls: rolls, gone: gone, picks: mine.map(function (e) { var p = e.player; return [e.slot, p.name, p.position, p.team, p.points, p.season || 0]; }) } };
  }
  function openSend() {
    last = pack(); if (!last) return;
    var n = myName();
    show('Beat my draft', '<p>Your friend gets the same ' + last.data.rolls.length + ' teams in the same order, and tries to beat your <b>' + fmt(last.points) + '</b>. They can play any time.</p>' +
      (A.name() ? '' : '<label class="field"><span>Your name</span><input id="beatName" maxlength="16" autocomplete="nickname" value="' + esc(n) + '" placeholder="So they know who sent it"></label>') +
      '<p class="fr-msg" id="beatMsg" aria-live="polite"></p><div class="again"><button class="ghost" type="button" data-beat="close">Not now</button><button class="btn" type="button" data-beat="go">Send the link</button></div>');
  }
  function send() {
    var el = $('beatName'), name = el ? el.value.trim().slice(0, 16) : A.name();
    if (!name) { $('beatMsg').textContent = 'Add your name first.'; el.focus(); return; }
    if (P.bad(name)) { $('beatMsg').textContent = 'That name isn\'t allowed. Try another.'; return; }
    if (el) try { localStorage.setItem(NKEY, name); } catch (e) {}
    var it = last, id = it.id, url;
    if (!id) {
      id = it.id = newId();
      it.saved = A.ensureUser().then(function (u) {
        return A.fb().then(function (X) { return X.db.collection('challenges').doc(id).set({ uid: u.uid, name: name, sport: window.RND_SPORT, points: it.points, data: JSON.stringify(it.data), at: X.FieldValue.serverTimestamp() }); });
      }).then(function () { keep([{ id: id, sport: window.RND_SPORT, points: it.points, at: Date.now(), seen: 0 }].concat(sent())); check(); });
    }
    url = link(id, window.RND_SPORT);
    // Shared right in the tap, or an iPhone refuses. The link is saved at the same time.
    var text = 'I scored ' + fmt(it.points) + ' on Roll & Draft. Same teams, can you beat it?', copied = false;
    var out = navigator.share && matchMedia('(pointer: coarse)').matches ? navigator.share({ title: 'Beat my draft', text: text, url: url })
      : (navigator.clipboard ? navigator.clipboard.writeText(text + ' ' + url) : Promise.reject(new Error('no clipboard'))).then(function () { copied = true; });
    $('beatMsg').textContent = 'Saving…';
    it.saved.then(function () {
      if (!$('beatMsg')) return;
      $('beatMsg').innerHTML = 'Your link: <input class="beat-link" readonly value="' + esc(url) + '" aria-label="Challenge link">';
      out.then(function () { if (copied) R.toast('Link copied. Send it to a friend.'); }, function () { /* closed the share menu, or no clipboard: the link is right there */ });
    }, function (e) {
      console.warn(e); it.id = null;
      if ($('beatMsg')) $('beatMsg').textContent = 'Couldn\'t save the challenge, so that link won\'t work. Check your connection and try again.';
    });
    out.catch(function () {});
  }

  /* ---------- playing one ---------- */
  function load(id) {
    return A.fb().then(function (X) {
      var ref = X.db.collection('challenges').doc(id);
      return Promise.all([ref.get(), ref.collection('tries').orderBy('points', 'desc').limit(20).get()]);
    }).then(function (x) {
      if (!x[0].exists) return null;
      var c = x[0].data(); c.id = id; c.name = P.nice(c.name); c.info = JSON.parse(c.data);
      c.tries = x[1].docs.map(function (d) { var t = d.data(); return { uid: d.id, name: P.nice(t.name), points: +t.points || 0 }; });
      return c;
    });
  }
  function board(c) {
    var me = A.user && A.user.uid, rows = c.tries.concat({ uid: c.uid, name: c.name, points: c.points, first: true }).sort(function (a, b) { return b.points - a.points; });
    return '<ol class="lboard">' + rows.map(function (r, i) {
      return '<li' + (r.uid === me ? ' class="me"' : '') + '><span class="rk">' + (i + 1) + '</span><b>' + esc(r.name) + (r.first ? ' <small>sent it</small>' : '') + '</b><span class="pt">' + fmt(r.points) + '</span></li>';
    }).join('') + '</ol>';
  }
  function openBeat(c) {
    var me = A.user && A.user.uid, own = c.uid === me, mine = c.tries.filter(function (t) { return t.uid === me; })[0], s = c.info.setup;
    var what = [s.theme && R.themes && R.themes.name(s.theme), s.hard && 'Hard mode', s.search && !s.hard && 'Draft by name'].filter(Boolean).join(' · ');
    show(own ? 'Your challenge' : esc(c.name) === c.name ? 'Beat ' + c.name + '\'s draft' : 'Beat this draft',
      (own ? '<p>' + (c.tries.length ? 'Here\'s how everyone did against your rolls.' : 'Nobody has tried it yet. Send the link again to remind them.') + '</p>'
        : '<div class="beat-goal"><small>Score to beat</small><b>' + fmt(c.points) + '</b><small>' + c.info.rolls.length + ' rounds · ' + (NBA ? 'NBA' : 'NFL') + (what ? ' · ' + esc(what) : '') + '</small></div><p>You get the same teams, in the same order. ' + (mine ? 'You scored <b>' + fmt(mine.points) + '</b> on your first try, and that\'s the one that counts.' : 'Your first score is the one that counts.') + '</p>') +
      (c.tries.length ? board(c) : '') +
      '<div class="again"><button class="ghost" type="button" data-beat="close">' + (own ? 'Close' : 'Not now') + '</button>' + (own ? '<button class="btn" type="button" data-beat="again" data-id="' + c.id + '">Send the link</button>' : '<button class="btn" type="button" data-beat="play">' + (mine ? 'Play again' : 'Play') + '</button>') + '</div>');
    results.now = c;
  }
  function clean(s) { // it came from someone else's phone: only settings we know, only values that make sense
    var o = { mode: ['now', 'years', 'all'].indexOf(s.mode) >= 0 ? s.mode : 'now', years: (Array.isArray(s.years) ? s.years : []).map(Number).filter(function (y) { return y > 1900 && y < 2200; }), game: ['classic', 'rookies', 'stars', 'teams'].indexOf(s.game) >= 0 ? s.game : 'classic', hard: !!s.hard, search: !!s.search, pts: s.pts !== false, timer: [0, 30, 60].indexOf(s.timer) >= 0 ? s.timer : 30, hint: false };
    o.theme = R.themes && R.themes.ok(s.theme) ? s.theme : null;
    return o;
  }
  function play(c) {
    var d = c.info, n = F.STARTING_SLOTS.length;
    var s = clean(d.setup || {});
    s.players = [{ name: A.name() || 'You', ai: false }];
    s.beat = { id: c.id, name: c.name, uid: c.uid, points: c.points, rolls: (d.rolls || []).slice(0, n).map(String), gone: (d.gone || []).map(function (g) { return Array.isArray(g) ? g.map(String) : []; }), picks: d.picks };
    close(); R.theme(null); R.once(s);
  }
  // The other team joins once the draft is over, with its picks in the log so its grade works too.
  var prevAway = H.away;
  H.away = function (p) { return !!p.apart || !!(prevAway && prevAway(p)); };
  var prevOver = H.over;
  H.over = function (G) {
    if (prevOver) prevOver(G);
    var b = R.setup.beat; if (!b || G.participants.some(function (p) { return p.apart; })) return;
    try {
      var g = F.createParticipant('p1', b.name, false), entries = [], all = {}; g.apart = true;
      Object.keys(G.playersByTeam).forEach(function (t) { G.playersByTeam[t].forEach(function (p) { all[p.name + '|' + p.position + '|' + (p.season || 0)] = p; }); });
      b.picks.forEach(function (x, i) { // today's points for the same players, so a new stat update is fair to both
        var team = window.FNG_TEAMS[x[3]] ? x[3] : b.rolls[i], p = all[x[1] + '|' + x[2] + '|' + (x[5] || 0)] || F.createPlayer(String(x[1]).slice(0, 40), x[2], team, +x[4] || 0, 0, x[5] || null, null);
        g.roster.assign(p, x[0]);
        entries.push({ pick: i + 1, round: i + 1, participant: g, player: p, slot: x[0], team: G.playersByTeam[b.rolls[i]] ? b.rolls[i] : p.team, next: null });
      });
      if (!g.roster.isFull()) return;
      G.participants.push(g); entries.forEach(function (e) { G.log.push(e); });
    } catch (e) { console.warn('their team couldn\'t be shown', e); }
  };
  var prevFinish = H.finish;
  H.finish = function (st) {
    if (prevFinish) prevFinish(st);
    var b = R.setup.beat; if (!b) return;
    var who = H.only(); if (!who) return;
    var pts = who.roster.totalPoints(), bar = document.createElement('div');
    bar.className = 'beat-after'; bar.innerHTML = '<div id="beatBoard"></div>';
    $('winner').appendChild(bar);
    A.ensureUser().then(function (u) {
      if (u.uid === b.uid) return;
      return A.fb().then(function (X) {
        return X.db.collection('challenges').doc(b.id).collection('tries').doc(u.uid).set({ name: (A.name() || myName() || 'Guest').slice(0, 18), points: pts, at: X.FieldValue.serverTimestamp() });
      }).catch(function () { /* already tried: the first score stays */ });
    }).then(function () { return load(b.id); }).then(function (c) {
      if (!c || !$('beatBoard')) return;
      $('beatBoard').innerHTML = '<h3>Everyone who tried</h3>' + board(c);
    }).catch(function (e) { console.warn(e); });
  };

  /* ---------- on the main menu: how your links are doing ---------- */
  var tile = document.createElement('button');
  tile.type = 'button'; tile.className = 'mtile'; tile.id = 'mBeat'; tile.hidden = true;
  tile.innerHTML = '<i><svg viewBox="0 0 24 24"><path d="M5 4l9.500 9.500M19 4l-9.500 9.500M4 15l5 5M20 15l-5 5M6.500 17.500L4 20M17.500 17.500L20 20"/></svg></i><span><b>Your challenges</b><small id="mBeatSub"></small></span><em id="mBeatTag"></em>';
  document.querySelector('.fcard').insertAdjacentElement('afterend', tile);
  function mineHere() { return sent().filter(function (x) { return x.sport === window.RND_SPORT; }); }
  // A link leaves the menu a day after anyone last played it, or after it was made. It still works, and a new try brings it back.
  function current() { return mineHere().filter(function (x) { return Date.now() - Math.max(x.at || 0, x.tried || 0) < 24 * 3600000; }); }
  function renderTile() {
    var list = current(), l = list.filter(function (x) { return (x.n || 0) > (x.seen || 0); })[0] || list[0];
    if (tile.hidden !== !l) tile.hidden = !l;
    if (!l) return;
    var fresh = list.reduce(function (a, x) { return a + Math.max(0, (x.n || 0) - (x.seen || 0)); }, 0), d = l.top ? l.top.points - l.points : 0;
    var sub = !l.top ? 'Nobody has tried your ' + fmt(l.points) + ' yet. Tap to send it again.' : d > 0 ? l.top.name + ' beat you by ' + fmt(d) + '.' : l.n + (l.n === 1 ? ' person has' : ' people have') + ' tried. Your ' + fmt(l.points) + ' still stands.';
    if ($('mBeatSub').textContent !== sub) $('mBeatSub').textContent = sub;
    var tag = fresh ? fresh + ' new' : ''; if ($('mBeatTag').textContent !== tag) $('mBeatTag').textContent = tag;
  }
  function check() { // one small read per link, when the menu opens and now and then after
    renderTile();
    var list = mineHere().slice(0, 4); if (!list.length) return;
    A.fb().then(function (X) {
      return Promise.all(list.map(function (l) {
        return X.db.collection('challenges').doc(l.id).collection('tries').orderBy('points', 'desc').limit(20).get().then(function (q) {
          var t = q.docs[0] && q.docs[0].data(); l.n = q.docs.length;
          // shortcut: only the 20 best tries count here, ask for the newest one too if links ever get more than that
          l.tried = q.docs.reduce(function (a, d) { var at = d.data().at; return Math.max(a, at && at.toMillis ? at.toMillis() : 0); }, 0);
          l.top = t ? { name: P.nice(t.name), points: +t.points || 0 } : null;
        });
      }));
    }).then(function () {
      var now = sent(); now.forEach(function (x) { var l = list.filter(function (y) { return y.id === x.id; })[0]; if (l) { x.n = l.n; x.top = l.top; x.tried = l.tried; } });
      keep(now); renderTile();
    }).catch(function () {});
  }
  tile.addEventListener('click', function () {
    var list = current(), l = list.filter(function (x) { return (x.n || 0) > (x.seen || 0); })[0] || list[0]; if (!l) return;
    var all = sent(); all.forEach(function (x) { if (x.id === l.id) x.seen = x.n || 0; }); keep(all); renderTile();
    openId(l.id);
  });
  setInterval(function () { if (ready && !document.hidden && !$('lobby').hidden) check(); }, 120000);

  function openId(id) {
    show('One moment', '<p>Getting the draft…</p>');
    load(id).then(function (c) {
      if (!c) { show('Challenge not found', '<p>That link doesn\'t work any more. Ask for a new one.</p><div class="again"><button class="btn" type="button" data-beat="close">OK</button></div>'); return; }
      if (c.sport !== window.RND_SPORT) { try { localStorage.setItem('rnd-sport', c.sport); } catch (e) {} location.href = link(id, c.sport); return; }
      openBeat(c);
    }).catch(function (e) {
      console.warn(e);
      show('Couldn\'t load it', '<p>Check your connection and try again.</p><div class="again"><button class="ghost" type="button" data-beat="close">Close</button><button class="btn" type="button" data-beat="retry" data-id="' + id + '">Try again</button></div>');
    });
  }

  document.addEventListener('click', function (e) {
    if (e.target === box) { close(); return; }
    var b = e.target.closest('[data-beat]'); if (!b) return;
    var what = b.getAttribute('data-beat'), id = b.getAttribute('data-id');
    if (what === 'send') openSend();
    else if (what === 'go') send();
    else if (what === 'close') close();
    else if (what === 'play') play(results.now);
    else if (what === 'retry') openId(id);
    else if (what === 'again') {
      var url = link(id, window.RND_SPORT);
      if (navigator.share && matchMedia('(pointer: coarse)').matches) navigator.share({ title: 'Beat my draft', text: 'Same teams, can you beat my draft?', url: url }).catch(function () {});
      else (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { R.toast('Link copied'); }, function () { R.toast(url); });
    }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); if (e.key === 'Enter' && e.target.id === 'beatName') send(); });

  /* ---------- start ---------- */
  R.beat = { open: openSend };
  var q = new URLSearchParams(location.search).get('beat');
  if (q && ID.test(q)) {
    var u = new URL(location.href); u.searchParams.delete('beat'); history.replaceState(null, '', u.pathname + u.search);
    if ($('tap')) $('tap').click();
    show('One moment', '<p>Getting the draft…</p>');
    // who's signed in decides whether it's your own
    A.fb().then(function (X) { return new Promise(function (ok) { var off = X.auth.onAuthStateChanged(function () { off(); ok(); }); setTimeout(ok, 4000); }); }).then(function () { openId(q); }, function () { openId(q); });
  }
  ready = true; check();
})();
