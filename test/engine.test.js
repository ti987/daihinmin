const test = require('node:test'), assert = require('node:assert');
const E = require('../js/engine.js');
const J = E.JOKER;
// 'S3 H10 JK' -> ids
const c = str => str.split(' ').map(t => (t === 'JK' ? J : E.RANKS.indexOf(t.slice(1)) * 4 + 'SHDC'.indexOf(t[0])));
const ok = (a, b, rev) => E.beats(E.classify(c(a)), b && E.classify(c(b)), rev);
function rig(hands, over = {}) {
  const s = E.newGame(() => 0.5);
  s.players.forEach((p, i) => { p.hand = c(hands[i]).sort((a, b) => a - b); });
  return Object.assign(s, { order: [0, 1, 2, 3, 4], turn: 0 }, over);
}

test('deals 10 each and discards 3', () => {
  const s = E.newGame();
  assert.deepEqual(s.players.map(p => p.hand.length), [10, 10, 10, 10, 10]);
  assert.equal(s.dead.length, 3);
  assert.equal(new Set([...s.dead, ...s.players.flatMap(p => p.hand)]).size, 53);
  assert.equal(s.phase, 'play');
});

test('recognises sets and runs', () => {
  assert.deepEqual(E.classify(c('S5 H5')), { type: 'set', size: 2, rank: 2 });
  assert.deepEqual(E.classify(c('S5 S6 S7')), { type: 'run', size: 3, rank: 2 });
  for (const bad of ['S5 S6', 'S5 H6 S7', 'S5 S6 S8', 'SA S2 S3', 'S5 H5 S6', 'S5 S8 JK']) assert.equal(E.classify(c(bad)), null, bad);
});

test('the joker is a single above 2 and never wild', () => {
  assert.deepEqual(E.classify(c('JK')), { type: 'set', size: 1, rank: 13 });
  for (const bad of ['S5 JK', 'S5 H5 JK', 'S5 S6 JK', 'S5 S7 JK', 'S5 H5 D5 JK', 'S5 H5 D5 C5 JK']) assert.equal(E.classify(c(bad)), null, bad);
  assert.deepEqual(E.legalMoves(c('S5 H5 JK'), null).filter(m => m.includes(J)), [[J]]);
  assert.deepEqual(E.legalMoves(c('S5 JK'), E.classify(c('S4 H4'))), []);
  const s = rig(['S4 H4 D4 JK S9', 'S5', 'S6', 'S7', 'S8']);
  assert.throws(() => E.play(s, 0, c('S4 H4 D4 JK')));
});

test('comparisons, normal and in a revolution', () => {
  assert(ok('S2', 'SA')); assert(ok('S3', 'S4', true));
  assert(!ok('S4', 'H4')); assert(!ok('S4', 'S3', true));
  assert(ok('JK', 'S2')); assert(!ok('JK', 'S3', true)); assert(!ok('JK', 'S2', true));
  assert(!ok('S3', 'JK')); assert(ok('S3', 'JK', true)); assert(ok('S2', 'JK', true));
  assert(!ok('S9 H9', 'S4')); assert(ok('S9 H9', 'S4 H4'));
  assert(ok('H4 H5 H6', 'S3 S4 S5')); assert(!ok('H4 H5 H6 H7', 'S3 S4 S5')); assert(!ok('H9 S9 D9', 'S3 S4 S5'));
});

test('no suit lock, and 8-stop is off unless chosen', () => {
  assert.equal(E.newGame().eightStop, false);
  const s = rig(['S8 S3', 'S9 S4', 'H10 S5', 'S6 H6', 'S7 H7']);
  assert.equal(E.play(s, 0, c('S8')).cleared, false);
  E.play(s, 1, c('S9')); E.play(s, 2, c('H10'));
  assert.equal(s.turn, 3);
});

test('8-stop: any play with an 8 clears the table and its player leads again', () => {
  const hands = ['S3 H3 H9', 'S8 H8 D8 S4', 'S7 S9 H6', 'S5 H7', 'S6 H5'], on = { eightStop: true };
  let s = rig(hands, on);
  E.play(s, 0, c('S3'));
  const ev = E.play(s, 1, c('S8'));
  assert(ev.eightStop && ev.cleared);
  assert.equal(s.turn, 1); assert.equal(s.table, null); assert.deepEqual(s.trick, []); assert.deepEqual(s.passed, []);
  E.play(s, 1, c('H8 D8'));
  assert.equal(s.turn, 1);
  assert.equal(E.play(s, 1, c('S4')).eightStop, false);

  s = rig(['S7 S8 S9 H3', 'S4', 'S5', 'S6', 'H7'], on);
  assert.equal(E.play(s, 0, c('S7 S8 S9')).eightStop, true);
  assert.equal(s.turn, 0);

  s = rig(['S9 S3', 'S8 S4', 'S5', 'S6', 'S7'], on);
  E.play(s, 0, c('S9'));
  assert.throws(() => E.play(s, 1, c('S8')), 'an 8 must still beat the table');
});

