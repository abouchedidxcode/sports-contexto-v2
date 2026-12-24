# Face pack

Turns player headshots into cut-out paper heads for the collage: `public/collage/faces/{playerId}.webp` and `faces.json`.

## Licence: local prototype only
The photos come from the public headshot address of nba.com, matched by the NBA id in `data/pack/pack.json`. **They are not licensed.** They may be used to look at the prototype on this machine. They may not go into a public launch, a commit or a deploy.
- `public/collage/faces/` is in `proximo/.gitignore`. Raw photos and working files are outside the repository, in `<project>/art-src/faces/`.
- **Remove them:** delete `public/collage/faces/`. The game then shows blank paper heads.
- **Swap in a licensed set:** put `{playerId}.png` files with a transparent background into an empty folder's `raw/`, set `FACES_SRC` to that folder and run `./build.sh --steps faces parse heads index check`. Overrides belong to one photo, so empty `overrides.json` first.

## Build
```bash
./build.sh                                # everything, from the photos on disk; fetches only missing ones
./build.sh --only stephen-curry yao-ming  # just these heads
./build.sh --steps index check            # write faces.json again and check the pack
./build.sh --steps sheets                 # contact sheets in <project>/art-src/faces/sheets/
```
Needs macOS (Vision finds eyes, mouth and chin), `swiftc` and a Python environment from `requirements.txt`. The first run fetches the face parsing model ([yakhyo/face-parsing](https://github.com/yakhyo/face-parsing), MIT, pinned by checksum). Everything runs on this machine.

## How a head is made
1. `vision.py` measures eyes, mouth, chin and tilt.
2. `parsing.py` labels face, ears, hair, headwear, neck and clothing.
3. `cutting.py` picks the line through the neck: long, a little curved, above the collar, no shoulders.
4. `marks.py` covers logos on headbands, see below.
5. `matte.py` cleans the outermost pixels of old background and scales. Every face gets the same height from eyes to chin (146 px). No photo is ever enlarged.
6. `outline.py` cuts the paper: a cream border of 5% of the head's height with 24 to 38 corners. **Through the neck there is no border.** The paper ends flush with the photo, so head and drawn neck meet skin to skin.
7. `skin.py` measures the skin, `index.py` writes `faces.json`, `check.py` checks every file.

**A face is only ever cropped, masked and scaled by the same factor both ways.** One thing in the photos is changed: league and maker logos on headbands are covered with the band's own fabric, because the art rules forbid real logos. That never touches skin or hair. `COVER_LOGOS = False` in `pack.py` turns it off.

## faces.json
```
{ "v": "<changes with the content>", "items": { "<playerId>": [...] }, "missing": ["<playerId without a photo>"] }
```
| Place | Value |
|---|---|
| 0, 1 | width and height of the picture |
| 2, 3 | x, y of the middle of the neck cut, in pixels. The photo runs on 3 rows below it, so no gap can show |
| 4 | width of the neck at the cut, in pixels |
| 5 | eyes to chin, in pixels |
| 6 | tilt in degrees, positive leans clockwise |
| 7 | skin as `#rrggbb`, or `null` where the photo does not show it well enough. For a black-and-white photo it is the grey of the face |
| 8 | outline, base64 of bytes x, y, x, y ... where 255 is the full width or height |
| 9 | `mono` (black and white), `chin` and `neck` as shares of width and height, `neckWidth` as a share of the width |

**Skin** is the evenly lit tone of forehead, nose and cheeks. Shine adds the same light to red, green and blue, so it is told apart from the skin's own colour and taken out. It is measured, never guessed.

## overrides.json
Corrections for single photos, in photo pixels.
| Key | Meaning |
|---|---|
| `nbaId` | another photo id than the one in the pack |
| `neckDepth` | length of the neck in face heights, normally 0.30 |
| `cutLine` | the neck cut as three points: left end, middle, right end |
| `keep`, `erase` | polygons that belong to the neck, or do not belong to the head |
| `marks`, `findMarks` | polygons of logos on headwear; `false` stops the automatic search |
| `scale` | size of this head, normally 1 |
| `skip` | leave this player out |
