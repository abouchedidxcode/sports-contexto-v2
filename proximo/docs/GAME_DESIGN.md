# Game design (Phase 2: the Lineup)

## The loop
Guess any NBA player. You get a **rank** (1 is the answer, lower is closer) and the **reasons** (teammates, team, era, rookie class, college, country, honors, family). Seven mystery players per **Lineup**, easiest to hardest: ROOKIE, STARTER, ALL-STAR, ALL-NBA, VETERAN, LEGEND, FINAL BOSS.

## Rules
- **Unlimited guesses.** A player is done when you name them or pass (0 points). There is no game over; the Lineup always ends on the results screen.
- **Shot clock and hints (D45):** a 24-second shot clock runs on each player. Every round opens with a free clue (the era and role line, joined with the connection link from round 2 on). Each time the clock runs out, the next of three hints drops (Career path, Signature, Identifier) and the clock restarts; after the third it rests. "Hint now" skips the rest of the current clock at the same cost. Every guess is an offensive rebound (D48): if fewer than 14 seconds remain, the clock goes back up to 14; it never goes down. The clock pauses while the tab is hidden, a guess is checking, or a dialog is open.
- **Score (D45, D46):** a fixed menu by clock hints showing at the solve: SWISH 220, BUCKET 150, WORKED IT 110, LATE CLOCK 70, BUZZER BEATER 40; a pass is 0. Guesses alone cost nothing. Seven players total 0 to 1,540; 1,000 is the benchmark (D46, scale x10). Bands: BENCH 0-399, ROTATION 400-599, STARTER 600-799, ALL-STAR 800-999, THOUSAND CLUB 1,000-1,199, MVP 1,200+.
- **Modes:** the Daily Lineup (same seven for everyone, resets midnight Eastern, streak and stats) and Practice Lineups (random, unlimited, never touch streak or stats).
- **Progress** saves after every guess and every player; close the tab and resume.

## Difficulty
Bands by recognizability (page views blended with an honors-based stature score, plus an editorial tier prior), split into seven equal bands, then a short override list (`pipeline/editorial/band-overrides.tsv`). Every candidate must pass the fairness gate (clues exist and are leak-free, enough recognizable neighbours). A daily Lineup never repeats a franchise, or a (debut decade, position group) pair; a least-recently-used schedule keeps repeats far apart.

## Feedback
Rank zones keep their court names (rim 2-5, paint 6-15, mid-range 16-40, three-point line 41-120, deep 121-400, far end 401+). The heat meter shows the closest zone reached; the latest-guess panel shows the zone and reasons for that guess. Never "wrong", "invalid", "failed", "incorrect" or "game over".

## Known limits
Simulations model players, not humans: recalibrate grades and difficulty with real play. Difficulty by deduction is flatter than difficulty by recall (rounds 6 and 7 are hard to remember, not hard to reason about).
