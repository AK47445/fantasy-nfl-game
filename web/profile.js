/* Roll & Draft profiles: the icons, titles and name check behind a player's look. Loaded before app.js, which has the
   profile screen and saves the look to users/{uid}.look. Everything here that came from another player is checked first:
   an icon, title or team that isn't on our lists shows nothing, and a name with a bad word shows as "Player". */
(typeof window !== 'undefined' ? window : globalThis).RND_PROFILE = (function () {
  'use strict';
  // Drawn for the game. TEAM and TRIM become the player's favorite team's colors, and EDGE is a light outline for a team too dark to see without one.
  var DRAWN = {
    footy: '<g transform="rotate(-18 24 25)"><path fill="#A85A2A" d="M2 25C8 12 16 8 24 8s16 4 22 17c-6 13-14 17-22 17S8 38 2 25z"/><path fill="none" stroke="#fff" d="M18 14h12M21 11.500v5M24 11.500v5M27 11.500v5"/><ellipse fill="#12181C" stroke="none" cx="18.5" cy="24" rx="1.7" ry="2.4"/><ellipse fill="#12181C" stroke="none" cx="29.5" cy="24" rx="1.7" ry="2.4"/><path fill="none" d="M17 31c4 5 10 5 14 0"/></g>',
    hoops: '<circle cx="24" cy="24" r="19" fill="#F0812E"/><path fill="none" d="M24 5v9M5 27c5-1 8 1 10 14M43 27c-5-1-8 1-10 14"/><path fill="#1B2126" d="M9 17h30l-1 6c-1 4-10 4-12-2h-4c-2 6-11 6-12 2z"/><path fill="none" stroke="#fff" d="M13 20l3-1M29 20l3-1"/><path fill="none" d="M18 32c3 4 9 4 13-1"/>',
    dicey: '<rect x="7" y="7" width="34" height="34" rx="8" fill="#FFF6E2" transform="rotate(-8 24 24)"/><circle fill="#12181C" stroke="none" cx="16" cy="21" r="2.6"/><path fill="none" d="M28 20c2-3 5-3 7-1M15 29c5 6 13 5 18-2"/><path fill="#EF5B6B" d="M22 32.500c1 5 6 5 7-.8-2 1.2-5 1.5-7 .8z"/>',
    champ: '<path fill="none" d="M13 11H6c0 8 3 12 10 13M35 11h7c0 8-3 12-10 13"/><path fill="#FFC83A" d="M12 6h24v14c0 8-5 13-12 13S12 28 12 20z"/><path fill="#FFC83A" d="M21 33h6v5h-6z"/><path fill="#8A5A2B" d="M14 38h20v5H14z"/><ellipse fill="#12181C" stroke="none" cx="20" cy="16" rx="1.7" ry="2.4"/><ellipse fill="#12181C" stroke="none" cx="28" cy="16" rx="1.7" ry="2.4"/><path fill="none" d="M19 23c3 4 7 4 10 0"/>',
    trashcan: '<path fill="#8FA3AD" d="M10 18h28l-3 25H13z"/><path fill="#B4C5CD" d="M6 13l35-6 1 6-35 6z"/><path fill="#B4C5CD" d="M19 10l-.6-4 9-1.5.6 4z"/><ellipse fill="#12181C" stroke="none" cx="19" cy="27" rx="1.7" ry="2.4"/><ellipse fill="#12181C" stroke="none" cx="29" cy="27" rx="1.7" ry="2.4"/><path fill="none" d="M15 22l6 2M33 22l-6 2M19 37c2-4 8-4 10 0"/>',
    flash: '<path fill="#FFD53D" d="M20 3h17l-7 12h12L15 46l5-17H7z"/><ellipse fill="#12181C" stroke="none" cx="20" cy="19" rx="1.7" ry="2.4"/><ellipse fill="#12181C" stroke="none" cx="28" cy="19" rx="1.7" ry="2.4"/><path fill="none" d="M20 24.500c2 2.5 6 2.5 8 0"/>',
    jersey: '<path style="fill:TEAM;stroke:EDGE" d="M16 6l-11 7 4 9 5-2v23h20V20l5 2 4-9-11-7c-3 5-13 5-16 0z"/><path fill="none" style="stroke:TRIM" d="M6.5 17l5-2.300M41.5 17l-5-2.3"/><path fill="none" stroke="#fff" stroke-width="3.5" d="M21 23l4-3v15M20.5 35h9"/>',
    finger: '<path style="fill:TEAM;stroke:EDGE" d="M19 25V7c0-5 8-5 8 0v13c10-2 14 1 13 9l-2 9H16L8 28c-2-4 2-7 5-5z"/><path fill="none" d="M27 20v7M33 20v7"/><path style="fill:TRIM" d="M14 38h24v6H14z"/>',
    whistle: '<path fill="#D9E2E6" d="M4 15h38v8H29a12 12 0 1 1-22-1z"/><circle cx="18" cy="28" r="5" fill="#1B2126"/><path fill="none" stroke="#fff" d="M27 10l2-6M34 10l4-5M20 10l-1-6"/>',
    posts: '<path fill="none" stroke="#FFD53D" stroke-width="4" d="M10 4v22h28V4M24 26v18"/><path fill="#A85A2A" d="M18 15c1-6 6-8 12-8 0 6-3 11-8 11-3 0-4-1-4-3z"/><path fill="none" stroke="#fff" stroke-width="1.6" d="M22 14l4-4"/>',
    hoop: '<rect x="5" y="4" width="38" height="24" rx="3" fill="#EAF2F5"/><path fill="none" stroke="#E5383B" d="M17 11h14v11H17z"/><path fill="none" stroke="#fff" d="M13 27l4 16M35 27l-4 16M20 27l7 15M28 27l-7 15M15 35h18"/><path fill="none" stroke="#F0812E" stroke-width="4" d="M11 26h26"/>',
    shoe: '<path style="fill:TEAM;stroke:EDGE" d="M5 12c4 3 9 3 13-1l9 11c4 4 16 2 16 11v3H5z"/><path fill="#fff" d="M4 34h40v3c0 3-2 5-5 5H8c-3 0-4-2-4-5z"/><path fill="none" stroke="#fff" d="M21 18l5-3M25 23l5-3"/><path fill="none" style="stroke:TRIM" d="M8 28c7 0 11-3 13-7"/>',
    plays: '<rect x="8" y="7" width="32" height="37" rx="4" fill="#9A6534"/><path fill="#FFF9EA" d="M12 12h24v28H12z"/><path fill="#B4C5CD" d="M17 4h14v8H17z"/><path fill="none" stroke="#E5383B" d="M16 18l5 5M21 18l-5 5"/><circle fill="none" stroke="#2F7DE1" cx="31" cy="34" r="3"/><path fill="none" d="M18 29c0 5 4 6 8 5M23 31l3 3-3 3"/>',
    coach: '<path fill="none" stroke="#B4C5CD" stroke-width="4.5" d="M9 26V22a15 15 0 0 1 30 0v4"/><rect x="4" y="22" width="11" height="15" rx="5" style="fill:TEAM;stroke:EDGE"/><rect x="33" y="22" width="11" height="15" rx="5" style="fill:TEAM;stroke:EDGE"/><path fill="none" stroke="#B4C5CD" d="M39 37c0 5-5 6-10 6"/><rect x="20" y="39" width="10" height="7" rx="3.5" fill="#B4C5CD"/>',
    ring: '<circle cx="24" cy="31" r="13" fill="#FFC83A"/><circle style="fill:var(--panel2)" cx="24" cy="32" r="7.5"/><path fill="#7FE3FF" d="M15 5h18l5 7-14 12L10 12z"/><path fill="none" stroke-width="1.7" d="M10 12h28M19 12l5 12 5-12-4-7M19 12l4-7"/>',
    card: '<rect x="8" y="5" width="25" height="35" rx="4" style="fill:TRIM" transform="rotate(-12 20 24)"/><rect x="15" y="7" width="26" height="36" rx="4" style="fill:TEAM;stroke:EDGE"/><path fill="#FFD53D" d="M28 13l3.3 6.7 7.2 1-5.2 5.1 1.2 7.2-6.5-3.4-6.5 3.4 1.2-7.2-5.2-5.1 7.2-1z"/>' };
  var ICONS = { footy: '', hoops: '', dicey: '', champ: '', trashcan: '', flash: '', jersey: '', finger: '', whistle: '', posts: '', hoop: '', shoe: '', plays: '', coach: '', ring: '', card: '',
    football: '🏈', basketball: '🏀', helmet: '', trophy: '🏆', medal: '🥇', target: '🎯', bear: '🐻', lion: '🦁', tiger: '🐯', wolf: '🐺', eagle: '🦅', horse: '🐴', bull: '🐂', deer: '🦌',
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
  function drawn(id, t) {
    var c = team(t) && FNG_TEAMS[t], n = c ? parseInt(c[2].slice(1), 16) : 0xFFFFFF, dark = (n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11 < 60;
    return '<svg viewBox="0 0 48 48"><g stroke="#12181C" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + DRAWN[id].replace(/TEAM/g, c ? c[2] : 'var(--turf)').replace(/TRIM/g, c ? c[4] : '#fff').replace(/EDGE/g, dark ? '#DCE5E8' : '#12181C') + '</g></svg>';
  }
  function icon(id, t) { return !has(ICONS, id) ? '' : id === 'helmet' ? helmet(t) : has(DRAWN, id) ? drawn(id, t) : ICONS[id]; }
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
  // What friends can see of someone's stats and badges (cards/{uid}): each sport as text, and badges as 'win,s'.
  function packCard(s, top) { return JSON.stringify({ games: s.games, wins: s.wins, best: s.best, bestGrade: s.bestGrade, streak: s.daily.streak, last: s.daily.last, top: top || null }); }
  // Back into the shape the profile screen draws, with nothing in it but numbers, grades and short text. null when there's nothing usable.
  function readCard(text) {
    var o; try { o = JSON.parse(text); } catch (e) {}
    if (!o || typeof o !== 'object' || !(num(o.games) > 0)) return null;
    var t = o.top, v = t && t.vs || {}, ok = t && Array.isArray(t.picks) && t.picks.length;
    return { games: num(o.games), wins: num(o.wins), best: num(o.best), bestGrade: grade(o.bestGrade), daily: { streak: num(o.streak), last: String(o.last || '') },
      hardTop: ok ? { points: num(t.points), grade: grade(t.grade), vs: { people: num(v.people), cpus: num(v.cpus) }, era: String(t.era || '').slice(0, 60), picks: t.picks.slice(0, 12).map(function (p) { return { s: String(p && p.s || '').slice(0, 6), n: String(p && p.n || '').slice(0, 40) }; }) } : null };
  }
  function num(n) { return typeof n === 'number' && isFinite(n) && n > 0 ? n : 0; }
  function grade(g) { return /^[SABCDF]$/.test(g) ? g : ''; }
  function short(name) { var w = String(name || '').trim().split(/\s+/); return (w[0] || 'Player') + (w[1] ? ' ' + w[1][0] + '.' : ''); }
  function row(x) {
    var p = String(x.photo || ''), i = p.indexOf('#'), src = i < 0 ? p : p.slice(0, i), m = /^icon:(\w+)$/.exec(src);
    return { name: i < 0 ? short(nice(x.name)) : nice(x.name), icon: m && has(ICONS, m[1]) ? m[1] : '', team: i < 0 ? '' : team(p.slice(i + 1)), photo: /^https:\/\//.test(src) ? src : '' }; // no #: a Google name from before profiles
  }
  return { ICONS: ICONS, TITLES: TITLES, RINGS: RINGS, STYLES: STYLES, LINES: LINES, EARN: EARN, ring: ring, style: style, line: line, lock: lock, earned: earned, bad: bad, nice: nice, team: team, icon: icon, face: face, logo: logo, title: title, pack: pack, tag: tag, tagFace: tagFace, packCard: packCard, readCard: readCard, short: short, row: row };
})();
if (typeof module !== 'undefined') module.exports = globalThis.RND_PROFILE;
