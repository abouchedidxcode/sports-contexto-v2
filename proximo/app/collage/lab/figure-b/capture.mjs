import { chromium } from "playwright";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { build } from "esbuild";
import { gzipSync } from "node:zlib";

const launch = () =>
  chromium.launch({
    headless: true,
    args: ["--headless=new", "--mute-audio", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"],
  });
const names = process.argv.slice(2);
// Bundle this lab alone. A hot reload elsewhere on the shared dev server must
// not replace the page halfway through a sheet or a timing run.
const lab = await build({
  entryPoints: ["app/collage/lab/figure-b/sheets.ts"],
  bundle: true,
  write: false,
  loader: { ".css": "empty" },
  format: "iife",
  globalName: "proofs",
  define: { "process.env.NODE_ENV": '"production"' },
});
const portraits = [
  "kareem-abdul-jabbar",
  "bob-mcadoo",
  "michael-jordan",
  "vince-carter",
  "tracy-mcgrady",
  "dikembe-mutombo",
  "yao-ming",
];
const all = ["seven", "seven-news", "action", "strip", "phone", "cost"];
const contest = names.includes("all");
const folder = contest ? "../../captures/figure-contest/b" : "../../captures/figure-b";
await mkdir(folder, { recursive: true });
const browser = await launch();
try {
  for (const name of contest ? all : names.length ? names : ["seven"]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
    const errors = [];
    page.on("console", (event) => {
      if (event.type() === "error") errors.push(event.text());
    });
    page.on("pageerror", (error) => process.stderr.write(error.stack + "\n"));
    try {
      const url = "http://localhost:3310/collage/lab/figure-b?sheet=" + name;
      await page.route(url, (route) =>
        route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><canvas></canvas>" }),
      );
      await page.route("**/collage/looks.json", (route) =>
        route.fulfill({ path: "public/collage/looks.json", contentType: "application/json" }),
      );
      await page.route("**/collage/faces/**", async (route) => {
        const path = new URL(route.request().url()).pathname;
        const bytes = await readFile("public" + path).catch(() => null);
        await route.fulfill({
          status: 200,
          contentType: path.endsWith(".json") ? "application/json" : "image/webp",
          body: bytes ?? "null",
        });
      });
      await page.goto(url);
      await page.addScriptTag({ content: lab.outputFiles[0].text });
      if (process.env.FIGURE_AUDIT)
        await page.locator("canvas").evaluate((el) => {
          el.dataset.audit = "yes";
        });
      const ids = name === "strip" ? ["vince-carter"] : portraits;
      await page.evaluate(({ name, ids }) => window.proofs.sheet(document.querySelector("canvas"), name, ids), { name, ids });
      const canvas = page.locator('canvas[data-ready="yes"]');
      await canvas.waitFor({ timeout: 45000 });
      process.stdout.write(
        name + " " + (await canvas.getAttribute("data-scale")) + " photos " + (await canvas.getAttribute("data-photos")) + "\n",
      );
      if (process.env.FIGURE_AUDIT && name !== "checks")
        process.stdout.write(name + " ink texels " + (await canvas.getAttribute("data-ink")) + "\n");
      if (name === "checks") {
        process.stdout.write((await canvas.getAttribute("data-checks")) + "\n");
      } else if (name === "cost") {
        const result = JSON.parse(await canvas.getAttribute("data-cost"));
        const out = await build({
          entryPoints: ["collage/figure-b/index.ts"],
          external: ["three"],
          bundle: true,
          format: "esm",
          minify: true,
          write: false,
        });
        const source = out.outputFiles[0].contents;
        result.minifiedBytes = source.length;
        result.gzipBytes = gzipSync(source).length;
        const companion = await build({
          entryPoints: ["collage/figure-b/photo.ts"],
          external: ["three"],
          bundle: true,
          format: "esm",
          minify: true,
          write: false,
        });
        result.optionalPhotoPressGzipBytes = gzipSync(companion.outputFiles[0].contents).length;
        result.staticAssetsBytes = 0;
        result.sharedLightMapBytes = 512 * 512 * 8;
        result.letteringBytesPerFigure = Math.ceil((256 * 112 * 4 * 4) / 3);
        result.sharedGeometryBytes = 24000 * 9 * 4 + 144000 * 2;
        result.method =
          "40 warm-ups and 200 samples on each tier. Wall time of synchronous Figure.print and time including a blocking one-pixel ink readback reported separately. Prior work drained before every sample. Mesh, scissors on a fixed mesh and optional head submission measured separately as means over 200 calls. The optional head pass is also drained per sample. Each negative and the lamp are shared, outputs are per figure. Geometry upload excludes driver overhead.";
        const json = JSON.stringify(result, null, 2) + "\n";
        await writeFile(folder + "/cost.json", json);
        process.stdout.write(json);
      } else {
        const photos = (await canvas.getAttribute("data-photos"))?.split(",") ?? [];
        const expected = name === "strip" ? 16 : name === "roster" || name === "finishes" ? 36 : ids.length;
        if (photos.length !== expected || (all.includes(name) && !ids.every((id) => photos.includes(id))))
          throw new Error("Missing a photograph in " + name);
        const data = await canvas.evaluate((el) => {
          const { width, height } = el;
          const ctx = el.getContext("2d");
          for (const edge of [
            [0, 0, width, 1],
            [0, height - 1, width, 1],
            [0, 0, 1, height],
            [width - 1, 0, 1, height],
          ]) {
            const pixels = ctx.getImageData(...edge).data;
            if (pixels.some((v, i) => v !== [27, 25, 23, 255][i % 4])) throw new Error("Printed outside the sheet");
          }
          return el.toDataURL();
        });
        await writeFile(folder + "/" + name + ".png", Buffer.from(data.split(",")[1], "base64"));
      }
    } finally {
      if (errors.length) process.stderr.write(errors.slice(0, 3).join("\n") + "\n");
      await page.close();
    }
  }
} finally {
  await browser.close();
}
