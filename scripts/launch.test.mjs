import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { getReleaseFeatures, isOrganizerWorkspacePath, organizerWorkspaceHref } from "../app/config/release.ts";
import { publicNavigation } from "../app/config/public-navigation.ts";
import { getContactEmail } from "../app/config/site.ts";
import { isAnalyticsMeasurementReady } from "../app/config/analytics.ts";
import { tools } from "../app/config/tools.ts";
import { developerTools } from "../app/config/developer-tools.ts";

test("Cloudflare exports keep analytics enabled by default and honor a pause override", () => {
  assert.equal(isAnalyticsMeasurementReady({ IUSEDAILY_STATIC_TARGET: "cloudflare" }), true);
  assert.equal(isAnalyticsMeasurementReady({
    IUSEDAILY_STATIC_TARGET: "cloudflare",
    IUSEDAILY_GTM_MEASUREMENT_READY: "false",
  }), false);
  assert.equal(isAnalyticsMeasurementReady({ IUSEDAILY_STATIC_TARGET: "apache" }), false);
  assert.equal(isAnalyticsMeasurementReady({ NODE_ENV: "development" }), false);
  assert.equal(isAnalyticsMeasurementReady({ IUSEDAILY_GTM_MEASUREMENT_READY: "true" }), true);
});

test("production release keeps unfinished features closed regardless of the workspace switch", () => {
  for (const value of [undefined, "true", "false", "1"]) {
    assert.deepEqual(getReleaseFeatures({ NODE_ENV: "production", IUSEDAILY_ENABLE_ORGANIZER_WORKSPACE: value }), {
      everydayTools: true, organizerWorkspace: false, aiAssistant: false, dailyFlows: false,
    });
  }
  assert.equal(getReleaseFeatures({}).organizerWorkspace, false);
});

test("local Organizer access defaults on and recognizes the off switch", () => {
  assert.equal(getReleaseFeatures({ NODE_ENV: "development" }).organizerWorkspace, true);
  assert.equal(getReleaseFeatures({ NODE_ENV: "development", IUSEDAILY_ENABLE_ORGANIZER_WORKSPACE: "false" }).organizerWorkspace, false);
  assert.equal(getReleaseFeatures({ NODE_ENV: "development", IUSEDAILY_ENABLE_ORGANIZER_WORKSPACE: "true" }).organizerWorkspace, true);
});

test("workspace route classification protects direct and nested paths and leaves previews public", () => {
  for (const path of [organizerWorkspaceHref, "/organizer/tasks", "/organizer/notes/xyz", "/organizer/flows/", "/organizer%2fnotes", "/organizer%5cnotes"]) {
    assert.equal(isOrganizerWorkspacePath(path), true, path);
  }
  for (const path of ["/", "/organizer", "/organizer/", "/ai-assistant", "/tools", "/organizers"]) {
    assert.equal(isOrganizerWorkspacePath(path), false, path);
  }
});

test("public navigation and every catalog tool resolve to page files with metadata", () => {
  for (const { href } of publicNavigation) {
    assert.equal(isOrganizerWorkspacePath(href), false);
    if (href === "/tools") assert.ok(existsSync("app/tools/page.tsx"));
    else assert.ok(existsSync(`app/(marketing)${href === "/" ? "" : href}/page.tsx`), href);
  }
  // Developer tools share one statically generated route; check it covers every slug.
  const developerRoute = readFileSync("app/tools/developer/[slug]/page.tsx", "utf8");
  assert.match(developerRoute, /generateStaticParams\(\)[\s\S]*developerTools\.map/);
  assert.match(developerRoute, /return catalogMetadata\(developerPath\(tool\.slug\)\)/);
  assert.match(developerRoute, /notFound\(\)/);
  for (const { href } of tools) {
    if (href.startsWith("/tools/developer/")) {
      assert.ok(developerTools.some(({ slug }) => href === `/tools/developer/${slug}`), href);
      continue;
    }
    assert.ok(existsSync(`app${href}/page.tsx`), href);
    assert.match(readFileSync(`app${href}/layout.tsx`, "utf8"), /export const metadata = catalogMetadata\(path\)/, href);
  }
});

test("contact action requires a valid configured address", () => {
  assert.equal(getContactEmail(""), undefined);
  assert.equal(getContactEmail("unconfigured"), undefined);
  assert.equal(getContactEmail(" team@example.com "), "team@example.com");
});
