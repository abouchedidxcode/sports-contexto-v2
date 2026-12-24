# Player looks

Call `const looks = await loadLooks()` at stage setup, then `looks.of(pick)` for a guess or a revealed player. The browser fetches one static file for everyone and never asks for the mystery player. A missing file, unreadable row or unknown id gives a modern right-handed player at the rounded profile mean for their position. The promise is shared across callers. A stalled fetch aborts after three seconds.

[Review and extremes](REPORT.md) · [Left shots with citations](../tools/looks/hands.tsv) · [Generator](../tools/looks/build.ts)

## Rebuild from the app directory

The checked-in table works offline. The generator takes the frozen pack and search index, the hand list and an external Wikidata snapshot. It does no network I/O.

```sh
npx tsx collage/tools/looks/build.ts
npx tsx collage/tools/looks/audit.ts
npx vitest run tests/collage/looks-table.test.ts
```

Both scripts take an optional path to the query result. The default is `../../art-src/looks/facts.json`. Use the following only to collect a new snapshot, keeping the reviewed one. One query requests all P3647 statements without sending a list of people. Preserve the snapshot for byte-identical rebuilds. Compare the audit before adopting a new file because Wikidata changes.

```sh
mkdir -p ../../art-src/looks
curl --fail --compressed -A 'BasketballFactsResearch/1.0 (Wikidata statistics)' \
  -G --data-urlencode query@collage/tools/looks/facts.rq -d format=json \
  https://query.wikidata.org/sparql -o ../../art-src/looks/candidate.json
npx tsx collage/tools/looks/audit.ts ../../art-src/looks/candidate.json
```

The 2026-12-24 snapshot has 5,833 query rows and SHA-256 `9fe7cc5af9c98b2029e34ede0371fa8047245c1aac5288b682a7af7f27842703`. The cache-dependent test also reverses its rows before rebuilding. All other tests run without a cache.

## Sources and units

1. `profile` always wins, except for eight fathers and sons who share one body in the pack (`tools/looks/families.ts`). These are the project's checked inch and pound pairs in the pack, collected in `pipeline/editorial/bbref-profiles.tsv` with per-player Basketball Reference URLs and access dates. Multiply by 2.54 and 0.45359237 respectively.
2. `open` requires both measurements from [Wikidata structured data under CC0](https://www.wikidata.org/wiki/Wikidata:Licensing). Join [NBA.com ID P3647](https://www.wikidata.org/wiki/Property:P3647) exactly. Reject ambiguous IDs and unexpected units. Read best-rank [P2048](https://www.wikidata.org/wiki/Property:P2048) in metres, centimetres, inches or decimal feet, and [P2067](https://www.wikidata.org/wiki/Property:P2067) in kilograms or pounds. For each quantity take the lower median of distinct converted values, retaining an actual statement. The report covers exceptions.
3. `typical` means at least one estimate. Keep a trustworthy height when available. Otherwise average height across complete pairs in the same position group and cut. Average weights within one inch of the chosen height in that group and cut, widening only to the nearest available height if necessary. An empty period falls back to the full position group. Estimates never feed other estimates.

The [hand list](../tools/looks/hands.tsv) records individual facts from player reference pages, Wikipedia or Wikidata. Right is the default. Personal handedness and shooting side can differ. The [Hornets' account](https://www.nba.com/hornets/unorthodoxiness-lefty-heavy-hornets) documents several examples, including Tristan Thompson switching to the right. The [NBA contest history](https://www.nba.com/news/history-3-point-contest) supplies an additional signal for shooting range. These sources retain their own terms. Only individual facts are used, without page text, pictures or rankings. The CC0 dedication applies to Wikidata facts only.

## How a figure is dressed and posed

Use the median start year among stints with the franchise on the search jersey. Round a half-season down. The 40 current-team overrides without a matching stint use the search index's last season. Cuts change in 1966, 1990, 2000 and 2013. Everyone in the 1970s has long socks. FNV-1a over the player id chooses wristbands in 1970–99 (one in four), an arm sleeve from 2001 (one in eight) and leg sleeves from 2013 (one in four). These are costume choices.

Style is a finish selected by the first matching rule. Measurements below are cm and kg. Statistics are career regular-season averages, with zero as the missing value.

- A shooter tag or an NBA three-point contest win through 2026 gives a shooter.
- A centre reaches tower at 210 cm, 115 kg or 12 rebounds. Other centres play the post unless tagged defenders scoring under 14, who are stoppers.
- A dunker tag at 193 cm or taller gives a flyer. Other tagged defenders scoring under 14 become stoppers.
- Point guards, guards with seven assists and unspecified guards below 190 cm handle. Other guards fly at 198 cm and 17 points, otherwise they slash.
- A forward at least 208 cm with 20 points and under eight rebounds shoots. A forward at least 198 cm with 20 points, five assists and under ten rebounds flies. Power forwards and others with 10.5 rebounds, 117 kg or 208 cm play the post. Remaining forwards fly from 198 cm and slash below that.

## File format

Each row contains id, height, weight, source, season, style and optionally 1 for a left shot. Rows sort by id. Profiles preserve original inches and pounds, other rows use tenths of centimetres and kilograms. The source and style arrays in [index.ts](index.ts) define the numeric codes. Only the static lookup runs in the browser. There is no reverse dependency from puzzle code.
