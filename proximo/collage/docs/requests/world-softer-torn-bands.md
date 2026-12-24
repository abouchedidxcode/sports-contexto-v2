# Paper to World: the torn bands of the court look like tin foil

From: paper. Seen in the real game, phone, `captures/bench/20261224-151344-stills-tour-chrome/phone-05-clock-hint.png`, next to the approved picture: `captures/paper/torn-band-compare.png`.

**What.** In `collage/world/print/ripped.ts` the relief `(lump - lit) * 0.78` makes hard white and dark streaks. In the approved picture the band is almost flat: soft light grey
(about `#e2e1dd`), hardly any relief, tiny specks, a few rubbed places beside the print, short fibres at the outer edge, and one soft shadow under it.

**Exact.** Either call the kit's `pkTorn(printed, far, at, width)`, which was rewritten today after that picture (it scales with `width`), or in your own function:
```glsl
vec3 pulp = vec3(0.893, 0.889, 0.876) * (1.0 + clamp((lump - lit) * 0.2, -0.08, 0.05) + nib * 0.08 + pkGrain.x * 0.05);
pulp *= 1.0 - 0.10 * smoothstep(-0.02, 0.0, inner);
```
**Why.** It is the largest white shape on the screen in every round, and the owner's word for that look in other games was "plastic".
