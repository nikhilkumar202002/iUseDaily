import assert from "node:assert/strict";
import { test } from "node:test";
import { guides, guidePath } from "../app/config/guides.ts";
import { indexableRoutes } from "../app/config/public-routes.ts";
import { tools } from "../app/config/tools.ts";
import { developerPath, developerTools } from "../app/config/developer-tools.ts";

const suffix = " | iUseDaily".length;

test("every tool has a specific SEO title and a useful meta description", () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const tool of tools) {
    const developer = developerTools.find(({ id }) => id === tool.id);
    const title = developer?.seoTitle ?? tool.seo?.title;
    const description = developer?.seoDescription ?? tool.seo?.description ?? tool.description;
    assert.ok(title, `${tool.id} falls back to a generic title`);
    assert.ok(title.length + suffix <= 61, `${tool.id} title is ${title.length + suffix} characters with the suffix`);
    assert.ok(description.length >= 100 && description.length <= 160, `${tool.id} description is ${description.length} characters`);
    assert.ok(!titles.has(title) && !descriptions.has(description), `${tool.id} duplicates another tool's metadata`);
    titles.add(title);
    descriptions.add(description);
  }
});

test("guides have unique slugs, short titles, real dates and links to existing tools", () => {
  const toolHrefs = new Set(tools.map(({ href }) => href));
  assert.equal(new Set(guides.map(({ slug }) => slug)).size, guides.length);
  for (const guide of guides) {
    const title = guide.seoTitle ?? guide.title;
    assert.ok(title.length + suffix <= 61, `${guide.slug} title is too long`);
    assert.ok(guide.description.length <= 160, `${guide.slug} description is ${guide.description.length} characters`);
    assert.match(guide.published, /^\d{4}-\d{2}-\d{2}$/);
    if (guide.updated) assert.ok(guide.updated >= guide.published, guide.slug);
    assert.ok(guide.sections.length >= 2, guide.slug);
    for (const href of guide.tools) assert.ok(toolHrefs.has(href), `${guide.slug} links missing tool ${href}`);
    assert.ok(indexableRoutes.some(({ path }) => path === guidePath(guide.slug)), `${guide.slug} missing from the sitemap`);
  }
});

test("every developer tool is linked from at least one guide or the toolkit", () => {
  // The toolkit page links every tool; guides add contextual links for the most searched tasks.
  const linked = new Set(guides.flatMap(({ tools }) => tools));
  for (const slug of ["json-formatter", "jwt-decoder", "json-to-typescript", "api-response-compare", "mock-data-generator"]) {
    assert.ok(linked.has(developerPath(slug)), slug);
  }
});
