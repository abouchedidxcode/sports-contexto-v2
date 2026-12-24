import { DATA_SOURCES } from "@/lib/shared/dataSources";

/** The data credit, with each source name kept on one line so "Basketball-Reference" never splits at the hyphen. */
export function SourceCredit(): React.ReactElement {
  return <>Sources: {DATA_SOURCES.map((source, i) => <span key={source}>{i > 0 && ", "}<span className="info-nowrap">{source}</span></span>)}.</>;
}