test('8-stop: four 8s also start a revolution', () => {
  const s = rig(['S8 H8 D8 C8 S3', 'S4', 'S5', 'S6', 'S7'], { eightStop: true });
  const ev = E.play(s, 0, c('S8 H8 D8 C8'));
  assert(ev.revolution && ev.eightStop && s.rev);
  assert.equal(s.turn, 0);
});

test('8-stop: going out on an 8 gives the lead to the next in order', () => {
  const s = rig(['S3 H3', 'S8', 'S5 H5', 'S6 H6', 'S7 H7'], { eightStop: true });
  E.play(s, 0, c('S3'));
  const ev = E.play(s, 1, c('S8'));
  assert(ev.finished && ev.cleared);
  assert.equal(s.turn, 2); assert.equal(s.table, null);
});

test('8-stop lasts for every round of the game', () => {
  const s = rig(['S3', 'S4', 'S5', 'S6', 'S7 H7'], { eightStop: true });
  [0, 1, 2, 3].forEach(i => E.play(s, i, c('S' + (3 + i))));
  assert.equal(E.startRound(s).eightStop, true);
  assert.equal(E.newGame(Math.random, { eightStop: true }).eightStop, true);
});

test('legalMoves matches a brute-force search', () => {
  for (let k = 0; k < 40; k++) {
    const hand = E.newGame().players[0].hand;
    if (k % 2 && !hand.includes(J)) hand[0] = J;
    const table = [null, c('S5'), c('S4 H4'), c('S4 S5 S6')][k % 4], rev = k % 3 === 0;
    const t = table && E.classify(table);
    let n = 0;
    for (let m = 1; m < 1024; m++) if (E.beats(E.classify(hand.filter((_, i) => m >> i & 1)), t, rev)) n++;
    assert.equal(E.legalMoves(hand, t, rev).length, n);
  }
});

test('passing locks you out until the table clears, then the winner leads', () => {
  const s = rig(['S3 S9 H9', 'S4 S5', 'S6 H3', 'S7 H4', 'S8 H5']);
  E.play(s, 0, c('S3')); E.play(s, 1, c('S4'));
  E.pass(s, 2); E.pass(s, 3); E.pass(s, 4);
  E.play(s, 0, c('S9'));
  assert.equal(E.pass(s, 1).cleared, true);
  assert.equal(s.turn, 0); assert.equal(s.table, null); assert.deepEqual(s.passed, []);
  assert.throws(() => E.pass(s, 0));
});

test('when the winner has gone out the next in order leads', () => {
  const s = rig(['S3 H3', 'S2', 'S6 H6', 'S7 H7', 'S8 H8']);
  E.play(s, 0, c('S3'));
  assert.equal(E.play(s, 1, c('S2')).finished, true);
  E.pass(s, 2); E.pass(s, 3); E.pass(s, 4);
  assert.equal(E.pass(s, 0).cleared, true);
  assert.equal(s.turn, 2);
});

test('four of a kind flips strength, a second one flips it back', () => {
  const s = rig(['S5 H5 D5 C5 S9', 'S4 H4 D4 C4 H9', 'S6 H6', 'S7 H7', 'S8 H8']);
  assert.equal(E.play(s, 0, c('S5 H5 D5 C5')).revolution, true);
  assert.equal(s.rev, true);
  E.play(s, 1, c('S4 H4 D4 C4'));
  assert.equal(s.rev, false);
});

test('illegal actions throw and change nothing', () => {
  const s = rig(['S3 S9', 'S4 S5', 'S6 H3', 'S7 H4', 'S8 H5']), before = JSON.stringify(s);
  assert.throws(() => E.play(s, 1, c('S4')));
  assert.throws(() => E.play(s, 0, c('S4')));
  assert.throws(() => E.play(s, 0, c('S3 S9')));
  assert.throws(() => E.pass(s, 0));
  assert.equal(JSON.stringify(s), before);
});

test('next round: order is daihinmin to daifugo, and best cards are exchanged', () => {
  const s = rig(['S3', 'S4', 'S5', 'S6', 'S7 H7']);
  [0, 1, 2, 3].forEach(i => E.play(s, i, c('S' + (3 + i))));
  assert.deepEqual(s.out, [0, 1, 2, 3, 4]);
  assert.deepEqual(s.players.map(p => p.points), [4, 3, 2, 1, 0]);
  assert.equal(s.phase, 'roundEnd');
  E.startRound(s);
  assert.deepEqual(s.order, [4, 3, 2, 1, 0]);
  assert.equal(s.turn, 4);
  const best = s.players[4].hand.slice(-2);
  E.payTribute(s);
  assert.deepEqual(s.tributes[0].cards, best);
  assert.deepEqual(s.players.map(p => p.hand.length), [12, 11, 10, 9, 8]);
  assert.throws(() => E.returnCards(s, 0, [s.players[0].hand[0]]));
  E.returnCards(s, 0, s.players[0].hand.slice(0, 2));
  assert.equal(s.phase, 'exchange');
  E.returnCards(s, 1, s.players[1].hand.slice(0, 1));
  assert.equal(s.phase, 'play');
  assert.deepEqual(s.players.map(p => p.hand.length), [10, 10, 10, 10, 10]);
});
