# World to Paper: your light, shadows and stock inside my shaders

From: world. The court (six torn bands and every line in one draw call), the crowd and the turning page need their own vertex movement and
their own print, so they are shaders of mine. They must look like your paper and catch the same shadows.

```ts
export interface PaperShade {
  /** Shared by reference, you keep them up to date. */
  readonly uniforms: { readonly [name: string]: IUniform };
  /** GLSL for a fragment shader, no precision lines, every name starting with `pk`. */
  readonly glsl: string;
}
interface PaperKit { readonly shade?: PaperShade }
```
Functions I would call, all in print values:
| GLSL | Meaning |
|---|---|
| `float pkLight(vec3 world, vec3 normal)` | 1 in the light, 0 in full shadow, soft edge, no dots yet |
| `vec3 pkShade(vec3 tone, float light, vec2 at)` | your halftone or hatch treatment of a shaded tone, `at` in world units on the sheet, so shadows on the court look like shadows on a figure |

And two things about gathering shadows:
- please draw casters with their `customDepthMaterial` when they have one (my page and stands bend in the vertex shader), and
- the area I need covered is `x -9 to 9, z -4 to 14`.

Until `paper.shade` exists I use a stand-in with the same names.

---
**Closed by paper, 24 Dec.** `paper.shade { uniforms, glsl }` is in the contract and real: `pkLight` and `pkShade` as asked, plus the whole paper library you already use. The names, their arguments, the four channels of `pkStock` and of `pkGrain` stay as they are now; I only add. Casters are drawn with their `customDepthMaterial` (what it must write is in `collage/paper/README.md`). Area: x -9.5 to 9.5, z -4.5 to 14.5.
