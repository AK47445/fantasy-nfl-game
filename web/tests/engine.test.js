// Same 9 tests as backend/tests in the original repo, ported to Node. Run: node fantasy/tests/engine.test.js
const assert = require('assert');
const F = require('../engine.js');
const ROWS = require('../data/players_2024.js');
const ERAS = require('../data/eras.js');
const load = () => F.loadPlayersByTeam(ROWS);
const P = (name, pos, team, pts) => F.createPlayer(name, pos, team, pts);
const two = () => [F.createParticipant('a', 'A', false), F.createParticipant('b', 'B', true)];
let passed = 0;
function test(name, fn) { try { fn(); passed++; console.log('  ok  ' + name); } catch (e) { console.log('  FAIL ' + name + '\n       ' + e.message); process.exitCode = 1; } }

// roster
test('rb eligible slots shrink as filled', () => {
  const r = new F.Roster(), rb = P('Rb', 'RB', 'KC', 1);
  assert.deepStrictEqual(r.eligibleSlotsFor(rb), ['RB1', 'RB2', 'FLEX']);
  r.assign(P('Rb A', 'RB', 'KC', 1), 'RB1');
  assert.deepStrictEqual(r.eligibleSlotsFor(rb), ['RB2', 'FLEX']);
  r.assign(P('Rb B', 'RB', 'KC', 1), 'FLEX');
  assert.deepStrictEqual(r.eligibleSlotsFor(rb), ['RB2']);
});
test('assign rejects wrong or filled slot', () => {
  const r = new F.Roster(), qb = P('Qb', 'QB', 'KC', 1);
  assert.throws(() => r.assign(qb, 'RB1'));
  assert.throws(() => r.assign(qb, 'BENCH'));
  r.assign(qb, 'QB');
  assert.throws(() => r.assign(P('Qb2', 'QB', 'KC', 1), 'QB'));
});
test('full roster and total points', () => {
  const r = new F.Roster();
  const pos = { QB: 'QB', RB1: 'RB', RB2: 'RB', WR1: 'WR', WR2: 'WR', TE: 'TE', FLEX: 'WR', DST: 'DST', K: 'K' };
  F.STARTING_SLOTS.forEach((s, i) => { assert.strictEqual(r.isFull(), false); r.assign(P('P' + i, pos[s], 'KC', 10), s); });
  assert.strictEqual(r.isFull(), true);
  assert.strictEqual(r.totalPoints(), 90);
});

// engine
test('snake order gives double picks', () => {
  const [a, b] = two();
  const order = F.buildTurnOrder([a, b], { shuffle: false });
  assert.deepStrictEqual(order.slice(0, 6).map(p => p.id), ['a', 'b', 'b', 'a', 'a', 'b']);
  assert.strictEqual(order.length, 18);
});
test('engine follows snake order', () => {
  const [a, b] = two();
  const e = new F.GameEngine([a, b], load(), { pickOrder: F.buildTurnOrder([a, b], { shuffle: false }) });
  const seen = [];
  for (let i = 0; i < 4; i++) { seen.push(e.currentParticipant().id); e.makeAiPick(); }
  assert.deepStrictEqual(seen, ['a', 'b', 'b', 'a']);
});
test('cannot repick drafted player', () => {
  const [a, b] = two();
  const qb1 = P('Qb One', 'QB', 'KC', 300), qb2 = P('Qb Two', 'QB', 'KC', 200);
  const e = new F.GameEngine([a, b], { KC: [qb1, qb2] }, { pickOrder: F.buildTurnOrder([a, b], { shuffle: false }) });
  e.rollTeam(); e.makePick(qb1, 'QB');
  const r = e.rollTeam();
  assert.deepStrictEqual(r.options, [qb2]);
  assert.throws(() => e.makePick(qb1, 'QB'));
});
test('roll skips teams with nothing that fits', () => {
  const [a] = two();
  const qb = P('Qb', 'QB', 'KC', 300), k = P('Kicker', 'K', 'SF', 100);
  const e = new F.GameEngine([a, two()[1]], { KC: [qb], SF: [k] }, { pickOrder: [a, a] });
  e.rollTeam();
  if (e.rolledTeam === 'KC') e.makePick(qb, 'QB'); else e.makePick(k, 'K');
  for (let i = 0; i < 20; i++) { const r = e.rollTeam(); assert.ok(r.options.length === 1 && r.team === r.options[0].team); e.rolledTeam = null; }
});
test('must pick from rolled team', () => {
  const [a, b] = two();
  const qb = P('Qb', 'QB', 'KC', 300), k = P('Kicker', 'K', 'SF', 100);
  const e = new F.GameEngine([a, b], { KC: [qb], SF: [k] });
  const { team } = e.rollTeam();
  const other = team === 'KC' ? k : qb;
  assert.throws(() => e.makePick(other, other === k ? 'K' : 'QB'));
});
test('full ai draft completes with no duplicates', () => {
  const [a, b] = two();
  const e = new F.GameEngine([a, b], load());
  while (!e.isComplete()) e.makeAiPick();
  const ids = [a, b].flatMap(p => Object.values(p.roster.slots).map(x => x.id));
  assert.strictEqual(ids.length, 18);
  assert.strictEqual(new Set(ids).size, 18);
});

