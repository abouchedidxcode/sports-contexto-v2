# Proximo Hoops - Product Vision

> **Phase 2 update.** The product is now a seven-player **Lineup**: guess seven mystery NBA players, easiest to hardest, with unlimited guesses, optional hints and a score based on efficiency. A Daily Lineup (same for everyone) plus unlimited Practice Lineups. The look is a retro NBA Jam court with readable data. Rules and numbers: `GAME_DESIGN.md`. The sections below describe the Phase 1 daily puzzle and still apply to the rank-and-reasons feedback loop; where they mention one puzzle a day, a guess cap, or "calm, no punishment", read them through `GAME_DESIGN.md`.

## Proposition
One mystery NBA player a day. Every guess is a player, and every guess answers two questions:
**how close am I** (a proximity rank among all guessable players) and **why** (the basketball
connections that put that guess where it is - teammates, franchise, draft/debut class, college,
country, era, family).

The legacy game ranked guesses by text embeddings and let you guess teams, cities and colors.
That produced scores nobody could explain. v2 keeps the "warmer/colder" loop and replaces the
black box with a basketball-native, fully explainable relationship engine.

## Audience
- Core: daily-puzzle fans (Wordle/Connections/Immaculate Grid players) who follow the NBA.
- Secondary: serious NBA heads who want a harder, deeper mode (Advanced/Expert).
- Not the target: people who need stat lookups. No stat thresholds, no trivia gates.

## Principles
1. Every guess teaches something. A far guess still returns links that narrow the space.
2. Explainable, never arbitrary. Every rank can be decomposed into named signals.
3. Calm and fair. No timers, no punishment language ("closer/farther", never "wrong").
4. Sourced facts are separate from inferred ones. Nothing inferred is shown as verified.
5. The answer never ships to the browser before the game ends.
6. Mobile first, keyboard complete, fast on a mid-range phone.

## Success criteria (measured, see docs/rebuild/QA_REPORT.md)
- Simulated median solver reaches the answer in 6-9 guesses; <5% unsolvable in the guess cap.
- 100% of answer-pool players pass puzzle-quality gates (>=N meaningful links, 3 safe hints).
- Similarity regression suite: >=90% of curated ordinal expectations satisfied, including a
  held-out split not used for weight tuning.
- Search suggestions <50 ms server time; guess round trip <150 ms p95 locally.
- Initial JS < 150 KB gzip (measured 185 KB; see QA_REPORT known issue 8); no player dataset downloaded wholesale beyond the 61 KB search index.
- Zero axe-core serious/critical violations on the main game screens.

## Out of scope for this release
Accounts, leaderboards, PvP, paid analytics, licensed photography, other leagues.
