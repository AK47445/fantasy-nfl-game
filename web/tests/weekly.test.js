// Weekly league: NBA weeks can be found again from their id, ties share a place, and a leaderboard entry can't cheat.
'use strict';
const assert = require('assert');
const el = () => ({ addEventListener() {}, querySelector: () => el(), dataset: {}, hidden: true });
Object.assign(global, {
  window: global, RND_SPORT: 'nba', RND_KEY: (k) => k, RND_PROFILE: {}, FNG_DATA: { season: 2026 }, FNG: { STARTING_SLOTS: ['G1', 'G2', 'C'] },
  document: { getElementById: el, addEventListener() {}, createElement: el, body: { appendChild() {} } }, location: { search: '' }, localStorage: { getItem: () => null }, MutationObserver: class { observe() {} },
  fetch: () => Promise.reject(new Error('offline')), setInterval() {},
  RND: { hooks: {}, app: { onUser() {}, named: [], extra: el, signedIn: () => false } }
});
require('../weekly.js');
const W = global.RND.weekly, DAY = 86400000;
for (let t = Date.UTC(2024, 0, 1, 12); t < Date.UTC(2032, 0, 1); t += DAY) {
  const w = W.nbaWeek(t), [y, , k] = w.id.split('-').map(Number);
  assert.equal(W.nbaMonday(y, k), w.monday, w.id);
}
assert.equal(W.nbaWeek(Date.UTC(2026, 11, 28, 9)).id, '2026-4-52'); // Sunday night's late games still belong to the old week
// Weeks have numbers, from opening night, and across New Year
const name = (...d) => W.nbaWeek(Date.UTC(...d, 12)).label;
assert.deepEqual([name(2026, 9, 20), name(2026, 11, 29), name(2027, 0, 5), name(2024, 9, 22), name(2023, 9, 24)], ['Week 1', 'Week 11', 'Week 12', 'Week 1', 'Week 1']);
// The stats behind a player's points
const cat = (name, keys, stats) => ({ name, keys, athletes: [{ athlete: { id: '7' }, stats }] });
const sheet = W.scoreGame({ boxscore: { players: [{ team: { abbreviation: 'BUF' }, statistics: [cat('rushing', ['rushingYards', 'rushingTouchdowns'], ['68', '0']), cat('receiving', ['receptions', 'receivingYards', 'receivingTouchdowns'], ['6', '66', '1'])] }] } }, { teams: ['BUF', 'NYJ'], score: { BUF: 20, NYJ: 0 }, state: 'post' });
assert.deepEqual(sheet.did['7'], { rushing: ['68 rush yds'], receiving: ['6 catches', '66 rec yds', '1 rec TD'] });
assert.equal(sheet.players['7'].toFixed(1), '25.4');
assert.deepEqual(W.standings([{ pts: 5 }, { pts: 9 }, { pts: 9 }, { pts: 1 }]).map((t) => t.place), [1, 1, 3, 4]);
assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 111, 122].map(W.nth), ['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '111th', '122nd']);
const at = Date.UTC(2026, 11, 28), week = { games: [{ id: 'a', teams: ['BOS', 'LAL'], date: new Date(at + DAY).toISOString() }, { id: 'b', teams: ['MIA', 'NY'], date: new Date(at - DAY).toISOString() }] };
const picks = ['G1|BOS|1|A|a', 'G1|BOS|2|B|a', 'G2|LAL|1|A|a', 'C|MIA|3|C|b', 'ZZ|BOS|4|D|a', ''];
assert.deepEqual(W.spotsOf({ picks, at: { toMillis: () => at } }, week).map((s) => s[4]), ['1']); // one a spot, nobody twice, nobody whose game was over
// No CPUs, in old saved teams either, and your own team stays
const old = (...t) => W.peopleOnly({ id: 'x', teams: t.map(([name, ai]) => ({ name, ai })) }), left = (l) => l && l.teams.map((t) => t.name);
assert.deepEqual(left(old(['CPU 1', true], ['You', false])), ['You']);
assert.deepEqual(left(old(['CPU 1', false], ['Sam', false], ['CPU 2', true])), ['Sam']);
assert.deepEqual(left(old(['CPU 1', false], ['CPU 2', true])), ['CPU 1']);
assert.equal(old(['CPU 1', true]), null);
// NBA: every game from the first one on counts, but weeks played under the old rule keep only that one, and the leaderboard skips games that had started
const day = (n) => new Date(at + n * DAY).toISOString(), nba = (monday) => ({ monday, games: ['x', 'y', 'z'].map((id, i) => ({ id, teams: ['BOS', 'LAL'], date: day(i + 1), state: 'post' })) });
const ids = (s, w) => W.gamesFor(s, w).map((g) => g.id).join('');
assert.equal(ids(['G1', '', 'G', 'BOS', '1', 'x'], nba(at)), 'xyz');
assert.equal(ids(['G1', '', 'G', 'BOS', '1', 'y'], nba(at)), 'yz');
assert.equal(ids(['G1', '', 'G', 'BOS', '1', 'x'], nba(at - 7 * DAY)), 'x');
assert.equal(ids(['G1', '', 'G', 'BOS', '1', 'x', at + 1.5 * DAY], nba(at)), 'yz');
assert.equal(ids(['G1', '', 'G', 'BOS', '1', ''], nba(at)), '');
const played = { x: { players: { 1: 30.5 }, did: { 1: [20, 5, 3, 0, 0, 1] } }, y: { players: { 1: 10 }, did: { 1: [6, 2, 1, 0, 0, 0] } }, z: { players: {}, did: {} } };
assert.equal(W.spotPts(['G1', '', 'G', 'BOS', '1', 'x'], { week: nba(at), box: played }), 40.5);
assert.equal(W.didLine('G', W.spotGames(['G1', '', 'G', 'BOS', '1', 'x'], { week: nba(at), box: played })), '26 pts · 7 reb · 4 ast · 0 stl · 0 blk · 1 TO');
console.log('weekly tests passed');
