# Looks: real height, weight, hand and period for every player

> Original brief from 24 December 2026, kept as it was given, with paths shortened. Paths under PROJECT/captures and PROJECT/art-src were working pictures and are not in this repository. Where things stand today: `handover/STATUS.md` and `handover/PLAN.md`.

You collect the facts from which a game builds its characters. Proximo Hoops (a daily "guess the NBA player" puzzle) is getting a 3D paper-collage edition in which every player's body is built by code from real height, weight, period and hand. You make the table and the small typed module that serves it.

APP = REPO/proximo
PROJECT = the folder that holds this repository

READ FIRST: APP/collage/docs/{FIGURES,TEAM,BAR}.md, APP/AGENTS.md, APP/collage/contract/figure.ts (`Look`, `Cut`, `Style`, `Gear`), the repo's .claude/rules/nba-fact-verification.md, APP/pipeline/lib/profiles.ts, APP/pipeline/editorial/bbref-profiles.tsv, and the player records in APP/data/pack/pack.json (4,042 players, 2,435 with `guessable: true`, 487 of those with `body: {h inches, w pounds}`, almost all with `nbaId`). The search list the browser already has is APP/public/data/search-index.json (`t` is the franchise shown on the jersey, `y` first and last season). No image generation. Work on your own judgement: decide, write it down, go on, ask nothing. Follow TEAM.md: one shared git tree, only your own paths, commits by path (never git add -A, stash, reset or push).

YOU OWN: APP/collage/looks/, APP/public/collage/looks.json, APP/collage/tools/looks/, APP/tests/collage/looks-*.test.ts. Never touch data/, pipeline/ or engine/: these facts are for looks only and must not reach the puzzle engine.

FIRST MILESTONE, within about 15 minutes: `collage/looks/index.ts` with
  loadLooks(): Promise<Looks>   // fetches /collage/looks.json once, resolves to a working table even when the file is missing
  interface Looks { of(pick: PickView): Look }   // PickView from contract/views.ts, always returns a complete Look
filled from pack.json and position averages, committed, with a short README.md. Others build on it at once.

THEN THE FACTS, for all 2,435 guessable players
1. Height and weight. First the project's own checked numbers (`source: "profile"`). For the rest, public-domain data: Wikidata (CC0) through its public query service, matched ONLY by NBA.com player id (property P3647), never by name alone, with height P2048 and mass P2067 and their units handled properly. Mark `source: "open"`. For whoever is still missing, the average of players with the same position group and period, mass from the average for that height, `source: "typical"`. Ask the service politely: few large queries, a generic client name, no personal or project details, results cached outside the repo in PROJECT/art-src/looks/.
   Check them: compare Wikidata with the 487 known profiles and report median and worst differences; list and look into every value outside 160 to 235 cm or 60 to 160 kg, every player whose height and weight make no sense together, and every difference above 5 cm or 12 kg. Where two sources disagree keep the project's own. Never "correct" anything from memory.
2. `hand`: right unless a citable public source says the player shoots left-handed (Wikidata P552 or an encyclopedia page). Keep player, hand and source URL in a small table file. Forty to a hundred well-known left-handers is plenty. A wrong one is worse than a missing one.
3. `cut`: the uniform of the time in which they played for the franchise shown on their jersey, from the middle of those seasons in pack.json `stints` (belted to 1965, short to 1989, loose to 1999, baggy to 2012, slim since).
4. `style`: from position, size and career averages (`avg` where it exists), a clear documented rule, sensible for famous players: print a table of 60 well-known names with their style and read it as a fan would. Towers are true big men, handlers are playmakers, shooters score from outside, flyers are tall athletic wings.
5. `gear`: period defaults only (long socks in the 1970s, leg sleeves lately for some), chosen from a hash of the id so it never changes. Nothing that claims a personal habit without a source.

Output: public/collage/looks.json as compact as it can be (short keys or columns, sorted by id, deterministic, under 60 KB gzipped), the script that makes it in collage/tools/looks/, a source and licence note, and unit tests (every guessable player has a complete Look, ranges hold, known players match pack.json, same output twice, unknown ids still work).

FINISH: README, APP/collage/docs/status/looks.md and a report: how many players per source, the comparison with the known profiles, the oddest values and what you did about them, the smallest, tallest, lightest and heaviest ten, the left-hander list with sources, and what you are not sure about. End commit messages with `Co-Authored-By: Claude Code <noreply@anthropic.com>` as everyone on this branch does.
