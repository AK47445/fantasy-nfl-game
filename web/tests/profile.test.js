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
console.log('profile tests passed');
