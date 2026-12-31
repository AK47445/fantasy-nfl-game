/* Roll & Draft live strip: who's having a big day in the real games, on the main menu.
   Everything comes from ESPN's public scoreboard, one request that already names each game's top performers. The NFL one is
   shared with the weekly league (weekly.js passes it on), so football costs nothing extra.
   On top, the day's games with logos to swipe through; tapping one opens the whole schedule. Under it, the top performers
   while games are on, or from the latest ones. It's hidden if there's nothing. */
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
  function num(line, unit) { var m = new RegExp('(-?[\\d.]+) ' + unit + '\\b').exec(line); return m ? +m[1] : 0; }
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

  /* ---------- the day's games ---------- */
  var API = 'https://site.api.espn.com/apis/site/v2/sports/' + (NBA ? 'basketball/nba' : 'football/nfl') + '/scoreboard', CODE = NBA ? {} : { LAR: 'LA', WSH: 'WAS' };
  var main = [], extra = [], extraAt = 0, pickedDay = null, drawnList = '';
  // A game belongs to the US day it's played on, so a late tip-off after midnight stays with its night. Times are the player's own.
  function dayOf(ev) { return new Date(new Date(ev.date) - 10 * HOUR).toISOString().slice(0, 10); }
  function usToday() { return new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }); }
  function plus(day, n) { var d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function dayName(day, long) {
    var t = usToday();
    if (day === t) return 'Today'; if (day === plus(t, 1)) return 'Tomorrow';
    return new Date(day + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: long ? 'long' : 'short', timeZone: 'UTC' });
  }
  function state(ev) { return ev.status.type.state; }
  function games() {
    var seen = {};
    return main.concat(extra).filter(function (ev) { return !seen[ev.id] && (seen[ev.id] = 1); }).sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
  }
  function days(all) { return all.map(dayOf).filter(function (d, i, l) { return l.indexOf(d) === i; }); }
  // the day to show: the one being played, or the next one with games left, or the last one
  function bestDay(all) {
    var g = all.filter(function (e) { return state(e) === 'in'; })[0] || all.filter(function (e) { return state(e) === 'pre'; })[0] || all[all.length - 1];
    return g ? dayOf(g) : null;
  }
  function sides(ev) { // away first, the way schedules are written
    return ev.competitions[0].competitors.slice().sort(function (a) { return a.homeAway === 'home' ? 1 : -1; }).map(function (c) {
      var ab = c.team.abbreviation || '', code = CODE[ab] || ab;
      return { ab: ab, name: c.team.shortDisplayName || ab, logo: window.FNG_TEAMS[code] ? RND_LOGO(code) : '', score: c.score, won: !!c.winner, rec: ((c.records || [])[0] || {}).summary || '' };
    });
  }
  function logo(t) { return t.logo ? '<img src="' + t.logo + '" alt="">' : '<i class="gm-no">' + esc(t.ab) + '</i>'; }
  function when(ev) {
    if (state(ev) === 'in' && /^0?:?0\.0 - (4th|OT|\dOT)|^0:00 - (4th|OT)/.test(ev.status.type.shortDetail || '') && +sides(ev)[0].score !== +sides(ev)[1].score) return 'Ending'; // the clock is out but it isn't official yet
    if (state(ev) !== 'pre') return ev.status.type.shortDetail || (state(ev) === 'in' ? 'Live' : 'Final');
    return ev.competitions[0].timeValid === false ? 'Time TBD' : new Date(ev.date).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }
  function scored(ev) { return state(ev) === 'in' || (state(ev) === 'post' && ev.status.type.completed !== false); }
  function count(n) { return n + (n === 1 ? ' game' : ' games'); }

  // The pop-up: every game of a day, with a tab for each day we know about
  var modal = document.createElement('div');
  modal.className = 'modal'; modal.id = 'gamesBox'; modal.hidden = true;
  modal.innerHTML = '<div class="panel" role="dialog" aria-modal="true" aria-labelledby="gmT"><div class="gm-head"><h2 id="gmT">Schedule</h2><button type="button" class="gm-x" data-games="close" aria-label="Close">×</button></div><div class="gm-days" id="gmDays"></div><ul class="gm-list" id="gmList"></ul></div>';
  document.body.appendChild(modal);
  function drawList() {
    if (modal.hidden) return;
    var all = games(), ds = days(all), day = ds.indexOf(pickedDay) >= 0 ? pickedDay : bestDay(all), list = all.filter(function (e) { return dayOf(e) === day; });
    var tabs = ds.length > 1 ? ds.map(function (d) { return '<button type="button" data-games="day" data-day="' + d + '" aria-pressed="' + (d === day) + '">' + dayName(d) + '</button>'; }).join('') : '';
    var html = list.map(function (ev) {
      var s = sides(ev), sc = scored(ev), tv = state(ev) === 'post' ? '' : ev.competitions[0].broadcast || '';
      return '<li class="' + state(ev) + '"><div class="gm-teams">' + s.map(function (t) {
        return '<p' + (state(ev) === 'post' && sc && !t.won ? ' class="lost"' : '') + '>' + logo(t) + '<b>' + esc(t.name) + '</b>' + (sc ? '<strong>' + esc(t.score) + '</strong>' : '<small>' + esc(t.rec) + '</small>') + '</p>';
      }).join('') + '</div><div class="gm-when"><b>' + esc(when(ev)) + '</b>' + (tv ? '<small>' + esc(tv) + '</small>' : '') + '</div></li>';
    }).join('');
    var key = day + tabs + html; if (key === drawnList) return; drawnList = key;
    $('gmT').textContent = day ? dayName(day, true) + ' · ' + count(list.length) : 'Schedule';
    var x = $('gmDays').scrollLeft; $('gmDays').innerHTML = tabs; $('gmDays').hidden = !tabs; $('gmDays').scrollLeft = x;
    $('gmList').innerHTML = html;
  }
  function $(id) { return document.getElementById(id); }
  function openGames(id) {
    var ev = games().filter(function (e) { return e.id === id; })[0];
    pickedDay = ev ? dayOf(ev) : null; drawnList = ''; modal.hidden = false;
    drawList(); showTab(); modal.querySelector('.panel').scrollTop = 0;
    nextDay();
  }
  function showTab() { var t = $('gmDays').querySelector('[aria-pressed="true"]'); if (t) $('gmDays').scrollLeft = t.offsetLeft - 60; }
  document.addEventListener('click', function (e) {
    if (e.target === modal) { modal.hidden = true; return; }
    var b = e.target.closest('[data-games]'); if (!b) return;
    var act = b.getAttribute('data-games');
    if (act === 'open') openGames(b.getAttribute('data-id'));
    if (act === 'close') modal.hidden = true;
    if (act === 'day') {
      pickedDay = b.getAttribute('data-day'); drawList(); modal.querySelector('.panel').scrollTop = 0;
      var same = $('gmDays').querySelector('[data-day="' + pickedDay + '"]'); if (same) same.focus({ preventScroll: true });
    }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') modal.hidden = true; });

  function draw() {
    var all = games(), day = bestDay(all), now = Date.now(), html = '';
    var on = all.filter(function (e) { return state(e) === 'in'; });
    var ended = all.filter(function (e) { return state(e) === 'post' && now - new Date(e.date) < 20 * HOUR; });
    var list = all.filter(function (e) { return dayOf(e) === day; }), rank = { 'in': 0, pre: 1, post: 2 };
    var soon = day && (day >= usToday() || on.length || ended.length) && day <= plus(usToday(), 7); // nothing to say in the off-season
    if (list.length && soon) {
      list.sort(function (a, b) { return rank[state(a)] - rank[state(b)] || new Date(a.date) - new Date(b.date); });
      html = '<div class="lv-line"><button type="button" class="lv-day" data-games="open" aria-label="Open the schedule"><b>' + dayName(day) + '</b><small>' + count(list.length) + ' ›</small></button><div class="lv-row lv-games">' + list.map(function (ev) {
        var s = sides(ev), sc = scored(ev);
        return '<button type="button" class="' + state(ev) + '" data-games="open" data-id="' + esc(ev.id) + '" aria-label="' + esc(s[0].name + ' at ' + s[1].name + ', ' + when(ev)) + '"><span>' + logo(s[0]) + '<em>' + (sc ? esc(s[0].score) + '–' + esc(s[1].score) : 'at') + '</em>' + logo(s[1]) + '</span><small>' + esc(when(ev)) + '</small></button>';
      }).join('') + '</div></div>';
      var top = stars(on.length ? on : ended);
      if (top.length) html += '<div class="lv-line"><b class="lv-tag' + (on.length ? ' on">Live' : '">Big games') + '</b><div class="lv-row" tabindex="0" role="list">' + top.map(function (p) {
        return '<div role="listitem"><img src="' + R.photoSrc({ photo: Number(p.id) || p.id }, true) + '" alt="" loading="lazy"><span><b>' + esc(p.name) + '</b><small>' + esc(p.line) + '</small></span></div>';
      }).join('') + '</div></div>';
    }
    if (box.drawn !== html) {
      var at = [].map.call(box.querySelectorAll('.lv-row'), function (r) { return r.scrollLeft; });
      box.innerHTML = html; box.drawn = html;
      [].forEach.call(box.querySelectorAll('.lv-row'), function (r, i) { if (at[i]) r.scrollLeft = at[i]; });
    }
    if (box.hidden !== !html) box.hidden = !html;
    drawList();
    if (NBA && all.length && !all.some(function (e) { return state(e) !== 'post'; })) nextDay(); // tonight's done, so look ahead
  }
  box.addEventListener('error', function (e) { if (e.target.tagName === 'IMG') e.target.style.visibility = 'hidden'; }, true);
  function safely() { try { draw(); } catch (e) { console.warn('live strip', e); } }
  R.live = function (j) { main = (j && j.events) || []; safely(); };
  function get(url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  // Football's scoreboard is the whole week. Basketball's is one day, so the day after is asked for when it's wanted.
  function nextDay() {
    if (!NBA || Date.now() - extraAt < 30 * 60000) return;
    extraAt = Date.now();
    var last = days(main).pop() || usToday(); if (last < usToday()) last = plus(usToday(), -1);
    get(API + '?dates=' + plus(last, 1).replace(/-/g, '')).then(function (j) { extra = j.events || []; safely(); }).catch(function () {});
  }

  if (NBA) {
    var last = 0;
    (function tick() {
      if (!document.hidden && !$('lobby').hidden && Date.now() - last > EVERY - 5000) {
        last = Date.now();
        get(API).then(R.live).catch(function () {});
      }
      setTimeout(tick, 30000);
    })();
  } else if (R.liveJson) R.live(R.liveJson); // football's arrived before this file did
})();
