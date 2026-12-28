// Notifications: the encryption opens with the phone's own keys, the signature checks out, and reminders go to the right people at the right time.
'use strict';
process.env.PUSH_SECRET = 'a test secret that is long enough to be used here';
const assert = require('assert'), crypto = require('crypto');
const P = require('../../api/_push.js'), { due } = require('../../api/remind.js');
let n = 0; const ok = (name, fn) => Promise.resolve().then(fn).then(() => { n++; }, (e) => { console.error('FAIL ' + name + '\n', e); process.exitCode = 1; });
const hmac = (k, d) => crypto.createHmac('sha256', k).update(d).digest();
const ec = crypto.createECDH('prime256v1'), pub = ec.generateKeys(), auth = crypto.randomBytes(16);
const sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', p256dh: pub.toString('base64url'), auth: auth.toString('base64url') };
function open(b) { // what a browser does
  const salt = b.subarray(0, 16), from = b.subarray(21, 86), data = b.subarray(86);
  const ikm = hmac(hmac(auth, ec.computeSecret(from)), Buffer.concat([Buffer.from('WebPush: info\0'), pub, from, Buffer.from([1])])), prk = hmac(salt, ikm);
  const d = crypto.createDecipheriv('aes-128-gcm', hmac(prk, Buffer.from('Content-Encoding: aes128gcm\0\x01')).subarray(0, 16), hmac(prk, Buffer.from('Content-Encoding: nonce\0\x01')).subarray(0, 12));
  d.setAuthTag(data.subarray(-16)); const t = Buffer.concat([d.update(data.subarray(0, -16)), d.final()]);
  assert.equal(t[t.length - 1], 2); return t.subarray(0, -1).toString();
}
const at = (iso) => new Date(iso), who = (x) => ({ tz: 'America/New_York', nfl: { last: '2026-12-24', streak: 5 }, ...x });
(async () => {
  await ok('opens with the phone\'s keys', () => assert.equal(open(P.seal(sub, '{"title":"🔥 hi"}')), '{"title":"🔥 hi"}'));
  await ok('signed request', async () => {
    const real = global.fetch; let got; global.fetch = async (u, o) => { got = o; return new Response('', { status: 201 }); };
    assert.equal(await P.send(sub, { title: 'x' }, { ttl: 60, topic: 't' }), 'sent'); global.fetch = real;
    const [, t, k] = /^vapid t=(.+), k=(.+)$/.exec(got.headers.Authorization), [h, c, s] = t.split('.'), raw = Buffer.from(k, 'base64url');
    const key = crypto.createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: raw.subarray(1, 33).toString('base64url'), y: raw.subarray(33).toString('base64url') }, format: 'jwk' });
    assert(crypto.verify('sha256', Buffer.from(h + '.' + c), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url')));
    assert.equal(JSON.parse(Buffer.from(c, 'base64url')).aud, 'https://fcm.googleapis.com');
  });
  await ok('only real push services', () => { for (const e of ['http://fcm.googleapis.com/x', 'https://evil.com/x', 'https://fcm.googleapis.com.evil.com/x', 'https://127.0.0.1/', 'https://fcm.googleapis.com:8443/x']) assert(!P.usable({ ...sub, endpoint: e }), e); assert(P.usable({ ...sub, endpoint: 'https://web.push.apple.com/Qx' })); });
  await ok('10 PM: 2 hours left', () => { const d = due(who(), at('2026-12-26T03:00:00Z')); assert.equal(d.message.title, '🔥 Your 5 day streak ends in 2 hours'); assert.equal(d.today, '2026-12-25'); });
  await ok('not in the afternoon', () => assert.equal(due(who(), at('2026-12-25T20:00:00Z')), null));
  await ok('not after midnight', () => assert.equal(due(who(), at('2026-12-26T05:10:00Z')), null));
  await ok('not if played today', () => assert.equal(due(who({ nfl: { last: '2026-12-25', streak: 6 } }), at('2026-12-26T03:00:00Z')), null));
  await ok('not if already lost', () => assert.equal(due(who({ nfl: { last: '2026-12-22', streak: 6 } }), at('2026-12-26T03:00:00Z')), null));
  await ok('not for one day', () => assert.equal(due(who({ nfl: { last: '2026-12-24', streak: 1 } }), at('2026-12-26T03:00:00Z')), null));
  await ok('once a day', () => assert.equal(due(who({ sent: '2026-12-25' }), at('2026-12-26T03:00:00Z')), null));
  await ok('both sports, one message', () => { const d = due(who({ nba: { last: '2026-12-24', streak: 9 } }), at('2026-12-26T03:30:00Z')); assert(/9 day/.test(d.message.title) && /NBA and NFL/.test(d.message.body)); });
  await ok('their own time zone', () => assert(due(who({ tz: 'Asia/Tokyo' }), at('2026-12-25T13:00:00Z'))));
  await ok('bad time zone', () => assert.equal(due(who({ tz: 'Mars/One' }), at('2026-12-26T03:00:00Z')), null));

  // The whole trip, against a pretend database and push service: who gets one, that it opens on their phone, and that it's marked sent first.
  const push = require('../../api/push.js'), remind = require('../../api/remind.js'), json = (o, status) => new Response(JSON.stringify(o), { status: status || 200 });
  const val = (v) => typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { integerValue: String(v) } : { mapValue: { fields: put(v) } };
  function put(o) { return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)])); }
  async function run(handler, req, docs) {
    const real = global.fetch, log = [], buzz = [], out = {};
    global.fetch = async (url, o) => {
      const u = new URL(url), at = u.pathname.split('/documents/')[1];
      if (u.hostname === 'fcm.googleapis.com') { log.push('buzz'); buzz.push(JSON.parse(open(o.body))); return new Response('', { status: 201 }); }
      if (u.hostname === 'identitytoolkit.googleapis.com') { log.push(u.pathname.split(':')[1]); return json({ idToken: 't', localId: 'robot1' }); }
      if (o.method === 'PATCH') { log.push('save ' + at); return json({}); }
      if (o.method === 'DELETE') { log.push('delete ' + at); return json({}); }
      if (at === 'reminders') return json({ documents: Object.keys(docs).filter((k) => k.startsWith('reminders/')).map((k) => ({ name: 'x/' + k, updateTime: 'now', fields: put(docs[k]) })) });
      return docs[at] ? json({ fields: put(docs[at]) }) : json({}, 404);
    };
    const res = { setHeader() {}, status(c) { out.status = c; return res; }, json(b) { out.body = b; return res; } };
    try { await handler(req, res); } finally { global.fetch = real; }
    return { ...out, log, buzz };
  }
  const phone = (x) => ({ subs: { a: { ...sub, inv: false, day: false, ...x } } });
  await ok('the hourly job reminds the right phone', async () => {
    const h = new Date().getUTCHours(), off = h >= 10 ? 22 - h : -(h + 2); // hours ahead of UTC where it's 10-something PM right now
    const tz = 'Etc/GMT' + (off > 0 ? '-' + off : off < 0 ? '+' + -off : '');
    const here = (back) => new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date(Date.now() - back * 864e5)), due2 = { tz, nfl: { last: here(1), streak: 4 } };
    const r = await run(remind, {}, { 'reminders/ann': due2, 'push/ann': phone({ day: true }), 'reminders/bob': due2, 'push/bob': phone({ inv: true }), 'reminders/cy': { tz, nfl: { last: here(0), streak: 5 } }, 'push/cy': phone({ day: true }) });
    assert.equal(r.status, 200); assert.deepEqual(r.body, { sent: 1 }); assert.equal(r.buzz.length, 1); assert(/4 day streak/.test(r.buzz[0].title));
    assert(r.log.indexOf('save reminders/ann') < r.log.indexOf('buzz')); assert(!r.log.includes('save reminders/cy'));
    assert(r.log.includes('delete robots/robot1') && r.log.at(-1) === 'delete'); // it cleans up after itself
  });
  await ok('an invite buzzes the friend, and only for a real one', async () => {
    const req = { method: 'POST', headers: { authorization: 'Bearer a.' + Buffer.from('{"user_id":"annannann"}').toString('base64url') + '.c' }, body: { to: 'bobbobbob' } };
    const docs = { 'invites/annannann_bobbobbob': { room: 'ABCD', sport: 'nba', hard: false, at: new Date().toISOString() }, 'profiles/annannann': { username: 'ann' }, 'push/bobbobbob': phone({ inv: true }) };
    assert.equal((await run(push, req, {})).status, 409);
    const r = await run(push, req, docs); assert.deepEqual(r.body, { sent: 1 }); assert.equal(r.buzz[0].title, '@ann invited you to draft'); assert.equal(r.buzz[0].url, '?sport=nba&invite=annannann');
  });
  console.log(n + ' passed');
})();
