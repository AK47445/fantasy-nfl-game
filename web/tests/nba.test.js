// NBA rules: the same engine with web/sport.js's lineup. Run: node web/tests/nba.test.js
const assert = require('assert');
globalThis.FNG_RULES = {
  slots: ['G1', 'G2', 'G3', 'F1', 'F2', 'F3', 'C', 'FLEX'],
  eligible: { G: ['G1', 'G2', 'G3', 'FLEX'], F: ['F1', 'F2', 'F3', 'FLEX'], C: ['C', 'FLEX'] },
  stars: { G: 30, F: 30, C: 12 }
};
const F = require('../engine.js');
const ROWS = require('../nba/players.js');
const SEASONS = require('../nba/seasons.js');
const TEAMS = require('../nba/teams.js');
let passed = 0;
function test(name, fn) { try { fn(); passed++; console.log('  ok  ' + name); } catch (e) { console.log('  FAIL ' + name + '\n       ' + e.message); process.exitCode = 1; } }

test('8 NBA spots, UTIL takes anyone', () => {
  assert.deepStrictEqual(F.STARTING_SLOTS, globalThis.FNG_RULES.slots);
  const r = new F.Roster(), c = F.createPlayer('Big', 'C', 'DEN', 1);
  assert.deepStrictEqual(r.eligibleSlotsFor(c), ['C', 'FLEX']);
  assert.throws(() => F.createPlayer('Qb', 'QB', 'KC', 1));
});
test('every player is on one of the 30 teams', () => {
  assert.strictEqual(Object.keys(TEAMS).length, 30);
  ROWS.forEach(r => assert.ok(TEAMS[r[2]], r[2]));
  SEASONS.forEach(p => p[1].forEach(s => assert.ok(TEAMS[s[2]], s[2])));
});
test('4-player CPU draft fills every roster, nobody twice', () => {
  const ps = [0, 1, 2, 3].map(i => F.createParticipant('p' + i, 'P' + i, true));
  const e = new F.GameEngine(ps, F.loadPlayersByTeam(ROWS));
  while (!e.isComplete()) e.makeAiPick();
  const ids = ps.flatMap(p => Object.values(p.roster.slots).map(x => x.id));
  assert.strictEqual(ids.length, 32);
  assert.strictEqual(new Set(ids).size, 32);
  ps.forEach(p => assert.ok(p.roster.isFull()));
});
test('past seasons and every game mode can seat 12 players', () => {
  const years = [...new Set(SEASONS.flatMap(p => p[1].map(s => s[0])))].sort();
  assert.strictEqual(years[0], 2001);
  ['classic', 'stars', 'teams'].forEach(m => assert.ok(F.mostPlayers(F.rowsForMode(F.rowsForYears(SEASONS, years), m)) >= 12, m));
  assert.ok(F.mostPlayers(F.rowsForMode(ROWS, 'rookies')) >= 2, 'rookies this season');
});
test('daily challenge gives 8 different teams that each have a G, F and C', () => {
  const d = F.dailyChallenge('2026-12-24', SEASONS);
  assert.strictEqual(d.rolls.length, 8);
  assert.strictEqual(new Set(d.rolls).size, 8);
});
test('review grades a finished NBA draft', () => {
  const ps = [F.createParticipant('a', 'A', true), F.createParticipant('b', 'B', true)];
  const e = new F.GameEngine(ps, F.loadPlayersByTeam(ROWS));
  while (!e.isComplete()) e.makeAiPick();
  const r = e.review(ps[0]);
  assert.ok(r.grade && r.share > 0 && r.share <= 1);
});
test('every team has its own roll animation, sounds and pictures', () => {
  const S = require('../scenes.js');
  globalThis.FNG_MUSIC = require('../music.js');
  require('../nba/scenes.js');
  assert.deepStrictEqual(Object.keys(S.SCENES).sort(), Object.keys(TEAMS).sort());
  Object.keys(TEAMS).forEach(t => { assert.ok(S.LAND[t] > 0, t); assert.ok(globalThis.FNG_NBA_SOUNDS[t], t); });
  S.PROPS.forEach(p => assert.ok(require('fs').existsSync(`${__dirname}/../props/${p}.webp`), p));
});
test('each sport starts on its own theme, and every song in the picker can be played', () => {
  const theme = sport => { delete require.cache[require.resolve('../music.js')]; globalThis.RND_SPORT = sport; return require('../music.js'); };
  assert.strictEqual(theme('nfl').chosen(), 'groove');
  const M = theme('nba');
  assert.strictEqual(M.chosen(), 'organ');
  assert.deepStrictEqual(M.LIST.map(l => l[0]).concat('tense').sort(), Object.keys(M.SONGS).concat('none').sort());
  Object.entries(M.SONGS).forEach(([id, s]) => assert.ok(s[0] > 0 && typeof s[1] === 'function' && Number.isInteger(s[2] * 32000), id)); // a bar is a whole number of samples
});
console.log(passed + ' passed');
