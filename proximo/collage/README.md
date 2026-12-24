# Proximo Hoops, the magazine edition

The same daily game as the current site, played inside a cut-and-paste sports magazine. It lives at `/collage`, next to the current site, which is untouched. Same server, same rules, same words, same saved game.

Everything on screen and every sound is made in code. The only things that are not: the player photos, the open-licence fonts and the facts about the players.

## Run it

```bash
cd proximo
echo NEXT_PUBLIC_COLLAGE_SET=1 >> .env.local   # the example set, see below
npm run dev                                     # http://localhost:3000/collage
```

The player photos are not in the repository (see "Before this goes public"). Without them every head is a blank paper head and the game still works. `collage/tools/faces/README.md` says how they were made.

## The example set
The first version has 36 players, each matched by hand: photo, season, uniform, height, build, attitude, how they score and how they celebrate. `collage/docs/EXAMPLE_SET.md` says how to add one: a row in `collage/set/costumes.ts`, a look at it, a commit.

With the switch on, the search list offers the 36 and there are three real chains made of 21 of them. Without it the full game plays as before, with bodies worked out from facts and nobody checked by eye.

The only change to existing game code is in `lib/server/gauntlet.ts`: with the switch on, it deals the three chains from `lib/server/exampleChains.ts`. Those are answers, so that file stays on the server. A test guards it.

## Where things are

| Folder | What |
|---|---|
| `app/` | Watches the real game state and tells the stage what happened |
| `ui/` | Every screen, in paper |
| `director/` | Camera, timing, the order of things |
| `cast/` | The people: guesses, mystery player, reveal, team photo |
| `figure-c/`, `moves/`, `looks/`, `set/` | How a body is built from facts, posed, drawn and dressed |
| `figure-a/`, `figure-b/` | Two other drawing styles, see them with `?style=1` and `?style=2` |
| `world/`, `hoop/`, `ball/`, `crowd/` | The magazine, seven places, the hoop and its net, the people in the stands |
| `paper/`, `draw/` | Print, torn edges, shadows, ripping, tape, stickers, strokes |
| `audio/` | Every sound and the music |
| `engine/`, `contract/` | Renderer, clock, quality levels, and the types everybody builds against |
| `qa/` | The test bench: plays, films, measures, and checks that no answer leaks |
| `docs/` | `BAR.md` the bar, `ART.md` the look, `SCRIPT.md` what happens when, `DECISIONS.md` who decided what, `JOURNAL.md` how it went |

## Check it

```bash
npm test                                             # unit tests, current site included
npm run lint                                         # types
node collage/qa/bench.mjs latest                     # films a whole round on phone and desktop
node collage/qa/bench.mjs safety --on preview        # does anything give the answer away?
node collage/qa/bench.mjs memory --on preview        # a whole game in Safari's engine
```

## Before this goes public
- **Photos.** `docs/LAUNCH-GUARD.md` says: no copyrighted headshots. The photos here are for looking at the idea on this machine. They are git-ignored and can be taken out by deleting one folder. A public launch needs licensed photos, or drawn heads.
- **Names, teams, logos.** No team or league marks anywhere. Shirts carry the site's own three-letter codes, never a real number.
