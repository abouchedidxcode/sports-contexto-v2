# Proximo Hoops: Art Direction (Phase 2, "Lost Arcade Cabinet")

Status: proposal for owner review. Author: Retro Arcade Art Director.
Decision already made by the owner: "arcade energy, readable data". Bold colour, oversized type, scoreboard HUD, character-select energy, dramatic reveals. Pixel art lives on headers, badges, sprites and effects. Guess data stays crisp and readable on a phone.

The feeling: you found a 1990s basketball cabinet in a dusty arcade, put a coin in, and it still works. It is loud in colour, calm in behaviour. We keep the project rule of "no flashing, no timers, no countdowns": the energy comes from colour, scale and stepped motion, not from strobing.

Everything is original. No NBA Jam logo, flame logo, characters, fonts, announcer lines or any NBA or team marks. Franchise colours may appear as plain colour fills on the generic jersey sprite only.

## 1. Palette

Twelve tokens per theme. Same names in both themes, so components never branch on theme. Default theme follows `prefers-color-scheme`; "Arcade night" is the hero look in marketing and share cards.

| Token | Role | Arcade night (dark) | Daylight court (light) |
|---|---|---|---|
| `--night` | page background | `#0B0B1E` | `#F8EFD6` (hardwood cream) |
| `--panel` | cards, HUD, rows | `#1B1B40` | `#FFFBEF` |
| `--raised` | pressed or selected fill, input wells | `#2A2A5C` | `#EBDDB8` |
| `--ink` | primary text, borders, hard shadows | `#F7F1DF` | `#1A1038` |
| `--dim` | secondary text, captions | `#B4B2D6` | `#4F4678` |
| `--orange` | brand, ball, primary actions | `#FF8A2B` | `#B8470A` |
| `--yellow` | score, stars, "closest" | `#FFD62E` | `#8A6100` (text) / `#FFC21A` (fill, `--yellow-fill`) |
| `--cyan` | cold, info, links | `#2EE6F0` | `#006B78` |
| `--pink` | hot, hearts, streak | `#FF4D94` | `#B8135F` |
| `--green` | success, "got it" | `#4BE38A` | `#0A7A3E` |
| `--red` | alert, sound-off X, error-ish states | `#FF5A52` | `#B3261E` |
| `--shadow` | hard drop shadow | `#000000` | `#1A1038` |

Light-theme accent tokens are deliberately darker so they work as text. For a bright yellow fill in light theme use `--yellow-fill`; ink text on it is 11.05:1.

Language reminder: states are "warmer", "closer", "farther", "getting closer". Never "wrong", "invalid", "failed", "incorrect", in copy or in any colour-coded label. Red is therefore reserved for the sound-off glyph and genuine system problems (network), never for a guess.

### 1.1 Contrast (computed, WCAG 2.x relative luminance)

Computed with a script over the hex values above. Pass = 4.5:1 for body text, 3:1 for large text (18.66px bold or 24px and up) and for UI glyphs.

Arcade night, text on surfaces:

| Foreground | on `--night` | on `--panel` | on `--raised` | Use |
|---|---|---|---|---|
| `--ink` | 17.21 | 14.56 | 11.74 | all body text |
| `--dim` | 9.51 | 8.05 | 6.49 | captions, labels |
| `--orange` | 8.25 | 6.98 | 5.63 | body-safe accent text |
| `--yellow` | 13.79 | 11.67 | 9.41 | scores, highlights |
| `--cyan` | 12.67 | 10.72 | 8.64 | cold labels, links |
| `--pink` | 6.24 | 5.28 | 4.26 (large text only) | hot labels |
| `--green` | 11.71 | 9.91 | 7.99 | success |
| `--red` | 6.32 | 5.35 | 4.32 (large text only) | system alerts |

Arcade night, text on filled buttons (button text is `--night`): on yellow 13.79, orange 8.25, cyan 12.67, pink 6.24, green 11.71, red 6.32. All pass body text.

Daylight court, text on surfaces:

