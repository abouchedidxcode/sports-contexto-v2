import { MenuButton } from "./MenuButton";
import { useCustomKeyboardActive } from "@/lib/client/useKeyboardMode";

const FALLBACK_SRC = "/images/proximo-banner-2.webp";
/** In-play header strip art (original, generated from the brief in docs). Empty string falls back to a hardwood fill. */
const STRIP_SRC: string = "/images/proximo-strip.webp";
/** The single-file preview build inlines the banner and registers it here; the real app serves the file from /public. */
const bannerSrc = (): string => (globalThis as { __PROXIMO_BANNER__?: string }).__PROXIMO_BANNER__ ?? FALLBACK_SRC;

/**
 * Shown on every screen: the Proximo Hoops banner (taps back to the title) with one Menu button holding How to, Stats and Sound.
 * The title screen shows the full illustrated arena; during play (`compact`) it becomes a shallow hardwood strip with the logo
 * at the left, so the player card starts higher up the screen.
 */
export function AppHeader({ onHelp, onStats, onHome, compact = false }: { onHelp: () => void; onStats: () => void; onHome: () => void; compact?: boolean }): React.ReactElement {
  const showLogo = useCustomKeyboardActive();
  return (
    <header className={`masthead${compact ? " compact" : ""}`}>
      <div className="banner">
        <button className="banner-home" onClick={onHome} aria-label="Proximo Hoops, back to the title screen">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={`banner-img${compact && STRIP_SRC ? " banner-strip" : ""}`} src={compact && STRIP_SRC ? STRIP_SRC : bannerSrc()} alt="" width={2000} height={compact && STRIP_SRC ? 238 : 668} />
          {(showLogo || compact) && <img className="banner-logo" src="/images/proximo-logo.webp" alt="Proximo Hoops" width={900} height={375} />}
          <span className="sr-only">Proximo Hoops</span>
        </button>
        <MenuButton onHelp={onHelp} onStats={onStats} onHome={onHome} showHome={compact} />
      </div>
    </header>
  );
}
