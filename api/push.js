/* GET: the public key a phone needs to turn notifications on (null while they're off).
   POST {to}: "@you invited @them". It only works for someone who has just saved a real invite in the database, which the
   rules only allow between friends. The database is read with the sender's own sign-in, so this can't see anything they can't. */
'use strict';
const P = require('./_push.js');
const ID = /^[A-Za-z0-9]{6,128}$/, recent = new Map();

module.exports = async function (req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const k = P.keys();
  if (req.method === 'GET') return res.status(200).json({ key: k ? k.pub : null });
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!k) return res.status(503).json({ error: 'off' });
  let me, to; const token = String(req.headers.authorization || '').replace(/^Bearer /, '');
  try {
    to = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body).to;
    me = JSON.parse(Buffer.from(token.split('.')[1], 'base64url')).user_id; // not trusted: the database checks the whole token below
  } catch (e) { /* falls through */ }
  if (!ID.test(me || '') || !ID.test(to || '')) return res.status(400).json({ error: 'bad request' });
  try {
    const invite = await P.read(token, 'invites/' + me + '_' + to);
    if (!invite || Date.now() - new Date(invite.at) > 3 * 60000) return res.status(409).json({ error: 'no new invite' });
    const pair = me + '_' + to + '_' + invite.room; // one buzz per room, however many times it's asked for
    if (Date.now() - (recent.get(pair) || 0) < 3 * 60000) return res.status(200).json({ sent: 0 });
    recent.set(pair, Date.now()); if (recent.size > 500) recent.delete(recent.keys().next().value);
    const [box, profile] = await Promise.all([P.read(token, 'push/' + to), P.read(token, 'profiles/' + me)]);
    if (!box || !profile) return res.status(200).json({ sent: 0 });
    const subs = Object.values(box.subs || {}).filter((s) => s.inv).slice(0, 5);
    const out = await Promise.all(subs.map((s) => P.send(s, {
      title: '@' + profile.username + ' invited you to draft', body: (invite.sport === 'nba' ? 'NBA' : 'NFL') + (invite.hard ? ' · Hard mode' : '') + ' · Tap to join',
      tag: 'invite-' + me, url: '?sport=' + (invite.sport === 'nba' ? 'nba' : 'nfl') + '&invite=' + me, invite: me
    }, { ttl: 1800, topic: 'invite' })));
    res.status(200).json({ sent: out.filter((x) => x === 'sent').length });
  } catch (e) {
    console.warn(e.message);
    res.status(e.status === 401 || e.status === 403 ? 403 : 502).json({ error: 'failed' });
  }
};
