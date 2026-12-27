# Daihinmin (大貧民): design

**Intent:** a good-looking, single-player browser version of the card game daihinmin / daifugō.

## Decided by the owner
- 5 players: one human, four computer. Ranks: 大富豪, 富豪, 平民, 貧民, 大貧民.
- 53 cards (one joker). 10 each; the other 3 are discarded face down before play, and shown when the round ends.
- Play order in each round runs daihinmin → hinmin → heimin → fugō → daifugō, daihinmin leading.
- The joker is played only as a single and ranks above 2. It is not wild. In a revolution it is the lowest card.
- Revolution is on. 8-stop is an option. No suit lock, no fallen tycoon.

## Proposed, not objected to
- Singles, pairs, triples, fours; same-suit runs of 3+. Passing puts you out until the table clears.
- Five rounds, card exchange between rounds, final scoreboard. English with Japanese terms.
- Desktop and phone. Indigo and gold lacquer table, custom-drawn cards; a revolution transforms the table.

## Builder's calls
- Round 1 has no ranks: random seating, random leader, no exchange.
- Seats are rearranged every round so play always goes clockwise. The human stays at the bottom.
- The trick winner leads next. If they have gone out, the next player in order leads.
- Revolution: four of a kind. Lasts for the round; a second one cancels it.
- A run is beaten only by a run of the same length that starts higher (lower in a revolution).
- Exchange: 大貧民 gives best 2 to 大富豪, 貧民 gives best 1 to 富豪; the rich return any cards they choose.
- Any card may be your last. Points per round: 4, 3, 2, 1, 0.
- 8-stop: off by default, chosen in the New game box, fixed for the whole game. Any play containing an 8, runs included, clears the table and its player leads again. It must still beat the table. Going out on an 8 is allowed; the next in order leads.

## Approaches
1. **Static page, plain scripts, DOM + SVG (chosen):** no build, opens from disk, sharp at any size.
2. Canvas/WebGL engine: more effects, but heavier, with worse text and accessibility.
3. Framework + bundler: adds tooling that a single screen does not need.

**Non-goals:** online play, accounts, other rule toggles, sound.
