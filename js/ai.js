// Computer player. Sees only its own hand and what everyone at the table can see.
(function (root) {
  const E = typeof module !== 'undefined' ? require('./engine.js') : root.Engine;

  const strength = (r, rev) => (r === 13 ? 1 : (rev ? 12 - r : r) / 12);

  // Roughly how many turns a hand still needs; weak cards count for more.
  function cost(hand, rev, depth = 2) {
    let total = 0;
    const n = Array(14).fill(0);
    hand.forEach(c => n[E.rank(c)]++);
    n.forEach((k, r) => { if (k) total += r === 13 ? 0.2 : k >= 4 ? 0.7 : 0.6 + 1.5 * (1 - strength(r, rev)); });
    if (depth) for (const run of E.legalMoves(hand.filter(c => c !== E.JOKER), null, rev)) {
      if (run.length < 3 || E.classify(run).type !== 'run') continue;
      const mid = E.rank(run[1]);
      total = Math.min(total, 0.7 + 0.5 * (1 - strength(mid, rev)) + cost(hand.filter(c => !run.includes(c)), rev, depth - 1));
    }
    return total;
  }

  // view: { hand, table, rev, others: [cards left for each opponent still in] }
  function choose({ hand, table, rev, others }) {
    const danger = Math.min(...others) <= 3 ? 0.4 : 1;
    let best = null, bestScore = table ? cost(hand, rev) + 0.3 : Infinity;
    for (const m of E.legalMoves(hand, table, rev)) {
      const rest = hand.filter(c => !m.includes(c));
      if (!rest.length) return m;
      const what = E.classify(m, rev);
      const flip = what.type === 'set' && what.size >= 4 ? !rev : rev;
      let score = cost(rest, flip) + danger * 0.5 * strength(what.rank, rev) ** 4;
      if (m.includes(E.JOKER)) score += 0.5 * danger;
      if (score < bestScore) { best = m; bestScore = score; }
    }
    return best;
  }

  function chooseReturn(hand, n) {
    let best = null, low = Infinity;
    const c = hand.filter(x => x !== E.JOKER);
    const picks = n === 1 ? c.map(x => [x]) : c.flatMap((x, i) => c.slice(i + 1).map(y => [x, y]));
    for (const p of picks) {
      const k = cost(hand.filter(x => !p.includes(x)), false, 1);
      if (k < low) { low = k; best = p; }
    }
    return best;
  }

  const api = { choose, chooseReturn };
  if (typeof module !== 'undefined') module.exports = api; else root.AI = api;
})(this);
