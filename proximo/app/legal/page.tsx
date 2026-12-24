import type { Metadata } from "next";
import { SITE_NAME, pageOpenGraph } from "@/lib/seo/site";
import { PageShell } from "@/components/seo/PageShell";

const TITLE = "Legal and privacy";
const DESCRIPTION = "Proximo Hoops is an independent fan game, not affiliated with the NBA. It has no accounts and no ads; your stats stay on your device.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/legal" },
  openGraph: pageOpenGraph("/legal", `${TITLE} | ${SITE_NAME}`, DESCRIPTION),
};

export default function LegalPage(): React.ReactElement {
  return (
    <PageShell title="Legal and privacy" intro="Plain statements about what Proximo Hoops is and what it does with your data.">
      <h2>Independent fan game</h2>
      <p>Proximo Hoops is an independent fan game. It is not affiliated with or endorsed by the NBA, any team or any player. Team and player names are used only to describe real people and teams, and all artwork in the game is original.</p>
      <h2>Your data</h2>
      <ul>
        <li>There are no accounts and no sign-in.</li>
        <li>There are no ads and no advertising profiles.</li>
        <li>We count anonymous visits, which pages were opened and where visitors came from, to learn how the game is found. We use Vercel Web Analytics, which sets no cookies, and Google Analytics, which sets analytics cookies. Google Analytics receives page views and a few game events (such as starting or finishing a chain), never the names you search for.</li>
        <li>Visitors in Europe are asked before analytics cookies are set. You can decline and still play, and you can clear the choice by clearing your browser data.</li>
        <li>Your streak, stats and progress stay on your device, in your browser&apos;s local storage. Clearing your browser data removes them.</li>
      </ul>
      <h2>Player information</h2>
      <p>The connections between players, such as shared teams and eras, come from a dataset we put together for the game. Some of the links are editorial judgments and are not presented as verified records.</p>
      <h2>Data sources</h2>
      <ul>
        <li><strong>NBA.com</strong>: season rosters and the games teammates played together.</li>
        <li><strong>Basketball-Reference</strong>: player profiles, current teams and corrections to career dates.</li>
        <li><strong>Wikipedia</strong>: page view counts, used to judge how well known a player is.</li>
      </ul>
      <p>None of these sites is affiliated with Proximo Hoops or endorses it. The rankings, hints and puzzles are our own.</p>
    </PageShell>
  );
}
