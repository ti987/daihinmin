// The table. Every card's position is worked out from the game state by layout().
(function () {
  const { Engine: E, AI, Art } = window;
  const $ = id => document.getElementById(id);
  const KEY = 'daihinmin-v1', ME = 0;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('art').innerHTML = Art.defs;

  let s, run = 0, picked = [], got = [], moves = null, answer = null, need = 0;
  const cards = [], seats = [];

  const title = t => (t === null ? '' : `<span class="plaque t${t}" lang="ja">${E.TITLES[t].jp}</span>`);
  const label = id => (id === E.JOKER ? 'Joker' : `${E.RANKS[E.rank(id)]} of ${E.SUITS[E.suit(id)]}s`);
  const names = ids => ids.map(label).join(' and ');

  for (let id = 0; id < 53; id++) {
    const el = document.createElement('div');
    el.className = 'card down';
    el.innerHTML = Art.cardFace(id).replace('<svg', '<svg class="f"') + Art.cardBack().replace('<svg', '<svg class="b"');
    el.addEventListener('click', () => tap(id));
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(id); } });
    $('cards').append(el);
    cards.push(el);
  }
  for (let i = 0; i < 5; i++) {
    const el = document.createElement('div');
    el.className = 'seat';
    el.innerHTML = '<div class="pic"></div><div class="tag"></div><div class="say"></div>';
    $('seats').append(el);
    seats.push(el);
  }

  // Cards tilt and scatter the same way each time they are drawn.
  const jitter = (n, k) => ((n * 7919 + k * 104729) % 100) / 50 - 1;

  function layout(deal) {
    const W = $('stage').clientWidth, H = $('stage').clientHeight, narrow = W < 640;
    const mine = s.players[ME].hand, slots = Math.max(10, mine.length), rows = narrow ? 2 : 1;
    const perRow = Math.ceil(slots / rows);
    const cw = Math.round(Math.min(112, (W - 36) / (narrow ? perRow : 1 + (slots - 1) * 0.62), H * (narrow ? 0.145 : 0.21)));
    const ch = cw * 1.4;
    const av = Math.round(Math.min(narrow ? W / 4 - 26 : 112, H * (narrow ? 0.13 : 0.17)));
    $('stage').style.setProperty('--cw', cw + 'px');
    $('stage').style.setProperty('--av', av + 'px');
    const handTop = H - ch - 10 - (rows - 1) * ch * 0.62;

    // Opponents, clockwise from the player's left.
    const top = av / 2 + 14;
    const low = Math.min(H * 0.42, handTop - av / 2 - 74);
    const flat = narrow || low < top + 40;
    const spots = flat ? [0, 1, 2, 3].map(i => [W * (i + 0.5) / 4, top]) :
      [[Math.max(80, W * 0.11), low], [W * 0.33, top], [W * 0.67, top], [W - Math.max(80, W * 0.11), low]];
    const labelY = flat ? top + av * 0.68 + 76 : 24;
    const pileTop = flat ? labelY + 16 : Math.min(top + av * 0.68 + 56, H * 0.3);
    const cx = W / 2, cy = (pileTop + handTop) / 2 + 4;
    const pk = Math.min(1, Math.max(0.55, (handTop - pileTop - 24) / ch));

    const tb = $('table').style;
    const tw = narrow ? W * 1.12 : Math.min(W * 0.76, 1080);
    Object.assign(tb, { left: (W - tw) / 2 + 'px', width: tw + 'px', top: top + av * 0.1 + 'px', height: handTop + ch * 0.55 - top + 'px' });
    Object.assign($('strength').style, { left: cx + 'px', top: labelY + 'px' });
    const dx = narrow ? 36 : cx - Math.min(W * 0.24, 310);
    Object.assign($('dead').style, { left: Math.max(dx, 52) + 'px', top: cy + cw * 0.46 + 8 + 'px' });

    const place = {};
    const put = (id, x, y, rot, k, z, cls = '') => { place[id] = { x, y, rot, k, z, cls }; };

    const start = s.order.indexOf(ME), show = s.phase === 'roundEnd' || s.phase === 'gameOver';
    s.players.forEach(p => { seats[p.id].hidden = p.id === ME; });
    for (let i = 1; i < 5; i++) {
      const p = s.players[s.order[(start + i) % 5]], [x, y] = spots[i - 1], n = p.hand.length;
      Object.assign(seats[p.id].style, { left: x + 'px', top: y + 'px' });
      p.hand.forEach((id, j) => {
        const a = (j - (n - 1) / 2) * Math.min(9, 60 / n), r = av * 0.75;
        put(id, x + Math.sin(a * Math.PI / 180) * r * 1.15, y + av * 1.2 - Math.cos(a * Math.PI / 180) * r, a, av * 0.3 / cw, 20 + j, show ? '' : 'down');
      });
    }
    mine.forEach((id, j) => {
      const first = rows === 1 ? mine.length : Math.ceil(mine.length / 2);
      const row = j < first ? 0 : 1, n = row ? mine.length - first : first, q = row ? j - first : j;
      const step = narrow ? Math.min(cw, (W - 24 - cw) / Math.max(1, perRow - 1)) : cw * 0.62, off = q - (n - 1) / 2;
      const lift = picked.includes(id) ? ch * 0.17 : 0;
      put(id, cx + off * step, H - ch / 2 - 10 - (rows - 1 - row) * ch * 0.62 - lift + (narrow ? 0 : off * off * 0.6 - 4), narrow ? 0 : off * 1.1, 1, 100 + j, 'mine');
    });
    s.trick.forEach((t, i) => {
      const old = i < s.trick.length - 1, n = t.ids.length;
      const step = cw * pk * Math.min(0.62, 2.4 / n);
      t.ids.forEach((id, j) => put(id, cx + (j - (n - 1) / 2) * step + (old ? jitter(i, 1) * 22 : 0), cy - 10 + (old ? jitter(i, 2) * 12 : 0), (old ? jitter(i, 3) * 9 : jitter(i, 3) * 2), pk, 40 + i * 6 + j, old ? 'old' : ''));
    });
    s.dead.forEach((id, i) => put(id, Math.max(dx, 52) + (i - 1) * cw * 0.13, cy, (i - 1) * 9, 0.5, 1 + i, show ? '' : 'down'));

    cards.forEach((el, id) => {
      // Cards already swept away rest off the table edge.
      const p = place[id] || { x: W + cw, y: H * 0.3, rot: 60, k: 0.7, z: 10, cls: 'gone' };
      const own = p.cls === 'mine';
      const can = own && (!moves || playable(id));
      el.className = `card ${p.cls}${own && picked.includes(id) ? ' sel' : ''}${own && !can ? ' dim' : ''}${own && got.includes(id) ? ' got' : ''}`;
      el.style.zIndex = p.z;
      el.style.opacity = p.cls === 'gone' ? 0 : 1;
      el.style.transform = `translate(${p.x}px,${p.y}px) rotate(${p.rot}deg) scale(${p.k})`;
      if (own && answer) {
        el.tabIndex = 0;
        el.setAttribute('role', 'button');
        el.setAttribute('aria-pressed', picked.includes(id));
        el.setAttribute('aria-disabled', !can);
      } else ['tabindex', 'role', 'aria-pressed', 'aria-disabled'].forEach(a => el.removeAttribute(a));
      if (p.cls.includes('down') || p.cls === 'gone') { el.setAttribute('aria-hidden', 'true'); el.removeAttribute('aria-label'); }
      else { el.removeAttribute('aria-hidden'); el.setAttribute('aria-label', label(id)); }
    });
    if (deal) {
      const seq = [];
      for (let j = 0; j < 10; j++) s.order.forEach(q => seq.push(s.players[q].hand[j]));
      const ends = cards.map(c => c.style.transform);
      $('stage').classList.add('instant');
      cards.forEach((c, id) => { c.style.transform = `translate(${cx}px,${cy}px) rotate(${jitter(id, 4) * 4}deg) scale(.7)`; });
      void $('stage').offsetWidth;
      $('stage').classList.remove('instant');
      cards.forEach((c, id) => {
        const k = seq.indexOf(id);
        c.style.transitionDelay = `${(k < 0 ? 50 : k) * 24}ms`;
        c.style.transform = ends[id];
      });
      setTimeout(() => cards.forEach(c => { c.style.transitionDelay = ''; }), 1800);
    }
  }

  function draw(deal) {
    document.body.classList.toggle('rev', s.rev);
    $('round').textContent = `Round ${s.round} of ${s.rounds}${s.eightStop ? ' · 8\u2011stop' : ''}`;
    $('strength').innerHTML = s.rev ? 'Weak Joker 2 A … 5 4 <b>3 strong</b>' : 'Weak 3 4 5 … A 2 <b>Joker strong</b>';
    s.players.forEach(p => {
      const on = s.phase === 'play' && s.turn === p.id, place = s.out.indexOf(p.id);
      const info = place >= 0 ? `Finished ${['1st', '2nd', '3rd', '4th', '5th'][place]}` : `${p.hand.length} card${p.hand.length === 1 ? '' : 's'}`;
      const box = p.id === ME ? $('me') : seats[p.id];
      if (p.id === ME) {
        box.className = on ? 'on' : '';
        box.innerHTML = `<div class="pic">${Art.portrait(p.kind, p.title)}</div><div><strong>${p.name}</strong>${title(p.title)}</div>`;
        return;
      }
      box.className = `seat${on ? ' on' : ''}${s.passed.includes(p.id) ? ' passed' : ''}${place >= 0 ? ' out' : ''}`;
      box.children[0].innerHTML = Art.portrait(p.kind, p.title);
      box.children[1].innerHTML = `<strong>${p.name}</strong>${title(p.title)} <small>${info}</small>`;
    });
    layout(deal);
    buttons();
  }

  function buttons() {
    const swap = need > 0;
    $('btn-pass').disabled = !answer || swap || !s.table;
    $('btn-play').disabled = !answer || (swap ? picked.length !== need : !match());
    $('btn-play').textContent = swap ? 'Give' : 'Play';
  }
  const match = () => moves && moves.find(m => m.length === picked.length && picked.every(c => m.includes(c)));
  const playable = id => picked.includes(id) || moves.some(m => m.includes(id) && picked.every(c => m.includes(c)));

  function tap(id) {
    if (!answer || !s.players[ME].hand.includes(id)) return;
    if (picked.includes(id)) picked = picked.filter(c => c !== id);
    else if (need) picked = [...picked, id].slice(-need);
    else if (playable(id)) picked = [...picked, id];
    else if (moves.some(m => m.includes(id))) picked = [id]; // start a different play
    else return;
    layout();
    buttons();
  }

  const say = text => { $('msg').textContent = text; };
  // Waits stop for good once another game has started.
  const wait = ms => { const mine = run; return new Promise(r => setTimeout(() => mine === run && r(), ms)); };
  function bubble(pid, text) {
    if (pid === ME) return;
    const el = seats[pid].children[2];
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(el.timer);
    el.timer = setTimeout(() => el.classList.remove('show'), 1300);
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage is optional */ } };
  function load() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY));
      if (!v || v.players.length !== 5 || v.dead.length !== 3) return null;
      // A game saved before a character changed takes on the current one.
      v.players.forEach(p => Object.assign(p, E.PLAYERS[p.id]));
      return v;
    } catch { return null; }
  }

  function ask() {
    picked = [];
    return new Promise(r => { answer = v => { answer = null; moves = null; need = 0; picked = []; got = []; r(v); }; draw(); });
  }

  async function turn() {
    const pid = s.turn, p = s.players[pid], mine = pid === ME;
    let ids;
    if (mine) {
      moves = E.legalMoves(p.hand, s.table, s.rev);
      if (moves.length) {
        const n = s.table && s.table.size;
        say(!s.table ? 'You lead. Play any single, set or run.' : s.table.type === 'run' ? `Your turn. Beat the run of ${n}, or pass.` :
          `Your turn. Beat the ${['single', 'pair', 'triple', 'four of a kind'][n - 1]}, or pass.`);
        ids = await ask();
      } else {
        say('Nothing you can play, so you pass.');
        draw();
        moves = null;
        await wait(1300);
        ids = null;
      }
    } else {
      say(s.table ? `${p.name} is thinking` : `${p.name} leads`);
      draw();
      await wait((s.out.includes(ME) ? 420 : 800) + Math.random() * 300);
      const others = s.players.filter(q => q !== p && !s.out.includes(q.id)).map(q => q.hand.length);
      ids = AI.choose({ hand: p.hand, table: s.table, rev: s.rev, eightStop: s.eightStop, others });
    }
    if (!ids) {
      bubble(pid, 'Pass');
      const before = JSON.parse(JSON.stringify(s));
      if (E.pass(s, pid).cleared) await clear(before);
      save();
      return;
    }
    const before = JSON.parse(JSON.stringify(s));
    const ev = E.play(s, pid, ids);
    save();
    // Show the play on the table before the turn moves on or the table clears.
    const shown = JSON.parse(JSON.stringify(s));
    if (ev.cleared) Object.assign(shown, { trick: [...before.trick, { pid, ids }], passed: before.passed });
    const real = s;
    s = shown;
    s.turn = pid;
    draw();
    if (ev.revolution) {
      say(s.rev ? 'Revolution! 3 is now the strongest and the joker the weakest.' : 'Counter-revolution! The joker and 2 are strongest again.');
      $('shout').classList.remove('go');
      void $('shout').offsetWidth;
      $('shout').classList.add('go');
      await wait(1900);
    }
    if (ev.eightStop && !ev.roundOver) {
      bubble(pid, '8-stop!');
      say(ev.finished ? '8-stop! The table is cleared.' : mine ? '8-stop! You clear the table and lead again.' : `8-stop! ${p.name} clears the table and leads again.`);
      await wait(1100);
    }
    if (ev.finished) {
      const t = E.TITLES[s.out.indexOf(pid)];
      bubble(pid, `${t.jp}!`);
      say(mine ? `You are out of cards: ${t.jp} ${t.en}.` : `${p.name} is out of cards: ${t.jp} ${t.en}.`);
      await wait(1100);
    }
    await wait(ev.cleared || ev.roundOver ? 900 : 350);
    s = real;
    if (ev.cleared) await sweep();
  }
  // The table was cleared by a pass: let the winning cards be seen, then sweep them off.
  async function clear(before) {
    const real = s;
    s = before;
    s.passed.push(s.turn);
    draw();
    await wait(700);
    s = real;
    await sweep();
  }
  async function sweep() {
    draw();
    await wait(450);
  }

  async function exchange() {
    const up = s.tributes.find(t => t.to === ME), down = s.tributes.find(t => t.from === ME);
    if (up && !up.back) {
      need = up.cards.length;
      got = up.cards;
      say(`${s.players[up.from].name} gave you ${names(up.cards)}. Choose ${need === 1 ? 'a card' : 'two cards'} to give back.`);
      E.returnCards(s, ME, await ask());
    }
    for (const t of s.tributes) if (!t.back) E.returnCards(s, t.to, AI.chooseReturn(s.players[t.to].hand, t.cards.length, s.eightStop));
    save();
    if (down) {
      got = down.back;
      say(`You gave ${s.players[down.to].name} ${names(down.cards)} and got ${names(down.back)}.`);
      draw();
      await wait(3200);
      got = [];
    } else {
      if (!up) say('You are the 平民 heimin, so you exchange nothing.');
      draw();
      await wait(1400);
    }
  }

  const rows = (list, extra) => list.map(p => `<li class="${p.id === ME ? 'you' : ''}"><div class="pic">${Art.portrait(p.kind, p.title)}</div><div><b>${p.name}</b><br>${title(p.title)} ${p.title === null ? 'No rank yet' : E.TITLES[p.title].en}</div><div class="pts"><b>${p.points}</b>${extra(p)}</div></li>`).join('');
  const standing = () => s.players.slice().sort((a, b) => b.points - a.points || (a.title ?? 0) - (b.title ?? 0));

  async function results() {
    const over = s.phase === 'gameOver', top = standing()[0];
    const tied = over && s.players.filter(p => p.points === top.points).length > 1;
    $('result-title').textContent = !over ? `Round ${s.round} results` : tied ? 'The match ends level at the top' : top.id === ME ? 'You win the match' : `${top.name} wins the match`;
    $('result-list').innerHTML = rows(over ? standing() : s.out.map(q => s.players[q]), p => (over ? 'points' : `+${E.POINTS[p.title]} this round`));
    $('result-dead').innerHTML = s.dead.slice().sort((a, b) => a - b).map(id => `<div class="mini" role="img" aria-label="${label(id)}">${Art.cardFace(id)}</div>`).join('');
    $('btn-next').textContent = over ? 'Play again' : `Deal round ${s.round + 1}`;
    say(over ? 'The match is over.' : 'Round over.');
    draw();
    await wait(900);
    $('dlg-result').showModal();
    const mine = run;
    await new Promise(r => { $('btn-next').onclick = () => { $('dlg-result').close(); if (mine === run) r(); }; });
  }

  async function game(saved, opts) {
    const mine = ++run;
    [picked, got, moves, answer, need] = [[], [], null, null, 0];
    s = saved || E.newGame(Math.random, opts);
    document.querySelectorAll('.say.show').forEach(e => e.classList.remove('show'));
    let deal = !saved;
    while (mine === run) {
      if (deal) {
        deal = false;
        say(s.round === 1 ? 'Seats are drawn at random for the first round.' : 'New seats: play runs from 大貧民 up to 大富豪.');
        draw(true);
        save();
        await wait(calm ? 900 : 2200);
      }
      if (s.phase === 'play') await turn();
      else if (s.phase === 'tribute') { E.payTribute(s); save(); }
      else if (s.phase === 'exchange') await exchange();
      else {
        await results();
        if (s.phase === 'gameOver') s = E.newGame(Math.random, { eightStop: s.eightStop }); else E.startRound(s);
        deal = true;
      }
    }
  }

  $('btn-play').onclick = () => { if (answer) answer(need ? picked : match()); };
  $('btn-pass').onclick = () => { if (answer) answer(null); };
  $('btn-rules').onclick = () => $('dlg-rules').showModal();
  $('btn-scores').onclick = () => { $('scores-list').innerHTML = rows(standing(), () => 'points'); $('dlg-scores').showModal(); };
  $('btn-new').onclick = () => { $('dlg-new').returnValue = 'no'; $('opt-eight').checked = !!s.eightStop; $('dlg-new').showModal(); };
  $('dlg-new').addEventListener('close', () => { if ($('dlg-new').returnValue === 'yes') game(null, { eightStop: $('opt-eight').checked }); });
  // The result must be answered with its button.
  $('dlg-result').addEventListener('cancel', e => e.preventDefault());
  const ro = new ResizeObserver(() => { if (s) { $('stage').classList.add('instant'); layout(); void $('stage').offsetWidth; $('stage').classList.remove('instant'); } });
  ro.observe($('stage'));
  game(load());
})();
