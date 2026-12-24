import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/seo/PageShell";
import { PLAYER_PAGES, playerPath } from "@/lib/seo/playerPages";
import { SITE_NAME, pageOpenGraph } from "@/lib/seo/site";

const TITLE = "NBA players: teams and teammates";
const DESCRIPTION = "Look up NBA role players and stars: every team they played for, the teammates they shared the most games with, and the players most like them.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/hoops/players" },
  openGraph: pageOpenGraph("/hoops/players", `${TITLE} | ${SITE_NAME}`, DESCRIPTION),
};

export default function PlayersIndexPage(): React.ReactElement {
  const pages = [...PLAYER_PAGES].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <PageShell title="NBA player pages" intro="Who played where, with whom, and who had a career most like theirs. These are players fans have been searching for. The list has nothing to do with the daily puzzle.">
      <ul className="player-index">
        {pages.map((page) => <li key={page.slug}><Link href={playerPath(page.slug)}>{page.name}</Link> <span className="info-dim">{page.span}</span></li>)}
      </ul>
    </PageShell>
  );
}
