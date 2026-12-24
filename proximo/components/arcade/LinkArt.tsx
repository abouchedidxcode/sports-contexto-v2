import type { AnswerCard, LinkDTO } from "@/lib/shared/types";
import { linkVisual } from "@/lib/client/visualHints";
import { CURRENT_JERSEY } from "./chipColors";
import { GlossIcon } from "./GlossIcon";
import { initialsOf } from "./initials";
import { Jersey } from "./Jersey";
import { franchiseJersey } from "./jerseyTrim";
import { NameText } from "./NameText";

interface Props {
  links: LinkDTO[];
  /** Who the links lead to: a found player, or the number of the one still hidden. */
  to: Pick<AnswerCard, "name" | "franchise"> | number;
  /** Each link as a full sentence, for screen readers and for any link that cannot be drawn. */
  sentence: (link: LinkDTO, index: number) => string;
}

/** Connections drawn as a stretch of the chain: the earlier player's jersey, what joins them, then the player it leads to. */
export function LinkArt({ links, to, sentence }: Props): React.ReactElement {
  const hidden = typeof to === "number";
  return (
    <ul className="link-art">
      {links.map((link, i) => {
        const names = hidden ? [link.withName] : [to.name, link.withName];
        const joined = linkVisual(link);
        if (!joined) return <li key={i}><NameText text={sentence(link, i)} names={names} /></li>;
        return (
          <li key={i}>
            <span className="sr-only">{sentence(link, i)}</span>
            <div className="link-row" aria-hidden="true">
              <span className="link-end"><Jersey {...franchiseJersey(link.withFranchise)} label={initialsOf(link.withName)} scale={5.4} /><b>{link.withName}</b></span>
              <span className="link-join"><i><GlossIcon kind={joined.icon} size={26} /></i><b>{joined.label}</b>{joined.note && <small>{joined.note}</small>}</span>
              <span className={`link-end${hidden ? " is-next" : ""}`}>
                {hidden ? <Jersey body={CURRENT_JERSEY} label="?" scale={5.4} /> : <Jersey {...franchiseJersey(to.franchise)} label={initialsOf(to.name)} scale={5.4} />}
                <b>{hidden ? `Player ${to}` : to.name}</b>
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
