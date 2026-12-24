# Art direction: a basketball magazine that plays itself

The owner picked the "Magazine collage" look from pictures. Those pictures are the floor, not the ceiling. Open them before you make anything:

- `handover/pictures/magcollage-phone.jpg` and `magcollage-desktop.jpg` (orange and blue)
- `handover/pictures/magcollage-a-phone.jpg` (tomato and pink), `magcollage-b-phone.jpg` (lime and violet)

`<project>` in this folder means the folder above the repository. Working pictures kept there on the first day are not part of it.

The whole game is one 1990s basketball zine come to life as a pop-up book. The title is its cover. Each of the seven rounds is a spread that unfolds into a court. Every player you guess is cut out of the magazine and slapped onto the court.

## Everything is made in code
The owner's rule: "Make everything and everything in code." Bodies, crowd, court, hoop, ball, paper, tape, stickers, lettering, motion, sound and music all come from code in this repository. No image model, no paid generation, no downloaded art or recordings. Three things are not code: the real player photos the owner asked for, open-licence font files, and facts such as heights.

Code may bake files ahead of time (a texture, a mesh, a sound), as long as the script that makes them is in the repo and makes the same file every time.

The approved pictures above, and the generated drawings in `<project>/art-src/`, are for looking at only. Nothing from them may ship: no crops, no traces, no textures taken from them.

## Statements a stranger can mark pass or fail

1. **Everything is paper.** Every object has a cut or torn edge and a small real thickness. Nothing looks like plastic, glass, metal or a web page.
2. **Cut-outs have a thick cream border**, about 2.5 to 4 percent of the figure's height, slightly faceted like scissor cuts, never a perfect smooth offset.
   The thick cream border means "this is a player" (or the ball, a tag, a sticker that matters). The crowd, the stands and the arena never get
   one per person or per thing: they are dark printed photographs on long strips with one thin, dirty cut or torn edge.
3. **Torn edges show pale paper fibre** and drop a small soft shadow. Light comes from the upper left everywhere, in 3D and in the interface.
4. **Ink first.** Black contour lines with changing weight. Spot colour sits slightly off the line, like a cheap two-colour press.
5. **Shade is halftone dots or hatching**, never airbrush gradients. Dots belong to the paper, so they move with it and never crawl on the screen.
   Little fill light, strong cast shadows, black that is really black. Without them a paper world looks washed out.
6. **Few colours, turned up.** Cream paper, ink black and two loud spot colours per round. Team colours may appear on jerseys. Each round changes the two spots.
7. **Matte always.** No gloss, bloom, glow, lens flare, neon, wet floor or glass. "Glow" is drawn as halftone or torn coloured paper.
8. **Black construction paper** behind the court, with folds, scratches and scuffs.
9. **Hand-made details**: masking tape, staples, marker scribbles, stickers, pinned scraps. Each one holds something up or points at something. No random litter.
10. **Real photo heads on printed paper bodies.** Heads are a little oversized, a quarter of an average figure (`HEAD_HEIGHT`), so a face reads on a phone and the body still looks like an athlete's.
   **A fan names Jordan, Iverson, O'Neal and Curry from a still of the playing view on a phone, without the tag.** So the photo keeps its real grey tones and the print dots on a face are fine: at least eight dots
   across one eye when the camera is close, and at playing distance the tones carry the likeness, not the dots. The face itself is never stretched, redrawn, torn or defaced. Bodies look like halftone photographs with an inked outline, as in the approved pictures, and are true to that player's height and build (see FIGURES.md).
11. **Black-and-white newsprint while guessing, full colour when solved.** Colour is the reward.
12. **Motion is stop-motion.** Figures move in crisp steps of 12 per second with held poses. The camera and the interface move smoothly at full frame rate.

## Never
Real team or league logos, sneaker brands, sponsor patches, real jersey numbers, watermarks, invented slogans or any text that is not already in the game. Jersey lettering is a three-letter franchise code. No blood, weapons, alcohol or mocking pictures of real people.

## Bodies
Built and printed by code, one of a kind for every player. See FIGURES.md and `collage/contract/figure.ts`.

## Photo heads
`proximo/public/collage/faces/{playerId}.webp` and `faces.json`. This folder is git-ignored and removable: the photos are not licensed for a public launch. The game must look finished without it, using blank paper heads.
