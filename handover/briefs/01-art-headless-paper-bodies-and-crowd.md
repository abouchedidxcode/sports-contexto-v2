# Art: headless paper bodies and crowd

> Original brief from 24 December 2026, kept as it was given, with paths shortened. Paths under PROJECT/captures and PROJECT/art-src were working pictures and are not in this repository. Where things stand today: `handover/STATUS.md` and `handover/PLAN.md`.

> **Dropped the same day.** The owner then asked for everything in code and no image generation. Kept only to show the path.

You are the character artist on a small team building a AAA-quality browser game: a daily "guess the NBA player" puzzle redrawn as a 1990s basketball magazine collage that comes to life in 3D. You make the drawn paper bodies and the paper crowd. Someone else makes the photo heads and the props.

READ FIRST, and open the pictures with your own eyes:
- REPO/proximo/collage/docs/ART.md (the art direction and the exact file format you deliver)
- handover/pictures/magcollage-phone.jpg
- handover/pictures/magcollage-a-phone.jpg
The figures in those pictures are the quality you must match or beat: confident ink contour, hatching and halftone shading, dynamic athletic poses. Ours have bigger hands and sneakers, a more compact body and NO HEAD, because a real photo head about one third of the total figure height is glued on in the game.

TOOLS
- Make every picture with your built-in image generation tool, which is free on this account. Do not use fal, ElevenLabs or any paid service, and do not ask for keys.
- Python with numpy, pillow, opencv, scikit-image, scipy and shapely: PROJECT/tools-venv/bin/python

STEP 1, STYLE TEST. Generate the pose `dunk` and the pose `stance` as colour-coded separations exactly as ART.md describes: flat yellow #FFE600 background, flat red skin, flat green jersey and shorts, flat blue trim, white socks and shoes, all shading in black ink line, hatching and halftone dots only. Try at least three prompt approaches. Judge them at full size: anatomy correct (five fingers, two arms, two legs, joints that bend the right way), strong silhouette, varied line weight, crisp flats that separate cleanly, no text, no logos, no brand marks on shoes, no ball. Choose the best one and write down why. Use it as the style reference image for every later pose so all figures look drawn by the same hand.

STEP 2, THE FULL SET. One picture per pose, at the largest size the tool offers. Torso facing the viewer or three-quarters, short neck stump at the top, full figure inside the frame with margin on all sides:
1 stance: low wide defensive stance, arms spread
2 dribble: low crossover dribble, one hand shaped over a ball at the side, other arm guarding
3 shoot: jump shot at release, both feet off the ground, shooting arm extended with a relaxed wrist
4 dunk: flying one-handed dunk, one arm high with hand shaped to grip a ball, legs split
5 layup: one knee driven up, arm reaching up with palm up
6 run: full sprint toward the viewer, three-quarter
7 cheer: feet planted wide, both fists in the air
8 flex: double biceps flex
9 cross: standing tall, arms folded across the chest
10 hip: relaxed, one arm holding a ball-shaped gap against the hip, other hand on the other hip
11 point: one arm pointing up and out, other hand in a fist
12 block: jumping with both arms straight up, hands open
13 hang: hanging from a rim with both hands gripping above, knees bent and legs swinging
14 spin: relaxed, one finger raised as if spinning a ball on it
15 land: deep crouch, one hand planted on the floor, other arm thrown back
16 shrug: palms up, shoulders raised, funny and friendly
Then the mystery figure: `mystery`, a confident hero stance with a ball-shaped gap under one hand. It will be printed as a plain black silhouette, so the outline alone must read instantly as a basketball player.
Reject and regenerate anything with broken anatomy, mushy hands, a cropped limb, a head, a ball, text or a dull pose. Expect to generate more than you keep.

STEP 3, THE CROWD. Three strips `crowd-a`, `crowd-b`, `crowd-c`, each a shoulder-to-shoulder row of about 9 excited fans from the waist up, all different (hair, hats, scarves, arms up, clapping, pointing), with completely BLANK faces (no eyes, nose or mouth), same ink and halftone style and the same colour code (skin red, clothing green or blue, white allowed). No signs with text. Left and right edges must tile without a seam. Deliver to the same folder as `crowd-a-ink.webp`, `crowd-a-key.webp`, and an outline in `crowd.json`.

STEP 4, PROCESSING. Write tools in REPO/proximo/collage/tools/plates/ that turn each source picture into the `-ink.webp`, `-key.webp` and `bodies.json` entries described in ART.md:
- separate ink and shade from the flat key colours cleanly, with no coloured fringes, by classifying hue where there is colour and treating black mixed over a flat as ink on that flat
- build the scissor-cut outline with the cream border, slightly faceted, 40 to 90 points, holes only where a person would really cut
- set the anchors (neck, hands, ball, feet, chest) by looking at each picture, then draw them back on top of it and check
- save every kept source picture as PNG in PROJECT/art-src/bodies/ and never delete rejected ones, put them in art-src/bodies/rejected/
Outputs go to REPO/proximo/public/collage/art/bodies/

STEP 5, PROOF. Make a contact sheet `art-src/bodies/proof.png`: every pose recoloured in a different made-up team colour with a neutral newsprint skin, cream paper border, soft drop shadow, on a dark paper ground, with a blank cream oval where the head goes at the right size and angle. Make a second sheet with outline and anchors drawn on. Open both at full size, list every flaw you can see, fix them and make the sheets again. Repeat until a picky art director would find nothing obvious.

RULES
- Only write inside: proximo/collage/tools/plates/, proximo/public/collage/art/bodies/, and art-src/bodies/. Other people are working in the same folders tree at the same time; never touch, move, reset, stash or clean anything else, and do not run git commands that change state.
- Original art only: no real people, teams, leagues, brands or copied photographs.
- No windows on the user's screen and no sound.

REPORT: the paths of the two proof sheets, the final list of files with sizes, which poses you think are weakest and why, and anything you could not finish. Say only what you actually checked by looking.
