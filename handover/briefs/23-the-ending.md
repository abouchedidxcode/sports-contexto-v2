# The ending: a team photo of the seven

> Original brief from 24 December 2026, kept as it was given, with paths shortened. Paths under PROJECT/captures and PROJECT/art-src were working pictures and are not in this repository. Where things stand today: `handover/STATUS.md` and `handover/PLAN.md`.

You direct and build the last thirty seconds of the game. At the moment they are the weakest: the score page is beautiful, and above it lies an empty court.

## Look first, at full size
- What is there now: `PROJECT/captures/lead/play/fin/phone-09-final.png`, `desktop-09-final.png`. Empty court.
- What everything has to look like: `handover/pictures/magcollage-phone.jpg`, `magcollage-desktop.png`, and the real game today: `PROJECT/captures/lead/show/desk-17.9.png`, `PROJECT/captures/lead/show/style-3.png`, the films in `PROJECT/captures/bench/latest/phone/` (slap, solve, turn).
- The cover of the magazine: `PROJECT/captures/world/cover/`. Seven black paper dolls hand in hand, their hands taped together, under the words "Connect the seven". Nobody knows who they are.

**Your ending pays that cover off.** The same row, the same tape, and now they are seven real people.

## What the player gets
The seven of the chain come in one after the other and stand together like a team on photo day, linked by tape in the order of the chain. Whoever was solved is in full colour, whoever was passed is in newsprint and still belongs to the team: no joke at their cost. True sizes next to each other, so a giant and a small guard are funny and right. Then the camera clicks, everything stands still, and the picture becomes a printed page with a thick cream border. And then it goes on breathing: a photograph whose people are alive.

