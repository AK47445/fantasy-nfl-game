/* Roll & Draft profiles: the icons, titles and name check behind a player's look. Loaded before app.js, which has the
   profile screen and saves the look to users/{uid}.look. Everything here that came from another player is checked first:
   an icon, title or team that isn't on our lists shows nothing, and a name with a bad word shows as "Player". */
(typeof window !== 'undefined' ? window : globalThis).RND_PROFILE = (function () {
  'use strict';
  var ICONS = { football: '🏈', basketball: '🏀', helmet: '', trophy: '🏆', medal: '🥇', target: '🎯', bear: '🐻', lion: '🦁', tiger: '🐯', wolf: '🐺', eagle: '🦅', horse: '🐴', bull: '🐂', deer: '🦌',
    dolphin: '🐬', shark: '🦈', gator: '🐊', bee: '🐝', dino: '🦖', dragon: '🐲', goat: '🐐', dog: '🐶', cat: '🐱', fire: '🔥', bolt: '⚡', crown: '👑', rocket: '🚀', robot: '🤖', ghost: '👻', cheese: '🧀' };
  // Each title comes with a badge (BADGES in app.js) of the same name. Rookie is free, Legend takes all of them.
  var TITLES = { rookie: 'Rookie', first: 'Starter', win: 'Champ', s: 'Mastermind', hardcpu: 'Bot Crusher', hardmode: 'Head Scout', friend: 'Rival', king: 'Royalty', streak: 'Iron Man', both: 'Two-Sport Star', regular: 'GM', legend: 'Legend' };
  function has(o, k) { return typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k); }
  function team(t) { return has((typeof window !== 'undefined' ? window : globalThis).FNG_TEAMS || {}, t) ? t : ''; }

  /* ---------- names ---------- */
  // Blocked inside any word, and blocked only as a whole word (so Hancock, Cassandra and Dickerson are fine).
  var ANY = /f+u+c+k|p+h+u+c+k|f+c+k|s+h+i+t|b+i+t+c+h|n+i+g+g+(e|a|u)|f+a+g+g+o|c+u+n+t+(?!r)|w+h+o+r+e|p+o+r+n|p+e+n+i+s|v+a+g+i+n+a|h+i+t+l+e+r|r+e+t+a+r+d|a+s+s+h+o+l+e|d+i+c+k+h+e+a+d|c+o+c+k+s+u+c+k|j+i+z+z/;
  var WORD = /^(f+u+k+|a+s+s+(e+s+)?|d+i+c+k+s*|c+o+c+k+s*|t+i+t+s*|t+i+t+t+(y+|i+e+s+)|c+u+m+|f+a+g+s*|n+i+g+s*|c+o+o+n+s*|s+p+i+c+s*|c+h+i+n+k+s*|k+i+k+e+s*|g+o+o+k+s*|r+a+p+(e+|i+s+t+)s*|s+e+x+y*|t+w+a+t+s*|w+a+n+k+(e+r+)?s*|p+u+s+s+y+|s+l+u+t+s*|n+a+z+i+s*|k+k+k+|h+o+e+s*|d+i+l+d+o+s*|t+r+a+n+n+y+)$/;
  var FINE = /(ak|ik|ar)shit|yoshit|shi+tak/g; // Akshit, Dikshit, Harshit, Yoshito, shitake
  var LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
  function bad(name) {
    var words = String(name || '').normalize('NFKD').replace(/[\u0300-\u036f\u200b-\u200f\u2060\ufeff*]/g, '').toLowerCase().split(/[^a-z0-9@$!]+/)
      .map(function (w) { return /[a-z]/.test(w) ? w.replace(/[013457@$!]/g, function (c) { return LEET[c]; }) : w; });
    var run = '', all = [];
    words.concat('').forEach(function (w) { if (w.length === 1) { run += w; return; } if (run) all.push(run); run = ''; if (w) all.push(w); }); // f u c k
    return all.some(function (w) { w = w.replace(FINE, ''); return ANY.test(w) || WORD.test(w); });
  }
  function nice(name) { name = String(name || '').trim(); return !name || bad(name) ? 'Player' : name; }

  /* ---------- drawing ---------- */
  // The helmet wears its owner's team colors.
  function helmet(t) {
    var c = team(t) && FNG_TEAMS[t], shell = c ? c[2] : 'var(--turf)', trim = c ? c[4] : '#fff';
    return '<svg viewBox="0 0 32 32"><path d="M5 23C1 12 8 4 17 4c8 0 12 6 12 12l-11 1 2 7-4 3H9z" style="fill:' + shell + ';stroke:#fff;stroke-width:1.2"/><path d="M13 4.6q-3.5 9-1.5 22" style="fill:none;stroke:' + trim + ';stroke-width:2.6"/><circle cx="16.5" cy="18" r="1.7" fill="#fff"/><path d="M18.5 20.5H30M30 17v8.5l-9 1M25 18v8" style="fill:none;stroke:#fff;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round"/></svg>';
  }
  function icon(id, t) { return !has(ICONS, id) ? '' : id === 'helmet' ? helmet(t) : ICONS[id]; }
  function face(id, t) { var i = icon(id, t); return i && '<span class="ava ico" aria-hidden="true">' + i + '</span>'; }
  function logo(t) { return team(t) ? '<img class="fan" src="' + RND_LOGO(t) + '" alt="' + FNG_TEAMS[t][1] + ' fan">' : ''; }
  function title(id) { return has(TITLES, id) ? TITLES[id] : ''; }

  /* ---------- the leaderboard ---------- */
  // A score has room for a name and a photo link. The icon and team ride in the photo as "icon:bear#KC", or "<photo link>#KC".
  function pack(id, t, photo) { return (has(ICONS, id) ? 'icon:' + id : photo || '') + '#' + team(t); }
  function short(name) { var w = String(name || '').trim().split(/\s+/); return (w[0] || 'Player') + (w[1] ? ' ' + w[1][0] + '.' : ''); }
  function row(x) {
    var p = String(x.photo || ''), i = p.indexOf('#'), src = i < 0 ? p : p.slice(0, i), m = /^icon:(\w+)$/.exec(src);
    return { name: i < 0 ? short(nice(x.name)) : nice(x.name), icon: m && has(ICONS, m[1]) ? m[1] : '', team: i < 0 ? '' : team(p.slice(i + 1)), photo: /^https:\/\//.test(src) ? src : '' }; // no #: a Google name from before profiles
  }
  return { ICONS: ICONS, TITLES: TITLES, bad: bad, nice: nice, team: team, icon: icon, face: face, logo: logo, title: title, pack: pack, short: short, row: row };
})();
if (typeof module !== 'undefined') module.exports = globalThis.RND_PROFILE;
