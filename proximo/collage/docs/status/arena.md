# Arenas · world lab

Pictures below are in PROJECT/captures/arena. Each compare.png shows the approved desktop, phone, desktop, low and wide from the same build. Checks are against the real world, court, hoop and crowd using the lab manual clock and the queue. When the dev server was unavailable I loaded those modules directly in the queued browser. The final lab and game captures came from the shared server.

## Latest proof
- print/all-phone.png, print/all-desk.png, print/all-wide.png and print/all-low.png show the seven places, all from the world lab with the new crowd and the director's rest shot for play. The originals are r1-phone.png through r7-wide.png.
- flips/sheet.png shows each page turn at 890, 1030 and 1410 ms. The upper boards in turns/r4-890.png were breaking up against the bending black backing. The wall now prints its strokes in order after the desk, and flips/r4-890.png shows both ribbons intact.
- flips/metrics.json shows the ten prepared geometries and their typed arrays stayed in place through each turn. I watched bufferData and bufferSubData for these arrays and saw zero transfers.
- timing/metrics.json is three passes in queued Chromium at 390 by 844, DPR 2 on this Mac. Five measured draws per spread, four on low with sides skipped, no additional textures. Triangle counts from one to seven were 5,208 / 6,517 / 6,715 / 11,275 / 11,300 / 8,762 / 9,645.
- Of 325 timed calls to arena.update, 309 took at most 0.3 ms. The longest slice per round was 0.6 / 0.5 / 0.4 / 0.6 / 0.4 / 0.6 / 0.5 ms. The initial dress call took up to 0.2 ms. These exclude the engine's later warm draws and the forced hurry path. No timing from a physical phone.
- The 18 checks in tests/collage/arena-press.test.ts include finite bounds, repeatable geometry, wall depth order, row height and tangent, independent page motion, warm-up cancellation and a forced opening.
- The city bowl is still the weakest at phone size with the interface. Most of its long curve lies outside the window. The clock and ticket cover the left stairs. One flight and the blue table front remain visible on the right.

## New crowd and phone sightlines
- check/all-phone.png and check/all-desk.png each show a random chain entered from the real cover, using Pass at each round. The clock, hint strip and menu cover much more scenery than they did in the lab.
- check/sightlines.png shows all seven phone views up close. The shirt, drum, steps, cart and water tower clear the sound and menu buttons on the right. print/walls.png shows the upper part of each wide shot.
- An early phone run logged a Three.js bounding sphere warning. The warning did not recur on either playthrough with diagnostics. The tests also check all arena bounds.
- covered/phones.jpg showed a hidden cart, drum and shirt. The narrow version now hangs the washing over the right fence and puts the drum and cart under the menu. The water tower fits between the buttons and the rooftop parapet. The moon reaches behind the black board on the left, at the lead’s request.
- seated/ and seated2/ show the change to printed people. A first attempt put heads behind the rooftop windows. seated3/ puts the skyline behind the last row. The gym, street and rooftop have new rafters, brickworks and two layers of cloud in sky2/wall.jpg.
- The benches use the crowd’s row order, heel height and spring, tested against its own towardCourt. No changes needed to seatsFor for these pictures. Loose paper, lights, pennants, washing, flags, dust and ribbons use clock.step. The fan turns behind its grille.
- The banners and hanging cube show in the wide final, with cameras at the rail in play.

## Round one · gym1 to gym5
- gym5/compare.png shows the ball rack and bucket in play and the window on the left in wide. A few spectators sit behind the gear.
- gym4 had a cropped rack, straight pads, clean sill. Shifted rack and frayed the edges.
- gym3 had flat balls, an empty bucket and four uniform sunbeams. Added seams of light, mop yarn and unequal shafts.
- gym2 had floating furniture, severe benches and an even grid. Added foot shadows, towel and tilted pane.
- gym1 cut off the panes, blocked the door and had a wall of padding. Lowered sill and opened the exit.

