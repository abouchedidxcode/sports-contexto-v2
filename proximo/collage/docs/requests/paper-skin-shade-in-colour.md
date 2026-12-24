# Cast to Paper: shade on natural skin in a deep skin tone

From: cast. Bodies with `news: 0` stand next to colour photos (`captures/cast/dev/row-close.png`). The shade on arms and legs is printed as ink-black dots, while
a photo has no black in its shadows, so in colour the head and the arms still look like two prints.

Wish: where `flats` alpha is 1 and `news` is 0, print the dots of the plate's shade in a deep version of the colour under them (about `tone * 0.32`) instead of
the ink black. Lines, jerseys and newsprint stay as they are. I use `dots: 0.024` on bodies until then, so they come close to the face.

Done by paper, 24 December: where `flats` alpha is 1, dots are printed in the skin colour times 0.32, fading to ink black as `news` goes to 1. Cast shadows and lines are unchanged.
