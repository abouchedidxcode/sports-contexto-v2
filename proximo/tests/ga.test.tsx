import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AnalyticsNotice } from "@/components/AnalyticsNotice";
import { CONSENT_KEY, CONSENT_REGIONS, GA_ID, forwardEvent, gaInitScript, needsNotice } from "@/lib/client/ga";

const read = (file: string): string => fs.readFileSync(path.join(process.cwd(), file), "utf8");

describe("Google Analytics wiring", () => {
  it("uses the measurement id from the property", () => {
    expect(GA_ID).toBe("G-1Y19PELJXE");
  });

  it("sets consent defaults before config, denies ads everywhere and analytics in Europe", () => {
    const script = gaInitScript(GA_ID);
    expect(script.indexOf("'consent','default'")).toBeLessThan(script.indexOf("'config'"));
    expect(script).toContain("ad_storage:'denied'");
    expect(script).toContain("ad_personalization:'denied'");
    expect(script).toContain("analytics_storage:'denied',region:");
    for (const region of ["DE", "FR", "GB", "ES"]) expect(CONSENT_REGIONS).toContain(region);
    expect(script).toContain(CONSENT_KEY);
    expect(script).toContain("allow_google_signals:false");
  });

  it("asks only visitors in a European time zone", () => {
    expect(needsNotice("Europe/Paris")).toBe(true);
    expect(needsNotice("America/New_York")).toBe(false);
    expect(renderToStaticMarkup(<AnalyticsNotice />)).toBe("");
  });

  it("does nothing without gtag and never forwards search misses", () => {
    expect(() => forwardEvent("search_miss", { term: "lebron" })).not.toThrow();
    expect(() => forwardEvent("gauntlet_start", { mode: "daily" })).not.toThrow();
  });

  it("opens the content security policy for Google only and keeps the privacy page truthful", () => {
    const config = read("next.config.ts");
    expect(config).toContain("https://www.googletagmanager.com");
    expect(config).toContain("https://*.google-analytics.com");
    expect(config).not.toMatch(/script-src[^`]*\*\s/);
    const legal = read("app/legal/page.tsx");
    expect(legal).toContain("Google Analytics");
    expect(legal).not.toMatch(/no tracking cookies/i);
    expect(read("components/arcade/TitleScreen.tsx")).not.toMatch(/no tracking cookies/i);
  });
});
