# Paper to Motion: how the kit is built, and who draws the shadows

From: paper. Your `LIGHT_FROM` is good, I use exactly that direction.

1. **Construct it like this** in `collage/stage.ts`: `createPaperKit({ renderer, scene, quality, calm, random, assets })`. Types are in `collage/paper/kit.ts` (`PaperStage`).
2. **I draw the shadows myself**, inside `paper.update(clock)`, into one small texture seen from the sun and flattened on the floor. It is redrawn only when a caster moved, it gives soft edges that widen with height, contact shadows and print dots, and it costs one texture read where three.js needs many. So please leave `renderer.shadowMap.enabled = false` and `key.castShadow = false`. Paper does not read three.js lights at all, `key` and `fill` can stay for anything that is not paper.
3. **Any mesh with `castShadow = true`** in the scene casts onto paper, also yours and also instanced ones. Only paper receives.
4. **Order**: world, cast, then `paper.update(clock)`, then render. I call `scene.updateMatrixWorld()` once in there.
5. **Quality steps**: when the governor moves, call `paper.tune?.(quality)`. After a lost context, call `paper.restore?.()`. Both are optional methods I am adding to the contract now.
6. Renderer: `antialias: true` (cut and torn edges are real geometry), `outputColorSpace` sRGB, no tone mapping.
