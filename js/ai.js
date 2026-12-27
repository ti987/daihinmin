// Computer player. Sees only its own hand and what everyone at the table can see.
(function (root) {
  const E = typeof module !== 'undefined' ? require('./engine.js') : root.Engine;

  const strength = (r, rev) => (rev ? 13 - r : r) / 13;

  // Roughly how many turns a hand still needs; weak cards count for more.
  // With 8-stop on, an 8 costs almost nothing: it can be shed without giving up the lead.
  function cost(hand, rev, stop, depth = 2) {
    let total = 0;
    const n = Array(14).fill(0);
    hand.forEach(c => n[E.rank(c)]++);
    n.forEach((k, r) => { if (k) total += (r === 13 && !rev) || (stop && r === 5) ? 0.2 : k >= 4 ? 0.7 : 0.6 + 1.5 * (1 - strength(r, rev)); });
    if (depth) for (const run of E.legalMoves(hand.filter(c => c !== E.JOKER), null, rev)) {
      if (run.length < 3 || E.classify(run).type !== 'run') continue;
      const mid = E.rank(run[1]);
      const own = stop && E.hasEight(run) ? 0.2 : 0.7 + 0.5 * (1 - strength(mid, rev));
      total = Math.min(total, own + cost(hand.filter(c => !run.includes(c)), rev, stop, depth - 1));
    }
    return total;
  }

  // view: { hand, table, rev, eightStop, others: [cards left for each opponent still in] }
  function choose({ hand, table, rev, eightStop = false, others }) {
    const danger = Math.min(...others) <= 3 ? 0.4 : 1;
    let best = null, bestScore = table ? cost(hand, rev, eightStop) + 0.3 : Infinity;
    for (const m of E.legalMoves(hand, table, rev)) {
      const rest = hand.filter(c => !m.includes(c));
      if (!rest.length) return m;
      const stops = eightStop && E.hasEight(m);
      if (stops && E.classify(rest)) return m; // clears the table, then the rest goes out in one play
      const what = E.classify(m);
      const flip = what.type === 'set' && what.size === 4 ? !rev : rev;
      let score = cost(rest, flip, eightStop) + (stops ? 0 : danger * 0.5 * strength(what.rank, rev) ** 4);
      if (m.includes(E.JOKER) && !rev) score += 0.5 * danger;
      if (score < bestScore) { best = m; bestScore = score; }
    }
    return best;
  }

  function chooseReturn(hand, n, eightStop = false) {
    let best = null, low = Infinity;
    const c = hand.filter(x => x !== E.JOKER);
    const picks = n === 1 ? c.map(x => [x]) : c.flatMap((x, i) => c.slice(i + 1).map(y => [x, y]));
    for (const p of picks) {
      const k = cost(hand.filter(x => !p.includes(x)), false, eightStop, 1);
      if (k < low) { low = k; best = p; }
    }
    return best;
  }

  const api = { choose, chooseReturn };
  if (typeof module !== 'undefined') module.exports = api; else root.AI = api;
})(this);
