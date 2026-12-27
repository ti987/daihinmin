const test = require('node:test'), assert = require('node:assert');
const E = require('../js/engine.js'), AI = require('../js/ai.js');

function match(pick, opts) {
  const s = E.newGame(Math.random, opts);
  let steps = 0;
  while (s.phase !== 'gameOver') {
    assert(++steps < 5000, 'match got stuck');
    if (s.phase === 'roundEnd') E.startRound(s);
    else if (s.phase === 'tribute') E.payTribute(s);
    else if (s.phase === 'exchange') {
      const t = s.tributes.find(x => !x.back);
      E.returnCards(s, t.to, AI.chooseReturn(s.players[t.to].hand, t.cards.length));
    } else {
      const m = pick(s, s.players[s.turn]);
      m ? E.play(s, s.turn, m) : E.pass(s, s.turn);
    }
  }
  return s;
}
const smart = (s, p) => AI.choose({
  hand: p.hand, table: s.table, rev: s.rev, eightStop: s.eightStop,
  others: s.players.filter(q => q !== p && q.hand.length).map(q => q.hand.length),
});
const random = (s, p) => { const m = E.legalMoves(p.hand, s.table, s.rev); return m[Math.floor(Math.random() * m.length)] || null; };

test('60 full matches finish, 50 points shared out in each', () => {
  for (let i = 0; i < 60; i++) assert.equal(match(smart).players.reduce((t, p) => t + p.points, 0), 50);
});
test('clearly beats random play', () => {
  let pts = 0;
  for (let i = 0; i < 60; i++) pts += match((s, p) => (p.id ? random : smart)(s, p)).players[0].points;
  assert(pts / 60 > 14, `average ${pts / 60} of 20; an equal player scores 10`);
});
test('8-stop: matches finish and random play is still clearly beaten', () => {
  let pts = 0;
  for (let i = 0; i < 60; i++) {
    const s = match((s, p) => (p.id ? random : smart)(s, p), { eightStop: true });
    assert.equal(s.players.reduce((t, p) => t + p.points, 0), 50);
    pts += s.players[0].points;
  }
  assert(pts / 60 > 14, `average ${pts / 60} of 20`);
});
test('8-stop: uses an 8 to take the lead and go out', () => {
  // S8 (rank 5) then a lone 3 wins at once; the 9 would not.
  const hand = [0, 20];
  assert.deepEqual(AI.choose({ hand, table: E.classify([4]), rev: false, eightStop: true, others: [5, 5] }), [20]);
  assert.deepEqual(AI.choose({ hand, table: null, rev: false, eightStop: true, others: [5, 5] }), [20]);
});
