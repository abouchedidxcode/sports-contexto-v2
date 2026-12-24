# Editorial layer

Hand-curated facts the legacy sources lack or get wrong (honors, country, college, pre-1970 and ABA careers,
recognizability tier). **Provenance: editorial, written from general basketball knowledge without network access
to a primary source. Confidence 0.85. Not independently verified against Basketball-Reference/NBA.com.**

Rules
- One line per player in `players-*.tsv`. `#` lines are comments.
- Columns: `name|debut|last|country|college|pos|C|MVP|FMVP|DPOY|AS|HOF|tier|tags|stints`
  - `debut` = first NBA/BAA season start year (1996 for 1996-97). Also used to disambiguate same-name players.
  - `last` blank when the ledger already knows it.
  - `C` NBA/BAA championships won as a player; `AS` All-Star selections (NBA + ABA, approximate); `HOF` 1/0.
  - `tier`: 1 standard answer, 2 advanced, 3 expert, 0 guessable only.
  - `stints` = extra franchise-seasons the ledger (1970-71 onward, NBA only) cannot know: `BOS:1956-1968;ABA-VIR:1971-1972`
    (inclusive season start years). ABA franchises that did not join the NBA use an `ABA-` prefix.
- Honors only feed the "stature" similarity feature and answer-tier gating. They are never displayed as verified facts.
- Owner action: spot-check against Basketball-Reference when convenient (see docs/OWNER_HANDOFF.md).
