/* Roll & Draft live strip: who's having a big day in the real games, on the main menu.
   Everything comes from ESPN's public scoreboard, one request that already names each game's top performers. The NFL one is
   shared with the weekly league (weekly.js passes it on), so football costs nothing extra.
   While games are on it shows them; otherwise the best of the latest games, or what's on next. It's hidden if there's nothing. */
(function () {
  'use strict';
  var R = window.RND;
  var menu = document.querySelector('.home .home-hero');
  if (!R || !menu) return;
  var NBA = window.RND_SPORT === 'nba', esc = R.esc, HOUR = 3600000, EVERY = 120000;
  var box = document.createElement('section');
  box.className = 'livebar'; box.id = 'liveBar'; box.hidden = true; box.setAttribute('aria-label', 'Real games');
  menu.insertAdjacentElement('beforebegin', box);

  // "24/33, 327 YDS, 3 TD, 1 INT" or "27 PTS, 9 REB" -> fantasy points, only to decide who goes first
  function num(line, unit) { var m = new RegExp('([\\d.]+) ' + unit + '\\b').exec(line); return m ? +m[1] : 0; }
  function worth(kind, l) {
    if (NBA) return num(l, 'PTS') + 1.2 * num(l, 'REB') + 1.5 * num(l, 'AST') + 3 * num(l, 'STL') + 3 * num(l, 'BLK');
    var y = num(l, 'YDS'), td = num(l, 'TD');
    return kind === 'passingYards' ? y * 0.04 + td * 4 - 2 * num(l, 'INT') : y * 0.1 + td * 6 + num(l, 'REC');
  }
  function tidy(l) { return NBA ? l.replace(/ (PTS|REB|AST|STL|BLK)/g, function (x) { return x.toLowerCase(); }) : l.replace(/^\d+\/\d+, |^\d+ CAR, /, '').replace(/, \d+ INT$/, '').replace(/YDS/g, 'yds').replace(/REC/g, 'rec'); }

  function stars(games) {
    var best = {};
    games.forEach(function (ev) {
      var c = ev.competitions[0], sets = [c.leaders || []].concat(NBA ? c.competitors.map(function (t) { return t.leaders || []; }) : []);
      sets.forEach(function (list) {
        list.forEach(function (l) {
          var a = l.leaders && l.leaders[0], who = a && a.athlete;
          if (!who || (NBA && l.name !== 'rating')) return;
          var v = worth(l.name, a.displayValue || '');
          if (v > 0 && (!best[who.id] || best[who.id].v < v)) best[who.id] = { id: who.id, name: who.shortName || who.displayName, line: tidy(a.displayValue), v: v };
        });
      });
    });
    return Object.keys(best).map(function (k) { return best[k]; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 6);
  }
  function side(ev) { return ev.competitions[0].competitors.slice().sort(function (a, b) { return a.homeAway === 'home' ? 1 : -1; }).map(function (t) { return t.team.shortDisplayName || t.team.abbreviation; }); }
  function at(ev) {
    var d = new Date(ev.date), t = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    return (d.toDateString() === new Date().toDateString() ? 'Today ' : d.toLocaleDateString('en-US', { weekday: 'short' }) + ' ') + t;
  }

  function draw(j) {
    var all = (j && j.events) || [], now = Date.now(), html = '';
    function state(ev) { return ev.status.type.state; }
    var on = all.filter(function (ev) { return state(ev) === 'in'; });
    var ended = all.filter(function (ev) { return state(ev) === 'post' && now - new Date(ev.date) < 20 * HOUR; });
    var next = all.filter(function (ev) { return state(ev) === 'pre' && new Date(ev.date) - now < 36 * HOUR; }).sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
    var top = stars(on.length ? on : ended);
    if (top.length) {
      html = '<b class="lv-tag' + (on.length ? ' on">Live' : '">Big games') + '</b><div class="lv-row" tabindex="0" role="list">' + top.map(function (p) {
        return '<div role="listitem"><img src="' + R.photoSrc({ photo: Number(p.id) || p.id }, true) + '" alt="" loading="lazy"><span><b>' + esc(p.name) + '</b><small>' + esc(p.line) + '</small></span></div>';
      }).join('') + '</div>';
    } else if (next.length) {
      var s = side(next[0]), same = next.filter(function (ev) { return new Date(ev.date).toDateString() === new Date(next[0].date).toDateString(); }).length;
      html = '<b class="lv-tag">Next up</b><p>' + esc(s[0]) + ' at ' + esc(s[1]) + ' <small>' + esc(at(next[0])) + (same > 1 ? ' · ' + (same - 1) + ' more that day' : '') + '</small></p>';
    }
    if (box.drawn !== html) { box.innerHTML = html; box.drawn = html; }
    if (box.hidden !== !html) box.hidden = !html;
  }
  box.addEventListener('error', function (e) { if (e.target.tagName === 'IMG') e.target.style.visibility = 'hidden'; }, true);
  R.live = function (j) { try { draw(j); } catch (e) { console.warn('live strip', e); } };

  if (NBA) {
    var last = 0;
    (function tick() {
      if (!document.hidden && !document.getElementById('lobby').hidden && Date.now() - last > EVERY - 5000) {
        last = Date.now();
        fetch('https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(R.live).catch(function () {});
      }
      setTimeout(tick, 30000);
    })();
  } else if (R.liveJson) R.live(R.liveJson); // football's arrived before this file did
})();
