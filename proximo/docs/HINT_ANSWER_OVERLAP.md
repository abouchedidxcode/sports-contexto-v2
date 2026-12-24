# Hint and answer overlap within a chain

A chain is seven players. A player can matter to more than one round (guessed early, named in a clue). This note records what is allowed, what is blocked, and what the audit found.

## What leaks nothing (allowed on purpose)

- **Guessing a later round's answer early.** A guess only returns its rank, zone and reasons against the CURRENT round's answer. It does not confirm anything about any other round, so guessing the round 3 player in round 1 is fine and is not flagged.
- **Passing.** Revealing a round shows only that round's answer card and the proof for the next round.
- **"Fits the clue".** The marker only reflects the current round's clue (the links to already solved players).
- **Clue and carry text.** It legitimately names EARLIER solved players (that is the link). It never names later players.

## What is blocked

- **Already solved players** cannot be guessed again: the suggestion list marks them "solved: player N".
- **Hint text names no other chain player.** Hints are built with every OTHER chain player (earlier and later) in the avoid set. The teammate fact skips them, and a relative in the set is described ("another NBA player") instead of named. Earlier players were already avoided so hints would not repeat a carryover link; later players are now avoided too, so a hint can never hand over a future round's answer.

## Audit (days 1 to 1000 under the public dev secret, every round, levels 1 to 4)

Script: a scratch tsx script that builds the real chains and hints and counts hint texts naming another player of the same chain. It is reproduced by `tests/hint-overlap.test.ts` (days 1 to 60, asserted on every run).

| Avoid set | Hint texts naming another chain player |
|---|---|
| none (control) | 123 (all earlier players), 12 of them in days 1 to 120 |
| earlier players only (the code before this change) | 0 earlier, 0 later |
| every other chain player (now) | 0 |

- 28,000 hint texts were checked; 1,914 of them are teammate facts and 829 are family facts. None named a later player even before the change, because later rounds are drawn from lower-stature bands and the teammate fact needs a stature of 50 or more. That is a property of the data, not a guarantee, which is why the avoid set was widened.
- Changing the avoid set altered no published hint text for days 1 to 1000: zero (day, round, level) triples are affected. Chains, bands, fingerprints and scoring are unchanged (`npm run data:fingerprint` gives the same value before and after).
- The production secret produces different chains that cannot be audited from the repository; the same logic applies to them.

## Other overlaps checked

- **Search suggestions** show a later answer like any other player. Nothing marks it.
- **Reasons shown on guess rows** ("Teammates: Cavaliers and Lakers") describe the guess against the current answer and name teams, not players.
- **Round 1 free clue** is the era line only; no names.
