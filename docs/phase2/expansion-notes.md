# Editorial expansion notes (Phase 2)

File: `proximo/pipeline/editorial/players-expansion.tsv`. 200 new players, none present in the four existing `players-*.tsv`
files (checked by folded name). Every name resolves to exactly one `pack.json` player (validator:
`/tmp/claude-0/-home-user/47f17f00-2784-5644-a6c2-70a5e07ed132/scratchpad/expansion/validate.py`, run with `python3 -I`).
Provenance is the same as the rest of the editorial layer: written from general basketball knowledge, no network source,
not checked against Basketball-Reference. All-Star counts are through 2024-25. 2025-26 rookies carry AS 0.

## Counts

By tier (as assigned): tier 2 = 47, tier 3 = 153. No tier 1 (every household name was already covered).
Tier 2 here means a recognisable All-Star or starter. Players with at least one All-Star selection from 1990 on, or at
least two before 1990, were put in tier 2. The rest are tier 3.

By debut era: pre-1990 = 52 (1971-1989), 1990s = 31, 2000-2009 = 48, 2010-2014 = 23, 2015+ = 46.
By position: SG 47, SF 45, C 38, PG 37, PF 33. Non-USA country: 37.

Gaps against the brief:
- No Hall of Famers. Every HOF player with a 1970+ debut was already in the legends/80s-90s/current files. The only
  pre-1970 HOF candidate (Jack Twyman) is not in the pack (see below).
- Tier 2 reached 47, but only by counting single-All-Star players. There are few uncovered multi-time All-Stars left.
- The pre-1990 group is mostly 1970s-80s role players, All-Stars and champions (Bad Boys Pistons, 1980s Celtics/Lakers/Bulls
  role players), not 1960s stars. The pack effectively starts in 1970.

## NOT IN PACK

- Jack Twyman (debut 1955, pre-1970). Removed from the TSV.
- Looked up under other spellings and found: Micheal Ray Richardson, Dan Schayes, Steven Smith, Herbert Jones,
  Marcus Morris Sr., Cameron Johnson, Nenê, V.J. Edgecombe. Alternates are listed after a `/` in the `name` field.

## Facts I am least sure of (confidence)

1. Darrell Griffith: AS 1 (1981). 0.65.
2. Andrew Toney: AS 2 (1983, 1984). 0.70.
3. Norm Nixon: AS 2. 0.75.
4. Otis Birdsong: AS 4. 0.75.
5. Alvan Adams: AS 3. 0.80.
6. Jim Paxson: AS 2 (1983, 1984). 0.80.
7. Cuttino Mobley: AS 1 (2004). 0.80.
8. Phil Chenier AS 3, Sidney Wicks AS 4, Dan Roundfield AS 3. Each 0.85.
9. Rickey Green AS 2, Larry Hughes AS 1, Elden Campbell AS 1 and C 1. Each 0.85.
10. Matt Bonner C 2 (2007, 2014) with debut 2004 taken from the pack. 0.85.

Other possible slips: Aron Baynes C 1 (debut 2012 taken from the pack), Josh Howard AS 1, Joe Barry Carroll AS 1 (1987).

## Pack data issues noticed

- Kenyon Martin: pack debut 2001. He was drafted in 2000 and played 2000-01 for the Nets, so the true debut is 2000. His `last`
  of 2013 should also be checked. The TSV uses 2000, which is within the 2-year tolerance.
- P.J. Tucker: pack debut 2012. He played 17 games for Toronto in 2006-07, so the real debut is 2006. Left out of the TSV.
- Mehmet Okur: pack debut 2002 is correct (drafted 2001, first NBA season 2002-03). The TSV uses 2002.
- Colleges with mascot or punctuation residue:
  - Jameer Nelson: "Saint Joseph S Hawks"
  - Wesley Matthews: "Marquette Golden"
  - Hassan Whiteside: "Marshall Thundering Herd"
  - Robert Williams III: "Texas A M"
  - Bruce Brown: "Miami", which is ambiguous between Miami (FL) and Miami (OH)
- Mitchell Robinson: pack college is Western Kentucky (he enrolled but never played). The TSV follows the pack.
- Names: the pack uses "Enes Freedom" (legal name; commonly Enes Kanter), "Micheal Ray Richardson" and "Steven Smith".
  "Eddie Johnson", "Gerald Henderson" and "Mike Dunleavy" are namesake pairs and are disambiguated by debut year.
  The pack has them with "(year)" suffixes in some cases.
- No duplicate nbaIds or duplicate exact names found in the pack.
