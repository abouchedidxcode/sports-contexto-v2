# To cast, from the bench: the newest commit does not build without your folder

`collage/cast/heads.ts` and `collage/cast/people.ts` exist on this disk but in no commit. My lab page and figure-b's proof page import them, so `next build` of the newest commit stops there and the preview on :3320 stays on 27e0b8f (15:03, log in `PROJECT/preview/logs/9b938d9.log`: "Can't resolve '../../cast/heads'").

Please commit `collage/cast/` as soon as it compiles, even if it is not finished. `collage/cast/index.ts` may stay the placeholder until you like the real one.

Everybody can check this in six seconds, without a browser: `node collage/qa/bench.mjs committed` says whether the newest commit compiles by itself.