| Foreground | on `--night` (cream) | on `--panel` | on `--raised` | Use |
|---|---|---|---|---|
| `--ink` | 15.58 | 17.27 | 13.25 | all body text |
| `--dim` | 7.38 | 8.19 | 6.28 | captions, labels |
| `--orange` | 4.64 | 5.15 | 3.95 (large only) | accent text |
| `--yellow` (text) | 4.83 | 5.35 | 4.11 (large only) | scores |
| `--cyan` | 5.43 | 6.02 | 4.61 | cold labels |
| `--pink` | 5.55 | 6.16 | 4.72 | hot labels |
| `--green` | 4.74 | 5.25 | 4.03 (large only) | success |
| `--red` | 5.70 | 6.32 | 4.85 | alerts |

Daylight court, text on filled buttons (button text is `--panel` `#FFFBEF`): on orange 5.15, pink 6.16, green 5.25, cyan 6.02, red 6.32, yellow-text `#8A6100` 5.35. Primary button alternative: ink fill with cream text 15.58. Ink text on `--yellow-fill` 11.05, on `#FF8A2B` fill 7.59.

Non-text contrast: panels are separated from the page by a 2 px `--ink` border, not by fill difference (panel vs night is only 1.18 dark and 1.11 light, which is fine because the border carries it: ink vs night is 17.21 dark and 15.58 light). Never rely on colour alone for proximity: each band also carries a label word and a sprite icon.

### 1.2 Proximity bands (guess data)

Rank is the hero number. Band colour is decoration on top of a label and an icon.

| Rank | Label | Icon | Night colour | Day colour |
|---|---|---|---|---|
| 1 | "That's the one" | `trophy` | `--yellow` | `--yellow-fill` bar, ink text |
| 2 to 10 | "On fire" | `flame1`/`flame2` | `--orange` | `--orange` |
| 11 to 100 | "Hot" | `star` | `--pink` | `--pink` |
| 101 to 1,000 | "Warm" | none | `--green` | `--green` |
| 1,001 and up | "Cold" | none | `--cyan` | `--cyan` |

