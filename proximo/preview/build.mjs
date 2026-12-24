// Builds ONE self-contained HTML file (JS, CSS, fonts, data inlined). Usage: node preview/build.mjs <out.html>
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";

const out = process.argv[2] ?? "proximo-preview.html";
const dir = fs.mkdtempSync(path.join(process.env.TMPDIR ?? "/tmp", "proximo-preview-"));
await build({
  entryPoints: ["preview/entry.tsx"], bundle: true, minify: true, outdir: dir, format: "iife", target: "es2020", jsx: "automatic",
  plugins: [{
    // Big JSON literals compiled as JavaScript can overflow the stack in iPhone browsers; ship them as strings and parse at runtime.
    name: "json-as-string",
    setup(b) {
      b.onLoad({ filter: /\.json$/ }, (args) => ({ contents: `export default JSON.parse(${JSON.stringify(fs.readFileSync(args.path, "utf8"))});`, loader: "js" }));
    },
  }, {
    name: "local-api",
    setup(b) {
      // Redirect every import of the fetch-based client (relative or "@/") to the in-page engine.
      b.onResolve({ filter: /(^|\/)api$/ }, (args) =>
        /lib\/client|^@\/lib\/client/.test(args.importer + args.path) && !args.path.includes("preview") ? { path: path.resolve("preview/localApi.ts") } : undefined);
    },
  }],
  loader: { ".webp": "dataurl", ".woff2": "dataurl", ".woff": "dataurl", ".json": "json" },
  define: { "process.env.NODE_ENV": '"production"' }, logLevel: "warning",
});
let css = fs.readFileSync(path.join(dir, "entry.css"), "utf8");
const js = fs.readFileSync(path.join(dir, "entry.js"), "utf8").replace(/<\/script/gi, "<\\/script");

const html = `<title>Proximo Hoops</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="claude:viewport-fit-sides" content="cover">
<style>${css}</style>
<div id="root"><p style="margin:0;padding:40vh 16px 0;text-align:center;background:#050a1f;min-height:100vh;box-sizing:border-box;color:#ffd62e;font:700 18px system-ui,sans-serif">Loading Proximo Hoops...</p></div>
<script>window.addEventListener("error",function(e){var r=document.getElementById("root");if(r&&r.firstChild&&r.textContent.indexOf("Loading")===0){var st=(e.error&&e.error.stack?String(e.error.stack):"").split("\\n").slice(0,8).join(" / ").replace(/file:[^ )]*/g,"").slice(0,700);r.firstChild.style.cssText+=";font-size:13px;padding-top:20vh;word-break:break-word;white-space:pre-wrap";r.firstChild.textContent="This preview could not start: "+(e.message||"unknown error")+" ["+(e.filename?"script":"")+" line "+e.lineno+":"+e.colno+"] "+st;}});setTimeout(function(){var s=document.createElement("script");s.textContent=${JSON.stringify(js)};document.body.appendChild(s);},60);</script>
`;
fs.writeFileSync(out, html);
console.log(`${out}: ${(html.length / 1048576).toFixed(2)} MB`);
