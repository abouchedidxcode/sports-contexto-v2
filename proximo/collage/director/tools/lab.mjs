/** Bundles the director's lab from the files on disk and opens it in a headless, muted browser. No server, so nobody else's half-saved file can stop it. */
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { build } from "esbuild";

export const APP = resolve(fileURLToPath(new URL("../../..", import.meta.url)));
const ORIGIN = "http://collage.test";
const TYPES = { ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".js": "text/javascript" };

export const optionsFrom = (rest) => ({
  option: (name, fallback) => { const at = rest.indexOf(`--${name}`); return at < 0 ? fallback : rest[at + 1]; },
  has: (name) => rest.includes(`--${name}`),
});

/** Script and styles of the lab. Pictures and typefaces that code imports travel inside. */
export async function bundleLab() {
  const folder = join(os.tmpdir(), `collage-director-${process.pid}`);
  mkdirSync(folder, { recursive: true });
  const file = join(folder, "lab.js");
  await build({
    entryPoints: [join(APP, "collage/director/lab/entry.ts")], outfile: file, bundle: true, format: "esm", target: "es2022", sourcemap: "inline", logLevel: "error",
    alias: { "@": APP }, define: { "process.env.NODE_ENV": '"development"', "process.env": "{}" }, absWorkingDir: APP,
    loader: Object.fromEntries([".webp", ".png", ".jpg", ".svg", ".woff", ".woff2"].map((kind) => [kind, "dataurl"])),
  });
  const styles = join(folder, "lab.css");
  const code = { script: readFileSync(file, "utf8"), style: existsSync(styles) ? readFileSync(styles, "utf8") : "" };
  rmSync(folder, { recursive: true, force: true });
  return code;
}

/** Opens the lab with these query values. Files under `/collage/` come from `public/` and, for faces, from the folder that never enters git. */
export async function openLab({ width, height, ratio = 1, query, code }) {
  const browser = await chromium.launch({ headless: true, args: ["--mute-audio", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: ratio, hasTouch: width < 900, isMobile: width < 900 });
  const page = await context.newPage();
  const trouble = [];
  page.on("pageerror", (error) => trouble.push(`page: ${error.message}`));
  page.on("console", (message) => { if (["error", "warning"].includes(message.type())) trouble.push(`${message.type()}: ${message.text()}`); });
  await page.route("**/*", async (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname === "/") return route.fulfill({ contentType: "text/html", body: '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/lab.css"><body><script type="module" src="/lab.js"></script>' });
    if (pathname === "/lab.js") return route.fulfill({ contentType: "text/javascript", body: code.script });
    if (pathname === "/lab.css") return route.fulfill({ contentType: "text/css", body: code.style });
    try { return await route.fulfill({ contentType: TYPES[extname(pathname)] ?? "application/octet-stream", body: readFileSync(join(APP, "public", decodeURIComponent(pathname))) }); } catch { return route.fulfill({ status: 404, body: "" }); }
  });
  await page.goto(`${ORIGIN}/?${new URLSearchParams(query)}`, { waitUntil: "load" });
  await page.waitForFunction(() => window.__stage, null, { timeout: 20_000 }).catch((error) => { process.stderr.write(`${trouble.join("\n")}\n`); throw error; });
  return { browser, page, trouble: () => [...new Set(trouble)] };
}