("On fire" is generic basketball slang. We do not reproduce any game's announcer lines or logos.) The proximity bar fills in whole pixel-block segments (16 segments of 4 CSS px by 12 CSS px), no gradients.

## 2. Typography

Install with fontsource (registry reachable, all verified at 5.3.0): `@fontsource/press-start-2p`, `@fontsource/vt323`, `@fontsource/chakra-petch`. Import only the weights used, `latin` subset, `font-display: swap`. Fallbacks listed below must be metric-sane so layout does not jump.

| Job | Family | Weights | Why | Sizes (CSS px) |
|---|---|---|---|---|
| Display (headers, round banners, rank-1 reveal) | **Press Start 2P** | 400 | The most unmistakable 8-bit voice. It is wide and glyph-dense, so legibility collapses small. Rule: 20 px minimum, always uppercase, at most 3 words per line, never for guess data or body. | 20 (section tag), 24 (screen title mobile), 32 (title mobile hero), 40 to 56 (desktop and reveals). Line height 1.4, letter-spacing 0. |
| Numerals and scoreboard (rank, score, streak, round counter) | **VT323** | 400 | A CRT terminal face with tall narrow digits that stay distinct (0 vs O, 1 vs l) and fit a lot of digits in a phone column. It is thin, so it is used only at 28 px or larger and with tabular spacing (monospace by nature). | 28 (HUD small), 40 (rank in guess row), 64 (round score), 96 desktop hero number. Line height 1. |
| Body, guess names, buttons, captions | **Chakra Petch** | 500, 700 | Squared, techno, slightly retro letterforms that suggest the era without hurting reading speed; generous x-height and open counters, good at small sizes on 390 px screens. Player names are the real content, so they get the most readable face. | 16 (body, caption minimum), 18 (guess name, input), 14 (dim captions only, 700 weight), 20 (button label). Line height 1.35. |

Fallback stacks: Press Start 2P then `ui-monospace, monospace`; VT323 then `ui-monospace, monospace`; Chakra Petch then `system-ui, sans-serif`.

Legibility rules for phones: never set the display face below 20 px; never set a guess name in a pixel face; text over any sprite or pattern sits on a solid `--panel` plate; never letter-space body text; no text shadows on body (hard 2 px shadow allowed on display only, using `--shadow`).

Font budget: three families, three or four files, roughly 60 KB total subset.

## 3. Pixel grid rules

- Base pixel: `--px: 4px` on phone, `--px: 4px` on desktop at 1x and `6px` for hero sprites. One art pixel equals one `--px`. Layout spacing snaps to multiples of `--px` (4, 8, 12, 16, 24, 32).
- Sprites render only at integer scales (3x to 6x, 4x default) with `image-rendering: pixelated` for any raster export and `shape-rendering="crispEdges"` for SVG (helper `spriteToSvg` already does this).
- Borders: 4 px solid `--ink` on cabinets (HUD, modal, title plate), 2 px solid `--ink` on rows and inputs. Corners are stepped: build with a 4 px notch, either `clip-path: polygon(...)` or the box-shadow pixel-corner trick. No `border-radius` anywhere, no blur anywhere.
- Shadows: hard offset only, `4px 4px 0 var(--shadow)` on raised plates, `2px 2px 0` on rows, none when pressed (the element translates by the same offset to mimic a button press).
- Fills: flat colour. At most one 2-tone dither (checkerboard of `--panel` and `--raised`, 4 px cells) allowed as a page background or HUD backdrop, kept at low contrast so text on it still passes (text always on a solid plate).
- Header band: a 12-tile pixel court floor or skyline strip, 4 px per art pixel, decorative `aria-hidden`.
- Sprite halo on dark: sprite outlines are deep indigo `#14102E`, the same as the night background. On `--night` always seat a sprite on a `--panel` chip with a 2 px ink border, or recolour `K` to `--ink`.

## 4. Motion

Principle: movement is stepped like sprite frames, never smooth, and never flashes. All motion is CSS `steps()` or `requestAnimationFrame` at 8 to 12 fps equivalent.

| Event | Animation | Duration | Easing |
|---|---|---|---|
| Screen change | Pixel wipe: panel slides in from the bottom in 6 steps | 360 ms | `steps(6, end)` |
| Guess submitted | New row drops in from above, 4 steps, then rank number counts up to its final value in 6 steps | 320 ms + 240 ms | `steps(4)` and `steps(6)` |
| Closer than previous best | Row border changes to `--yellow` and the proximity bar fills segment by segment | 400 ms | `steps(8)` |
| "On fire" band (rank 2 to 10) | `flame1` and `flame2` alternate beside the rank | 2 frames per second, runs while the row is on screen, stops after 3 s | `steps(1)` |
| Round clear | Stepped scale-up of the trophy (3x to 5x in 3 steps), 8 star sprites pop outward in a ring once, no looping | 600 ms | `steps(3)` |
| Final reveal of the hidden player | Silhouette fills with the jersey recolour in 4 vertical bands, then the name types in at 30 ms per character | 900 ms plus typing | `steps(4)` |
| Button press | Translate 2 px, remove shadow | 80 ms | `steps(1)` |
| Sound toggle | Swap `speaker` and `speakerOff` sprite, no tween | instant | none |
| Attract idle | "INSERT COIN" style prompt blinks at no more than 1 Hz | 1 s cycle | `steps(2)` |

Hard limits: no element flashes more than once per second, nothing covers more than a small area with luminance change (safe under the WCAG 2.3.1 three-flashes rule), no parallax, no screen shake, no infinite loops longer than the visible duration of the row they decorate, no countdowns.

`prefers-reduced-motion: reduce` fallback: all `steps()` animations collapse to a single final frame (`animation: none`, `transition: none`), rank numbers appear at their final value, flames show static `flame1`, the attract prompt is static, the final reveal swaps instantly. Information is never carried by motion alone. Implement once in the global stylesheet:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }
}
```

## 5. Sound design

All sounds are synthesised live with the Web Audio API (oscillators and a short noise burst); no audio files, no samples, no licensing. Off by default; the player opts in with the speaker toggle (sprite `speaker`/`speakerOff`, persisted in `localStorage`, wrapped in try/catch). Create the `AudioContext` only on the first user gesture after opt-in. Master gain 0.12 with a 5 ms attack and a 20 ms release on every note to avoid clicks. Respect `prefers-reduced-motion` by also muting by default on the first visit (already off) and never auto-playing music. No background music in MVP; cues only.

| Cue | Synthesis |
|---|---|
| UI tap, key press | Square wave 880 Hz, 30 ms |
| Guess submitted (farther) | Triangle 330 Hz to 262 Hz glide, 120 ms |
| Guess is closer | Square 523, 659 Hz, 70 ms each |
| Guess is "Hot" | Square arpeggio 523, 659, 784 Hz, 60 ms each |
| "On fire" | Pulse (square) 659, 784, 988, 1319 Hz, 55 ms each, plus a soft filtered noise whoosh 150 ms |
| Round clear (the one) | Square fanfare 523, 523, 523, 659, 784, 1047 Hz, 90 ms each, last note 300 ms, triangle octave under |
| Reveal typing | Square 1320 Hz, 12 ms tick per character |
| Streak up | Triangle 784 to 1175 Hz sweep, 160 ms |
| Sound-on confirmation | Square 988 Hz, 60 ms (so the player hears what they enabled) |

Mute rules: instant mute on toggle; never play on page load; no sound for hover or focus; never louder than the master gain cap.

## 6. Screen inventory and wireframes

Five screens. Phone is 390 x 844 (single column, thumb zone at the bottom). Desktop is 1280 x 800 (a centred "cabinet" 960 px wide with side marquee art; the guess list never exceeds 640 px for scan speed). Each box below is a 4 px bordered plate unless noted. `[spr]` marks a sprite.

### 6.1 Title / attract screen

Purpose: the lost-cabinet moment. One primary action.

390 x 844:
```
+--------------------------------------+  y 0
| [court strip pixel header, 48px]     |
| PROXIMO       (Press Start 2P 32,    |
| HOOPS          orange, hard shadow)  |
|                                      |
|  +--------------------------------+  |  y 200
|  |   [silhouetteQuestion 6x]      |  |
|  |   centred, ball sprite above   |  |
|  +--------------------------------+  |
|  "Name anyone. Get warmer."  (16)    |
|                                      |
|  [ PLAY TODAY'S PUZZLE ]  (yellow    |  y 560
|     button, 56px tall, 20px label)   |
|  [ HOW TO PLAY ]  (outlined, 48px)   |
|                                      |
|  streak [flame1] 3   [coin] 120      |  y 700
|  (VT323 40)           [speaker]      |
| [court strip pixel footer]           |
+--------------------------------------+  y 844
```
1280 x 800: left third the marquee (title, 56 px display, tagline, two buttons stacked), right two thirds a cabinet-shaped plate holding a 6x silhouette on a dithered court floor with the hoop sprite at 6x top-right and a ball bouncing in three steps. Streak and sound toggle sit in a top bar. Everything above the fold.

### 6.2 Round intro

Purpose: character-select energy; reveal the category of hint (era, position) without the name.

390 x 844:
```
+--------------------------------------+
| ROUND 1 / 3   (VT323 28)   [speaker] |  HUD bar 56px
+--------------------------------------+
|  [ ROUND 1 ] (display 32, centred)   |
|                                      |
|  +--------------------------------+  |
|  | 3 slots in a row, character    |  |
|  | select style:                  |  |
|  | [silhouette][silhouette][..]   |  |  each 3x, panel chip,
|  | the active slot has a 4px      |  |  active slot = orange border,
|  | yellow border and a cursor     |  |  ">" blink cursor 1Hz
|  +--------------------------------+  |
|  "Mystery player: guess by          |
|   anything basketball."  (16)        |
|                                      |
|  [ START ] (yellow button 56px)      |  bottom 120px, thumb zone
+--------------------------------------+
```
1280 x 800: the three slots sit in a 3-column grid at 5x scale across the cabinet, active slot highlighted; START button right-aligned under the grid, Enter key hint shown.

### 6.3 In-round HUD (the main screen, most important to get right)

Purpose: scoreboard HUD on top, input pinned at the bottom for the thumb, guess list as crisp readable rows.

390 x 844:
```
+--------------------------------------+
| ROUND 1/3 | GUESSES 07 | [speaker]   |  scoreboard HUD, 56px, VT323 28,
+--------------------------------------+  panel, 4px ink border
| BEST   #  14      [flame1] ON FIRE?  |  best-rank plate 96px: VT323 64
| [proximity bar 16 segments]          |  rank, label 16 Chakra 700
+--------------------------------------+
| #14  Michael Jordan      [star] HOT  |  guess row 64px (2px border):
| #52  Chicago Bulls       [star] HOT  |  rank VT323 40 | name Chakra 18
| #310 Basketball Court         WARM   |  | label 14 700 + icon
| #4,210 Ocean                  COLD   |  list sorted by rank, newest row
| ...                                  |  gets a 4px yellow left bar
|                                      |  scrolls inside its own region
+--------------------------------------+
| [ Type a name or anything...   ] [GO]|  input 56px, 18px, pinned bottom,
+--------------------------------------+  safe-area aware
```
Notes: the list is the product, so rows are plain flat plates with no sprites larger than 16 px. The current best row is pinned above the list. Hints, give-up and menu live behind a single overflow button at the HUD's right, never competing with the input.

1280 x 800: three columns inside the 960 px cabinet: left 220 px scoreboard (round, guesses, streak, sound) stacked as VT323 readouts; centre 480 px guess list with input at its top (focus on load); right 220 px best-rank plate with the large flame sprite at 6x when on fire and the proximity bar vertical. Keyboard: Enter to submit, arrow keys to move through autocomplete, Escape to close it.

### 6.4 Round clear

Purpose: reward. Dramatic but calm: one stepped moment, then a quiet state.

390 x 844:
```
+--------------------------------------+
|        ROUND CLEAR  (display 32)     |
|     [star][star][star] (4x, pop)     |
|                                      |
|   +------------------------------+   |
|   | [jerseyTemplate 8x,          |   |
|   |  recoloured to the player's  |   |
|   |  franchise colours]          |   |
|   | PLAYER NAME (display 24)     |   |
|   +------------------------------+   |
|                                      |
|   GUESSES  07     SCORE  1,240       |  VT323 64
|   [flame1] STREAK 4   [crown] BEST   |
|                                      |
|  [ NEXT ROUND ] (yellow, 56px)       |
|  [ SHARE ]      (outlined)           |
+--------------------------------------+
```
1280 x 800: jersey and name plate on the left half at 8x, stats and buttons on the right half; trophy sprite at 6x above the title; same stepped reveal.

### 6.5 Final results

Purpose: the shareable scoreboard.

390 x 844:
```
+--------------------------------------+
|  [crown 4x]  FINAL SCORE  (display)  |
|            3,420  (VT323 96, yellow) |
|                                      |
|  ROUND 1  [check]  07 guesses  1,240 |  3 rows, panel plates,
|  ROUND 2  [check]  12 guesses    980 |  [lock] icon if a round
|  ROUND 3  [lock]   Not yet           |  was not reached
|                                      |
|  [flame1] STREAK 4    [coin] +120    |
|                                      |
|  [ SHARE RESULT ]  (yellow, 56px)    |
|  [ BACK TO TITLE ] (outlined)        |
+--------------------------------------+
```
The share text uses emoji-free pixel-block characters; the share card image is built from the same sprites. 1280 x 800: score hero left, round table right, the hoop sprite at 6x framing the total, buttons below the table.

## 7. Sprite inventory

Defined in `components/arcade/sprites.ts`, previewed in `docs/sprite-sheet.html` (screenshots in `docs/phase2/art/`). Original artwork, none depicts a real person: `silhouette`, `silhouetteQuestion` (24x32), `jerseyTemplate` (20x22, keys P S T K F), `basketball` (12x12), `hoop` (24x20), `trophy` (16x18), `star` (12x12), `flame1` and `flame2` (12x16), `crown` (16x10), `lock` (10x12), `check` (10x7), `heart` (10x9), `coin` (10x10), `speaker` and `speakerOff` (10x10, glyph key W is recolourable to `--ink`).

## 8. What to avoid

- A pixel font on a modern SaaS layout: no rounded cards, no blur shadows, no soft gradients, no glassmorphism.
- Pixel fonts for body text, guess names, or anything below 20 px. Guess data is always Chakra Petch or VT323 at the stated sizes.
- Copying or echoing any NBA Jam asset: logo, flame logo, characters, fonts, announcer lines ("Boomshakalaka" and similar), or any NBA or team logo or wordmark. Franchise colours as plain jersey fills only.
- Depicting a real, identifiable player; sprites stay generic silhouettes.
- Flashing, strobing, screen shake, looping celebration, timers or countdown UI.
- Words "wrong", "invalid", "failed", "incorrect"; red on guesses.
- Colour as the only signal (always label word and icon alongside colour).
- Dark outlines on the night background with no seat for the sprite (use a panel chip).
- Fractional sprite scales and `image-rendering: auto`: blurry pixels break the illusion instantly.
- Sports-app tropes (live-score tickers, betting visuals, team-crest grids): this is a puzzle cabinet, not a sports app.
- Autoplaying audio or music; sound is opt-in, synthesised, short.

## In-play header strip (2026-11-22)

`public/images/proximo-strip.webp` (2000x234): original pixel-art arena strip (crowd, hardwood, sideline), generated from the brief in this session and cropped from its letterbox. No text, logos or team marks. Shown behind the logo during play in the regular shell (`AppHeader` `STRIP_SRC`); the title screen keeps the full banner.

## v3.0 "Arcade broadcast" (2026-11-22) — supersedes sections 2-3 for the default shell

Direction from the owner: premium retro, an arcade broadcast look **rendered rather than pixel-drawn**. Rendered lighting and depth with the old arcade palette and framing; a late-90s cabinet, not a 16-bit console. Same palette. Desktop and phone are designed separately. The 720px centre column stays so the left and right rails remain free for ads.

**Where it lives:** `app/v3-skin.css` (tokens, arena background, panels, buttons, type), `app/v3-play.css` (cabinet top, scorebug, player card, console, guess rows), `app/v3-clock.css` (shot clock), `app/v3-screens.css` (title, found, final), `app/v3-mobile.css` (phones). Every rule is scoped to `html:not([data-kbd="custom"])`; the opt-in custom-keyboard shell keeps its measured layout.

| Element | v3.0 rule |
|---|---|
| Surfaces | Lit gradient "cabinet plastic" panels (`--panel-fill`), 1px blue rim, 14px radius, glass highlight on the top edge, soft drop shadow (`--lift`). Recessed wells (`--well-fill`, `--well`) hold readouts: scores, clues, ranks. |
| Buttons | Moulded arcade buttons: lit face, specular top, a dark 4px lip that compresses 3px on press. Yellow = the one primary per screen. Orange = Reveal (spend points). Lit outline = secondary. |
| Display type | Chakra Petch 700 italic, uppercase, chrome-to-gold gradient with a dark drop and warm glow (`--chrome`). **Press Start 2P is retired from UI text**; the pixel face survives only in the logo and jersey art. This resolves the 20px pixel-font minimum question. |
| Labels | Chakra Petch 700, 12px minimum, uppercase, 0.14-0.22em tracking ("broadcast caps"). |
| Numbers | VT323 with phosphor bloom for scores and ranks; the shot clock keeps its SVG seven-segment red LEDs (NBA shot clock red, small corner tenths under five seconds) in a steel bezel under smoked glass. |
| Icons | Rendered gold SVG (`GlossIcon`: star, trophy, crown) replace pixel sprites on the found and final screens. Jerseys stay pixel as brand tokens, set in lit wells. |
| Background | Arena light: a cool spotlight from the rafters, a warm court glow from below, a faint fixed CRT scanline. Nothing moves. |
| Motion | One 260ms screen entrance and 70ms button press. The clock's stripe drift and glow are driven by clock time (D45). Reduced motion removes all of it. No loops, no flashing; red stays reserved for system problems. |

**Hierarchy on the round screen:** clue first (20px reading text; the question is a 12px kicker), then the clock and input console, then the latest guess, then history. On phones the question kicker is screen-reader only and the status tab carries context.

**Dead-space decisions:** the in-play strip and scorebug weld into one cabinet top; the found screen is a balanced box (who / points / connection and next up / continue); the final screen pairs score with the band ladder and merges the breakdown into the chain list (one row per player: level, how found, points, link), and its scorebug drops the repeated chain.

**Review tooling:** `TOUR=1 npx playwright test e2e/visual-tour.spec.ts --project=desktop` saves every main screen at 1440, 1280, 820, 390 and 360 wide into `TOUR_DIR` (default `/tmp/proximo-tour`).

## Jerseys (2026-12-23, D51)

`Jersey.tsx` draws every jersey; `JerseyArt` is the same drawing for use inside another svg (the final chain). The cut and lettering come from Watch My Sports (`sports-watchtower/site/src/lib/jersey.ts`); the lighting, hard outline and slant are Proximo's. `jerseyTrim.ts` picks the trim: second franchise colour when it separates from the body, otherwise the third, with swaps for POR and LAC so no two teams match. Below 3.2 units of scale the fine piping and drop edge are left out. White lettering is kept wherever it reaches 3:1. `Crown.tsx` appears only for the top score band.
