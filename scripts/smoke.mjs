import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { publicNavigation } from "../app/config/public-navigation.ts";
import { site } from "../app/config/site.ts";
import { tools } from "../app/config/tools.ts";

const require = createRequire(import.meta.url);
const { version: pdfjsVersion } = require("pdfjs-dist/package.json");
const origin = new URL(process.argv[2] ?? "http://localhost:3000");
const publicPaths = [...publicNavigation.map(({ href }) => href), "/privacy", ...tools.map(({ href }) => href)];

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

const sitemap = await (await request("/sitemap.xml")).text();
for (const path of publicPaths) {
  assert.ok(sitemap.includes(`<loc>${new URL(path, site.origin).href}</loc>`), `Missing sitemap entry for ${path}`);
}
assert.ok(!sitemap.includes("/organizer/workspace"));
const robots = await (await request("/robots.txt")).text();
assert.ok(robots.includes(`Sitemap: ${new URL("/sitemap.xml", site.origin).href}`));

for (const path of ["/organizer/workspace", "/organizer/tasks", "/organizer/notes/smoke-check"]) {
  const response = await request(path, 404);
  assert.equal(response.headers.get("x-robots-tag"), "noindex", path);
  await response.body?.cancel();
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
