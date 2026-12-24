/** A link fact as the rest of a sentence about someone: "Went to Texas" becomes "went to Texas", "Teammates with X" becomes "was teammates with X". Drops "including" from the team note, as the hint box does. */
export const linkPredicate = (text: string): string => {
  const fact = text.replace(" (including ", " (");
  return /^Teammates with /.test(fact) ? `was t${fact.slice(1)}` : `${fact.charAt(0).toLowerCase()}${fact.slice(1)}`;
};

/** "Teammates with X (Heat 2010-14)" about a named player becomes "Dwyane Wade was teammates with X (Heat 2010-14)". */
export const linkSentence = (name: string, text: string): string => `${name} ${linkPredicate(text)}`;

/**
 * Compact-layout clue wording: the fact is about the mystery player, and the earlier player it points to is named with its round.
 * "Went to Kentucky, like Devin Booker" + round 1 becomes "Went to Kentucky, like Devin Booker (Player 1)"; a trailing note such as
 * "(Heat 2010-14)" stays last. Client formatting only; the engine's carryover text is unchanged.
 */
export const clueSentence = (text: string, round: number): string => {
  const trailing = /^(.*?)( \([^)]*\))$/.exec(text);
  return trailing ? `${trailing[1]} (Player\u00a0${round})${trailing[2]}` : `${text} (Player\u00a0${round})`;
};
