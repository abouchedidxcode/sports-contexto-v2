/** Server-rendered JSON-LD. Only ever pass static objects: the output is escaped so "<" cannot close the script tag. */
export function JsonLd({ data }: { data: Record<string, unknown> }): React.ReactElement {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
