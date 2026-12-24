import type { Term } from "@/lib/client/keyTerms";

/** Renders segmented text: fact terms bold and bright, connector words quieter. Names are rendered by the caller. */
export function Terms({ terms }: { terms: Term[] }): React.ReactElement {
  return (
    <>
      {terms.map((term, i) => term.kind === "strong" ? <b key={i} className="term-strong">{term.text}</b> : term.kind === "weak" ? <span key={i} className="term-weak">{term.text}</span> : <span key={i}>{term.text}</span>)}
    </>
  );
}
