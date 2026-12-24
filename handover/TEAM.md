# The team

Every agent who worked on this, as a role you can start again. The files are in `.claude/agents/`. Claude Code finds them by itself. In any other coding agent, tell it to read the file and take that role ([PROMPTS.md](PROMPTS.md)).

**The lead** is your main session, not a file. It wrote the contract and the documents, gave out the work, looked at everything in the real game, and decided. [PROCESS.md](PROCESS.md) says how.

## Builders
| Agent | Made | Left | Step in PLAN.md |
|---|---|---|---|
| `mag-motion` | The stage clock, camera, quality steps and the show for every event: throw, slap, solve, page turn. Every finish is filmed its own way. | Slower big moments (never written). The solve's word whole on a phone. No black ceiling during the shot. Late frames in the first seconds. | 2 and 7 |
| `mag-sound` | A sound shop in Python that builds every cue from physical models, baked files, a band, a sound desk. | `collage/audio/index.ts` is still a silent placeholder, so nothing is heard in the game. Air noise too hissy, marker sounds like breathing, rustles lack creases. No human has listened. | 3 |
| `mag-ending` | On `next`: seating plan, arrivals, poses, camera click, flash and confetti, a lab page, a test that all seven faces are whole. | Never confirmed in a played game. Ways in and out, resize, reduced motion, tape between the hands, cost. | 4 |
| `mag-interface` | All screens on paper: title, round, search, hints, pass, found, final, stats, menu, help. On `next`: fixes for the rule faults and for memory. | Confirm those fixes in the game. A fact covers a face in round 2. The two open queue faults. The share picture. | 5, 7 and 8 |
| `mag-cast` | Cutting out, throwing, landing, tags, floor stickers, the mystery player, the reveal in colour. On `next`: a new seating plan with a test. | Look at the seating plan in the game on all sizes. The drawn chest lies over the photo's neck on some of the 36. | 7 |
| `mag-figures` | Bodies inked from a hidden solid of muscle, cloth and shoes, printed on two plates. On `next`: better grips, less graphics memory. | Yao Ming's neck. A look at all 36 with the new code. Edges on a phone without multisampling. `figure-a/IDEAS.md` and `figure-b/IDEAS.md` hold the best tricks of the other two styles. | 6 and 7 |
| `mag-world` | A book that opens and turns its pages, seven courts, a printed cover. On `next`: seven different people on the cover. | The cover's people sometimes print white. Check that the cover is not drawn many times over (`docs/requests/world-cover-draws-itself-fifteen-times.md`). | 1 and 6 |
| `mag-bench` | A player, a recorder, safety, memory and speed checks, each proven with planted faults. | Memory and safety of `next`. Pictures of every screen on every size. A real phone cannot be replaced by this. | 6 |
| `mag-moves` | Bones from real height and weight, a solver that keeps feet and hands in place, attitudes, finishes and celebrations for all 36. | Does a guest frozen in `block` at step 15 get a stray ball? Otherwise finished. | only if something looks off |
| `mag-paper` | The press everything goes through: stock, dots, cut and torn edges, the rip, letters, tags, dust. | A fine dotted line along a figure's right border in close-up. Otherwise finished. Everybody prints with this kit, so small changes show everywhere. | only if something looks off |
| `mag-draw` | Stocks with real fibre, torn and cut outlines, tape, strokes that draw themselves, stickers, halftone. | Finished. | 8, for the share picture |
| `mag-crowd` | Printed fans who react in waves. On `next`: special guests beside each hoop. | Look at the guests in the game. Otherwise finished. | only if something looks off |
| `mag-hoop` | Seven hoops, drawn, cut out and stood up in layers, with a net of simulated ropes. The third attempt; the first two missed. | Finished. | only if something looks off |
| `mag-arenas` | Gym, street, pep rally, city bowl, park, rooftop, final. | Finished. The city bowl is the weakest on a phone. | only if something looks off |
| `mag-faces` | 36 heads cut out and checked by hand. On `next`: a better neck line and `photos.json`. | A licensed set before anything goes public. | decision 2 |
| `mag-looks` | A look for all 2,435 players from checked profiles, open data and averages. | Finished. | decision 3, for more players |

The original instructions of each are in `briefs/`.

## Critics
They change nothing and never hear the builders' explanations.

| Agent | What | So far |
|---|---|---|
| `mag-critic-art` | Art critic: judges still pictures against the approved ones | Never ran on the finished whole |
| `mag-critic-motion` | Motion and sound critic: judges recordings: weight, pace, sync, sound | Never ran on the finished whole |
| `mag-critic-rules` | Rules and words critic: finds every difference from the current game, and any leak of the answer | Ran once on `main`. Its findings are in STATUS.md |
| `mag-critic-engineer` | Engineer critic: finds faults a player would meet: memory, races, lost graphics, access | Never ran on the finished whole |
| `mag-critic-stranger` | A stranger with a phone: plays the game for the first time and says where it is confusing or dull | Never ran on the finished whole |

## Also worked here, no longer needed
- **Figure makers A and B** built the other two body styles (`collage/figure-a/`, `figure-b/`, briefs 12 and 13). Playable with `?style=1` and `?style=2`, with their best ideas in `IDEAS.md`.
- **Two illustrators** made drawings with an image model (briefs 01 and 02). Dropped the same day, when the owner asked for everything in code. Nothing of theirs is in the game.

## Who used what
The lead and most builders ran on Claude Opus 5.6. The looks table, the arenas, figure maker B, the first two hoops and the rules critic ran on GPT-6.3 Astra. Nothing here depends on a certain model.

Some builders also read general craft guides, the OpenGame skills (game feel, audio, performance, capture, verification and others). They are not part of this repository. With the OpenGame command line tool installed, `opengame setup` adds them. They help, but nothing needs them.
