import { splitByNames } from "@/lib/client/nameSplit";

/** A sentence with the named players in bold, so a connection reads as who-to-who instead of a run of plain words. */
export function NameText({ text, names }: { text: string; names: string[] }): React.ReactElement {
  return (
    <>
      {splitByNames(text, names).map((segment, i) => segment.name ? <b key={i} className="player-name">{segment.text}</b> : <span key={i}>{segment.text}</span>)}
    </>
  );
}
