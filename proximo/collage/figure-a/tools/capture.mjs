/**
 * Saves lab sheets. Usage: node collage/qa/slot.mjs -- node collage/figure-a/tools/capture.mjs <out folder> <sheet[?extra=1]> [more sheets]
 * Packs the lab itself and answers the browser's questions from disk, so it needs no server and never waits for one.
 */
import { chromium } from "@playwright/test";
import { build } from "esbuild";
import { mkdirSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

/** Who stands on the contest sheets, and how. Only this tool knows, the page is told by its address. Written as `cast=row`. */
const CAST = {
  row: "only=kareem-abdul-jabbar,bob-mcadoo,michael-jordan,vince-carter,tracy-mcgrady,dikembe-mutombo,yao-ming&poses=ease,clamp,palmUp,dangle,sleepy,finger,apple",
  flyer: "only=vince-carter",
};

const ORIGIN = "http://figure.lab";
const KINDS = { ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".avif": "image/avif", ".woff2": "font/woff2" };

const app = join(dirname(fileURLToPath(import.meta.url)), "../../..");
/** All players of the example set, twelve to a page: `cast=third1`, `cast=third2`, `cast=third3`. */
const everyone = async () => [...(await readFile(join(app, "collage/set/costumes.ts"), "utf8")).matchAll(/^  \["([a-z-]+)", "[A-Z]{3}"/gm)].map((found) => found[1]);
const address = (extra) => extra.replace(/cast=(\w+)/, (_, name) => CAST[name] ?? "");
const [out, ...sheets] = process.argv.slice(2);
const names = await everyone();
[0, 1, 2].forEach((part) => { CAST[`third${part + 1}`] = `only=${names.slice(part * 12, part * 12 + 12).join(",")}`; });
mkdirSync(out, { recursive: true });
const packed = await build({
  stdin: { contents: `import { runLab } from "./run"; runLab(document.querySelector("canvas"), new URLSearchParams(location.search));`, resolveDir: join(app, "collage/figure-a/lab"), loader: "ts" },
  bundle: true, write: false, format: "iife", target: "es2022", tsconfig: join(app, "tsconfig.json"), define: { "process.env.NODE_ENV": '"development"' }, logLevel: "error",
});
const script = packed.outputFiles[0].text;
/** What the game would load for these figures: everything behind index.ts, without three itself. */
const shipped = async () => {
  const { outputFiles } = await build({ entryPoints: [join(app, "collage/figure-a/index.ts")], bundle: true, write: false, minify: true, format: "esm", target: "es2022", external: ["three"], tsconfig: join(app, "tsconfig.json"), logLevel: "error" });
  return { codeBytes: outputFiles[0].contents.length, codeBytesZipped: gzipSync(outputFiles[0].contents).length, dataBytes: 0 };
};
const browser = await chromium.launch({ headless: true, args: ["--headless=new", "--mute-audio", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
await page.route(`${ORIGIN}/**`, async (route) => {
  const path = normalize(decodeURIComponent(new URL(route.request().url()).pathname));
  if (path === "/") return route.fulfill({ contentType: "text/html", body: `<!doctype html><canvas></canvas><script src="/lab.js"></script>` });
  if (path === "/lab.js") return route.fulfill({ contentType: "text/javascript", body: script });
  const body = await readFile(join(app, "public", path)).catch(() => null);
  return body ? route.fulfill({ contentType: KINDS[extname(path)] ?? "application/octet-stream", body }) : route.fulfill({ status: 404, body: "" });
});
page.on("console", (message) => { if (message.type() === "error" || message.type() === "warning") process.stderr.write(`${message.type()}: ${message.text().slice(0, 1800)}\n`); });
page.on("pageerror", (error) => process.stderr.write(`page: ${error.message}\n`));
let bad = 0;
for (const sheet of sheets) {
  const [name, extra = ""] = sheet.split("?");
  await page.goto(`${ORIGIN}/?sheet=${name}&${address(extra)}`, { waitUntil: "domcontentloaded" });
  try { await page.waitForFunction(() => window.__figureA?.ready === true, null, { timeout: Number(process.env.WAIT ?? 25_000) }); } catch { process.stderr.write(`${name}: never got ready\n`); bad++; continue; }
  const { error, png, facts } = await page.evaluate(() => ({ error: window.__figureA.error, png: window.__figureA.png(), facts: window.__figureA.facts ?? null }));
  if (error) { process.stderr.write(`${name}: ${error}\n`); bad++; }
  const file = join(out, `${name}${extra ? `-${extra.replace(/[^a-z0-9.-]+/gi, "_")}` : ""}.png`);
  writeFileSync(file, Buffer.from(png.split(",")[1], "base64"));
  if (facts) writeFileSync(file.replace(/\.png$/, ".json"), JSON.stringify(name === "cost" ? { ...facts, ...(await shipped()) } : facts, null, 1));
  process.stdout.write(`${file}\n`);
}
await browser.close();
process.exit(bad ? 1 : 0);
