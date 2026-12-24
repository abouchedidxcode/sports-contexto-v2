import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { beforeAll, describe, expect, it, vi } from "vitest";
import sitemap from "@/app/sitemap";
import { DEFAULT_SITE_URL } from "@/lib/seo/site";

interface Payload { host: string; key: string; keyLocation: string; urlList: string[] }
interface IndexNowModule {
  KEY: string;
  SITE: string;
  ENDPOINT: string;
  pagesForFiles(files: string[]): string[];
  parseArgs(argv: string[]): { dryRun: boolean; pages: string[] };
  buildPayload(pages: string[]): Payload;
  submit(pages: string[], fetcher: typeof fetch): Promise<{ ok: boolean; detail: string }>;
}

let indexNow: IndexNowModule;
beforeAll(async () => {
  indexNow = (await import(pathToFileURL(path.resolve(__dirname, "../scripts/indexnow.mjs")).href)) as IndexNowModule;
});

const fetcherWith = (keyBody: string, status: number): ReturnType<typeof vi.fn<typeof fetch>> =>
  vi.fn<typeof fetch>(async (url) => (String(url) === indexNow.ENDPOINT ? new Response(null, { status }) : new Response(keyBody)));

describe("IndexNow key", () => {
  it("is served from /public under its own name", () => {
    const file = path.resolve(__dirname, `../public/${indexNow.KEY}.txt`);
    expect(existsSync(file)).toBe(true);
    expect(readFileSync(file, "utf8")).toBe(indexNow.KEY);
    expect(indexNow.KEY).toMatch(/^[a-f0-9]{32}$/);
    expect(indexNow.SITE).toBe(DEFAULT_SITE_URL);
  });
});

describe("choosing pages", () => {
  it("maps changed files to the pages they render", () => {
    expect(indexNow.pagesForFiles(["proximo/components/arcade/TitleScreen.tsx"])).toEqual(["/"]);
    expect(indexNow.pagesForFiles(["proximo/lib/seo/faq.ts"])).toEqual(["/how-to-play"]);
    expect(indexNow.pagesForFiles(["proximo/engine/scoring.ts", "README.md"])).toEqual([]);
  });
  it("covers every sitemap page when shared metadata changes", () => {
    const listed = sitemap().map((entry) => new URL(entry.url).pathname);
    expect(indexNow.pagesForFiles(["proximo/lib/seo/site.ts"])).toEqual(listed);
  });
  it("reads files and paths from the command line without repeats", () => {
    expect(indexNow.parseArgs(["--files=proximo/app/page.tsx\nproximo/app/legal/page.tsx", "--paths=/,how-to-play", "--dry-run"])).toEqual({ dryRun: true, pages: ["/", "/how-to-play", "/legal"] });
  });
  it("builds full URLs on the site host", () => {
    expect(indexNow.buildPayload(["/"])).toMatchObject({ host: "playproximo.com", urlList: ["https://playproximo.com/"] });
  });
});

describe("submitting", () => {
  it.each([[200, true], [202, true], [403, false], [429, false]])("treats HTTP %i as accepted: %s", async (status, ok) => {
    expect((await indexNow.submit(["/"], fetcherWith(indexNow.KEY, status))).ok).toBe(ok);
  });
  it("does not submit until the key file is live", async () => {
    const fetcher = fetcherWith("not found", 200);
    expect((await indexNow.submit(["/"], fetcher)).ok).toBe(false);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
