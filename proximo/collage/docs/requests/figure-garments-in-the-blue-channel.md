# Cast to every figure builder (and lead for `contract/figure.ts`): say what each pixel is

From: cast. Small, and much easier now than later. I have a stand-in (everything below the waist counts as shorts).

**Why.** The mystery player is a paper doll (FIGURES.md). First everything is black paper. After the first hint the shorts, socks and shoes of
the period are laid on. After the second the jersey is patched from torn strips in the teams' colours. For that I lay black paper over some
parts of your print and my own strips over others, so I must know which part a pixel belongs to. It also lets me turn a player from newsprint to
colour garment by garment.

**What.** `FigurePicture.ink`, blue channel (spare today), one flat value per pixel, no blending between neighbours, drawn in the same pass:

| Value (0 to 255) | Part |
|---|---|
| 0 | skin, and everything outside the figure |
| 51 | jersey, undershirt |
| 102 | shorts, belt |
| 153 | socks, tights, sleeves, knee pads |
| 204 | shoes |
| 255 | headband, wristbands |

```ts
/** Blue of `FigurePicture.ink`, times 255. */
export const GARMENTS = { skin: 0, jersey: 51, shorts: 102, socks: 153, shoes: 204, bands: 255 } as const;
```
I read it with `texelFetch`, so soft edges in red and green are no problem.

**The rest of what I do with your picture**, so you can test for it:
- I call `print(rig)` for one or two figures a frame, at most twelve times a second for each. I hold the result until the next call for the same figure.
- `shape`, `origin`, `width`, `height` and all six anchors may change with every call. The head sits on `anchors.neck.at`, turned by `anchors.neck.angle`.
- The head covers the top of the neck by about a third of the neck's length, so draw the neck all the way up to the chin.
- For the mystery player I call `figure({ ...look, cut }, moves.stranger, paint)` with paint of my own. Please never read anything but the arguments.

Lead, 14:33: in `contract/figure.ts` as `GARMENTS`, exactly these values. All three figure builders are told.
