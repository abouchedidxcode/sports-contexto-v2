/** A lab without the dev server: bundled on the spot and handed to the page from memory, so nobody's rebuild reloads a look half way through. */
import { build } from "esbuild";
import { existsSync, readFileSync } from "node:fs";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const APP = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const ORIGIN = "http://localhost:3310";
const LABS = { world: ["./collage/world/lab/WorldLab", "WorldLab"], crowd: ["./collage/crowd/lab/CrowdLab", "CrowdLab"] };
const TYPES = { ".webp": "image/webp", ".png": "image/png", ".json": "application/json", ".woff2": "font/woff2", ".bin": "application/octet-stream" };
const made = new Map();

async function bundled(lab) {
  const [file, name] = LABS[lab];
  const contents = `import { createElement } from "react"; import { createRoot } from "react-dom/client"; import { ${name} } from "${file}";
    createRoot(document.getElementById("lab")).render(createElement(${name}));`;
  const result = await build({
    stdin: { contents, resolveDir: APP, loader: "tsx" }, bundle: true, write: false, format: "iife", target: "es2022", jsx: "automatic", logLevel: "error",
    alias: { "@": APP }, define: { "process.env.NODE_ENV": '"development"' }, loader: { ".webp": "dataurl", ".png": "dataurl", ".woff2": "dataurl", ".css": "empty" },
  });
  return result.outputFiles[0].text;
}

/** Opens a lab. Everything the page asks for comes from memory or from `public/`, nothing from a server. */
export async function openLab(page, lab, query) {
  if (!made.has(lab)) made.set(lab, await bundled(lab));
  await page.unrouteAll();
  await page.route("**/*", async (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname === "/lab") return route.fulfill({ contentType: "text/html", body: '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#111}</style><div id="lab"></div><script src="/lab.js"></script>' });
    if (pathname === "/lab.js") return route.fulfill({ contentType: "text/javascript", body: made.get(lab) });
    const file = join(APP, "public", normalize(pathname));
    return existsSync(file) && extname(file) ? route.fulfill({ contentType: TYPES[extname(file)] ?? "application/octet-stream", body: readFileSync(file) }) : route.fulfill({ status: 404, body: "" });
  });
  await page.goto(`${ORIGIN}/lab?${query}`, { waitUntil: "load" });
}
