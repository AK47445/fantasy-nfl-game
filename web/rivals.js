/* Roll & Draft rivalry page: everything between you and one friend, from the drafts counted in friendships/{pair}/games.
   Each has the winner; since late December 2026 also both scores and teams (more), so older ones only count toward the record. */
(function () {
  'use strict';
  var R = window.RND, A = R && R.app;
  if (!A || !R.friends) return;
  var esc = R.esc, fmt = R.fmt, $ = function (id) { return document.getElementById(id); };
  var box = document.createElement('div'), open = null;
  box.className = 'modal'; box.id = 'rivalBox'; box.hidden = true;
  box.innerHTML = '<div class="panel" role="dialog" aria-modal="true" aria-labelledby="rvT"><div id="rvIn"></div><div class="again"><button type="button" class="ghost" data-rv="close">Close</button><button type="button" class="btn" id="rvGo">Invite to play</button></div></div>';
  document.body.appendChild(box);

  function when(g) { return g.at && g.at.toMillis ? g.at.toMillis() : 0; }
  function read(d, r) { // one game, from my side
    var g = d.data(), m = null, i = r.uids[0] === r.me ? 0 : 1;
    try { m = JSON.parse(g.more); } catch (e) {}
    var o = { won: g.winner === r.me, tie: g.winner === 'tie', at: when(g), sport: g.sport };
    if (m && Array.isArray(m.p) && isFinite(m.p[0]) && isFinite(m.p[1])) { o.a = +m.p[i]; o.b = +m.p[1 - i]; o.gap = Math.abs(o.a - o.b); }
    if (m && Array.isArray(m.t)) { o.mine = Array.isArray(m.t[i]) ? m.t[i] : []; o.theirs = Array.isArray(m.t[1 - i]) ? m.t[1 - i] : []; }
    return o;
  }
  function favorite(games, side) {
    var n = {}, top = null;
    games.forEach(function (g) { (g[side] || []).forEach(function (x) { x = String(x).slice(0, 40); n[x] = (n[x] || 0) + 1; if (!top || n[x] > n[top]) top = x; }); });
    return top && n[top] > 1 ? { name: top, n: n[top] } : null;
  }
  function streak(games) { var f = games[0], n = 0; if (!f || f.tie) return null; while (games[n] && !games[n].tie && games[n].won === f.won) n++; return { won: f.won, n: n }; }
  function day(t) { return t ? new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''; }
  function fact(label, big, small) { return '<div><span>' + label + '</span><b>' + big + '</b>' + (small ? '<small>' + small + '</small>' : '') + '</div>'; }
  function page(r, games) {
    var name = '@' + esc(r.name), c = r.record || { a: 0, b: 0 }, s = streak(games), scored = games.filter(function (g) { return g.gap !== undefined; }), out = '';
    var head = '<h2 id="rvT">You vs ' + name + '</h2><div class="rv-score"><div>' + r.myFace + '<small>You</small></div><b>' + c.a + '<i>–</i>' + c.b + '</b><div>' + r.face + '<small>' + name + '</small></div></div>';
    if (games.length) out += '<div class="rv-last" role="img" aria-label="Last ' + Math.min(10, games.length) + ' drafts, newest first">' + games.slice(0, 10).map(function (g) { return '<i class="' + (g.tie ? 't' : g.won ? 'w' : 'l') + '">' + (g.tie ? 'T' : g.won ? 'W' : 'L') + '</i>'; }).join('') + '</div>';
    var facts = [];
    if (s && s.n > 1) facts.push(fact('Right now', s.won ? 'You\'ve won ' + s.n + ' in a row' : name + ' has won ' + s.n + ' in a row', s.won ? 'Keep it going.' : 'Time to end it.'));
    if (scored.length) {
      var won = scored.filter(function (g) { return !g.tie; }), big = won.slice().sort(function (a, b) { return b.gap - a.gap; })[0], close = won.slice().sort(function (a, b) { return a.gap - b.gap; })[0];
      if (big) facts.push(fact('Biggest blowout', (big.won ? 'You' : name) + ' by ' + fmt(big.gap), fmt(Math.max(big.a, big.b)) + ' to ' + fmt(Math.min(big.a, big.b)) + (big.at ? ', ' + day(big.at) : '')));
      if (close && close !== big) facts.push(fact('Closest one', (close.won ? 'You' : name) + ' by ' + fmt(close.gap), fmt(Math.max(close.a, close.b)) + ' to ' + fmt(Math.min(close.a, close.b)) + (close.at ? ', ' + day(close.at) : '')));
      ['nfl', 'nba'].forEach(function (sp) { // the two sports score very differently
        var l = scored.filter(function (g) { return g.sport === sp; }); if (l.length < 2) return;
        function avg(k) { return fmt(l.reduce(function (a, g) { return a + g[k]; }, 0) / l.length); }
        facts.push(fact(sp.toUpperCase() + ' average', 'You ' + avg('a'), name + ' ' + avg('b')));
      });
      var t = favorite(scored, 'theirs'), m = favorite(scored, 'mine');
      if (t) facts.push(fact('Their guy', esc(t.name), name + ' has drafted him ' + t.n + ' times'));
      if (m) facts.push(fact('Your guy', esc(m.name), 'You\'ve drafted him ' + m.n + ' times'));
    }
    if (facts.length) out += '<div class="rv-facts">' + facts.join('') + '</div>';
    if (scored.length < 3) out += '<p class="fr-note">' + (games.length ? 'Blowouts, close calls and favorite players fill in as you two play more online drafts.' : 'Finish an online draft together to start the rivalry.') + '</p>';
    return head + out;
  }
  function show(u) {
    var r = R.friends.rival(u); if (!r) return;
    open = u; box.hidden = false; $('rvIn').innerHTML = page(r, []).replace(/<p class="fr-note">[\s\S]*/, '<p class="fr-note">Loading your history…</p>');
    $('rvGo').setAttribute('data-u', u); $('rvGo').setAttribute('data-fr', 'invite');
    $('rvGo').hidden = !$('results').hidden && !!(R.isOnline && R.isOnline()); // already in a room together
    A.fb().then(function (F) { return F.db.collection('friendships').doc(r.pair).collection('games').orderBy('at', 'desc').limit(100).get(); }).then(function (q) {
      if (open !== u) return;
      $('rvIn').innerHTML = page(r, q.docs.map(function (d) { return read(d, r); }).sort(function (a, b) { return b.at - a.at; }));
    }).catch(function (e) { console.warn(e); if (open === u) $('rvIn').innerHTML = page(r, []).replace(/<p class="fr-note">[\s\S]*/, '<p class="fr-note">Couldn\'t load your history. Check your connection and try again.</p>'); });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-rival]');
    if (b) { show(b.getAttribute('data-rival')); return; }
    if (e.target === box || e.target.closest('[data-rv]')) { box.hidden = true; open = null; }
    if (e.target.id === 'rvGo') { box.hidden = true; open = null; }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { box.hidden = true; open = null; } });
  R.rivals = { page: page, read: read };
})();
