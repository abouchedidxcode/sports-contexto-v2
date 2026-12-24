/** How far a card is curled, as `Piece.bend` takes it, and the size it was cut at. */
export interface Curl { across: number; along: number; width: number; height: number; originX: number }
export interface Place { x: number; y: number; z: number; lean: number }

/** Where a point of the flat card ends up once the card is curled, and how far the paper leans there. The same roll as in collage/paper/press/bend.ts. */
export function curled(curl: Curl, x: number, y: number, into: Place): Place {
  const [kx, ky] = [curl.along / curl.width, curl.across / curl.height];
  const strength = Math.hypot(kx, ky);
  into.x = x; into.y = y; into.z = 0; into.lean = 0;
  if (strength < 1e-5) return into;
  const [dx, dy] = [kx / strength, ky / strength];
  const middle = (0.5 - curl.originX) * curl.width;
  const from = x - (Math.abs(curl.along) > 1e-5 ? middle : 0);
  const along = from * dx + y * dy;
  const angle = strength * along;
  into.x = x + dx * (Math.sin(angle) / strength - along);
  into.y = y + dy * (Math.sin(angle) / strength - along);
  into.z = (1 - Math.cos(angle)) / strength;
  into.lean = angle * dy;
  return into;
}
