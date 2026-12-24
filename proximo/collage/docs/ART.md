# Art direction: a basketball magazine that plays itself

The owner picked the "Magazine collage" look from pictures. Those pictures are the floor, not the ceiling. Open them before you make anything:

- `<project>/mockups/round4/magcollage-phone.png` and `magcollage-desktop.png` (orange and blue)
- `<project>/mockups/round5/magcollage-a-phone.png` (tomato and pink), `magcollage-b-phone.png` (lime and violet)

`<project>` is `PROJECT`.

The whole game is one 1990s basketball zine come to life as a pop-up book. The title is its cover. Each of the seven rounds is a spread that unfolds into a court. Every player you guess is cut out of the magazine and slapped onto the court.

## Statements a stranger can mark pass or fail

1. **Everything is paper.** Every object has a cut or torn edge and a small real thickness. Nothing looks like plastic, glass, metal or a web page.
2. **Cut-outs have a thick cream border**, about 2.5 to 4 percent of the figure's height, slightly faceted like scissor cuts, never a perfect smooth offset.
3. **Torn edges show pale paper fibre** and drop a small soft shadow. Light comes from the upper left everywhere, in 3D and in the interface.
4. **Ink first.** Black contour lines with changing weight. Spot colour sits slightly off the line, like a cheap two-colour press.
5. **Shade is halftone dots or hatching**, never airbrush gradients. Dots belong to the paper, so they move with it and never crawl on the screen.
6. **Few colours, turned up.** Cream paper, ink black and two loud spot colours per round. Team colours may appear on jerseys. Each round changes the two spots.
7. **Matte always.** No gloss, bloom, glow, lens flare, neon, wet floor or glass. "Glow" is drawn as halftone or torn coloured paper.
8. **Black construction paper** behind the court, with folds, scratches and scuffs.
9. **Hand-made details**: masking tape, staples, marker scribbles, stickers, pinned scraps. Each one holds something up or points at something. No random litter.
10. **Real photo heads on drawn paper bodies.** Heads are oversized, about a third of the figure, so a face reads on a phone. The face itself is never stretched, redrawn, torn or defaced.
11. **Black-and-white newsprint while guessing, full colour when solved.** Colour is the reward.
12. **Motion is stop-motion.** Figures move in crisp steps of 12 per second with held poses. The camera and the interface move smoothly at full frame rate.

## Never
Real team or league logos, sneaker brands, sponsor patches, real jersey numbers, watermarks, invented slogans or any text that is not already in the game. Jersey lettering is a three-letter franchise code. No blood, weapons, alcohol or mocking pictures of real people.

## Body plates (format shared by the art and cast streams)
Bodies are drawn **without heads** and colour-coded, so the game can print any team and any skin tone.

- Source picture: one figure, neck to sneakers, on flat pure yellow `#FFE600`. Skin is flat red `#FF2D2D`, jersey and shorts flat green `#00B140`, trim (collar, armholes, side stripe, waistband, shoe accents, wristband) flat blue `#0047FF`, socks and shoes white. All shading is black ink line, black hatching and black halftone dots laid over those flats.
- Proportions: chunky and compact, big hands, big high-top sneakers, body about 2.2 heads tall so a big photo head completes it. Strong, athletic, dynamic, never clumsy.
- Torso faces the viewer or three-quarters, because the photo heads look forward. A short neck stump shows where the head goes.
- No ball in the picture. The ball is a separate cut-out. Leave the hand shaped to hold it.

Processed files in `proximo/public/collage/art/bodies/`:
- `{pose}-ink.webp`: greyscale, white paper to black ink, 768 px on the long side.
- `{pose}-key.webp`: lossless, half that size. Region code in green and blue channels: jersey (255,0), trim (0,255), skin (255,255), plain paper (0,0). Red channel is the figure mask.
- `bodies.json`: per pose `{ w, h, outline: [[x,y]...], holes: [[[x,y]...]...], neck: {x,y,angle,width}, handL, handR, ball: {x,y,r}|null, feet: {x,y}, chest: {x,y,width,angle} }`. All values are fractions of the picture (0 to 1, y down). `outline` includes the cream border and has 40 to 90 points. Only openings wider than 6 percent of the figure become holes, as a person with scissors would do it.

## Photo heads
`proximo/public/collage/faces/{playerId}.webp` and `faces.json`. This folder is git-ignored and removable: the photos are not licensed for a public launch. The game must look finished without it, using blank paper heads.
