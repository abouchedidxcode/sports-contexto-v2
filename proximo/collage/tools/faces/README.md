# Face pack

Turns player headshots into cut-out paper heads for the collage: `public/collage/faces/{playerId}.webp` and `faces.json`.

## Licence: local prototype only
The photos come from the public headshot address of nba.com, matched by the NBA id in `data/pack/pack.json`. **They are not licensed.** They may be used to look at the prototype on this machine. They may not go into a public launch, a commit or a deploy.
- `public/collage/faces/` is in `proximo/.gitignore`. Raw photos and working files are outside the repository, in `<project>/art-src/faces/`.
- **Remove them:** delete `public/collage/faces/`. The game then shows its drawn blank heads.
- **Swap in a licensed set:** put `{playerId}.png` files with a transparent background into an empty folder's `raw/`, set `FACES_SRC` to that folder and run `./build.sh --steps faces parse heads index check`. Corrections and notes belong to one photo, so first empty `overrides.json` (`{"players": {}}`) and `photos.json` (`{"photos": {}}`).

## Build
```bash
./build.sh --set --steps heads index check  # the example set: every player in photos.json
./build.sh --only yao-ming --steps heads index check
./build.sh --set --steps sheets             # close-ups in <project>/art-src/faces/sheets/
./build.sh --steps index check              # write faces.json again and check the pack
./build.sh                                  # everybody and every step; fetches only missing photos
```
Needs macOS (Vision finds eyes, mouth and chin), `swiftc` and a Python environment from `requirements.txt`. The first run fetches the face parsing model ([yakhyo/face-parsing](https://github.com/yakhyo/face-parsing), MIT, pinned by checksum). Everything runs on this machine.

**Which heads are finished:** the players in `photos.json`. They have the full size of their photo, and each was looked at by hand on black, cream and orange. All other heads come from an earlier version of the steps below and nobody has checked them one by one. They are smaller, with shorter necks, small ledges in the paper beside the neck and slightly stronger skin tones. `./build.sh` makes them again with today's steps; after that they need the same look.

## How a head is made
1. `vision.py` measures eyes, mouth, chin and tilt.
2. `parsing.py` labels face, ears, hair, headwear, neck and clothing.
3. `neck.py` follows both sides of the neck and picks the line through it: long, a little curved, above the collar, no shoulders. `cutting.py` decides what stays.
4. `marks.py` covers logos on headbands, see below.
5. `matte.py` cleans the outermost pixels of old background. Braids, rings and loose hairs keep their own colour. Under the fully transparent pixels the colours of the head run on softly, because a graphics card that shrinks a picture mixes those pixels in: black there would draw a dark line around small heads.
6. `outline.py` cuts the paper: a cream border of 5% of the head's height, about 30 corners in all. **Below the jaw the border runs out, and the last stretch of the neck has none.** There the scissors cut the photo itself, so its neck lies on the drawn body skin to skin. A border there would lie across the chest as a cream spike. Hair that hangs beside the neck keeps its border.
7. `skin.py` measures the skin, `index.py` writes `faces.json`, `check.py` checks every file.

Heads in `photos.json` keep every pixel and stay under 90 kB. All others get 146 px from eyes to chin and about 25 kB. No photo is ever enlarged.

**A face is only ever cropped, masked and scaled by the same factor both ways.** One thing in the photos is changed: league and maker logos on headbands are covered with the band's own fabric, because the art rules forbid real logos. That never touches skin or hair. `COVER_LOGOS = False` in `pack.py` turns it off.

## faces.json
```
{ "v": "<changes with the content>", "items": { "<playerId>": [...] }, "missing": ["<playerId without a photo>"] }
```
| Place | Value |
|---|---|
| 0, 1 | width and height of the picture |
| 2, 3 | the pin, in pixels: where the neck meets the shoulders. Normally the middle of the neck cut, with 3 more rows of photo below it. If something hides the neck in the photo, the pin lies **below the picture** and the drawn neck has to fill the gap |
| 4 | width of the neck, in pixels |
| 5 | eyes to chin, in pixels. Use it to give all faces one size: the pictures themselves differ |
| 6 | tilt in degrees, positive leans clockwise |
| 7 | skin as `#rrggbb`, or `null` where the photo does not show it well enough |
| 8 | outline, base64 of bytes x, y, x, y ... where 255 is the full width or height |
| 9 | `mono` (black and white), `chin` and `neck` (the pin) as shares of width and height, `neckWidth` as a share of the width, and for photos with a note their `season` and `age` |

**Neck:** necks differ in length. The way from the pin to the jaw is `neck` minus `chin`, not a fixed number.

**Skin** is the mean of all bare skin one can see on face and neck, without glare, deep shadow and beard. For a black-and-white photo it is that grey. It is measured, never guessed. It is the tone the eye sees, so a body printed in exactly this colour joins the neck without a step. Only a print that darkens its colours needs a lighter one.

## photos.json
What the photo shows, so the costume can be chosen to match. `season` is the first year of the season. `age` is the age then, `rough` means the year was judged from shirt and face (it may be off by a few years), `shirt` names the colours seen at the edge of the photo.

## overrides.json
Corrections for single photos, in photo pixels.
| Key | Meaning |
|---|---|
| `nbaId` | another photo id than the one in the pack |
| `neckDepth` | length of the neck below the jaw in face heights, normally 0.36 |
| `cutLine` | the neck cut as three points: left end, middle, right end |
| `pin` | where the neck meets the shoulders, if it is not the middle of the cut |
| `tilt` | the lean of the head, where the measured one is off (turned heads) |
| `keep`, `erase` | polygons that belong to the neck, or do not belong to the head |
| `trim` | `[pixels, row]`: takes a strip that mirrors the studio wall off the edge of the head, above that row |
| `marks`, `findMarks` | polygons of logos on headwear; `false` stops the automatic search |
| `scale` | size of this head, normally 1; not for photos in `photos.json` |
| `skip` | leave this player out |

## Newsprint
Tried with 20 heads, 64 px from hair to neck cut, black on cream: all 20 stay distinct and match their photo. Weakest are photos lit from one side (`michael-jordan`) and pale skulls and ears, which run into the paper at the edge. The skin tone above is the best measure for how much light to add:
- **Shader**, in the terms of `press` in `paper/press/print.ts`: `typical` = brightness of the skin tone instead of the blurred middle of the photo, share 0.7 (now 0.42), slope 1.45 (now 1.22), offset 1.16 (now 1.06).
- **CSS:** `filter: grayscale(1) brightness(1.28 * g) contrast(1.5); mix-blend-mode: multiply`, with `g = 1 + (0.54 / brightness - 1) * 0.7`.

These numbers were found by calculating the print outside the browser, not yet in the shader itself.
