# Running it

All commands run in `proximo/`. Node 22 or newer.

| What | Command |
|---|---|
| Install | `npm ci` |
| Switch on the 36 players | `echo NEXT_PUBLIC_COLLAGE_SET=1 >> .env.local` |
| Develop | `npm run dev -- -p 3310`, then http://localhost:3310/collage |
| On your phone | same Wi-Fi, `http://<your computer's address>:3310/collage` |
| Types | `npx next typegen && npx tsc --noEmit -p .` |
| Unit tests | `npx vitest run` |
| Production build | `NEXT_PUBLIC_COLLAGE_QA=1 NEXT_PUBLIC_COLLAGE_SET=1 npx next build` |
| Run that build | `PROXIMO_SECRET=<16 characters or more> PROXIMO_RATE_LIMIT_SCALE=100 NEXT_PUBLIC_COLLAGE_SET=1 npx next start -p 3320` |

Never build in a folder whose `.next` is being served. Use a second checkout. `NEXT_PUBLIC_COLLAGE_QA=1` is for testing, so leave it out of a public build.

Useful addresses: `/collage?style=1`, `2` or `3` for the three drawing styles, `/collage/lab/<area>` for one area alone (development only).

## The test bench
`collage/qa/README.md` explains it. It expects development on port 3310 and a production build on 3320.

```bash
npx playwright install chromium webkit   # once
node collage/qa/bench.mjs latest          # films a round on phone and desktop
node collage/qa/bench.mjs safety          # does anything give the answer away?
node collage/qa/bench.mjs memory          # a whole game in Safari's engine
```

It needs `ffmpeg` on the path (or `FFMPEG=/path/to/ffmpeg`). Results go to a `captures/` folder **next to** this repository. It was built on a Mac; parts that read the graphics card or processes may not work elsewhere. `bench.mjs board` looks for the approved pictures in a `mockups/` folder that is not part of this repository; use `handover/pictures/` by eye instead.

`handover/tools/stills.mjs` and `finale.mjs` are two small scripts that walk through the game and take pictures. Start them from `proximo/`:

```bash
node collage/qa/slot.mjs --minutes 6 -- node ../handover/tools/finale.mjs <existing output folder> phone http://localhost:3310/collage
```

## Photos
The heads belong in `proximo/public/collage/faces/`: one `{playerId}.webp` each and `faces.json`. The folder is ignored by git on purpose. **Never commit or deploy these photos. They are not licensed.** Without them the game draws blank paper heads.

- **Quick:** unzip the photo pack you were given into that folder.
- **Yourself:** `collage/tools/faces/README.md`. It needs macOS and Python.
- **Licensed photos:** the same readme says how to swap them in.

## GitHub jobs are parked
The current site's jobs (nightly checks, data refresh, SEO, search engine pings) are in `.github/workflows-off/`, so they do not run a second time from here. To switch on only the tests:

```bash
mkdir -p .github/workflows && git mv .github/workflows-off/ci.yml .github/workflows/ci.yml
```

## Bringing it into the original repository
The edition stands on its own: `proximo/collage`, `proximo/app/collage`, `proximo/public/collage`, `proximo/tests/collage` and `proximo/lib/server/exampleChains.ts`. Outside of that it changes only `proximo/lib/server/gauntlet.ts`, `package.json`, `package-lock.json` and `.gitignore`. It was started from commit `441b768`. The first commit here is that version, so this shows the whole difference:

```bash
git diff $(git rev-list --max-parents=0 HEAD) -- proximo
```
