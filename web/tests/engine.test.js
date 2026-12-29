// Same 9 tests as backend/tests in the original repo, ported to Node. Run: node fantasy/tests/engine.test.js
const assert = require('assert');
const F = require('../engine.js');
const ROWS = require('../data/players_2024.js');
const fs = require('fs');
const SCENES = require('../scenes.js');
const MUSIC = require('../music.js');
const TEAMS = require('../teams.js');
const SEASONS = require('../data/seasons.js');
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
test('a pick remembers the best other player for that slot', () => {
  const ps = two(), [a, b] = ps, RB = [P('A', 'RB', 'KC', 50), P('B', 'RB', 'KC', 80), P('C', 'RB', 'KC', 20)];
  const g = new F.GameEngine(ps, { KC: [...RB, P('Q', 'QB', 'KC', 300)] }, { pickOrder: [a, b, a, b] });
  const pick = (p, slot) => { g.rollTeam(); g.makePick(p, slot); return g.log.at(-1).next; };
  assert.strictEqual(pick(RB[0], 'RB1').name, 'B'); // passed up someone better
  assert.strictEqual(pick(RB[1], 'FLEX').name, 'C'); // A is gone and a QB can't play FLEX
  assert.strictEqual(pick(RB[2], 'RB2'), null);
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
test('default names follow the Human/CPU switch, typed names stay', () => {
  const seats = [{ name: 'You', ai: false }, { name: 'CPU 1', ai: true }, { name: 'Maya', ai: true }, { name: '', ai: true }];
  const names = () => { F.fillDefaultNames(seats); return seats.map(s => s.name); };
  assert.deepStrictEqual(names(), ['You', 'CPU 1', 'Maya', 'CPU 3']);
  seats[1].ai = seats[2].ai = false;
  assert.deepStrictEqual(names(), ['Player 1', 'Player 2', 'Maya', 'CPU 1']);
  seats[1].ai = seats[2].ai = true;
  assert.deepStrictEqual(names(), ['You', 'CPU 1', 'Maya', 'CPU 3']);
});
test('every team has its own roll animation, logo and props', () => {
  assert.deepStrictEqual(Object.keys(SCENES.SCENES).sort(), Object.keys(TEAMS).sort());
  Object.keys(TEAMS).forEach(t => assert.ok(fs.existsSync(`${__dirname}/../logos/${t}.webp`), t));
  Object.keys(TEAMS).forEach(t => assert.ok(SCENES.LAND[t] > 0, t)); // without this the reveal would never end on time
  SCENES.PROPS.forEach(p => assert.ok(fs.existsSync(`${__dirname}/../props/${p}.webp`), p));
});
test('text is readable in every team\'s colors', () => {
  Object.entries(TEAMS).forEach(([t, [, , , base, accent]]) => {
    const c = F.teamTheme(base, accent);
    const check = (text, on) => assert.ok(F.contrast(text, on) >= 4.5, `${t}: ${text} on ${on} is ${F.contrast(text, on).toFixed(2)}`);
    [c['--bg'], c['--panel'], c['--panel2']].forEach(on => { check('#EEF3EF', on); check(c['--mute'], on); check(accent, on); });
    check('#06120B', accent);
  });
});

// review on the results screen
test('review finds the best and worst pick and the one that got away', () => {
  const [a, b] = two(), T = { KC: [], SF: [] };
  Object.entries({ QB: 1, RB: 3, WR: 2, TE: 1, DST: 1, K: 1 }).forEach(([pos, n]) => { for (let i = 0; i < n; i++) T.KC.push(P(pos + i, pos, 'KC', 100 + i)); });
  const star = P('Star', 'QB', 'KC', 400), rival = P('Rival', 'RB', 'KC', 999), slots = ['RB1', 'QB', 'RB2', 'FLEX', 'WR1', 'WR2', 'TE', 'DST', 'K'];
  T.KC.push(star, rival);
  const e = new F.GameEngine([a, b], T, { pickOrder: [b].concat(Array(9).fill(a)) });
  const take = (p, s) => { e.rolledTeam = 'KC'; e.makePick(p, s); };
  take(rival, 'RB1'); // gone before A's first roll, so A never passed on him
  slots.forEach(s => take(T.KC.find(p => !e.draftedIds.has(p.id) && p !== star && a.roster.eligibleSlotsFor(p).includes(s)), s));
  const r = e.review(a);
  assert.deepStrictEqual([r.best.points, r.worst.player.name, r.missed.player.name, r.missed.slot, r.missed.got.name, r.missed.cost], [102, 'RB0', 'Star', 'QB', 'QB0', 300]);
  assert.strictEqual(r.bestTotal, 904 + 300); // everyone they took, with Star in place of QB0
  assert.strictEqual(r.grade, 'C');
});
test('worst pick is judged against its own position, not raw points', () => {
  const [a] = two(), team = (t, pts) => ['QB', 'RB', 'RB', 'WR', 'WR', 'TE', 'WR', 'DST', 'K'].map((x, i) => P(t + i, x, t, pts[x]));
  const mine = team('KC', { QB: 200, RB: 250, WR: 250, TE: 150, DST: 80, K: 100 });
  const e = new F.GameEngine([a], { KC: mine, SF: team('SF', { QB: 400, RB: 250, WR: 250, TE: 150, DST: 80, K: 100 }) }, { pickOrder: Array(9).fill(a) });
  mine.forEach(p => { e.rolledTeam = 'KC'; e.makePick(p, a.roster.eligibleSlotsFor(p)[0]); });
  const { worst: w, steal } = e.review(a);
  assert.strictEqual(steal.diff, 0); // everyone else is exactly typical
  assert.deepStrictEqual([w.player.position, w.diff], ['QB', -100]); // the defense scored less, but a normal amount for a defense
});
test('a draft with nothing better on any roll has no miss and gets an A', () => {
  const [a] = two(), pos = ['QB', 'RB', 'RB', 'WR', 'WR', 'TE', 'WR', 'DST', 'K'];
  const e = new F.GameEngine([a], { KC: pos.map((x, i) => P('P' + i, x, 'KC', 10)) }, { pickOrder: Array(9).fill(a) });
  while (!e.isComplete()) e.makeAiPick();
  const r = e.review(a);
  assert.deepStrictEqual([r.missed, r.share, r.grade], [null, 1, 'A']); // perfect, but no pick beats another team, so not an S
});
test('an S needs nearly every point and no weak pick', () => {
  const pos = ['QB', 'RB', 'RB', 'WR', 'WR', 'TE', 'WR', 'DST', 'K'], team = (t, pts) => pos.map((x, i) => P(t + i, x, t, x === 'QB' && pts === 100 ? qb : pts));
  let qb = 100;
  const grade = extra => {
    const [a] = two(), T = { KC: team('KC', 100), SF: team('SF', 50), LA: team('LA', 50), GB: team('GB', 90) };
    if (extra) T.KC.push(P('Passed', 'QB', 'KC', qb + extra));
    const e = new F.GameEngine([a], T, { pickOrder: Array(9).fill(a) });
    T.KC.slice(0, 9).forEach(p => { e.rolledTeam = 'KC'; e.makePick(p, a.roster.eligibleSlotsFor(p)[0]); });
    const r = e.review(a);
    return [r.grade, r.weak.player.position, r.weak.beat, r.weak.of];
  };
  assert.deepStrictEqual(grade(0), ['S', 'QB', 3, 4]);
  assert.deepStrictEqual(grade(20), ['S', 'QB', 3, 4]); // 900 of 920 is still over 97%
  assert.strictEqual(grade(30)[0], 'A'); // 900 of 930 is not
  qb = 80;
  assert.deepStrictEqual(grade(0), ['A', 'QB', 2, 4]); // every point, but the QB beats only half the teams
});
test('best possible total matches trying every combination', () => {
  let seed = 7; const rng = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let game = 0; game < 6; game++) {
    const T = {};
    ['KC', 'SF', 'LA', 'GB'].forEach(t => { T[t] = ['QB', 'RB', 'RB', 'WR', 'WR', 'TE', 'DST', 'K'].map((x, i) => P(t + i, x, t, Math.round(rng() * 300))); });
    const ps = two(), e = new F.GameEngine(ps, T, { rng });
    while (!e.isComplete()) { const o = e.rollTeam().options, p = o[Math.floor(rng() * o.length)]; e.makePick(p, e.currentParticipant().roster.eligibleSlotsFor(p)[0]); }
    ps.forEach(who => {
      const gone = new Set(), rolls = [];
      e.log.forEach(x => { if (x.participant !== who) gone.add(x.player.id); else rolls.push(T[x.team].filter(p => !gone.has(p.id))); });
      const memo = {};
      const go = (i, roster, used) => {
        if (i === 9) return 0;
        const key = i + Object.keys(roster.slots).filter(s => roster.slots[s]).join() + [...used].sort();
        if (key in memo) return memo[key];
        let top = -Infinity;
        rolls[i].forEach(p => { if (!used.has(p.id)) roster.eligibleSlotsFor(p).forEach(s => {
          roster.slots[s] = p; used.add(p.id);
          top = Math.max(top, p.points + go(i + 1, roster, used));
          roster.slots[s] = null; used.delete(p.id);
        }); });
        return memo[key] = top;
      };
      assert.strictEqual(e.review(who).bestTotal, go(0, new F.Roster(), new Set()));
    });
  }
});

// past years (same cases as backend/tests/test_loader.py)
const from = years => F.loadPlayersByTeam(F.rowsForYears(SEASONS, years));
const find = (teams, name) => Object.values(teams).flat().filter(p => p.name === name).sort((a, b) => a.season - b.season).map(p => [p.team, p.points, p.season]);
const ALL = [...new Set(SEASONS.flatMap(p => p[1].map(s => s[0])))].sort();
test('every season is its own pick', () => {
  assert.deepStrictEqual(find(from([2011, 2021]), 'Tom Brady'), [['NE', 366.3, 2011], ['TB', 374.7, 2021]]);
  assert.deepStrictEqual(find(from([1999, 2025]), 'Tom Brady'), []);
  const ids = Object.values(from(ALL)).flat().map(p => p.id);
  assert.strictEqual(new Set(ids).size, ids.length);
});
test('players carry their season and photo id from both data files', () => {
  const warner = from([1999]).LA.find(p => p.name === 'Kurt Warner');
  assert.deepStrictEqual([warner.season, warner.photo], [1999, 1682]);
  const live = Object.values(F.loadPlayersByTeam(require('../players.js'))).flat();
  assert.ok(live.every(p => p.season === null && (p.photo === null || Number.isInteger(p.photo))));
  assert.ok(live.filter(p => p.photo).length > live.length * 0.8);
});
test('every photo is one of the three kinds, and Wikipedia photos name an author and license', () => {
  SEASONS.forEach(([name, , photo]) => {
    if (Array.isArray(photo)) assert.ok(photo.length === 4 && photo[0] && photo[1] && photo[2] && /^(https:|$)/.test(photo[3]), name);
    else assert.ok(photo == null || Number.isInteger(photo) || /^(private|upload)\/\w+$/.test(photo), name);
  });
});
test('drafting one season leaves the others', () => {
  const [a] = two();
  const warner = from([1999, 2000]).LA.filter(p => p.name === 'Kurt Warner');
  const e = new F.GameEngine([a], { LA: warner }, { pickOrder: [a, a] });
  e.rollTeam(); e.makePick(warner[0], 'QB');
  a.roster.slots.QB = null;
  assert.deepStrictEqual(e.optionsFor('LA'), [warner[1]]);
});
test('missing 1999 game is included', () => {
  assert.deepStrictEqual(find(from([1999]), 'Kurt Warner'), [['LA', 319.3, 1999]]);
});
test('every player who scored is in a season', () => {
  assert.strictEqual(F.rowsForYears(SEASONS, [1999]).length, 572);
  assert.strictEqual(Object.keys(from(ALL)).length, 32);
});
test('12-player draft completes in every single year and all time', () => {
  ALL.map(y => [y]).concat([ALL]).forEach(years => {
    const ps = Array.from({ length: 12 }, (_, i) => F.createParticipant('p' + i, 'P' + i, true));
    const e = new F.GameEngine(ps, from(years));
    while (!e.isComplete()) e.makeAiPick();
    assert.strictEqual(e.draftedIds.size, 108);
  });
});

// game modes
test('rookies are real first-year players, and every defense stays', () => {
  const rows = F.rowsForMode(F.rowsForYears(SEASONS, ALL), 'rookies'), years = n => rows.filter(r => r[0] === n).map(r => r[6]);
  assert.deepStrictEqual(years('Puka Nacua'), [2023]);
  assert.deepStrictEqual(years('Tony Romo'), []); // a rookie in 2003, but he first scored in 2006
  assert.strictEqual(rows.filter(r => r[1] === 'DST' && r[6] === 2025).length, 32);
  const live = F.rowsForMode(require('../players.js'), 'rookies');
  assert.ok(live.length < 200); // how many depends on the day
});
test('all stars are each season\'s top scorers', () => {
  const all = F.rowsForYears(SEASONS, [2007, 2020]), stars = F.rowsForMode(all, 'stars');
  assert.strictEqual(stars.length, 2 * 96);
  const rbs = all.filter(r => r[1] === 'RB' && r[6] === 2007).map(r => r[3]).sort((a, b) => b - a);
  assert.strictEqual(Math.min(...stars.filter(r => r[1] === 'RB' && r[6] === 2007).map(r => r[3])), rbs[23]);
});
test('a mode with few players still finishes with as many people as it allows', () => {
  [['stars', [2020]], ['rookies', [2017]], ['rookies', [2024, 2025]], ['stars', ALL]].forEach(([mode, years]) => {
    const rows = F.rowsForMode(F.rowsForYears(SEASONS, years), mode), n = Math.min(12, F.mostPlayers(rows));
    assert.ok(n >= 2, mode + years);
    for (let i = 0; i < 20; i++) {
      const e = new F.GameEngine(Array.from({ length: n }, (_, i) => F.createParticipant('p' + i, 'P' + i, true)), F.loadPlayersByTeam(rows));
      while (!e.isComplete()) { const o = e.rollTeam().options, p = o[Math.floor(Math.random() * o.length)], s = e.currentParticipant().roster.eligibleSlotsFor(p); e.makePick(p, s[s.length - 1]); }
    }
  });
  assert.strictEqual(F.mostPlayers(F.rowsForMode(F.rowsForYears(SEASONS, [2020]), 'stars')), 6);
});
test('one per team never gives anyone two players from a team', () => {
  for (let i = 0; i < 20; i++) {
    const ps = Array.from({ length: 12 }, (_, i) => F.createParticipant('p' + i, 'P' + i, true));
    const e = new F.GameEngine(ps, load(), { oneTeam: true });
    while (!e.isComplete()) e.makeAiPick();
    ps.forEach(p => assert.strictEqual(new Set(Object.values(p.roster.slots).map(x => x.team)).size, 9));
  }
});

// daily challenge
test('a day always gives the same challenge, and every roll comes up as set', () => {
  const seen = new Set(), years = new Set();
  for (let i = 0; i < 400; i++) {
    const day = new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10), d = F.dailyChallenge(day, SEASONS);
    if (i < 20) assert.deepStrictEqual(F.dailyChallenge(day, SEASONS), d);
    assert.strictEqual(new Set(d.rolls).size, 9);
    seen.add(d.year + d.rolls.join()); years.add(d.year);
    if (i % 8) continue;
    const e = new F.GameEngine([F.createParticipant('a', 'A', false)], from([d.year]), { rolls: d.rolls });
    while (!e.isComplete()) { const o = e.rollTeam().options, p = o[Math.floor(Math.random() * o.length)]; e.makePick(p, e.currentParticipant().roster.eligibleSlotsFor(p)[0]); }
    assert.deepStrictEqual(e.log.map(x => x.team), d.rolls);
  }
  assert.strictEqual(seen.size, 400);
  assert.strictEqual(years.size, ALL.length);
});

