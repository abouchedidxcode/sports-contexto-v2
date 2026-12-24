# HL-16 player-data repair sources

Verified 2026-08-24 before applying the targeted source corrections.

## Michael Jordan — 2001-02 Washington Wizards

- [NBA.com player history](https://www.nba.com/player/893/michael-jordan/history) lists both `2001-02 | WAS` and `2002-03 | WAS`.
- [NBA.com 2001-02 season review](https://www.nba.com/news/history-season-review-2001-02) records Jordan's September 2001 return with Washington.
- [Washington Wizards franchise history](https://www.nba.com/wizards/franchise-history) separately describes the 2001-02 return and his 2002-03 season before retirement.
- The repository roster ledger had only his 2002-03 Wizards row, even though the runtime teammate artifact already contains exact 2001-02 Wizards co-appearances from game logs. This is a player-specific ledger omission, not a missing team-season.

Repair: add the missing `(player_nba_id=893, team_id=1610612764, season=2001-02)` roster row, then regenerate `years_active`, `seasons_played`, `teams`, and `team_history` through their registered owner scripts. The internal `years_active` value remains `1984-2002` because that governed scoring field stores season-start bounds. The public page now derives the calendar span `1984-2003` from the precise `start_season`/`end_season` fields instead of exposing that internal shorthand.

## Horace Grant — position

- [NBA.com Bulls history](https://www.nba.com/bulls/news/jordanhof_yearfour_090828.html) calls Grant an athletic power forward.
- [NBA.com Bulls history on Dennis Rodman](https://www.nba.com/bulls/history/in-the-end-bulls-a-perfect-fit-for-rodman) describes the power-forward vacancy created when Grant left Chicago.
- [NBA.com player profile](https://www.nba.com/stats/player/270) classifies Grant as a center.
- The repository roster ledger records Grant as `F-C` for each of his seven Bulls seasons, supporting a two-position representation rather than either single-position label.

Repair: replace the incomplete `['Center']` value with `['POWER_FORWARD', 'CENTER']`, using the corpus's dominant normalized position vocabulary.

## Deliberate non-changes

- Michael Jordan remains `['Guard']`. NBA.com and the local ledger both provide only guard-level granularity, so `Shooting Guard / Small Forward` remains a source-model gap rather than an inferred edit.
- `canonical_document` remains frozen. Its stale Jordan career end and Horace Grant prose require the separately governed canonical-text regeneration and re-embedding decision; HL-16 does not silently change scoring embeddings.
- The owner-script verification exposed an unrelated checked-in derivative drift: a full season-stints rebuild currently expands that artifact from 731 to 2,729 athletes and rewrites historical audit reports. HL-16 retains only the owner-computed Jordan stint and the meaningful gap-report delta; the broad regeneration is deliberately left for a separate maintenance change.
