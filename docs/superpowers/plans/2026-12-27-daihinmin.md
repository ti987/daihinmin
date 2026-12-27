# Daihinmin implementation plan

**Goal:** playable 5-player daihinmin in the browser.
**Architecture:** a pure rules engine on plain JSON state; the UI derives every card position from that state.
**Tech stack:** plain HTML, CSS, JS, SVG. Tests: `node --test`. No dependencies.
**Spec:** `docs/superpowers/specs/2026-12-27-daihinmin-design.md`

## Constraints
Must open from `file://` (classic scripts, no modules). Must work at 360px wide. Honour reduced motion.

## Review focus
- The trick winner has gone out → next in order leads.
- Joker with any other card → never a legal play.
- Joker on the table → unbeatable normally, beaten by any single in a revolution; the round never sticks.
- Revolution mid-trick → comparisons flip at once.
- Reload mid-round → game resumes.

## Tasks
- [x] **1. Engine** `js/engine.js`, `test/engine.test.js`: `newGame(rng)`, `startRound(s,rng)`, `payTribute(s)`, `returnCards(s,pid,ids)`, `classify(ids)`, `beats(play,table,rev)`, `legalMoves(hand,table,rev)`, `play(s,pid,ids)`, `pass(s,pid)`.
- [x] **2. Computer player** `js/ai.js`, `test/ai.test.js`: `choose(view)` → ids or null, `chooseReturn(hand,n)`. Sees only its own hand and public information. Must beat random play.
- [x] **3. Art** `js/art.js`: `face(id)`, `back()`, `portrait(kind,title)`.
- [x] **4. Table UI** `index.html`, `css/style.css`, `js/ui.js`: deal, exchange, turns, revolution, results, rules, save.
- [x] **5. Browser check** on desktop and phone sizes, through a full match.
