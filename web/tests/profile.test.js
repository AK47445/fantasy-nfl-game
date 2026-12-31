// Profiles: bad names are caught, ordinary ones aren't, and what's read off the leaderboard can only be something from our lists.
'use strict';
const assert = require('assert');
require('../teams.js');
const P = require('../profile.js');
for (const n of ['fuck', 'FUUUCK you', 'f u c k', 'f.u.c.k', 'sh1t', 'Big A$$', 'b!tch', 'fück', 'dick', 'n1gga', 'x_cunt_x', 'f*uck', 'Bullshit', 'f\u200buck']) assert(P.bad(n), 'should be blocked: ' + n);
for (const n of ['Arjit', 'Cassandra', 'Hancock', 'Dickerson', 'Shiitake', 'Harshit', 'Akshitha', 'Yoshito', 'Shitake', 'Scunthorpe FC'.slice(5), 'Push It', 'Titus', 'Raccoon', 'Player 455', 'Night Owl', 'Nigel', 'Nigeria', 'Manning Gang', 'Bass Pro', 'Grape', 'Cucumber', 'Essex', 'Country Boy', 'Peter C 1', 'José', '李雷', '']) assert(!P.bad(n), 'should be fine: ' + n);
assert.equal(P.nice(' Sam '), 'Sam'); assert.equal(P.nice('shit'), 'Player'); assert.equal(P.nice(''), 'Player');
assert.deepEqual(P.row({ name: 'Big Cat', photo: P.pack('bear', 'KC', 'https://x/y') }), { name: 'Big Cat', icon: 'bear', team: 'KC', photo: '' });
assert.deepEqual(P.row({ name: 'Big Cat', photo: P.pack('', '', 'https://x/y') }), { name: 'Big Cat', icon: '', team: '', photo: 'https://x/y' });
assert.deepEqual(P.row({ name: 'Sam Smith', photo: 'https://x/y' }), { name: 'Sam S.', icon: '', team: '', photo: 'https://x/y' }); // posted before profiles
assert.deepEqual(P.row({ name: 'x', photo: 'icon:constructor#toString' }), { name: 'x', icon: '', team: '', photo: '' });
assert.equal(P.row({ photo: 'javascript:alert(1)#KC' }).photo, ''); assert.equal(P.face('<b>'), ''); assert.equal(P.title('__proto__'), '');
// what's worn: only things from our lists, and every one that's earned needs a real badge
assert.equal(P.ring('gold'), ' ring-gold'); assert.equal(P.ring('x" onload='), ''); assert.equal(P.style('constructor'), ''); assert.equal(P.line(['own']), '');
for (const k in P.EARN) for (const id in P.EARN[k]) { assert(P.title(P.EARN[k][id]), k + ' ' + id); assert(id in P[{ icon: 'ICONS', ring: 'RINGS', style: 'STYLES' }[k]], k + ' ' + id); }
assert.equal(P.lock('icon', 'ninja'), 'steal'); assert.equal(P.lock('icon', 'bear'), ''); assert.equal(P.lock('line', 'own'), '');
// badges from one draft
assert.deepEqual(P.earned({ won: true, gap: 0.005, teams: 8, beat: true, theme: true, stole: true }), ['steal', 'beat', 'theme', 'clutch', 'crowd']);
assert.deepEqual(P.earned({ won: true, gap: 0.21, teams: 2 }), ['blowout']); assert.deepEqual(P.earned({ won: false, gap: 0.3, teams: 12, beat: true, theme: true }), []);
// the icon friends see
assert.equal(P.tag({ icon: 'bear', ring: 'gold', team: 'KC' }), 'bear gold KC'); assert.equal(P.tag({ icon: 'bear' }), 'bear - -'); assert.equal(P.tag({ team: 'KC' }), ''); assert.equal(P.tag({}), '');
assert(/ring-gold/.test(P.tagFace('bear gold KC')) && P.tagFace('bear gold KC').includes(P.ICONS.bear)); assert(!/ring-/.test(P.tagFace('bear - -')));
for (const t of [undefined, 7, '', '<img onerror=x>', 'constructor gold KC']) assert.equal(P.tagFace(t), '');
assert(!/<b>|"x/.test(P.tagFace('helmet <b> "x')));
for (const id in P.ICONS) assert(P.icon(id, 'KC') && !/TEAM|TRIM|EDGE/.test(P.icon(id, 'KC') + P.icon(id)), 'nothing drawn for ' + id);
assert(P.icon('jersey', 'LV').includes('#DCE5E8') && !P.icon('jersey', 'KC').includes('#DCE5E8')); // black on a dark page needs a light outline
// the stats friends see: what goes in comes back, and anything odd from another player is dropped
const top = { points: 210.5, vs: { people: 1, cpus: 0 }, era: '2015', grade: 'A', picks: [{ s: 'QB', n: 'Josh Allen' }] };
assert.deepEqual(P.readCard(P.packCard({ games: 4, wins: 2, best: 210.5, bestGrade: 'A', daily: { streak: 3, last: '2026-12-30' } }, top)), { games: 4, wins: 2, best: 210.5, bestGrade: 'A', daily: { streak: 3, last: '2026-12-30' }, hardTop: top });
assert.equal(P.readCard(P.packCard({ games: 1, wins: 0, best: 9, bestGrade: 'F', daily: { streak: 0, last: '' } })).hardTop, null);
for (const t of [undefined, '', 'x', 'null', '[]', '{"games":0}', '{"games":"<b>"}']) assert.equal(P.readCard(t), null);
const odd = P.readCard('{"games":2,"wins":"<img>","best":null,"bestGrade":"<b>","top":{"picks":[null,{"n":7}],"points":"x","grade":["S","x"]}}');
assert.deepEqual([odd.wins, odd.best, odd.bestGrade, odd.hardTop.points, odd.hardTop.grade, odd.hardTop.picks], [0, 0, '', 0, '', [{ s: '', n: '' }, { s: '', n: '7' }]]);
console.log('profile tests passed');
