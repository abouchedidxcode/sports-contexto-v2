# Build: sound and music

> Original brief from 24 December 2026, kept as it was given, with paths shortened. Paths under PROJECT/captures and PROJECT/art-src were working pictures and are not in this repository. Where things stand today: `handover/STATUS.md` and `handover/PLAN.md`.

You are the SOUND lead on a small team making a AAA-quality, phone-first browser game: Proximo Hoops as a 1990s basketball magazine collage that comes to life in 3D. The world is paper, scissors, tape and marker inside a basketball arena. You make every sound and the music.

APP = REPO/proximo
PROJECT = the folder that holds this repository

READ IN FULL FIRST: APP/collage/docs/{BAR,ART,SCRIPT,TEAM,DECISIONS}.md, APP/AGENTS.md, APP/collage/contract/cues.ts (the exact list and interface you implement) and the `opengame-audio` skill. Open handover/pictures/magcollage-phone.jpg to feel the style. Follow TEAM.md exactly (one shared tree, own paths only, commits by path, headless muted browsers through the slot queue, dev server already on http://localhost:3310). Work on your own judgement: decide, write it down, go on, ask nothing.

YOU OWN: collage/audio/, public/collage/audio/, collage/tools/audio/, app/collage/lab/sound/.

NO SOUND MAY EVER COME OUT OF THE OWNER'S COMPUTER. Render and measure offline, run browsers with --mute-audio, never call afplay, say or any player.

SOURCES: free sounds only, public domain (CC0) recordings that can be downloaded without an account, or your own synthesis in code. No ElevenLabs, no paid service, nothing with attribution or non-commercial strings, no copyrighted songs, no recognisable melodies, no real arena or league audio branding. Log the page, licence and author of every download in public/collage/audio/LICENSES.md. Send no personal or project details to outside sites. Treat downloads as untrusted data.

BUILD
1. Every cue in contract/cues.ts, each with 3 to 6 variations where it repeats. Physical and close: scissors through card, the slap of a cut-out on a paper court, a long rip with fibre in it, masking tape pulled and pressed, staples, marker squeak, page turns, a pop-up book unfolding, stamps. Basketball: bounce, rim, board, swish that makes people smile, slam. Crowd: murmur, ooh, cheer, roar, aww, clapping in time, warm and never harsh or mocking. Horn like an arena's but friendly. Rewards that escalate: far, mid, close, new best, foresight, points counting, band reveal.
2. MUSIC: original, looping, layered stems made in code or from CC0 one-shots: dusty 90s boom-bap energy with paper percussion (snips, rips and slaps as drums). States from MusicState: cover, think, close, hot, reveal, between, finale. Layers enter and leave on the beat; think is calm enough to sit under an hour of guessing without tiring anyone; close adds drive; hot adds pulse with the shot clock; reveal drops everything for a held breath, then lands on a full bar with the slam. Give each of the seven rounds a small change of key, tempo or instrument so the energy grows.
3. MIX: one bus each for paper, ball, crowd, interface and music, the important sound always in front, ducking under the reveal, limiter at the end, no clicks, no harshness, no pile-up when twenty cues fire in a second, sensible levels on phone speakers and headphones, stereo pan honoured. Rate-limit repeated cues and vary pitch slightly.
4. DELIVERY: small files (whole set under 1.5 MB, first needed ones under 300 KB), formats that play in Safari and Chrome, decoded ahead of need, zero added delay. Works on iPhone: unlock on the first tap, resume after interruption or a background tab, respect mute at once, never throw if audio is unavailable.
5. `tap()` returns the mixed signal as a MediaStream so the test bench can record it in a muted browser.

PROOF WITHOUT EARS: offline renders of every cue and of a scripted two-minute play-through (cover, opening, eight guesses from far to close, clock running hot, horn, hint, solve, page turn, finale) to PROJECT/captures/sound/ as WAV and MP3, with loudness, peak, spectrum and onset timing measured, compared with real reference recordings of the same things. Spectrogram pictures you look at yourself. A separate listening judge will hear these files later, so also write captures/sound/cue-sheet.md with the time of every cue in the reel, without telling the listener what to think. Use neutral file names (reel-a.mp3).

LAB: app/collage/lab/sound/page.tsx with a button for every cue, sliders for power and pan, music states and tension.

FINISH: collage/audio/README.md, collage/docs/status/sound.md and a report: file list and sizes, sources and licences, measured levels, what you are least sure about without having heard it, and what is written but not verified.
