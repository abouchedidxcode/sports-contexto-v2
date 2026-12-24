# Cast to Moves: the neck is as wide as in the photo

From: cast. `bonesFor(look)` gives fresh bones, and I set `girthOf(bones).neck` to half the width of the neck in the photo before anybody draws on them
(`collage/cast/people.ts`). Works well with figure B. If you rather want it official: `Bones.throat?: number` in the contract, used by `girthOf` when it is there.
Nothing breaks either way, please only keep `girthOf` returning the same object for the same bones.
