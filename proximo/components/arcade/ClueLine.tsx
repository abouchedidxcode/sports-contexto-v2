import type { LinkDTO } from "@/lib/shared/types";
import { Jersey } from "./Jersey";
import { Terms } from "./Terms";
import { legibleOn } from "./chipColors";
import { clueTerms } from "@/lib/client/keyTerms";

/**
 * One clue line about the mystery player: "Went to Texas, like <Name> (jersey) (Player 3)". The fact term ("Texas") is bold and bright,
 * the connector words are quieter, the earlier player's name takes that player's jersey colour (lightened where needed to stay
 * readable) beside a small jersey, and "(Player 3)" is set in the label style. A trailing team note stays last.
 */
export function ClueLine({ link, color }: { link: LinkDTO; color: string }): React.ReactElement {
  const terms = clueTerms(link.text, link.withName);
  const nameAt = terms.findIndex((term) => term.kind === "name");
  if (nameAt < 0) return <Terms terms={terms} />;
  const before = terms.slice(0, nameAt);
  const after = terms.slice(nameAt + 1);
  const glyph = <span className="jersey-dot"><Jersey body={color} label={String(link.withRound)} scale={1.1} /></span>;
  const possessive = after[0]?.text.startsWith("'") ?? false;
  const ref = <span className="clue-ref">{` (Player ${link.withRound})`}</span>;
  const trailingNote = after.length > 0 && after[after.length - 1]?.kind === "plain" && after[after.length - 1]?.text === ")" ? after.findIndex((term) => term.text === " (") : -1;
  const body = trailingNote >= 0 ? after.slice(0, trailingNote) : after;
  const note = trailingNote >= 0 ? after.slice(trailingNote) : [];
  return (
    <>
      <Terms terms={before} />
      {possessive && glyph}
      <b className="clue-name" style={{ color: legibleOn(color) }}>{link.withName}</b>
      {!possessive && <> {glyph}</>}
      <Terms terms={body} />
      {ref}
      <Terms terms={note} />
    </>
  );
}
