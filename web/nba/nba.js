/* Roll & Draft, NBA side: what changes on the page when RND_SPORT is 'nba'. Loaded after the game script.
   The game itself reads its rules from FNG_RULES (web/sport.js); this file only swaps football words, pictures and sounds. */
(function () {
  'use strict';
  if (window.RND_SPORT !== 'nba') return;
  var $ = function (id) { return document.getElementById(id); };
  var q = function (s) { return document.querySelector(s); };
  function set(el, html) { if (el) el.innerHTML = html; }

  document.title = 'Roll & Draft · Fantasy NBA Draft';
  set(q('.logo small'), 'Fantasy NBA draft game');
  set(q('#lobby h1'), 'Build an eight-player fantasy lineup, one random NBA team at a time.');
  document.querySelectorAll('.opt small').forEach(function (s) { s.innerHTML = s.innerHTML.replace('NFL knowledge', 'NBA knowledge'); });

  var SCORING = '<div class="score-grid"><div><b>Every player</b><ul><li>1 per point scored</li><li>1.2 per rebound</li><li>1.5 per assist</li><li>3 per steal</li><li>3 per block</li><li>&minus;1 per turnover</li></ul></div>' +
    '<div><b>Example</b><ul><li>25 points, 10 rebounds, 8 assists, 2 steals, 1 block and 3 turnovers is a 55-point night</li><li>Every regular season game counts, added up for the season</li></ul></div></div>';
  var nums = q('section.nums');
  if (nums) {
    var tiles = nums.querySelectorAll('.num-tiles > div');
    if (tiles[0]) set(tiles[0], '<b>1,407.1</b><span>Fantasy points</span><small>Everything the player did that regular season, turned into points and added up. Bigger is better.</small>');
    if (tiles[1]) set(tiles[1], '<b>27</b><span>Games played</span><small>How many games those points came from. A low number usually means he was hurt or new.</small>');
    if (tiles[2]) set(tiles[2], '<b>9,212.4</b><span>Team total</span><small>Your 8 players&rsquo; points added together. The highest team total wins.</small>');
    var g = nums.querySelector('.score-grid'); if (g) g.outerHTML = SCORING;
  }
  var how = $('how');
  if (how) {
    var li = how.querySelectorAll('ol > li');
    set(li[0], 'On your turn, <b>roll</b>. You get a random NBA team that has someone for one of your open spots.');
    set(li[1], '<b>Draft one player</b> from that team: each player\'s card has a button for every open spot they fit. Anyone can also go in <b>UTIL</b>.');
    set(li[3], 'Everyone fills 8 spots: three guards (G), three forwards (F), a center (C) and UTIL. Nobody can be drafted twice.');
    var p = $('howNums') && $('howNums').nextElementSibling;
    if (p) set(p, 'The big number next to each player is his <b>fantasy points</b> for that season: every point, rebound, assist, steal and block turned into points and added up. The small &ldquo;games&rdquo; number is how many games he played. Your <b>team total</b> is your 8 players added together.');
    var hg = how.querySelector('.score-grid'); if (hg) hg.outerHTML = SCORING;
    how.querySelectorAll('ul > li').forEach(function (l) {
      if (/^Seasons\./.test(l.textContent)) set(l, '<b>Seasons.</b> Draft from this season, any years back to 2001-02, or all time. With past years, every season is its own pick: 2015-16 Steph Curry and 2016-17 Steph Curry are two different players, each with that year\'s team and points. Teams that moved use today\'s name, so the Seattle SuperSonics count as the Thunder and the New Jersey Nets as Brooklyn.');
    });
    how.querySelectorAll('.how-p').forEach(function (l) { l.innerHTML = l.innerHTML.replace('same 9 rolls', 'same 8 rolls'); });
  }

  // Each team gets its own short tune when it lands. The sounds of its animation come from web/nba/scenes.js.
  var M = window.FNG_MUSIC;
  if (M && M.TEAMS) {
    // each chord comes with its own endings, so the last notes always belong to it
    var KINDS = [
      { chord: [0, 4, 7, 12], tags: ['. 7 12', '. 9 12', '12 . 16 12'] },
      { chord: [0, 3, 7, 12], tags: ['. 10 12', '12 . 7 12', '. 3 0'] },
      { chord: [0, 7, 12], tags: ['. 7 12', '12 . 7 12'] }
    ], INST = ['brass', 'synth', 'keys', 'organ', 'strings', 'trumpet', 'mallet', 'rock'];
    Object.keys(M.TEAMS).forEach(function (k) { delete M.TEAMS[k]; });
    Object.keys(window.FNG_TEAMS).forEach(function (t, i) {
      var k = KINDS[i % 3];
      M.TEAMS[t] = Object.assign({ key: 50 + (i * 5) % 12, chord: k.chord, inst: INST[i % INST.length], tag: k.tags[Math.floor(i / 3) % k.tags.length] }, (window.FNG_NBA_SOUNDS || {})[t]);
    });
  }
})();
