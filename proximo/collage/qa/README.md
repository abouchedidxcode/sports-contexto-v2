# The test bench

Plays the real game in a hidden, silent browser, films it with its own sound, measures it, and tries to catch it giving something away. Run everything from `proximo/`. Every command takes its own place in the queue, so it needs no `slot.mjs` in front of it.

```
node collage/qa/bench.mjs latest                       one whole round on phone and desktop, filmed with sound, into captures/bench/latest/
node collage/qa/bench.mjs record round                 one film with close-ups, quarter speed, strips and a sheet
node collage/qa/bench.mjs stills tour --devices all    pictures of every screen on every size
node collage/qa/bench.mjs play "guess rim; solve"      only plays it and says what went wrong
node collage/qa/bench.mjs board                        approved pictures beside ours in the same state
node collage/qa/bench.mjs safety                       does anything give the mystery player away?
node collage/qa/bench.mjs memory                       a whole game in Safari's engine, memory drawn round by round
node collage/qa/bench.mjs heavy "cover; wait 5s"       names the source lines that fill memory and the graphics card
node collage/qa/bench.mjs committed                    does the last commit compile by itself? the gate before a preview refresh
node collage/qa/bench.mjs figures --makers a,b,c       covered-head sheets under letters drawn by lot
```

Output goes to `PROJECT/captures/bench/<date-time>-<name>/` with `stamp.json` (commit, uncommitted game files, a fingerprint of the source, load of the machine), `log.txt` and usually `report.md`. The exit code is 0 only when nothing was found.

## Options most commands know

| Option | Meaning |
|---|---|
| `--device phone` | `phone` 390x844, `small` 360x640, `large` 430x932, `tablet` 768x1024, `wide` 1024x768, `iphone` 390x664 at 3x, `desktop` 1440x900 |
| `--on dev` | `dev` is the working tree on :3310, `preview` the production build on :3320, or any address |
| `--engine safari` | the engine every iPhone runs. It can be played, photographed and weighed, not filmed or slowed down |
| `--seed bench-1` | which chain. The same seed always deals the same seven. With the example set: `bench-1` is chain 1, `chain-2`, `chain-3` |
| `--calm` | reduced motion |
| `--throttle 4` | a processor four times slower. The graphics card is never slowed |
| `--network phone` | `phone` 12 Mbit and 70 ms, `slow` 1.6 Mbit and 150 ms |
| `--quality low` | the stage's own quality switch |
| `--plant` | puts faults in and expects every one to be found |
| `--quiet` | waits until no other browser job runs, for timing |
| `--change file.json` | `[{"from": "...", "to": "..."}]`: exchanges text in the game's scripts on their way to this one browser. Tries a suggested fix without touching anybody's file |
| `--with file.js` | runs a script in the page before the game |

## Taking a take

A take is a preset or steps in quotes. Presets: `tour` every screen and moment once, `round` one whole round for critics, `closing-in` far to rim, `many` thirty guesses, `fast` names in a hurry, `clock` waits out every hint, `passer`, `returning` leaves and comes back, `approved` the moment in the approved pictures.

```
node collage/qa/bench.mjs record "guess far; guess #6; wait still; solve; wait 2s" --device desktop
```

Steps: `cover`, `cover first`, `slides`, `play random|daily`, `resume`, `guess Tim Duncan`, `guess #38`, `guess rim|paint|midrange|three|deep|far`, `fast far, deep, #38`, `fast 8`, `miss Zzyzx`, `typing Kob`, `clear`, `wait 2s`, `wait landed`, `wait still`, `wait hint`, `wait clock 14`, `hint`, `pass`, `keep`, `solve`, `next`, `skip`, `home`, `leave 3s`, `reload`, `rotate`, `howto`, `stats`, `menu`, `review 1`, `sound off`, `share`, `close`, `replies late 1.5s|refused 429 2|cut 2|fine` for a server in trouble, `blackout 3s` for a graphics card that gives up, `still name`, `mark name`, `finish solving|passing`, `repeat 3 { ... }`. The whole language is at the top of [lib/script.ts](lib/script.ts).

Every touch, click and key is a real one, sent to where the thing is on screen. The bench asks the local server for the answers before the page opens and keeps them in its own process.

## Looking closer at a film

```
node collage/qa/bench.mjs strip round --at r1.guess2.picked-0.1 --seconds 1.2 --clip
node collage/qa/bench.mjs sheet round --every 2
```

The first word is a run folder or a part of its name; without one the newest film is used. `strip` puts every sixtieth of a second into one picture (`--every 2` every second one, `--crop w:h:x:y`), `--clip` also cuts the piece out at real and at quarter speed. `moments.json` lists every moment you can name.

A film is made in real time. The page is never slowed or stepped for the camera. Quarter speed holds each real picture four times as long. A flash and a click at the end of every take prove that sound and picture are within one frame; the report says so or says that they are not.

## Checks

| Command | What it asks | Planted faults it has caught |
|---|---|---|
| `selftest` | is the camera honest: sync, dropped pictures, frozen page | a sound 40 ms late, a page frozen for 180 ms |
| `safety leaks` | plays the same steps against two different secrets and compares everything that can be read: traffic, page, storage, memory, look-ups, timers, drawn letters, console | one leak in each of the eight places |
| `safety game` | photos only of guessed, solved or passed players, no other picture files, forbidden words, security header, errors, over a whole tour | five of five |
| `memory` | page under 450 MB, textures and buffers under 160 MB, no growth from round to round, no multisampling on phones | 24 MB lost every round |
| `soak --minutes 20` | the same over chain after chain | |
| `heavy` | who made it and who still holds it: objects, big arrays, 2D sheets, pictures, shapes and hidden samples on the card, by file and line. Development server only | |
| `mutants` | sixteen mistakes put into the game's glue in memory, each must make its unit test fail | sixteen of sixteen |
| `committed [commit]` | exports the commit without anybody's unsaved work and compiles it | |

`npx vitest run tests/collage` runs the unit tests of the game's glue and of the bench itself.

## Blind sheets for the figure contest

`figures` prints the covered-head test (Bogues, Iverson, Jordan, Durant, O'Neal, Yao, Bol) with and without heads and every held pose of a move, the same for each maker, under letters drawn by lot. Who is who is written to `captures/bench/.keys/`: never give that folder to a judge. `--who "Name,Name"`, `--move dunk,jumper`, `--news` for newsprint, `--cost` for the price of one pose. `moves dunk --maker game` prints one maker openly.

## The queue

`node collage/qa/slot.mjs -- <command>` runs any browser job in one of four places and stops it after four minutes (`--minutes`). `--quiet` waits until nobody else has a browser open and writes the load of processor and graphics card before and after to the file named in `COLLAGE_QUIET_LOG`.

**Never start Safari's engine without the bench.** It has no switch for silence and would play through the owner's speakers. The bench silences it before the first script of the page runs.

## What this cannot see

- A phone. The graphics card here is a desktop's, `--throttle` slows only the processor, and memory limits of iOS do not exist on a Mac. A pass here is needed, not enough.
- Whether it is beautiful, funny or right. That is for critics.
- The feel of a finger: touches are real events, but nothing covers the glass.
- What the speakers of a phone do to the sound.
- On the development server: size, loading time and memory. Use `--on preview`.
