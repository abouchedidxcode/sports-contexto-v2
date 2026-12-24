import Link from "next/link";

/** Shared frame for the static information pages: one h1, a visible way back to the game. */
export function PageShell({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }): React.ReactElement {
  return (
    <div className="app">
      <header className="masthead compact">
        <div className="banner">
          <Link className="banner-home" href="/" aria-label="Proximo Hoops, back to the game">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="banner-img banner-strip" src="/images/proximo-strip.webp" alt="" width={2000} height={238} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="banner-logo" src="/images/proximo-logo.webp" alt="" width={900} height={375} />
          </Link>
        </div>
      </header>
      <main className="info-page">
        <p className="info-back"><Link href="/">Back to the game: play Proximo Hoops</Link></p>
        <article className="plate info-card">
          <h1 className="info-title">{title}</h1>
          <p className="info-intro">{intro}</p>
          {children}
        </article>
        <nav className="info-nav" aria-label="Site pages">
          <Link href="/">Play today&apos;s chain</Link>
          <Link href="/how-to-play">How to play</Link>
          <Link href="/hoops/players">Player pages</Link>
          <Link href="/games-like-poeltl">Games like Poeltl</Link>
          <Link href="/legal">Legal</Link>
        </nav>
      </main>
    </div>
  );
}
