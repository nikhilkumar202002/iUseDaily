import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { publicNavigation } from "../app/config/public-navigation.ts";
import { indiaToolsPath, site } from "../app/config/site.ts";
import { tools } from "../app/config/tools.ts";

const require = createRequire(import.meta.url);
const { version: pdfjsVersion } = require("pdfjs-dist/package.json");
const origin = new URL(process.argv[2] ?? "http://localhost:3000");
const staticExport = process.argv.includes("--static");
const publicPaths = [...publicNavigation.map(({ href }) => href), "/privacy", indiaToolsPath, ...tools.map(({ href }) => href)];

async function request(path, status = 200) {
  const response = await fetch(new URL(path, origin), { redirect: "manual", signal: AbortSignal.timeout(15_000) });
  assert.equal(response.status, status, path);
  return response;
}

for (const path of publicPaths) {
  const html = await (await request(path)).text();
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  assert.ok(canonical, `Missing canonical URL for ${path}`);
  assert.equal(new URL(canonical).href, new URL(path, site.origin).href, path);
}
console.log(`Verified ${publicPaths.length} public routes and canonical URLs.`);

function structuredData(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)]
    .map(([, data]) => JSON.parse(data));
}

const home = await (await request("/")).text();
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
  assert.ok(sitemap.includes(`<loc>${new URL(path, site.origin).href}</loc>`), `Missing sitemap entry for ${path}`);
}
assert.ok(!sitemap.includes("/organizer/workspace"));
const robots = await (await request("/robots.txt")).text();
assert.ok(robots.includes(`Sitemap: ${new URL("/sitemap.xml", site.origin).href}`));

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
assert.ok(missing.includes("Page not found") && missing.includes("Browse tools"));

for (const path of ["/favicon.png", "/main-logo.png", "/main-logo-dark.png"]) {
  const response = await request(path);
  assert.match(response.headers.get("content-type") ?? "", /^image\/png\b/, path);
  await response.body?.cancel();
}
const worker = await (await request("/pdf.worker.min.mjs")).text();
assert.ok(worker.includes(`pdfjsVersion = ${pdfjsVersion}`), "PDF.js worker version differs from the installed library");

console.log("Verified discovery metadata, the release gate, 404 recovery, branding assets, and PDF.js worker version.");
