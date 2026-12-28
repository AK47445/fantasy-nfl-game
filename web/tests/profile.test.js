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
console.log('profile tests passed');