// extras for the web version
test('12-player draft completes, every roster full', () => {
  const ps = Array.from({ length: 12 }, (_, i) => F.createParticipant('p' + i, 'P' + i, true));
  const e = new F.GameEngine(ps, load());
  let n = 0; while (!e.isComplete()) { e.makeAiPick(); n++; }
  assert.strictEqual(n, 108);
  assert.ok(ps.every(p => p.roster.isFull()));
});
test('straight (non-snake) order repeats the same order', () => {
  const [a, b] = two();
  const order = F.buildTurnOrder([a, b], { shuffle: false, snake: false });
  assert.deepStrictEqual(order.slice(0, 4).map(p => p.id), ['a', 'b', 'a', 'b']);
});
test('rolling twice in one turn returns the same team', () => {
  const [a, b] = two();
  const e = new F.GameEngine([a, b], load());
  const t1 = e.rollTeam().team, t2 = e.rollTeam().team;
  assert.strictEqual(t1, t2);
});
test('ties share first place', () => {
  const [a, b] = two();
  const e = new F.GameEngine([a, b], {});
  const s = e.standings();
  assert.strictEqual(s.tie, true);
  assert.strictEqual(s[0].place, 1); assert.strictEqual(s[1].place, 1);
});

// eras (same cases as backend/tests/test_loader.py)
const era = ids => F.loadPlayersByTeam(F.eraRows(ERAS, ids));
const find = (teams, name) => Object.values(teams).flat().filter(p => p.name === name).map(p => [p.team, p.points, p.season]);
const ALL = ERAS.eras.map(e => e.id);
test('era player counts once, with their best season in the chosen eras', () => {
  assert.deepStrictEqual(find(era(['2010s']), 'Tom Brady'), [['NE', 366.3, 2011]]);
  assert.deepStrictEqual(find(era(['2020s']), 'Tom Brady'), [['TB', 374.7, 2021]]);
  assert.deepStrictEqual(find(era(['2010s', '2020s']), 'Tom Brady'), [['TB', 374.7, 2021]]);
  assert.deepStrictEqual(find(era(ALL), 'Tom Brady'), [['NE', 390, 2007]]);
});
test('missing 1999 game is included', () => {
  assert.deepStrictEqual(find(era(['2000s']), 'Kurt Warner'), [['LA', 319.3, 1999]]);
});
test('12-player draft completes in every era and all time', () => {
  ALL.map(id => [id]).concat([ALL]).forEach(ids => {
    const teams = era(ids);
    assert.strictEqual(Object.keys(teams).length, 32);
    assert.ok(Object.values(teams).every(t => t.length <= 31));
    const ps = Array.from({ length: 12 }, (_, i) => F.createParticipant('p' + i, 'P' + i, true));
    const e = new F.GameEngine(ps, teams);
    while (!e.isComplete()) e.makeAiPick();
    assert.strictEqual(e.draftedIds.size, 108);
  });
});
console.log(`\n${passed} passed`);
