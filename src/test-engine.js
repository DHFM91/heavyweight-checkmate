// Run with: node test-engine.js
const vm = require('vm');
const makeEngine = require('./engine.js');
const E = makeEngine();

let failed = 0;
function test(name, fn) {
  const t = Date.now();
  try {
    fn();
    console.log('PASS ' + name + ' (' + (Date.now() - t) + 'ms)');
  } catch (e) {
    failed++;
    console.log('FAIL ' + name + ': ' + e.message);
  }
}
function eq(actual, expected, what) {
  const a = JSON.stringify(actual), x = JSON.stringify(expected);
  if (a !== x) throw new Error((what || 'value') + ' expected ' + x + ' got ' + a);
}
const sq = n => (8 - Number(n[1])) * 8 + 'abcdefgh'.indexOf(n[0]);

function perft(state, depth) {
  const moves = E.legalMoves(state);
  if (depth === 1) return moves.length;
  let n = 0;
  for (const m of moves) n += perft(E.apply(state, m), depth - 1);
  return n;
}
function play(state, ...list) {
  for (const s of list) {
    const m = E.legalMoves(state).find(m => m.from === sq(s.slice(0, 2)) && m.to === sq(s.slice(2, 4)) && m.promo === (s[4] || ''));
    if (!m) throw new Error('illegal test move ' + s);
    state = E.apply(state, m);
  }
  return state;
}