## Round six · night1 to night5
- night5/compare.png shows the rooftop equipment at phone size, full moon in wide. On phone the moon is a sliver.
- night4 had heads through tower legs, too many wires on faces, a busy roof. Darkened the tank base and shortened the aerial.
- night3 had an anonymous box, no detail on the left roof and a disconnected cable. Cut the fan blades and lowered the wire.
- night2 had two triangular pieces of sky, a tank behind a lamp and unsupported legs. Replaced the sky with dry strokes, set tank on masonry and removed the distant twin.
- night1 had a square notch in the sky, evenly spaced craters and a cropped tank. Broke up moon and sky and moved the tower forward.

## Rounds two and three · street1 to street5 and rally1 to rally5
- street5/compare.png shows the torn red disc, laundry and metal lamp. rally5/compare.png shows the drum opposite a fan of hand-painted pennants.
- rally4 had faces between the small flags, a thin pole and a clipped third tip. Added a short folded wing, reinforced pole and moved the row in.
- rally3 cut the tips on phones, had a dark front edge and the drum ran off screen. Reset the pennants for portrait, lifted the edge, moved the drum.
- rally2 looked like rays, the garlands faded and little separated the flags. Added chevrons, pins and wider gaps.
- rally1 had a square middle, repeated fans and tangled garlands. Shortened the flags, spread their tips and gentled the sag.
- street4 had loose wire ends, a filled-in slat and a floating line. Connected the cut links and supported the wire.
- street3 had two parallel washing lines, empty sky and tangled shirts. Separated runs and put birds on a wire.
- street2 had a faint hole, perfect bench and bare fence. Bent the wire, broke the slat and added low washing.
- street1 had twin tanks, a pink wall and the lamp lost on a rail. Lowered the fence, printed masonry and removed a tank.

## Narrow pages · pocket1 and pocket2
- pocket2/phones.jpg shows the moon reaching behind one edge of the black board, the sun behind a lamp and the gym window. The extra shafts in front of the audience were removed after this look. A fan turns, dust moves, washing sways and a loose score sheet shifts on the desk.

## Rounds five and seven · park1 to park5 and final1 to final5
- final5/compare.png shows light radiating from the hanging lamps in wide. In play the bursts on the rail and the flash sit either side of the board.
- final4 had square ends on the rays, a faint flash and twin gaps. Cut the wedges to the rail, grew the flash, moved one gap.
- final3 had tiny bursts on a bare panel and matching cameras. Extended the gold ink and varied camera heights.
- final2 had floating cameras, clipped paint and a crowded wall. Added hands, shortened rays and took down four banners.
- final1 buried the cameras behind a gold rail and hid the rays on phone. Raised the cameras, printed bursts, brought down a streamer.
- park5/compare.png shows the striped peak in wide and a lemonade cart in play.
- park4 had a cord across faces, a blank apron and a flat rim. Put the cord behind a row and scuffed the cart.
- park3 had a floating bough, a detached pitcher and twin bales. Added a trunk and handle and varied the straw.
- park2 had a notch in the tent, a flat bale and a gap in the tree. Cut an arch, scattered straw and added a bough.
- park1 clipped the peak and the cart wheel, with a cord across heads. Lowered the peak and scaled the cart in portrait.

## Round four · bowl1 to bowl5
- bowl5/compare.png has a denser upper deck, split red-orange and blue boards and a small black stair at each shoulder of the hoop. The upper crowd looks flat beside the closer rows. The sideline chairs are too far out to see whole in play.
- bowl4 had faint upper seats, very even ink and an abrupt end to each ribbon. More flecks, worn print on the fold.
- bowl3 had a neat unbroken stripe, clean table and few scuffs. Added overlaps, a mic with cable and score sheets.
- bowl2 had stairs up through the ribbon, too much black underside, dark signs. Shortened the flights, lifted the paint.
- bowl1 had no ribbon in the playing view, no visible tunnels, flat banks of seats. Added the balcony in front of the upper tier, tunnel mouths and railings. Asked for a gap in the seating in world-arena-sightlines.md.
