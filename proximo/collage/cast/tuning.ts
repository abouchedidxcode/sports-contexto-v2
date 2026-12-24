/** Everything about the acting that is a matter of taste, in one place. Durations of the show itself are in collage/director/timing.ts. */
export const TUNING = {
  /** Figures lean back a little, so a camera that looks down sees their faces straight on. Radians, for the phone's angle. */
  lean: 0.16,
  /** Photo heads against the drawn neck. 1 is the size in the contract. */
  headSize: 1,
  /** Distance between two print dots on a face: eight across an eye when the camera is close. At playing distance they melt into the photo's own greys. */
  faceDots: 0.0105,
  /** The same for bodies. Finer than the paper kit's own, so arms and face look like one print. */
  bodyDots: 0.024,
  /** Where the end of the throat in the photo sits, above the root of the drawn neck. */
  throat: -0.005,
  /** Width of the drawn neck against the one in the photo. */
  neckWide: 0.97,
  /** How far a head leans out of the slit in the card it is stuck through. Radians. */
  headOut: 0.12,
  /** How far a tag hangs in front of its figure. */
  tagDepth: 0.11,
  /** Swings a second and how fast they die. */
  neck: { beats: 2.3, damping: 0.16 },
  card: { beats: 3.1, damping: 0.2 },
  tag: { height: 0.44, beats: 2.7, damping: 0.14 },
  /** Floor stickers of older guesses. `stretch` pulls them long like the paintings on a real court, so they read right from the seats. */
  sticker: { size: 1.02, least: 0.74, stretch: 1.75, turn: 0.22 },
  /** Closest guesses that stay on their feet, next to the newest one. */
  standing: { portrait: 6, landscape: 8 },
  /** Bodies printed in one frame, for everybody who is not the star of the moment. */
  prints: { high: 2, mid: 1, low: 1 },
} as const;