// search by name
test('search forgives spelling, accents, periods, suffixes and short first names', () => {
  const names = ['Amon-Ra St. Brown', 'Odell Beckham Jr.', "Ja'Marr Chase", 'Patrick Mahomes', 'A.J. Brown', 'José Núñez', 'Jaxon Smith-Njigba', 'Kansas City Chiefs D/ST'];
  const one = { 'amon ra st brown': 0, 'St. Brown': 0, 'odell beckham': 1, 'Beckham Jr': 1, 'jamarr chase': 2, 'Mahmoes': 3, 'Pat Mahomes': 3, 'P Mahomes': 3, 'AJ Brown': 4, 'jose nunez': 5, 'smith njigba': 6, 'Njigba': 6, 'Chiefs': 7, 'defense': 7, 'D/ST': 7, 'Chiefs defense': 7 };
  Object.entries(one).forEach(([q, i]) => assert.deepStrictEqual(F.searchNames(names, q), [names[i]], q));
  assert.deepStrictEqual(F.searchNames(names, 'brown'), [names[0], names[4]]);
});
test('search gives nothing away before a whole last name', () => {
  const names = [...new Set(SEASONS.map(p => p[0]))];
  ['', ' ', 'm', 'mah', 'maho', 'patrick', '...', 'zzzzzz'].forEach(q => assert.ok(!F.searchNames(names, q).some(n => /Mahomes/.test(n)), q));
  assert.deepStrictEqual(F.searchNames(names, 'mahomes'), ['Patrick Mahomes']);
});
test('suggestions start at 3 letters and match first or last names', () => {
  const names = ['Patrick Mahomes', 'Amon-Ra St. Brown', "Ja'Marr Chase", 'Travis Kelce', 'Kansas City Chiefs D/ST'];
  const want = { '': [], pa: [], pat: [0], mah: [0], 'pat mah': [0], 'patrick m': [0], 'st.': [], 'st b': [1], 'amon-ra': [1], amonra: [1], jama: [2], cha: [2], 't kel': [3], def: [4], defe: [4], defense: [4], chiefs: [4], 'd/st': [4], Mahmoes: [0], kle: [], zzz: [] };
  Object.entries(want).forEach(([q, is]) => assert.deepStrictEqual(F.suggestNames(names, q), is.map(i => names[i]), q));
  assert.deepStrictEqual(F.suggestNames(['Tyler Johnson', 'Tyron Johnson', 'Ty Johnson'], 'ty johnson')[0], 'Ty Johnson');
});
test('every player can be found by their own full name', () => {
  Object.values(from(ALL)).forEach(team => {
    const on = [...new Set(team.map(p => p.name))];
    on.forEach(n => assert.ok(F.searchNames(on, n).includes(n), n));
  });
});
test('every team has music it can play', () => {
  assert.deepStrictEqual(Object.keys(MUSIC.TEAMS).sort(), Object.keys(TEAMS).sort());
  Object.entries(MUSIC.TEAMS).forEach(([t, m]) => {
    assert.ok(MUSIC.INST[m.inst] && (!m.top || MUSIC.INST[m.top]), t);
    (m.tag || '').split(' ').forEach(n => assert.ok(n === '' || n === '.' || Number.isInteger(+n), t + ' ' + n));
    assert.ok(m.key > 0 && m.chord.length && (m.fx || m.animal), t);
  });
});
test('teams with an animal have its sound', () => {
  const animals = 'ARI ATL BAL BUF CAR CHI CIN DEN DET HOU IND JAX LA MIA PHI SEA'.split(' ');
  assert.deepStrictEqual(Object.keys(MUSIC.TEAMS).filter(t => MUSIC.TEAMS[t].animal).sort(), animals);
  const clips = fs.readFileSync(__dirname + '/../animals.js', 'utf8').match(/^  \w+(?=: ')/gm).map(n => n.trim());
  const used = animals.map(t => MUSIC.TEAMS[t].animal[0]);
  assert.deepStrictEqual(used.slice().sort(), clips.filter(n => !['door', 'stomp', 'fist'].includes(n)).concat('cardinal').sort()); // each team has its own, and only the cardinal is made in code
});

test('a re-roll never lands on the same team and is used up', () => {
  for (let i = 0; i < 25; i++) {
    const g = new F.GameEngine(two(), load(), { shuffle: false, rng: Math.random });
    while (g.currentParticipant().isAi) g.makeAiPick();
    const first = g.rollTeam().team, who = g.currentParticipant();
    assert.strictEqual(g.rerollsLeft(who), 1);
    g.reroll();
    assert.notStrictEqual(g.rollTeam().team, first);
    assert.strictEqual(g.rerollsLeft(who), 0);
    assert.throws(() => g.reroll(), /no re-rolls left/);
  }
});
test('three re-rolls in one turn give four different teams, and coming back keeps them used', () => {
  const store = {}, code = fs.readFileSync(__dirname + '/../resume.js', 'utf8');
  const open = back => {
    const H = {}, R = { hooks: H, addLog() {}, toast() {}, setup: { players: [1, 2], rerolls: 3 } };
    R.startGame = () => { R.G = new F.GameEngine(two(), load(), { rng: H.rng(), rerolls: R.setup.rerolls }); H.start(R.G); };
    const localStorage = { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
    new Function('window', 'localStorage', 'RND_KEY', code)({ RND: R, RND_SPORT: 'nfl' }, localStorage, k => k);
    if (back) R.resume.go(); else R.startGame();
    while (R.G.currentParticipant().isAi) R.G.makeAiPick();
    return R;
  };
  let R = open(false);
  const me = R.G.currentParticipant(), seen = [R.G.rollTeam().team];
  R.hooks.roll(seen[0], me);
  for (let i = 0; i < 3; i++) { R.G.reroll(); R.hooks.reroll(me); seen.push(R.G.rollTeam().team); }
  assert.strictEqual(new Set(seen).size, 4);
  R = open(true);
  assert.strictEqual(R.G.rerollsLeft(R.G.currentParticipant()), 0);
  assert.strictEqual(R.G.rollTeam().team, seen[3]);
  const p = R.G.optionsFor(seen[3])[0], cur = R.G.currentParticipant();
  R.G.makePick(p, cur.roster.eligibleSlotsFor(p)[0]); R.hooks.pick(R.G.log[R.G.log.length - 1], cur);
  assert.deepStrictEqual(R.G.thrown, []); // the next turn starts clean
  assert.ok(open(true).G.draftedIds.has(p.id));
});
test('no re-rolls when the game gives none', () => {
  const g = new F.GameEngine(two(), load(), { rerolls: 0 });
  while (g.currentParticipant().isAi) g.makeAiPick();
  g.rollTeam();
  assert.strictEqual(g.rerollsLeft(g.currentParticipant()), 0);
});
test('coming back to a draft keeps a used re-roll used, however often you refresh', () => {
  const store = {}, code = fs.readFileSync(__dirname + '/../resume.js', 'utf8');
  // a fresh page: loads resume.js, starts the draft (or goes back to the saved one) and returns its engine
  const open = back => {
    const H = {}, R = { hooks: H, addLog() {}, toast() {}, setup: { players: [1, 2] } };
    R.startGame = () => { R.G = new F.GameEngine(two(), load(), { rng: H.rng(), pickOrder: null }); H.start(R.G); };
    const localStorage = { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
    new Function('window', 'localStorage', 'RND_KEY', code)({ RND: R, RND_SPORT: 'nfl' }, localStorage, k => k);
    if (back) R.resume.go(); else R.startGame();
    while (R.G.currentParticipant().isAi) R.G.makeAiPick();
    return R;
  };
  const roll = R => { const t = R.G.rollTeam().team; R.hooks.roll(t, R.G.currentParticipant()); return t; };
  let R = open(false);
  const me = R.G.currentParticipant(), first = roll(R);
  R.G.reroll(); R.hooks.reroll(me);
  const second = R.G.rollTeam().team;
  assert.notStrictEqual(second, first);
  for (let i = 0; i < 3; i++) {
    R = open(true);
    assert.strictEqual(R.G.rerollsLeft(R.G.currentParticipant()), 0);
    if (i) assert.strictEqual(roll(R), second); // the first time, refresh again before rolling
  }
  const p = R.G.optionsFor(second)[0], cur = R.G.currentParticipant();
  R.G.makePick(p, cur.roster.eligibleSlotsFor(p)[0]);
  R.hooks.pick(R.G.log[R.G.log.length - 1], cur);
  assert.ok(open(true).G.draftedIds.has(p.id)); // and the finished pick still replays
});
test('a weekly draft you come back to keeps its picks, skips teams that kicked off, and is finished for you when too few are left', () => {
  const store = {}, code = fs.readFileSync(__dirname + '/../resume.js', 'utf8');
  let shut = null;
  const open = back => {
    const H = { shut: () => shut }, R = { hooks: H, addLog() {}, toast() {}, setup: { players: [{ name: 'You', ai: false }], weekly: { id: 'w16' } } };
    R.startGame = () => { R.G = new F.GameEngine([F.createParticipant('a', 'You', false)], load(), { rng: H.rng(), pickOrder: null }); H.start(R.G); };
    const localStorage = { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
    new Function('window', 'localStorage', 'RND_KEY', code)({ RND: R, RND_SPORT: 'nfl' }, localStorage, k => k);
    if (back) R.resume.go(true); else R.startGame();
    return R;
  };
  const human = R => { while (R.G.currentParticipant().isAi) R.G.makeAiPick(); };
  const pick = R => {
    human(R);
    const cur = R.G.currentParticipant(), team = R.G.rollTeam().team;
    R.hooks.roll(team, cur);
    const p = R.G.optionsFor(team)[0];
    R.G.makePick(p, cur.roster.eligibleSlotsFor(p)[0]);
    R.hooks.pick(R.G.log[R.G.log.length - 1], cur);
  };
  const ids = R => R.G.log.map(e => e.player.id).join();
  let R = open(false);
  pick(R); pick(R); human(R);
  assert.ok(store['rnd-weekly-draft-v1'] && !store['rnd-resume-v1']); // a normal saved draft is left alone
  assert.strictEqual(R.resume.saved(true).week, 'w16');
  const before = ids(R), teams = Object.keys(R.G.playersByTeam), gone = teams.slice(0, teams.length - 8);
  shut = { teams: gone, late: false };
  R = open(true); human(R);
  assert.strictEqual(ids(R), before);
  const n = R.G.log.length;
  pick(R); pick(R); human(R);
  R.G.log.slice(n).forEach(e => assert.ok(!gone.includes(e.team), e.team));
  const later = ids(R);
  R = open(true); human(R);
  assert.strictEqual(ids(R), later); // picks made after teams dropped out replay too
  shut = { teams, late: true };
  R = open(true);
  assert.ok(R.G.isComplete());
  assert.ok(ids(R).startsWith(later));
  R.hooks.finish(R.G.standings());
  assert.ok(!store['rnd-weekly-draft-v1']);
  // one from when weekly drafts had CPUs isn't offered, under either name it was saved
  store['rnd-weekly-draft-v1'] = store['rnd-resume-v1'] = JSON.stringify({ sport: 'nfl', moves: [], setup: { players: [{ name: 'You', ai: false }, { name: 'CPU 1', ai: true }], weekly: { id: 'w16' } } });
  assert.strictEqual(R.resume.saved(true), null);
  assert.strictEqual(R.resume.saved(), null);
});
test('every CPU level finishes a legal draft', () => {
  ['easy', 'normal', 'hard'].forEach(cpu => {
    const ps = [F.createParticipant('a', 'A', true), F.createParticipant('b', 'B', true), F.createParticipant('c', 'C', true)];
    const g = new F.GameEngine(ps, load(), { cpu });
    while (!g.isComplete()) g.makeAiPick();
    ps.forEach(p => assert.ok(p.roster.isFull(), cpu));
    assert.strictEqual(new Set(g.log.map(e => e.player.id)).size, 27, cpu);
  });
});
test('the CPU never calls a pick a negative number better', () => {
  let below = 0;
  for (let i = 0; i < 20; i++) {
    const g = new F.GameEngine([0, 1, 2, 3].map(n => F.createParticipant('p' + n, 'P' + n, true)), load(), { cpu: i % 2 ? 'hard' : 'normal' });
    while (!g.isComplete()) g.makeAiPick();
    g.log.forEach(e => { assert.ok(!/-[\d.]+ better/.test(e.why), e.why); if (/usually gets more/.test(e.why)) below++; });
  }
  assert.ok(below > 0, 'no pick was below the usual, so nothing was checked');
});
test('the same seed gives every phone the same draft', () => {
  const seeded = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const run = () => { const ps = [F.createParticipant('a', 'A', true), F.createParticipant('b', 'B', true)]; const g = new F.GameEngine(ps, load(), { rng: seeded(42), cpu: 'easy' }); while (!g.isComplete()) g.makeAiPick(); return g.log.map(e => e.player.id).join(); };
  assert.strictEqual(run(), run());
});
test('the NBA week runs Monday to Sunday, ends after the last West Coast game, and has an id the database rules take', () => {
  const src = fs.readFileSync(__dirname + '/../weekly.js', 'utf8'), from = src.indexOf('  function nbaWeek('), to = src.indexOf('  function loadNbaWeek(');
  const nbaWeek = new Function('window', 'DAY', src.slice(from, to) + 'return nbaWeek;')({ FNG_DATA: { season: 2026 } }, 86400000);
  const at = t => { const w = nbaWeek(Date.parse(t)); return [new Date(w.monday).toISOString().slice(0, 10), w.id, w.label].join(' '); };
  assert.strictEqual(at('2026-12-25T20:00Z'), '2026-12-21 2026-4-52 Week 10');
  assert.strictEqual(at('2026-12-28T06:00Z'), '2026-12-21 2026-4-52 Week 10'); // Sunday's late game is still on
  assert.strictEqual(at('2026-12-28T11:00Z'), '2026-12-28 2026-4-53 Week 11');
  assert.strictEqual(at('2027-01-04T12:00Z'), '2027-01-04 2027-4-1 Week 12');
  for (let t = Date.parse('2026-10-01T12:00Z'), last = ''; t < Date.parse('2030-01-01'); t += 7 * 86400000) {
    const id = nbaWeek(t).id;
    assert.ok(/^20[0-9][0-9]-[1-4]-[0-9]{1,2}$/.test(id) && id !== last, id);
    last = id;
  }
});
test('what if: a real single swap, worth what it says', () => {
  let found = 0;
  for (let i = 0; i < 40; i++) {
    let seed = i + 1; const rng = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const [a, b] = two(), g = new F.GameEngine([a, b], load(), { rng, cpu: 'easy' });
    while (!g.isComplete()) g.makeAiPick();
    const w = g.whatIf(a); if (!w) continue; found++;
    const left = Object.values(a.roster.slots).filter(p => p !== w.got).concat(w.player);
    const r = new F.Roster(), order = { FLEX: 1 };
    left.sort((x, y) => F.ELIGIBLE_SLOTS[x.position].length - F.ELIGIBLE_SLOTS[y.position].length).forEach(p => r.assign(p, r.eligibleSlotsFor(p)[0]));
    assert.ok(r.isFull()); assert.ok(Math.abs(r.totalPoints() - a.roster.totalPoints() - w.gain) < 0.11); assert.ok(!g.draftedIds.has(w.player.id));
  }
  assert.ok(found > 20, 'found ' + found);
});
test('beat my draft: same teams, and nobody the others already had', () => {
  const [a, b] = two(), g = new F.GameEngine([a, b], load(), {}); while (!g.isComplete()) g.makeAiPick();
  const mine = g.log.filter(e => e.participant === a), rolls = mine.map(e => e.team), gone = mine.map((e, i) => g.log.filter(x => x.participant === b && x.pick < e.pick && (!i || x.pick > mine[i - 1].pick)).map(x => x.player.id));
  const c = F.createParticipant('c', 'C', false), h = new F.GameEngine([c], load(), { rolls, gone, rerolls: 0 });
  mine.forEach(e => { h.rollTeam(); assert.strictEqual(h.rolledTeam, e.team); h.makePick(h.optionsFor(e.team).find(p => p.id === e.player.id), e.slot); });
  assert.strictEqual(c.roster.totalPoints(), a.roster.totalPoints());
  assert.strictEqual(h.review(c).bestTotal, g.review(a).bestTotal); assert.strictEqual(h.review(c).grade, g.review(a).grade);
});
test('optionsFor someone else goes by their open spots, not those of whoever is picking', () => {
  const [a, b] = two(), g = new F.GameEngine([a, b], load(), {}); g.rollTeam();
  const mine = g.pickOrder[1], t = g.rolledTeam, before = g.optionsFor(t, mine), qb = Object.values(g.playersByTeam).flat().find(p => p.position === 'QB' && p.team !== t);
  assert.deepStrictEqual(before, g.optionsFor(t));
  mine.roster.assign(qb, 'QB');
  assert.ok(before.some(p => p.position === 'QB') && !g.optionsFor(t, mine).some(p => p.position === 'QB'));
  assert.deepStrictEqual(g.optionsFor(t), before); assert.strictEqual(g.rolledTeam, t);
});
console.log(`\n${passed} passed`);
