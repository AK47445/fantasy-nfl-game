/* Roll & Draft profiles: the icons, titles and name check behind a player's look. Loaded before app.js, which has the
   profile screen and saves the look to users/{uid}.look. Everything here that came from another player is checked first:
   an icon, title or team that isn't on our lists shows nothing, and a name with a bad word shows as "Player". */
(typeof window !== 'undefined' ? window : globalThis).RND_PROFILE = (function () {
  'use strict';
  var ICONS = { football: '🏈', basketball: '🏀', helmet: '', trophy: '🏆', medal: '🥇', target: '🎯', bear: '🐻', lion: '🦁', tiger: '🐯', wolf: '🐺', eagle: '🦅', horse: '🐴', bull: '🐂', deer: '🦌',
    dolphin: '🐬', shark: '🦈', gator: '🐊', bee: '🐝', dino: '🦖', dragon: '🐲', goat: '🐐', dog: '🐶', cat: '🐱', fire: '🔥', bolt: '⚡', crown: '👑', rocket: '🚀', robot: '🤖', ghost: '👻', cheese: '🧀',
    ram: '🐏', bison: '🦬', gorilla: '🦍', panda: '🐼', fox: '🦊', frog: '🐸', snake: '🐍', owl: '🦉', rooster: '🐓', penguin: '🐧', octopus: '🐙', unicorn: '🦄', star: '⭐', pirate: '🏴‍☠️', cowboy: '🤠', alien: '👽', skull: '💀', clown: '🤡', cool: '😎', brain: '🧠', pizza: '🍕', taco: '🌮', hotdog: '🌭', popcorn: '🍿',
    ninja: '🥷', swords: '⚔️', diamond: '💎', bomb: '💣', ice: '🧊', stadium: '🏟️', tornado: '🌪️', hundred: '💯' };
  // The ring around an icon, the background of a card, and what's said when someone walks into a room.
  var RINGS = { white: 'White', blue: 'Blue', pink: 'Pink', gold: 'Gold', fire: 'Fire', ice: 'Ice', rainbow: 'Rainbow' };
  var STYLES = { stripes: 'Stripes', lights: 'Stadium lights', field: 'Yard lines', gold: 'Gold', holo: 'Hologram', night: 'Night sky' };
  var LINES = { work: 'Let\'s get to work', own: 'I own this league', luck: 'You\'re going to need luck', easy: 'This will be easy', wrong: 'You picked the wrong room', trophy: 'Get my trophy ready', back: 'Guess who\'s back', quiet: 'I let my picks do the talking', revenge: 'I\'m here for revenge', fun: 'Good luck, have fun' };
  // Choices that come with a badge. Everything else is open to everyone.
  var EARN = { icon: { ninja: 'steal', swords: 'rival', diamond: 's', bomb: 'blowout', ice: 'clutch', stadium: 'crowd', tornado: 'beat', hundred: 'hundred' }, ring: { gold: 'win', fire: 'streak', ice: 'clutch', rainbow: 'week' }, style: { gold: 'dynasty', holo: 's', night: 'theme' } };
  // Each title comes with a badge (BADGES in app.js) of the same name. Rookie is free, Legend takes the first ten badges, GOAT takes all of them.
  var TITLES = { rookie: 'Rookie', first: 'Starter', win: 'Champ', s: 'Mastermind', hardcpu: 'Bot Crusher', hardmode: 'Head Scout', friend: 'Rival', king: 'Royalty', streak: 'Iron Man', both: 'Two-Sport Star', regular: 'GM', steal: 'Thief', beat: 'Challenger', theme: 'Showstopper', week: 'Time Traveler', rival: 'Nemesis', blowout: 'Steamroller', clutch: 'Clutch', crowd: 'Headliner', dynasty: 'Dynasty', hundred: 'Hall of Famer', legend: 'Legend', goat: 'GOAT' };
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
  function ring(id) { return has(RINGS, id) ? ' ring-' + id : ''; }
  function style(id) { return has(STYLES, id) ? ' cs-' + id : ''; }
  function line(id) { return has(LINES, id) ? LINES[id] : ''; }
  function lock(kind, id) { return has(EARN[kind] || {}, id) ? EARN[kind][id] : ''; } // the badge it takes
  function face(id, t, r) { var i = icon(id, t); return i && '<span class="ava ico' + ring(r) + '" aria-hidden="true">' + i + '</span>'; }
  function logo(t) { return team(t) ? '<img class="fan" src="' + RND_LOGO(t) + '" alt="' + FNG_TEAMS[t][1] + ' fan">' : ''; }
  function title(id) { return has(TITLES, id) ? TITLES[id] : ''; }

  // The badges a finished draft proves by itself. gap: how far ahead the winner was, as a share of their points; the same lines as "Photo finish" and "Blowout" on the results.
  function earned(d) {
    return [['steal', d.stole], ['beat', d.won && d.beat], ['theme', d.won && d.theme], ['blowout', d.won && d.gap > 0.2], ['clutch', d.won && d.gap < 0.01], ['crowd', d.won && d.teams >= 8]].filter(function (x) { return x[1]; }).map(function (x) { return x[0]; });
  }

  /* ---------- the leaderboard ---------- */
  // A score has room for a name and a photo link. The icon and team ride in the photo as "icon:bear#KC", or "<photo link>#KC".
  function pack(id, t, photo) { return (has(ICONS, id) ? 'icon:' + id : photo || '') + '#' + team(t); }
  // The icon, ring and team in a player's public profile, for the Friends screen: "bear gold KC".
  function tag(l) { return l && has(ICONS, l.icon) ? [l.icon, has(RINGS, l.ring) ? l.ring : '-', team(l.team) || '-'].join(' ') : ''; }
  function tagFace(t) { var p = String(t || '').split(' '); return face(p[0], p[2], p[1]); }
  function short(name) { var w = String(name || '').trim().split(/\s+/); return (w[0] || 'Player') + (w[1] ? ' ' + w[1][0] + '.' : ''); }
  function row(x) {
    var p = String(x.photo || ''), i = p.indexOf('#'), src = i < 0 ? p : p.slice(0, i), m = /^icon:(\w+)$/.exec(src);
    return { name: i < 0 ? short(nice(x.name)) : nice(x.name), icon: m && has(ICONS, m[1]) ? m[1] : '', team: i < 0 ? '' : team(p.slice(i + 1)), photo: /^https:\/\//.test(src) ? src : '' }; // no #: a Google name from before profiles
  }
  return { ICONS: ICONS, TITLES: TITLES, RINGS: RINGS, STYLES: STYLES, LINES: LINES, EARN: EARN, ring: ring, style: style, line: line, lock: lock, earned: earned, bad: bad, nice: nice, team: team, icon: icon, face: face, logo: logo, title: title, pack: pack, tag: tag, tagFace: tagFace, short: short, row: row };
})();
if (typeof module !== 'undefined') module.exports = globalThis.RND_PROFILE;
