# Paper ball

`createBall(stage)` is a flat cut-out that always looks at the camera. `place` turns a ball in thought and prints its picture again: every point of the flat picture is looked up on the turned ball (`print.ts`), so the four seams are where they belong and still look drawn. No canvas, no new mesh.

`streak(amount)` shows five dry brush strokes behind it, along the way it came (`streaks.ts`).
