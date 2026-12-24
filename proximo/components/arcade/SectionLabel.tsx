/** The one label style for every region of the compact play screen: small caps, top-left, with an optional right-aligned count. */
export function SectionLabel({ children, count }: { children: React.ReactNode; count?: string }): React.ReactElement {
  return <h3 className="sec-label"><span>{children}</span>{count !== undefined && <span className="sec-count">{count}</span>}</h3>;
}
