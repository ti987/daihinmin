// Rules of daihinmin. Pure functions over a plain JSON state; no DOM.
// A card is an integer: 0-51 = rank * 4 + suit, where rank 0 is a 3 and rank 12 is a 2. 52 is the joker.
(function (root) {
  const JOKER = 52, HAND = 10, ROUNDS = 5;
  const RANKS = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'];
  const SUITS = ['spade', 'heart', 'diamond', 'club'];
  // Index = finishing place.
  const TITLES = [
    { jp: '大富豪', en: 'Daifugō' }, { jp: '富豪', en: 'Fugō' }, { jp: '平民', en: 'Heimin' },
    { jp: '貧民', en: 'Hinmin' }, { jp: '大貧民', en: 'Daihinmin' },
  ];
  const POINTS = [4, 3, 2, 1, 0];
  const PLAYERS = [
    { name: 'You', kind: 'shiba' }, { name: 'Kitsune', kind: 'fox' }, { name: 'Tanuki', kind: 'tanuki' },
    { name: 'Neko', kind: 'cat' }, { name: 'Tori', kind: 'rooster' },
  ];

  const rank = id => (id === JOKER ? 13 : id >> 2);
  const suit = id => (id === JOKER ? -1 : id & 3);
  const hasEight = ids => ids.some(c => rank(c) === 5);
  const byRank = (a, b) => a - b;

  function shuffle(list, rng) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // What a group of cards is: { type: 'set'|'run', size, rank } or null. For a run, rank is its lowest card.
  // The joker is only ever a single, never wild. It ranks above 2, so in a revolution it is the weakest card.
  function classify(ids) {
    const n = ids.length;
    if (!n || new Set(ids).size !== n) return null;
    if (ids.includes(JOKER)) return n === 1 ? { type: 'set', size: 1, rank: 13 } : null;
    const sorted = ids.slice().sort(byRank), lo = rank(sorted[0]), hi = rank(sorted[n - 1]);
    if (lo === hi) return { type: 'set', size: n, rank: lo };
    if (n < 3 || sorted.some(c => suit(c) !== suit(sorted[0])) || hi - lo !== n - 1) return null;
    return { type: 'run', size: n, rank: lo };
  }

  function beats(p, table, rev = false) {
    if (!p) return false;
    if (!table) return true;
    if (p.type !== table.type || p.size !== table.size) return false;
    return rev ? p.rank < table.rank : p.rank > table.rank;
  }

  function subsets(list) {
    return list.reduce((acc, x) => acc.concat(acc.map(s => [...s, x])), [[]]).filter(s => s.length);
  }

  function legalMoves(hand, table, rev = false) {
    const has = new Set(hand), moves = [];
    const add = ids => {
      if (beats(classify(ids), table, rev)) moves.push(ids);
    };
    if (has.has(JOKER)) add([JOKER]);
    for (let r = 0; r < 13; r++) {
      subsets(hand.filter(c => rank(c) === r)).forEach(add);
    }
    for (let s = 0; s < 4; s++) for (let a = 0; a < 11; a++) for (let b = a + 2; b < 13; b++) {
      const seg = [];
      for (let r = a; r <= b; r++) seg.push(r * 4 + s);
      if (seg.every(c => has.has(c))) add(seg);
    }
    return moves;
  }

  // With eightStop on, any play containing an 8 clears the table.
  function newGame(rng = Math.random, { eightStop = false } = {}) {
    const s = {
      eightStop,
      round: 0, rounds: ROUNDS, phase: 'new', order: shuffle([0, 1, 2, 3, 4], rng),
      players: PLAYERS.map((p, id) => ({ ...p, id, human: id === 0, hand: [], title: null, points: 0 })),
    };
    return startRound(s, rng);
  }

  function startRound(s, rng = Math.random) {
    if (s.phase !== 'new' && s.phase !== 'roundEnd') throw new Error('round in progress');
    // Poorest first, richest last.
    if (s.round) s.order = s.out.slice().reverse();
    s.round++;
    const deck = shuffle([...Array(53).keys()], rng);
    s.players.forEach((p, i) => { p.hand = deck.slice(i * HAND, (i + 1) * HAND).sort(byRank); });
    Object.assign(s, {
      dead: deck.slice(50), out: [], passed: [], trick: [], table: null, last: null, rev: false,
      turn: s.order[0], tributes: [], phase: s.round > 1 ? 'tribute' : 'play',
    });
    return s;
  }

  // The poor hand over their best cards. The rich then owe the same number back.
  function payTribute(s) {
    if (s.phase !== 'tribute') throw new Error('no tribute due');
    const at = t => s.players.find(p => p.title === t);
    s.tributes = [[4, 0, 2], [3, 1, 1]].map(([from, to, n]) => {
      const poor = at(from), rich = at(to), cards = poor.hand.slice(-n);
      poor.hand = poor.hand.slice(0, -n);
      rich.hand = [...rich.hand, ...cards].sort(byRank);
      return { from: poor.id, to: rich.id, cards, back: null };
    });
    s.phase = 'exchange';
    return s;
  }

  function returnCards(s, pid, ids) {
    const t = s.phase === 'exchange' && s.tributes.find(x => x.to === pid && !x.back);
    const rich = s.players[pid], uniq = new Set(ids);
    if (!t || uniq.size !== t.cards.length || ids.length !== uniq.size || !ids.every(c => rich.hand.includes(c))) {
      throw new Error('illegal exchange');
    }
    rich.hand = rich.hand.filter(c => !uniq.has(c));
    s.players[t.from].hand = [...s.players[t.from].hand, ...ids].sort(byRank);
    t.back = ids.slice();
    if (s.tributes.every(x => x.back)) s.phase = 'play';
    return s;
  }

  function after(s, pid, ok) {
    const i = s.order.indexOf(pid);
    for (let k = 1; k <= s.order.length; k++) {
      const q = s.order[(i + k) % s.order.length];
      if (ok(q)) return q;
    }
    return null;
  }

  // Sweeps the table; whoever played last leads, or the next in order if they have gone out.
  function clearTable(s) {
    const alive = q => !s.out.includes(q);
    s.turn = alive(s.last) ? s.last : after(s, s.last, alive);
    Object.assign(s, { table: null, trick: [], passed: [], last: null });
    return true;
  }

  // Moves the turn on. Returns true when the table was cleared.
  function advance(s) {
    const alive = q => !s.out.includes(q);
    const next = after(s, s.turn, q => alive(q) && q !== s.last && !s.passed.includes(q));
    if (next !== null) { s.turn = next; return false; }
    return clearTable(s);
  }

  function assertTurn(s, pid) {
    if (s.phase !== 'play' || s.turn !== pid) throw new Error('not your turn');
  }

  function play(s, pid, ids) {
    assertTurn(s, pid);
    const p = s.players[pid], what = classify(ids);
    if (!ids.every(c => p.hand.includes(c)) || !beats(what, s.table, s.rev)) throw new Error('illegal play');
    const ev = { revolution: false, finished: false, cleared: false, roundOver: false, eightStop: !!s.eightStop && hasEight(ids) };
    p.hand = p.hand.filter(c => !ids.includes(c));
    s.table = what;
    s.last = pid;
    s.trick.push({ pid, ids: ids.slice().sort(byRank) });
    if (what.type === 'set' && what.size === 4) { s.rev = !s.rev; ev.revolution = true; }
    if (!p.hand.length) {
      s.out.push(pid);
      ev.finished = true;
      if (s.out.length === s.players.length - 1) {
        s.out.push(s.order.find(q => !s.out.includes(q)));
        s.out.forEach((q, place) => { s.players[q].title = place; s.players[q].points += POINTS[place]; });
        s.phase = s.round >= s.rounds ? 'gameOver' : 'roundEnd';
        ev.roundOver = true;
        return ev;
      }
    }
    ev.cleared = ev.eightStop ? clearTable(s) : advance(s);
    return ev;
  }

  function pass(s, pid) {
    assertTurn(s, pid);
    if (!s.table) throw new Error('the leader must play');
    s.passed.push(pid);
    return { cleared: advance(s) };
  }

  const api = { JOKER, RANKS, SUITS, TITLES, POINTS, PLAYERS, rank, suit, hasEight, classify, beats, legalMoves, newGame, startRound, payTribute, returnCards, play, pass };
  if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(this);
