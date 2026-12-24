/**
 * Pure SEO check functions for scripts/seo-audit.mjs. No network, no filesystem; every function takes strings or plain
 * objects and returns { name, status, detail } results (PASS / WARN / FAIL) so it can be unit tested with fixtures.
 */
const res = (name, status, detail) => ({ name, status, detail });
const pass = (name, detail) => res(name, "PASS", detail);
const fail = (name, detail) => res(name, "FAIL", detail);
const warn = (name, detail) => res(name, "WARN", detail);

export const TITLE_RANGE = [20, 65];
export const DESCRIPTION_RANGE = [70, 170];
export const MAX_HTML_BYTES = 200 * 1024;
export const MAX_IMAGE_BYTES = 1024 * 1024;
export const MAX_REDIRECT_HOPS = 3;

export function decodeEntities(text) {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&nbsp;/g, " ").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}
const stripNonContent = (html) => html.replace(/<!--[\s\S]*?-->/g, " ").replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/gi, " ");
export const normalizeText = (text) => decodeEntities(text).replace(/\s+/g, " ").trim().toLowerCase();
export const visibleText = (html) => normalizeText(stripNonContent(html).replace(/<[^>]+>/g, " "));

function parseAttrs(tagBody) {
  const attrs = {};
  for (const match of tagBody.matchAll(/([^\s=\/>"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
    attrs[match[1].toLowerCase()] = decodeEntities(match[2] ?? match[3] ?? match[4] ?? "");
  }
  return attrs;
}
const tagAttrs = (html, tag) => [...html.matchAll(new RegExp(`<${tag}\\b([^>]*)>`, "gi"))].map((match) => parseAttrs(match[1]));

/** Extract the SEO-relevant parts of an HTML document with regexes (no DOM available in plain Node). */
export function parseHtml(html) {
  const metas = tagAttrs(html, "meta");
  const metaValues = (key) => metas.filter((meta) => (meta.name ?? meta.property ?? "").toLowerCase() === key).map((meta) => meta.content ?? "");
  const body = stripNonContent(html);
  const og = {};
  for (const meta of metas) {
    const key = (meta.property ?? meta.name ?? "").toLowerCase();
    if (key.startsWith("og:") && !(key in og)) og[key] = meta.content ?? "";
  }
  return {
    titles: [...html.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)].map((match) => decodeEntities(match[1]).replace(/\s+/g, " ").trim()),
    descriptions: metaValues("description"),
    robotsMeta: [...metaValues("robots"), ...metaValues("googlebot")],
    og,
    twitterCard: metaValues("twitter:card")[0] ?? null,
    viewport: metaValues("viewport")[0] ?? null,
    lang: tagAttrs(html, "html")[0]?.lang ?? null,
    canonicals: tagAttrs(html, "link").filter((link) => (link.rel ?? "").toLowerCase().split(/\s+/).includes("canonical")).map((link) => link.href ?? ""),
    h1Count: (body.match(/<h1[\s>]/gi) ?? []).length,
    jsonLd: [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter((match) => /application\/ld\+json/i.test(match[1])).map((match) => match[2]),
    text: visibleText(html),
  };
}

const stripSlash = (path) => (path.length > 1 ? path.replace(/\/+$/, "") : path);
export function safeUrl(value, base) {
  try { return new URL(value, base); } catch { return null; }
}
const inRange = (n, [min, max]) => n >= min && n <= max;

/**
 * Per-page checks. page = parseHtml(html); ctx = { url (final page URL), headers (Headers-like), htmlBytes }.
 */
export function checkPage(page, ctx) {
  const label = new URL(ctx.url).pathname;
  const out = [];
  const name = (what) => `${label}: ${what}`;
  if (page.titles.length !== 1) out.push(fail(name("title"), `expected exactly one <title>, found ${page.titles.length}`));
  else {
    const length = page.titles[0].length;
    out.push(inRange(length, TITLE_RANGE) ? pass(name("title"), `${length} chars`) : warn(name("title"), `${length} chars, aim for ${TITLE_RANGE.join("-")}`));
  }
  if (page.descriptions.length !== 1) out.push(fail(name("meta description"), `expected exactly one, found ${page.descriptions.length}`));
  else {
    const length = page.descriptions[0].trim().length;
    out.push(inRange(length, DESCRIPTION_RANGE) ? pass(name("meta description"), `${length} chars`) : warn(name("meta description"), `${length} chars, aim for ${DESCRIPTION_RANGE.join("-")}`));
  }
  out.push(page.h1Count === 1 ? pass(name("h1"), "exactly one") : fail(name("h1"), `expected exactly one <h1>, found ${page.h1Count}`));
  out.push(checkCanonical(page.canonicals, ctx.url, name("canonical")));
  const header = typeof ctx.headers?.get === "function" ? ctx.headers.get("x-robots-tag") : null;
  const noindex = [...page.robotsMeta, header ?? ""].some((value) => /noindex/i.test(value));
  out.push(noindex ? fail(name("indexable"), "noindex found in meta robots or X-Robots-Tag") : pass(name("indexable"), "no noindex directive"));
  const missingOg = ["og:title", "og:description", "og:image", "og:url"].filter((key) => !page.og[key]?.trim());
  out.push(missingOg.length ? fail(name("open graph"), `missing ${missingOg.join(", ")}`) : pass(name("open graph"), "og:title, og:description, og:image, og:url present"));
  out.push(page.twitterCard ? pass(name("twitter:card"), page.twitterCard) : fail(name("twitter:card"), "missing"));
  out.push(page.lang ? pass(name("html lang"), page.lang) : warn(name("html lang"), "missing <html lang>"));
  out.push(page.viewport ? pass(name("viewport"), page.viewport) : warn(name("viewport"), "missing viewport meta"));
  out.push(ctx.htmlBytes > MAX_HTML_BYTES ? warn(name("html size"), `${Math.round(ctx.htmlBytes / 1024)} KB exceeds ${MAX_HTML_BYTES / 1024} KB`) : pass(name("html size"), `${Math.round(ctx.htmlBytes / 1024)} KB`));
  return out;
}

export function checkCanonical(canonicals, pageUrl, label = "canonical") {
  if (canonicals.length !== 1) return fail(label, `expected exactly one canonical link, found ${canonicals.length}`);
  const raw = canonicals[0].trim();
  if (!/^https?:\/\//i.test(raw)) return fail(label, `"${raw}" is not an absolute URL`);
  const canonical = safeUrl(raw);
  const page = new URL(pageUrl);
  if (!canonical) return fail(label, `"${raw}" is not a valid URL`);
  if (canonical.origin !== page.origin) return fail(label, `points to ${canonical.origin}, page is served from ${page.origin}`);
  if (stripSlash(canonical.pathname) !== stripSlash(page.pathname)) return fail(label, `points to ${canonical.pathname}, not this page (${page.pathname})`);
  return pass(label, raw);
}

/** Resolve og:image against the page URL. Returns { url, absolute } or null. */
export function ogImageUrl(page, pageUrl) {
  const raw = page.og["og:image"]?.trim();
  if (!raw) return null;
  const url = safeUrl(raw, pageUrl);
  return url ? { url: url.href, absolute: /^https?:\/\//i.test(raw) } : null;
}

export function checkOgImage(label, imageUrl, absolute, status, contentType, bytes) {
  const name = `${label}: og:image file`;
  if (status !== 200) return [fail(name, `${imageUrl} returned ${status}`)];
  if (!/^image\//i.test(contentType ?? "")) return [fail(name, `content-type "${contentType}" is not image/*`)];
  const out = [pass(name, `200 ${contentType}`)];
  if (!absolute) out.push(warn(`${label}: og:image URL`, "og:image is a relative URL; use an absolute one"));
  if (bytes > MAX_IMAGE_BYTES) out.push(warn(`${label}: og:image size`, `${Math.round(bytes / 1024)} KB exceeds ${MAX_IMAGE_BYTES / 1024} KB`));
  return out;
}

function ldNodes(data) {
  const list = Array.isArray(data) ? data : [data];
  return list.flatMap((item) => (item && typeof item === "object" && Array.isArray(item["@graph"]) ? item["@graph"].map((node) => ({ ...node, "@context": node["@context"] ?? item["@context"] })) : [item]));
}
const hasSchemaContext = (context) => JSON.stringify(context ?? "").toLowerCase().includes("schema.org");

/** rawScripts: contents of each application/ld+json script; text: output of visibleText(). */
export function checkJsonLd(label, rawScripts, text) {
  const name = `${label}: JSON-LD`;
  if (!rawScripts.length) return [warn(name, "no JSON-LD block found")];
  const out = [];
  rawScripts.forEach((raw, index) => {
    const tag = `${name} #${index + 1}`;
    let data;
    try { data = JSON.parse(raw); } catch (error) { out.push(fail(tag, `invalid JSON (${error.message})`)); return; }
    const nodes = ldNodes(data).filter((node) => node && typeof node === "object");
    const problems = [];
    if (!nodes.length) problems.push("empty");
    if (nodes.some((node) => !hasSchemaContext(node["@context"]))) problems.push("@context is not schema.org");
    if (nodes.some((node) => !node["@type"])) problems.push("missing @type");
    if (problems.length) { out.push(fail(tag, problems.join(", "))); return; }
    out.push(pass(tag, `valid ${nodes.map((node) => [node["@type"]].flat().join("/")).join(", ")}`));
    for (const node of nodes.filter((item) => [item["@type"]].flat().includes("FAQPage"))) {
      const questions = [node.mainEntity ?? []].flat().map((item) => String(item?.name ?? "")).filter(Boolean);
      const hidden = questions.filter((question) => !text.includes(normalizeText(question)));
      if (!questions.length) out.push(fail(`${tag} FAQPage`, "FAQPage has no questions"));
      else out.push(hidden.length ? fail(`${tag} FAQPage`, `question(s) not in visible text: ${hidden.slice(0, 3).join(" | ")}`) : pass(`${tag} FAQPage`, `${questions.length} question(s) all visible on the page`));
    }
  });
  return out;
}

export function parseRobots(text) {
  const groups = [];
  const sitemaps = [];
  let current = null;
  let lastWasAgent = false;
  for (const line of text.split(/\r?\n/)) {
    const match = line.replace(/#.*/, "").match(/^\s*([A-Za-z-]+)\s*:\s*(.*?)\s*$/);
    if (!match) continue;
    const key = match[1].toLowerCase();
    if (key === "sitemap") sitemaps.push(match[2]);
    else if (key === "user-agent") {
      if (!current || !lastWasAgent) { current = { agents: [], allow: [], disallow: [] }; groups.push(current); }
      current.agents.push(match[2].toLowerCase());
      lastWasAgent = true;
      continue;
    } else if (current && (key === "allow" || key === "disallow")) current[key].push(match[2]);
    lastWasAgent = false;
  }
  return { groups, sitemaps };
}

export function checkRobotsTxt(text, baseUrl) {
  const { groups, sitemaps } = parseRobots(text);
  const out = [];
  const star = groups.filter((group) => group.agents.includes("*"));
  const disallow = star.flatMap((group) => group.disallow);
  const allow = star.flatMap((group) => group.allow);
  if (disallow.includes("/") && !allow.includes("/")) out.push(fail("robots.txt: allows /", "blanket 'Disallow: /' blocks the whole site"));
  else out.push(pass("robots.txt: allows /", disallow.includes("/") ? "Disallow: / is overridden by Allow: /" : "no blanket Disallow: /"));
  out.push(disallow.some((rule) => rule === "/api/" || rule === "/api") ? pass("robots.txt: disallows /api/", "present") : fail("robots.txt: disallows /api/", "no Disallow: /api/ rule for User-agent: *"));
  const host = new URL(baseUrl).host;
  if (!sitemaps.length) out.push(fail("robots.txt: sitemap", "no Sitemap: line"));
  else {
    const bad = sitemaps.filter((entry) => !/^https?:\/\//i.test(entry) || safeUrl(entry)?.host !== host);
    out.push(bad.length ? fail("robots.txt: sitemap", `Sitemap URL not absolute on ${host}: ${bad.join(", ")}`) : pass("robots.txt: sitemap", sitemaps.join(", ")));
  }
  return out;
}

/** Returns { results, urls } for a sitemap.xml body; urls are the <loc> values. */
export function checkSitemapXml(xml, baseUrl) {
  const out = [];
  const body = xml.replace(/<!--[\s\S]*?-->/g, "").trim();
  if (!/^(<\?xml[^>]*\?>\s*)?<urlset\b[^>]*>/i.test(body) || !/<\/urlset>\s*$/i.test(body)) {
    return { results: [fail("sitemap.xml: format", "not a well-formed <urlset> document")], urls: [] };
  }
  const urls = [...body.matchAll(/<loc>([\s\S]*?)<\/loc>/gi)].map((match) => decodeEntities(match[1]).trim());
  const openCount = (body.match(/<url>/gi) ?? []).length;
  out.push(urls.length > 0 && openCount === urls.length ? pass("sitemap.xml: format", `urlset with ${urls.length} URL(s)`) : fail("sitemap.xml: format", `urlset has ${openCount} <url> and ${urls.length} <loc> entries (need at least one, equal counts)`));
  const host = new URL(baseUrl).host;
  const bad = urls.filter((entry) => !/^https?:\/\//i.test(entry) || safeUrl(entry)?.host !== host);
  out.push(bad.length ? fail("sitemap.xml: loc hosts", `not absolute on ${host}: ${bad.slice(0, 3).join(", ")}`) : pass("sitemap.xml: loc hosts", `all absolute on ${host}`));
  if (new Set(urls).size !== urls.length) out.push(warn("sitemap.xml: duplicates", "the same URL is listed more than once"));
  return { results: out, urls };
}

/**
 * hops: ordered responses [{ url, status, location }] starting at the old URL. The last entry is the final response.
 */
export function checkRedirectChain(label, hops, baseHost) {
  const name = `redirect ${label}`;
  const first = hops[0];
  const last = hops.at(-1);
  if (new Set(hops.map((hop) => hop.url)).size !== hops.length) return fail(name, `redirect loop: ${hops.map((hop) => new URL(hop.url).pathname).join(" > ")}`);
  if (first.status >= 400) return fail(name, `${first.status} (old URL should 301 to a live page)`);
  if (![301, 308].includes(first.status)) return fail(name, first.status === 200 ? "200 (not redirected)" : `${first.status} is not a permanent redirect (301 or 308)`);
  const redirects = hops.filter((hop) => hop.status >= 300 && hop.status < 400);
  if (last.status >= 300 && last.status < 400) return fail(name, `still redirecting after ${MAX_REDIRECT_HOPS} hops`);
  if (last.status !== 200) return fail(name, `ends at ${last.status} (${new URL(last.url).pathname})`);
  if (new URL(last.url).host !== baseHost) return fail(name, `ends on another host: ${new URL(last.url).host}`);
  const target = new URL(last.url).pathname;
  const soft = redirects.filter((hop) => ![301, 308].includes(hop.status));
  if (soft.length) return warn(name, `chain uses non-permanent status ${soft.map((hop) => hop.status).join(", ")}`);
  if (redirects.length > 1) return warn(name, `${redirects.length} hops to ${target}; point it straight at the target`);
  return pass(name, `${first.status} to ${target} (200)`);
}

export const isRegistrableHost = (host) => /^(www\.)?[a-z0-9-]+\.[a-z]{2,}$/i.test(host) && host.toLowerCase() !== "localhost";
export function hostVariants(host) {
  if (!isRegistrableHost(host)) return null;
  const apex = host.replace(/^www\./i, "");
  return { apex, www: `www.${apex}` };
}

/**
 * variants: [{ host, status, location }] for apex and www fetched without following redirects.
 * canonicalHosts: [{ source, host }] taken from canonical links, sitemap locs and og:url. servingHost: host that served 200.
 */
export function checkHostConsistency(variants, canonicalHosts, servingHost) {
  const out = [];
  for (const variant of variants) {
    const target = variant.location ? safeUrl(variant.location, `https://${variant.host}/`)?.host : null;
    if (variant.status >= 300 && variant.status < 400 && target && target !== variant.host) out.push(pass(`host ${variant.host}`, `${variant.status} redirects to ${target}`));
    else if (variant.status === 200) out.push(warn(`host ${variant.host}`, "serves 200 itself; redirect one host to the other to avoid duplicate indexing"));
    else out.push(fail(`host ${variant.host}`, `unexpected status ${variant.status}`));
  }
  const mismatched = canonicalHosts.filter((entry) => entry.host !== servingHost);
  out.push(mismatched.length
    ? fail("host consistency", `serving host is ${servingHost} but ${mismatched.map((entry) => `${entry.source} uses ${entry.host}`).join("; ")}`)
    : pass("host consistency", `canonical, sitemap and og:url all use ${servingHost}`));
  return out;
}

export function checkReachability(path, status, contentType, expectHtml, redirected) {
  const name = `reach ${path}`;
  if (status !== 200) return fail(name, `expected 200, got ${status}`);
  if (expectHtml && !/text\/html/i.test(contentType ?? "")) return fail(name, `expected text/html, got "${contentType}"`);
  return redirected ? warn(name, `200 ${contentType ?? ""} but only after a redirect`) : pass(name, `200 ${contentType ?? ""}`.trim());
}

export const exitCodeFor = (results) => (results.some((item) => item.status === "FAIL") ? 1 : 0);
