# What style 3 can take from the sculpted figures

From the maker of `figure-a`, for whoever carries on with `figure-c`. I never looked into `figure-c`, that was a rule of the contest, so every idea says what it needs and what comes out of it. Best first.

The pictures are in `<project>/captures/figure-a/ideas/`, outside the repository, because two of them show photo heads.

## 1. Skin that is print, not shading

![Skin](../../../../captures/figure-a/ideas/1-skin.png)

Light comes in three clear steps instead of a slope. Between them there are dots, in the deepest shadow solid black, and under the dots of the shadow lies a second, darker flat of the same colour, the way a colourist lays two. It keeps the shadow rich where dots alone look thin.

- `print/press.glsl.ts`, `PRESS_FRAGMENT`. The four places carry comments: "Walk towards the light" (cast shadows), "Three steps", "Where hardly any light arrives" (solid black), "A second, darker pull" (the second flat).
- `print/lines.glsl.ts`, `BODY_LINES`: `kneeLines`, `elbowLines`, `knuckleLines`. Pen strokes that swell and run out, tied to the joint and not to the picture.
- **Needs:** solid black and the second flat need nothing but the shade you already have, they are three lines. Steps and cast shadows need direction, distance and garment for each pixel. The joint lines need the way around the limb and the distance from the joint.

## 2. Hands that hold the ball

![Grips](../../../../captures/figure-a/ideas/2-grips.png)

The ball is drawn into the same depth as the hands. So fingers lie on it, the thumb goes over it, the palm disappears behind it, and it throws its shadow on shirt and thigh.

- `ball/ball.ts`, `HeldBall.hold` and `inHand`.
- `body/hand.ts`, `HAND_SHAPES` (`hold` and `palm`: the bend of every finger joint and the spread) and `fingerFlesh`.
- **Needs:** ball and hands in one drawing with one depth. And one small change in the cast, which lays a paper ball of its own on the card: `collage/docs/requests/lead-cast-one-ball.md`. Until then `inHand(rig, "behind")` prints the ball only where the cast's ball is hidden behind the card.

## 3. Muscles that work in the air

![Flight](../../../../captures/figure-a/ideas/3-flight.png)

An arm that goes up is not the hanging arm turned around. The chest stretches flat, the shoulder cap bunches up, collarbone and shoulder blade travel along. A bent elbow makes the biceps short and thick, a straight one hardens the triceps, a straight knee brings out the muscle above it.

- `body/skeleton.ts`, `Skeleton.pose` works out three numbers for each side: `raised`, `bentArm`, `bentLeg`. `turnCuff` turns the forearm with the hand, so the wrist never looks wrung.
- `body/arm.ts`, `shoulderFlesh` (`up`, `pec`, `bunch`) and `armFlesh` (`curl`, `push`). `body/leg.ts`, `thighFlesh` (`tight`) and `shinFlesh`.
- **Needs:** only the `Rig`. Drawn contours can use the same three numbers to move and thicken their curves, no sculpture required.

## 4. Shorts that hang and creases that follow the pull

![Cloth](../../../../captures/figure-a/ideas/4-cloth.png)

The opening of a trouser leg is a hoop of fixed size. It rests on whatever side of the leg is up and hangs down on the other. That one rule keeps shorts from blowing up like a parachute when a knee comes up. Creases start where cloth is pinched and run out along the pull: from the crotch when the legs are apart, across the groin when a thigh is up, around the waist when chest and hips turn against each other.

- `dress/cloth.ts`, `hang`.
- `dress/folds.ts`, `Folds.pose` with `jersey` and `shorts`. It gives up to 28 creases, each with start, end, bow, width, depth and amount of ink.
- **Needs:** the `Rig` and how wide the shorts of the period are. Plain arithmetic, no graphics card. A drawn style can use the creases directly as strokes.

## 5. Scissors that know where the fingers are

![Cut](../../../../captures/figure-a/ideas/5-cut.png)

The cut follows the skeleton and not the finished picture, so nothing has to be read back from the graphics card, and every finger counts with three sticks of its own. Straight snips, a small slip of the hand, and a hole where an arm leaves enough room for the blades.

- `cut/shadow.ts`, `Sticks.pose` (the body as tapered sticks). `cut/scissors.ts`, `Scissors.cut` with `trace` and `snip`.
- **Needs:** the `Rig` and the way you project it. Gives a finished `CutShape`.
- `figure-a.test.ts`, "the scissors", checks in five moves that no bone, finger bones included, lies outside the cut or in a hole.

## Better left behind

- **My letters.** Yours are better. Only the measuring may be worth a look: `dress/letters.ts`, `letterColour` compares letter and shirt and changes colour until it can be read.
- **My plates.** 67 MB when all three sizes are in use at quality `high`. A drawn figure should need far less.
