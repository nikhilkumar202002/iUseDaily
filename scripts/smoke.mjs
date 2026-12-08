import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { indexableRoutes, previewPaths } from "../app/config/public-routes.ts";
import { indiaToolsPath, site } from "../app/config/site.ts";

const require = createRequire(import.meta.url);
const { version: pdfjsVersion } = require("pdfjs-dist/package.json");
const origin = new URL(process.argv[2] ?? "http://localhost:3000");
const staticExport = process.argv.includes("--static");
const publicPaths = indexableRoutes.map(({ path }) => path);

async function request(path, status = 200) {
  const response = await fetch(new URL(path, origin), { redirect: "manual", signal: AbortSignal.timeout(15_000) });
  assert.equal(response.status, status, path);
  return response;
}

const titles = new Set();
const descriptions = new Set();
for (const path of publicPaths) {
  const html = await (await request(path)).text();
  const canonicals = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)];
  assert.equal(canonicals.length, 1, `Expected one canonical URL for ${path}`);
  const canonical = canonicals[0][1];
  assert.doesNotMatch(html, /<meta name="robots" content="[^"]*noindex/, path);
  const initialMain = html.match(/<main\b[\s\S]*?<\/main>/)?.[0] ?? "";
  assert.equal([...initialMain.matchAll(/<h1(?:\s|>)/g)].length, 1, `Expected one H1 for ${path}`);
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
  assert.ok(title && !titles.has(title), `Missing or duplicate title for ${path}`);
  assert.ok(description && !descriptions.has(description), `Missing or duplicate description for ${path}`);
  titles.add(title);
  descriptions.add(description);
  assert.ok(html.includes(`<meta property="og:url" content="${canonical}"`), path);
  assert.ok(html.includes('<meta name="twitter:card"'), path);
  structuredData(html);
  if (path !== "/") assert.doesNotMatch(html, /<script[^>]+src="https:\/\/pagead2\.googlesyndication\.com/, path);
  assert.equal(new URL(canonical).href, new URL(path, site.origin).href, path);
}
console.log(`Verified ${publicPaths.length} public routes and canonical URLs.`);

function structuredData(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)]
    .map(([, data]) => JSON.parse(data));
}

const home = await (await request("/")).text();
const publisher = site.adsensePublisherId.replace("ca-", "");
assert.deepEqual(
  [...home.matchAll(/<meta name="google-adsense-account" content="([^"]+)"\s*\/?\s*>/g)].map(([, id]) => id),
  [site.adsensePublisherId],
);
assert.equal([...home.matchAll(/<script[^>]+src="https:\/\/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=([^"]+)"/g)].map(([, id]) => id).join(","), site.adsensePublisherId);
const ads = await request("/ads.txt");
assert.match(ads.headers.get("content-type") ?? "", /^text\/plain\b/);
assert.equal((await ads.text()).trim(), `google.com, ${publisher}, DIRECT, f08c47fec0942fa0`);
for (const path of previewPaths) {
  const html = await (await request(path)).text();
  assert.match(html, /<meta name="robots" content="noindex, follow"/, path);
  assert.doesNotMatch(html, /<script[^>]+src="https:\/\/pagead2\.googlesyndication\.com/, path);
}

const siteGraph = structuredData(home).find((data) => data["@graph"])?.["@graph"];
assert.ok(siteGraph?.some((node) => node["@type"] === "Organization" && node.name === site.name));
assert.ok(siteGraph?.some((node) => node["@type"] === "WebSite" && node.inLanguage === site.language));
assert.ok(home.includes(`href="${indiaToolsPath}"`), "Homepage is missing the regional tools link");

const india = await (await request(indiaToolsPath)).text();
assert.match(india, /<meta property="og:locale" content="en_IN"/);
const regionalCollection = structuredData(india).find((data) => data["@type"] === "CollectionPage");
assert.equal(regionalCollection?.spatialCoverage.name, "India");
assert.deepEqual(regionalCollection?.mainEntity.itemListElement.map(({ url }) => new URL(url).pathname), [
  "/tools/calculators/gst", "/tools/calculators/loan-emi", "/tools/other/time-converter",
]);

for (const [path, expectedLanguage] of [["/tools/calculators/gst", "en-IN"], ["/tools/pdf/merge", "en"]]) {
  const html = await (await request(path)).text();
  const schema = structuredData(html);
  assert.equal(schema.find((data) => data["@type"] === "WebApplication")?.inLanguage, expectedLanguage);
  assert.equal(schema.find((data) => data["@type"] === "BreadcrumbList")?.itemListElement.at(-1).item, new URL(path, site.origin).href);
}

const sitemap = await (await request("/sitemap.xml")).text();
for (const path of publicPaths) {
  assert.ok(sitemap.includes(`<loc>${new URL(path, site.productionOrigin).href}</loc>`), `Missing sitemap entry for ${path}`);
}
assert.equal([...sitemap.matchAll(/<loc>/g)].length, publicPaths.length);
for (const path of previewPaths) assert.ok(!sitemap.includes(path), path);
const robots = await (await request("/robots.txt")).text();
assert.ok(robots.includes(`Sitemap: ${new URL("/sitemap.xml", site.productionOrigin).href}`));

for (const path of ["/organizer/workspace", "/organizer/tasks", "/organizer/notes/smoke-check"]) {
  const response = await request(path, 404);
  if (staticExport) {
    assert.match(await response.text(), /<meta name="robots" content="noindex"/, path);
  } else {
    assert.equal(response.headers.get("x-robots-tag"), "noindex", path);
    await response.body?.cancel();
  }
}

const missing = await (await request("/missing-page-smoke-check", 404)).text();
assert.doesNotMatch(missing, /<script[^>]+src="https:\/\/pagead2\.googlesyndication\.com/);
assert.ok(missing.includes("Page not found") && missing.includes("Browse tools"));

for (const path of ["/favicon.png", "/favicon-small.png"]) {
  const response = await request(path);
  assert.match(response.headers.get("content-type") ?? "", /^image\/png\b/, path);
  await response.body?.cancel();
}
for (const path of ["/main-logo.webp", "/main-logo-dark.webp"]) {
  const response = await request(path);
  assert.match(response.headers.get("content-type") ?? "", /^image\/webp\b/, path);
  await response.body?.cancel();
}
const worker = await (await request("/pdf.worker.min.mjs")).text();
assert.ok(worker.includes(`pdfjsVersion = ${pdfjsVersion}`), "PDF.js worker version differs from the installed library");

console.log("Verified discovery metadata, the release gate, 404 recovery, branding assets, and PDF.js worker version.");
