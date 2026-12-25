/* "Your streak ends tonight". A GitHub Action (.github/workflows/reminders.yml) calls this every half hour, and it messages the
   people whose local time is 9 PM or later, who have a streak of 2 or more days, and who haven't played today. Once a day each.
   It's safe for anyone to call: who gets a message, and that it's only one, is decided by what's saved in the database.
   It signs in as a throwaway guest that proves it knows a key made from PUSH_SECRET (robots/{uid} in firestore.rules). */
'use strict';
const P = require('./_push.js');

// Which reminder is due for this person right now, if any
function due(r, now) {
  let local;
  try { local = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: r.tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now).map((p) => [p.type, p.value])); } catch (e) { return null; }
  const today = local.year + '-' + local.month + '-' + local.day, left = 24 * 60 - local.hour * 60 - local.minute;
  if (left > 180 || left < 15 || r.sent === today) return null;
  const y = new Date(today + 'T12:00:00Z'); y.setUTCDate(y.getUTCDate() - 1);
  const yesterday = y.toISOString().slice(0, 10);
  const on = ['nfl', 'nba'].filter((s) => r[s] && r[s].last === yesterday && r[s].streak >= 2).sort((a, b) => r[b].streak - r[a].streak);
  if (!on.length) return null;
  const h = Math.round(left / 60), when = left < 50 ? left + ' minutes' : h === 1 ? '1 hour' : h + ' hours';
  return {
    today, ttl: left * 60, message: {
      title: '🔥 Your ' + r[on[0]].streak + ' day streak ends in ' + when,
      body: 'Play today\'s ' + on.map((s) => s.toUpperCase()).join(' and ') + ' daily challenge to keep ' + (on.length > 1 ? 'them' : 'it') + ' going.',
      tag: 'streak', url: '?sport=' + on[0]
    }
  };
}

async function auth(path, body) {
  const res = await fetch(P.AUTH + '/v1/accounts:' + path + '?key=' + P.API_KEY, { method: 'POST', signal: AbortSignal.timeout(8000), headers: { 'Content-Type': 'application/json', Referer: P.SITE }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error('sign-in ' + res.status);
  return res.json();
}

module.exports = async function (req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const k = P.keys();
  if (!k) return res.status(200).json({ off: true });
  let who;
  try {
    who = await auth('signUp', { returnSecureToken: true });
    const t = who.idToken, me = 'robots/' + who.localId, now = new Date(); let sent = 0, page = '';
    await P.call(t, 'PATCH', '/' + me, { fields: { key: { stringValue: k.robot } } });
    do {
      const list = await P.call(t, 'GET', '/reminders?pageSize=300' + (page && '&pageToken=' + encodeURIComponent(page)));
      page = list.nextPageToken || '';
      const ready = (list.documents || []).map((d) => ({ id: d.name.split('/').pop(), at: d.updateTime, msg: due(P.fields(d), now) })).filter((x) => x.msg);
      for (let i = 0; i < ready.length; i += 20) await Promise.all(ready.slice(i, i + 20).map(async (x) => {
        try { // marked first, and only if nothing changed since it was read, so two runs at once can't both send it
          await P.call(t, 'PATCH', '/reminders/' + x.id + '?updateMask.fieldPaths=sent&currentDocument.updateTime=' + encodeURIComponent(x.at), { fields: { sent: { stringValue: x.msg.today } } });
          const subs = Object.values(((await P.read(t, 'push/' + x.id)) || {}).subs || {}).filter((s) => s.day).slice(0, 5);
          const out = await Promise.all(subs.map((s) => P.send(s, x.msg.message, { ttl: x.msg.ttl, topic: 'streak' })));
          sent += out.filter((o) => o === 'sent').length;
        } catch (e) { console.warn('reminder skipped', e.message); }
      }));
    } while (page);
    await P.call(t, 'DELETE', '/' + me);
    res.status(200).json({ sent });
  } catch (e) {
    console.warn(e.message); res.status(502).json({ error: 'failed' });
  } finally {
    if (who) await auth('delete', { idToken: who.idToken }).catch(() => {});
  }
};
module.exports.due = due;
