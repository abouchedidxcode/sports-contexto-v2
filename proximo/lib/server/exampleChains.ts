/**
 * Three real chains for the example set of the collage edition (`NEXT_PUBLIC_COLLAGE_SET=1`, see collage/docs/EXAMPLE_SET.md).
 * Every one passes the same validity check as a daily chain. They are answers, so nothing outside lib/server may import this file.
 */
export const EXAMPLE_CHAINS: readonly (readonly string[])[] = [
  ["kareem-abdul-jabbar", "bob-mcadoo", "michael-jordan", "vince-carter", "tracy-mcgrady", "dikembe-mutombo", "yao-ming"],
  ["luka-doncic", "kyrie-irving", "lebron-james", "dwyane-wade", "shaquille-o-neal", "gary-payton", "shawn-kemp"],
  ["tim-duncan", "chris-paul", "devin-booker", "kevin-durant", "stephen-curry", "andre-iguodala", "allen-iverson"],
];

const PREFIX = "example:";
let dealt = 0;

const playing = (): boolean => process.env["NEXT_PUBLIC_COLLAGE_SET"] === "1";

/** A seed for the next random chain: all three in turn, the day's own chain last. Null when the full game is on. */
export const exampleSeed = (): string | null => (playing() ? `${PREFIX}${++dealt % EXAMPLE_CHAINS.length}` : null);

/** The chain for a seed, or the first one for the day. Null when the full game is on, or for a seed from before the switch. */
export function exampleChain(seed: string | null): string[] | null {
  if (!playing()) return null;
  if (seed === null) return [...(EXAMPLE_CHAINS[0] as readonly string[])];
  const chain = seed.startsWith(PREFIX) ? EXAMPLE_CHAINS[Number(seed.slice(PREFIX.length))] : undefined;
  return chain ? [...chain] : null;
}
