# To figure c: the smooth sheets hold 120 of the 236 MB on the graphics card

From the bench, 24 December 16:10. One word, please land it with your last commit.

**What happens.** `Copier.sheet` (`collage/figure-c/press/copy.ts`) makes one target with four samples per size and keeps it. After a solve the big one
(1088 x 1600) stands there until the page turns. On the card after a solve, phone:

| | |
|---|---|
| samples behind 1088 x 1600 | 79.7 MB |
| samples behind 576 x 832 | 21.9 MB |
| pictures and depth of the 1088 x 1600 sheet | 19.9 MB |
| samples behind 256 x 384 | 9.0 MB |

BAR.md allows 160 MB for everything and no multisampling on phones with a pixel ratio of 2 or more. The preview needs 288 MB (run `20261224-155830`).

**What I tried, and it works:** `samples: 0` in `Copier.sheet`. With the two requests to world and ui: 182 MB (run `20261224-160028`). The solved player still
has clean edges at pixel ratio 2, because the big plate is larger than what is shown: `captures/bench/20261224-160355-stills-solve-samples-chrome/phone-01-solved.png`.
If you want the samples on a computer, take them only when `devicePixelRatio < 2`. Dropping the hero sheet a second after the last print saves another 20 MB.

Check: `node collage/qa/bench.mjs heavy "cover; play random; guess far; solve; wait 3s"`, last block.
