/* Shared by push.js and remind.js: the keys, sending one notification, and reading the database.
   No packages, so the site still builds without an install step.
   Everything secret comes from one setting in Vercel, PUSH_SECRET (32 or more random characters). Without it, notifications stay off. */
'use strict';
const crypto = require('crypto');
const PROJECT = 'roll-and-draft', API_KEY = 'AIzaSyAWaPWAyPY6G0NIukqz9TCny-wljYU8oJM'; // the same public web key the game uses
const SITE = 'https://ayank.org/roll-and-draft/';
const DB = (process.env.FIRESTORE_URL || 'https://firestore.googleapis.com') + '/v1/projects/' + PROJECT + '/databases/(default)/documents';
const AUTH = process.env.AUTH_URL || 'https://identitytoolkit.googleapis.com';
// Only real push services, so a made-up subscription can't make this server call anything else.
const HOSTS = /^(fcm\.googleapis\.com|web\.push\.apple\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)$/;

const b64 = (b) => Buffer.from(b).toString('base64url');
const hmac = (key, data) => crypto.createHmac('sha256', key).update(data).digest();

let made = null;
function keys() {
  const secret = (process.env.PUSH_SECRET || '').trim();
  if (secret.length < 32) return null;
  if (made && made.secret === secret) return made;
  for (let i = 0; ; i++) { // almost always the first try: a P-256 key is any number below the curve's order
    const d = hmac(secret, 'vapid-' + i), ec = crypto.createECDH('prime256v1');
    try { ec.setPrivateKey(d); } catch (e) { continue; }
    const pub = ec.getPublicKey();
    const jwk = { kty: 'EC', crv: 'P-256', d: b64(d), x: b64(pub.subarray(1, 33)), y: b64(pub.subarray(33)) };
    return (made = { secret, pub: b64(pub), sign: crypto.createPrivateKey({ key: jwk, format: 'jwk' }), robot: hmac(secret, 'robot').toString('hex') });
  }
}

// Web Push encryption (RFC 8291) in one record
function seal(sub, text) {
  const theirs = Buffer.from(sub.p256dh, 'base64url'), auth = Buffer.from(sub.auth, 'base64url');
  const ec = crypto.createECDH('prime256v1'), ours = ec.generateKeys(), salt = crypto.randomBytes(16);
  const ikm = hmac(hmac(auth, ec.computeSecret(theirs)), Buffer.concat([Buffer.from('WebPush: info\0'), theirs, ours, Buffer.from([1])]));
  const prk = hmac(salt, ikm);
  const cek = hmac(prk, Buffer.from('Content-Encoding: aes128gcm\0\x01')).subarray(0, 16);
  const nonce = hmac(prk, Buffer.from('Content-Encoding: nonce\0\x01')).subarray(0, 12);
  const c = crypto.createCipheriv('aes-128-gcm', cek, nonce);
  const body = Buffer.concat([c.update(Buffer.concat([Buffer.from(text), Buffer.from([2])])), c.final(), c.getAuthTag()]);
  const size = Buffer.alloc(4); size.writeUInt32BE(4096);
  return Buffer.concat([salt, size, Buffer.from([ours.length]), ours, body]);
}

function usable(s) {
  try {
    const u = new URL(s.endpoint);
    return u.protocol === 'https:' && !u.port && HOSTS.test(u.hostname) && Buffer.from(s.p256dh, 'base64url').length === 65 && Buffer.from(s.auth, 'base64url').length === 16;
  } catch (e) { return false; }
}

// Resolves to 'sent', 'gone' (that phone turned them off or removed the app) or 'failed'.
async function send(sub, message, opts) {
  const k = keys();
  if (!k || !usable(sub)) return 'failed';
  try {
    const head = b64(JSON.stringify({ typ: 'JWT', alg: 'ES256' })) + '.' + b64(JSON.stringify({ aud: new URL(sub.endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: SITE }));
    const sig = b64(crypto.sign('sha256', Buffer.from(head), { key: k.sign, dsaEncoding: 'ieee-p1363' }));
    const res = await fetch(sub.endpoint, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8000), body: seal(sub, JSON.stringify(message)),
      headers: { Authorization: 'vapid t=' + head + '.' + sig + ', k=' + k.pub, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(opts.ttl), Urgency: 'high', Topic: opts.topic }
    });
    if (res.status === 404 || res.status === 410) return 'gone';
    if (!res.ok) console.warn('push refused', res.status, (await res.text()).slice(0, 200));
    return res.ok ? 'sent' : 'failed';
  } catch (e) { console.warn('push failed', e.message); return 'failed'; }
}

/* ---------- the database, as whoever's token is used: the published rules decide what they can see ---------- */
function plain(v) {
  if ('mapValue' in v) return fields(v.mapValue);
  if ('integerValue' in v) return Number(v.integerValue);
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(plain);
  return Object.values(v)[0];
}
function fields(d) { const o = {}; for (const k in d.fields || {}) o[k] = plain(d.fields[k]); return o; }
async function call(token, method, path, body) {
  const res = await fetch(DB + path, { method, signal: AbortSignal.timeout(8000), headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  if (res.status === 404) return null;
  if (!res.ok) { const e = new Error('database ' + res.status); e.status = res.status; throw e; }
  return res.json();
}
async function read(token, path) { const d = await call(token, 'GET', '/' + path); return d && fields(d); }

module.exports = { keys, send, usable, seal, call, read, fields, AUTH, API_KEY, SITE };
