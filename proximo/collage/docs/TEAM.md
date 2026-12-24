# How the team works

`APP` is `proximo-repo/proximo`. `PROJECT` is the folder above the repo clone.

## Read first
BAR.md, ART.md, FIGURES.md, SCRIPT.md, COPY.md, the contract in `collage/contract/`, and `proximo/AGENTS.md`. Then EXAMPLE_SET.md (who is in the first version).

## Who owns what
| Stream | Paths (only this stream edits them) |
|---|---|
| Director (lead) | `collage/docs/`, `collage/contract/`, `collage/app/`, `app/collage/page.tsx`, `package.json` |
| Motion (engine and choreography) | `collage/engine/`, `collage/director/`, `collage/stage.ts`, `collage/contract/engine.ts` |
| Paper (materials, tearing, lettering, scraps) | `collage/paper/`, `collage/contract/paper.ts` |
| World (book, seven courts, desk, cover, final issue) | `collage/world/` |
| Arenas (walls, stands, scenery of the seven places) | `collage/world/arena/` |
| Hoop and ball | `collage/hoop/`, `collage/ball/` |
| Crowd | `collage/crowd/` |
| Cast (acting, placing, mystery player, reveal) | `collage/cast/` |
| Figure (flesh, uniform, print) | `collage/figure/`; while three people compete for it `collage/figure-a/`, `-b/`, `-c/` |
| Moves (bones, poses, animation) | `collage/moves/` |
| Looks (facts about bodies) | `collage/looks/`, `public/collage/looks.json`, `collage/tools/looks/` |
| Drawing kit (stocks, tape, stickers, strokes, small props) | `collage/draw/`, `public/collage/stock/`, `collage/tools/draw/` |
| Interface | `collage/ui/` |
| Sound | `collage/audio/`, `public/collage/audio/` |
| Test bench | `collage/qa/`, `tests/collage/`, `e2e/collage/` |
| Faces | `public/collage/faces/` (never committed), `collage/tools/faces/` |

Each stream may have a lab page at `app/collage/lab/<stream>/page.tsx` that shows its own work alone. Lab pages do not exist in production.

Need something in another stream's files? Write `collage/docs/requests/<to>-<short-name>.md` saying what, why and the exact interface, and build against it with a stand-in. The owner closes it with a line at the bottom. The contract only grows.

## One tree, many hands
- Everyone works in the same checkout on the local branch `collage/3d-prototype`. Commit often, only your own files, by path: `git add <paths>` then `git commit -m "feat(collage): ..." -- <paths>`. End messages with `Co-Authored-By: Claude Code <noreply@anthropic.com>`.
- Never stash, reset, restore, rebase, clean, amend, switch branches, `git add -A` or touch files you do not own. Never push.
- Keep the tree compiling: run `npx tsc --noEmit -p .` before each commit. If someone else's file is broken for a moment, wait a minute and look again before reporting it.
- Strict TypeScript, no `any`, no `console.log`, files under 300 lines, explicit return types, meaningful names.
- The shared dev server runs at http://localhost:3310. Do not start another one in this folder and never run `next build` here.
  If it does not answer for more than a minute, anybody may run `python3 <project>/preview/dev-up.py`. It does nothing while the server is alive and brings it back otherwise.

## Browsers and heavy work
- Test browsers are headless, muted and use the GPU: `--headless=new --mute-audio --use-angle=metal --enable-gpu --ignore-gpu-blocklist`. No window ever opens on the owner's screen and no sound ever plays.
- Run every browser job through the queue: `node collage/qa/slot.mjs -- <command>`. It allows four at a time. One job per person, everything for one look in that job, under four minutes.
- Close what you open. Leave no process behind.

## Working as a gauntlet
1. Build something visible, then look at it: pictures at full size, frames of the motion, a recording at real speed. Compare with the approved pictures side by side.
2. List what is worst. Fix the worst thing first. Look again.
3. When it stops getting better quickly, change the method, not the polish.
4. You never grade your own work for the record. A fresh critic who has not seen your notes does that.
5. Report only what you saw. "Written, not seen" is a fine thing to say. "Done" means seen in the real game, reached through the real cover.

## Status
Each stream keeps `collage/docs/status/<stream>.md`: what works and was seen (with picture paths), what is written but not seen, what is weakest, what is next. Newest at the top, under 80 lines. Pictures go in `PROJECT/captures/<stream>/`, never in the repo.