[
  ['startpos', undefined, [20, 400, 8902, 197281]],
  ['kiwipete', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -', [48, 2039, 97862]],
  ['endgame', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -', [14, 191, 2812, 43238]],
  ['promotions', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]]
].forEach(([name, f, counts]) => counts.forEach((n, i) =>
  test('perft ' + name + ' d' + (i + 1), () => eq(perft(E.newState(f), i + 1), n, 'nodes'))));

test('state is JSON, apply does not mutate, fen round trip', () => {
  const s = E.newState(), copy = JSON.stringify(s);
  const n = play(s, 'e2e4');
  eq(JSON.stringify(s), copy, 'original');
  eq(E.fen(n), 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1');
  eq(JSON.parse(JSON.stringify(n)), n);
});

test('en passant capSq, attackers, from filter', () => {
  const s = play(E.newState(), 'e2e4', 'a7a6', 'e4e5', 'd7d5');
  const m = E.legalMoves(s, sq('e5')).find(m => m.flag === 'ep');
  eq([m.to, m.capSq, m.captured], [sq('d6'), sq('d5'), 'p']);
  eq(E.san(s, m), 'exd6');
  eq(E.attackers(E.newState(), sq('f3'), 'w').sort(), [sq('e2'), sq('g2'), sq('g1')].sort());
});

test('fool\'s mate status and san', () => {
  let s = play(E.newState(), 'f2f3', 'e7e5', 'g2g4');
  const m = E.legalMoves(s).find(m => m.from === sq('d8') && m.to === sq('h4'));
  eq(E.san(s, m), 'Qh4#');
  s = E.apply(s, m);
  eq(E.status(s), 'checkmate');
  eq(E.inCheck(s), true);
  eq(E.inCheck(s, 'b'), false);
  [1, 2, 3].forEach(l => eq(E.best(s, l), null, 'best'));
});

test('san castling, disambiguation, promotion, check', () => {
  const s = E.newState('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  const names = E.legalMoves(s).map(m => E.san(s, m));
  ['O-O', 'O-O-O'].forEach(n => eq(names.includes(n), true, n));
  const t = E.newState('k7/4P3/8/8/8/8/4K3/R6R w - - 0 1');
  const tn = E.legalMoves(t).map(m => E.san(t, m));
  ['Rad1', 'Rhd1+', 'Rhb1#', 'Rxa8', 'e8=Q+', 'e8=N+'].forEach(n => eq(tn.includes(n), true, n));
});

test('stalemate', () => eq(E.status(E.newState('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')), 'stalemate'));
test('50-move and material draws', () => {
  eq(E.status(E.newState('4k3/8/8/8/8/8/8/R3K3 w - - 100 80')), 'draw50');
  eq(E.status(E.newState('4k3/8/8/8/8/8/8/4KN2 w - - 0 1')), 'drawMaterial');
  eq(E.status(E.newState('4k3/8/8/8/8/8/8/4K3 w - - 0 1')), 'drawMaterial');
  eq(E.status(E.newState('2b1k3/8/8/8/8/8/8/2B1K3 w - - 0 1')), 'play');
  eq(E.status(E.newState('1b2k3/8/8/8/8/8/8/2B1K3 w - - 0 1')), 'drawMaterial');
});
test('threefold repetition', () => {
  let s = E.newState();
  const cycle = ['g1f3', 'g8f6', 'f3g1', 'f6g8'];
  s = play(s, ...cycle);
  eq(E.status(s), 'play');
  s = play(s, ...cycle);
  eq(E.status(s), 'draw3');
});

const mates = [
  '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
  'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
  '3r2k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1',
  'k7/2P5/1K6/8/8/8/8/8 w - - 0 1'
];
[4, 5].forEach(level => test('mate in 1 at level ' + level, () => {
  for (const f of mates) for (let i = 0; i < 3; i++) {
    const s = E.newState(f);
    eq(E.status(E.apply(s, E.best(s, level))), 'checkmate', f);
  }
}));

test('level 5 respects time budget', () => {
  const s = E.newState('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1');
  const t = Date.now();
  E.best(s, 5);
  const ms = Date.now() - t;
  console.log('  level 5 took ' + ms + 'ms');
  if (ms > 2000) throw new Error('took ' + ms);
});
test('level 4 speed', () => {
  const s = E.newState('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1');
  const t = Date.now();
  E.best(s, 4);
  console.log('  level 4 took ' + (Date.now() - t) + 'ms');
});

// Full games; every chosen move must be in the legal list.
function game(white, black, opts) {
  let s = E.newState(), plies = 0, st = E.status(s);
  while ((st === 'play' || st === 'check') && plies < 600) {
    const before = JSON.stringify(s);
    const m = E.best(s, s.turn === 'w' ? white : black, opts);
    const ok = E.legalMoves(s).some(x => JSON.stringify(x) === JSON.stringify(m));
    if (!ok) throw new Error('illegal move ' + JSON.stringify(m) + ' at ' + E.fen(s));
    E.san(s, m);
    if (JSON.stringify(s) !== before) throw new Error('state mutated');
    s = E.apply(s, m);
    if (s.b.filter(p => p === 'K').length !== 1 || s.b.filter(p => p === 'k').length !== 1) throw new Error('king lost');
    plies++;
    st = E.status(s);
  }
  console.log('  ' + white + ' vs ' + black + ': ' + st + ' after ' + plies + ' plies');
  return st;
}
[[1, 1], [1, 1], [1, 1], [2, 1], [1, 2], [2, 2]].forEach(([w, b], i) =>
  test('AI game ' + (i + 1) + ' L' + w + ' v L' + b, () => game(w, b)));
[[3, 2], [3, 3]].forEach(([w, b]) =>
  test('AI game L' + w + ' v L' + b + ' (100ms per level 3 move)', () => game(w, b, { timeMs: 100 })));

// Level 0 (very easy).
[[0, 0], [0, 0], [0, 1], [1, 0]].forEach(([w, b], i) =>
  test('level 0 game ' + (i + 1) + ' L' + w + ' v L' + b, () => game(w, b)));
test('level 0 is not treated as a missing level', () => {
  // Level 0 overlooks this mate most of the time; the default level would not.
  const s = E.newState(mates[0]);
  let found = 0;
  for (let i = 0; i < 100; i++) if (E.status(E.apply(s, E.best(s, 0))) === 'checkmate') found++;
  if (found > 45) throw new Error('mated ' + found + ' times in 100');
});
test('level 0 plays the only legal move, even a mate', () => {
  // White is in check and the one way out, Rxe1, is mate.
  const s = E.newState('3rkr2/3p1p2/8/8/8/8/5PPP/R3r1K1 w - - 0 1');
  const legal = E.legalMoves(s);
  eq(legal.length, 1, 'legal moves');
  eq(E.status(E.apply(s, legal[0])), 'checkmate');
  for (let i = 0; i < 50; i++) eq(E.best(s, 0), legal[0]);
});
test('level 0 returns null when mated or stalemated', () => {
  eq(E.best(play(E.newState(), 'f2f3', 'e7e5', 'g2g4', 'd8h4'), 0), null);
  eq(E.best(E.newState('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'), 0), null);
});
test('level 0 speed', () => {
  const s = E.newState('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1');
  const t = Date.now();
  for (let i = 0; i < 20; i++) E.best(s, 0);
  const ms = (Date.now() - t) / 20;
  if (ms > 100) throw new Error('took ' + ms + 'ms per move');
});

test('works when rebuilt from source text (worker blob)', () => {
  const ctx = vm.createContext({});
  const F = vm.runInContext('(' + makeEngine.toString() + ')()', ctx);
  eq(F.legalMoves(F.newState()).length, 20);
  eq(!!F.best(F.newState(), 2), true);
});

console.log(failed ? failed + ' FAILED' : 'ALL PASSED');
process.exit(failed ? 1 : 0);