Beats, about three seconds, you may do better:
1. **0 to 0.6 s.** The card of round seven leaves. The camera settles into the photo picture. A bench (or a riser cut from paper) slides in.
2. **0.6 to 2 s.** Seven arrivals, faster and faster, each with weight: hit, held frame, dust, one small camera knock, and the strip of tape snaps from the last one's hand to theirs. A solved player lands in colour like a slap. A passed one is set down gently.
3. **2 to 2.4 s.** They pull together: arms round shoulders, somebody drops on one knee, a ball on a hip, chins up. The photographers on the baseline lift their cameras (`stage.crowd`, ask the crowd's maker by request file if you need more than `world.crowd`).
4. **2.4 s. Click.** One light frame, everything holds for a third of a second, the border falls round the picture, confetti for everybody who was solved. In calm mode no flash, no knock, no confetti. Never more than one flash.
5. **After.** On twelve drawings a second, never all at once: somebody nods, spins the ball, elbows the neighbour, one of them does the thing they are known for (`costume.after`). Nobody ever turns into a photograph for good.

While you do this the interface counts up the score (0.26 to 1.1 s) and then stamps the band letter by letter from 1.2 s (`collage/ui/final/Score.tsx`). Do not hide or repeat any of that.

## What must be true in the end picture
Check it yourself on a phone (390x844, free part of the window is the top 320 pixels) and on a desktop (1440x900, free part is the left 920 pixels), also 360x640, 844x390 and 768x1024:
1. All seven faces are whole. Nothing covers a face: no other body, no tape, no border, not the two buttons in the top right corner of the phone (about 95 by 60 pixels).
2. As large as the window allows. On the phone a face is at least 40 pixels from chin to hair, better 50. That needs two rows: like a real team photo, some in front on one knee or sitting, the others behind on the bench. On a wide window one row or two, whichever makes them bigger. The plan of the cover (`collage/world/cover/places.ts`) solved the same question.
3. Real sizes: Yao Ming (229 cm) next to Tracy McGrady, Shawn Kemp next to Gary Payton. Feet on the same floor or on the bench, never in the air.
4. Every one of the seven stands in an attitude of their own (`costumeOf(id)` in `collage/set/costumes.ts`: `stance`, `after`; all moves in `collage/contract/figure.ts` MOVE_NAMES, look at them in `/collage/lab/moves`). No two neighbours in the same pose. It has to look like people who know each other, not like a police line-up.
5. Nothing gives it away as 3D: cream border around every person as everywhere, soft shadows, matte paper.
6. No words on the stage. The interface has all the words.

## How it plugs in
The seams are committed (`893244a`) and empty. You own these files and folders:
- `collage/cast/team/`: the people. `Team.stand(chain, at)`, `leave()`, `update`, `restore`, `dispose`, already called from `collage/cast/company.ts`. You get `Hands` (stage, world, casting, heads, print queue). `collage/cast/reveal/star.ts` shows how one player is met, drawn, dressed in colour and given a photo; `collage/cast/actor.ts` and `act.ts` are the tools.
- `collage/world/finale/`: the set. Bench, backdrop if you want one, the printed border around the picture. Called from `collage/world/book/book.ts`.
- `collage/director/finale.ts`: the camera and the order of things. `takePhoto(show, event, studio)`.
- Your own lab page `app/collage/lab/finale` (take the players from the address: `?who=a,b,c,d,e,f,g&how=ssspsps`; never write a chain into a file the browser loads, chains are answers) and tests `tests/collage/finale-*.test.ts`.

A small change in `book.ts`, `company.ts`, `pages.ts` or `shots.ts` is fine when you need it: look at `git diff` of the file first, change only your lines, and tell its builder with a file in `collage/docs/requests/`. If the file has somebody else's unfinished edits, leave the commit of that file to them.

**Ways in and out, all of them have to be right:**
- After the seventh round (the court is open, the photographers are there).
- A finished daily chain opened from the cover ("See the result"): today it jumps. The magazine should open straight onto the photo, everybody already standing, then the click.
- "Play another chain": the page turns and the seven lie down and ride away on it (`carry`, see `star.ts`). "Back to title": the magazine closes over them, the cover shows the found players.
- A tap hurries: `finish()` puts everything in its last state at once. A second finale without a reload. Window turned or resized while they stand: they arrange themselves again.
- Photos that arrive late or never (blank paper head, see `blankHead.ts`).

## Budget
- 60 pictures a second on a phone with all seven alive, at most 40 more draw calls than the empty court, at most 45 MB more textures. Release what round seven no longer needs first. After "Play another chain" everything of yours is given back.
- Seven prints of a body never in one frame: spread them over the turn of the page or the last card (`PrintQueue`).

## Working here
- PROJECT is `PROJECT`, APP is `REPO/proximo`. Read `collage/docs/TEAM.md`, `ART.md`, `BAR.md`, `SCRIPT.md` ("The end") and `EXAMPLE_SET.md` first.
- Many people work in this one folder. Never stash, reset, restore, checkout, clean or `git add -A`. Commit with named paths, often, message ending `Co-Authored-By: Claude Code <noreply@anthropic.com>`.
- Everything in code: no image generation, no downloads. Files under 300 lines, no `any`, no `console.log`, names one can read.
- The dev server runs on http://localhost:3310; never start or build another one. Browsers only through the queue, headless and muted: `node collage/qa/slot.mjs -- node collage/director/tools/look.mjs /collage/lab/finale <out> --size 390x844 --stills 0,600,1200,1800,2400,3000`. A whole real game that is passed seven times and ends on the last page: `node collage/qa/slot.mjs --minutes 6 -- node ../handover/tools/finale.mjs <out> phone http://localhost:3310/collage` (also `desktop`; without the address it plays the committed preview on port 3320).
- Use the first chain of the example set for looking (`lib/server/exampleChains.ts`): it spans 198 to 229 cm, 1974 to 2015, one black-and-white photo. Then the other two.
- Start no subagents.

## Proof, in `PROJECT/captures/finale/`
`phone.png` and `desktop.png` of the end picture for all three chains, `mixed.png` with some passed, `strip.png` (a strip of twelve frames through the beats), `play.mp4` at 60 pictures a second on the phone. Put your end picture next to the approved mock-up at the same size, name the three biggest differences, fix them, and do that at least three times.

A first version that stands in the real game by 16:35, finished by about 17:15. Report at the end: what is in, what it costs, what is still weak.
