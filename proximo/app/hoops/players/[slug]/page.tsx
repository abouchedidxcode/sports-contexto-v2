import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MatchesSection, TeammatesSection, TeamsSection } from "@/components/players/PlayerSections";
import { PlayPitch } from "@/components/players/PlayPitch";
import { JsonLd } from "@/components/seo/JsonLd";
import { PageShell } from "@/components/seo/PageShell";
import type { PlayerPage } from "@/lib/seo/playerPageTypes";
import { DATA_THROUGH, PLAYER_PAGES, findPlayerPage, playerDescription, playerPath, playerTitle } from "@/lib/seo/playerPages";
import { SourceCredit } from "@/components/seo/SourceCredit";
import { SITE_NAME, absoluteUrl, pageOpenGraph } from "@/lib/seo/site";

interface Props { params: Promise<{ slug: string }> }

/** Only the listed players exist here; lib/seo/redirects.ts sends every other old player URL home before this page runs. */
export const dynamicParams = false;

export function generateStaticParams(): { slug: string }[] {
  return PLAYER_PAGES.map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = findPlayerPage((await params).slug);
  if (!page) return {};
  const path = playerPath(page.slug);
  const description = playerDescription(page);
  return {
    title: playerTitle(page), description, alternates: { canonical: path },
    openGraph: pageOpenGraph(path, `${playerTitle(page)} | ${SITE_NAME}`, description),
  };
}

function schemaFor(page: PlayerPage): Record<string, unknown> {
  const url = absoluteUrl(playerPath(page.slug));
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "ProfilePage", url, mainEntity: { "@type": "Person", name: page.name, jobTitle: "Basketball player" } },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Player pages", item: absoluteUrl("/hoops/players") },
          { "@type": "ListItem", position: 3, name: page.name, item: url },
        ],
      },
    ],
  };
}

export default async function PlayerRoute({ params }: Props): Promise<React.ReactElement> {
  const page = findPlayerPage((await params).slug);
  if (!page) notFound();
  return (
    <PageShell title={page.name} intro={`NBA ${page.role}, ${page.span}. Teams, teammates and the players with the most in common.`}>
      <JsonLd data={schemaFor(page)} />
      {page.facts.length > 0 && <ul>{page.facts.map((fact) => <li key={fact}>{fact}</li>)}</ul>}
      <TeamsSection page={page} />
      <PlayPitch />
      <TeammatesSection page={page} />
      <MatchesSection page={page} />
      <p><Link href="/">Play today&apos;s chain</Link> or <Link href="/hoops/players">browse more players</Link>.</p>
      <p className="info-dim">Team and teammate records run through {DATA_THROUGH}. When a player changed teams mid-season, both teams show for that season. Very short stints can be missing.{page.teammates.some((row) => row.games === null) && " For teammates marked n/a we know the shared seasons but not the games."}</p>
      <p className="info-dim"><SourceCredit /></p>
    </PageShell>
  );
}
