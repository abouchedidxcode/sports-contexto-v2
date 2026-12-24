/** Google Analytics 4 wiring: the public measurement id, consent handling and the event bridge. */
export const GA_ID = "G-1Y19PELJXE";
export const CONSENT_KEY = "proximo:v1:analytics-consent";

export type ConsentChoice = "granted" | "denied";

/** EEA, UK and Switzerland: analytics storage starts denied there until the visitor allows it. */
export const CONSENT_REGIONS: readonly string[] = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IS", "IT", "LV", "LI", "LT", "LU",
  "MT", "NL", "NO", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "GB", "CH",
];

/** Product events that may be forwarded, with the only fields allowed to leave the device (never search terms or sources). */
const FORWARDED = new Set(["gauntlet_start", "round_cleared", "round_passed", "gauntlet_complete", "hint_used", "share_copied"]);
const SAFE_FIELDS = ["mode", "round", "guesses", "hints", "score"] as const;

type GtagFn = (...args: unknown[]) => void;
const gtagOf = (): GtagFn | undefined => (typeof window === "undefined" ? undefined : (window as unknown as { gtag?: GtagFn }).gtag);

/** Inline bootstrap: consent defaults first, then any stored choice, then the config call. No ad features are enabled. */
export function gaInitScript(id: string): string {
  const regions = JSON.stringify(CONSENT_REGIONS);
  return [
    "window.dataLayer=window.dataLayer||[];",
    "function gtag(){dataLayer.push(arguments);}",
    "window.gtag=gtag;",
    "gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'granted'});",
    `gtag('consent','default',{analytics_storage:'denied',region:${regions}});`,
    `try{var c=localStorage.getItem(${JSON.stringify(CONSENT_KEY)});if(c==='granted'||c==='denied')gtag('consent','update',{analytics_storage:c});}catch(e){}`,
    "gtag('js',new Date());",
    `gtag('config',${JSON.stringify(id)},{allow_google_signals:false,allow_ad_personalization_signals:false});`,
  ].join("");
}

/** Only visitors whose browser reports a European time zone are asked; everyone else is covered by the privacy page. */
export const needsNotice = (timeZone: string): boolean => timeZone.startsWith("Europe/");

export function readConsent(): ConsentChoice | null {
  try {
    const value = window.localStorage.getItem(CONSENT_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

export function saveConsent(choice: ConsentChoice): void {
  try { window.localStorage.setItem(CONSENT_KEY, choice); } catch { /* storage unavailable: the choice lasts for this visit only */ }
  gtagOf()?.("consent", "update", { analytics_storage: choice });
}

export function forwardEvent(name: string, extra: Record<string, unknown>): void {
  const gtag = gtagOf();
  if (!gtag || !FORWARDED.has(name)) return;
  const params: Record<string, unknown> = {};
  for (const field of SAFE_FIELDS) if (extra[field] !== undefined) params[field] = extra[field];
  gtag("event", name, params);
}
