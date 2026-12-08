import { readdir, readFile } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";
import { parse } from "parse5";
import { SaxesParser } from "saxes";
import { site } from "../app/config/site.ts";

const origin = site.productionOrigin;
const productionHost = new URL(origin).host;
const output = resolve(process.argv[2] ?? "out");
const generatedErrors = new Set(["404.html", "404/index.html", "_not-found.html", "_not-found/index.html"]);
const sitemapNamespace = "http://www.sitemaps.org/schemas/sitemap/0.9";
const errors = [];
const warnings = [];

function pagePath(file) {
  if (file === "index.html") return "/";
  return "/" + file.replace(/(?<=\/)index\.html$|\.html$/g, "");
}

function cleanText(value) {
  return value?.replace(/\s+/g, " ").trim() ?? "";
}

function nodeText(node) {
  return node.value ?? node.childNodes?.map(nodeText).join("") ?? "";
}

function inspectPage(html) {
  const page = {
    title: "", description: "", canonicals: [], headings: [], missingAlt: [],
    images: 0, links: new Set(), anchors: new Set(), noindex: false,
  };
  function visit(node, inHead = false) {
    inHead ||= node.tagName === "head";
    const attrs = Object.fromEntries((node.attrs ?? []).map(({ name, value }) => [name, value]));
    if (node.namespaceURI === "http://www.w3.org/1999/xhtml") {
      if (inHead && node.tagName === "title") page.title ||= cleanText(nodeText(node));
      if (inHead && node.tagName === "meta") {
        const name = attrs.name?.toLowerCase();
        if (name === "description") page.description ||= cleanText(attrs.content);
        if (name === "robots" && /(?:^|[,\s])(?:noindex|none)(?:$|[,\s])/i.test(attrs.content ?? "")) {
          page.noindex = true;
        }
      }
      if (inHead && node.tagName === "link" && attrs.rel?.toLowerCase().split(/\s+/).includes("canonical")) {
        page.canonicals.push(attrs.href?.trim() ?? "");
      }
      if (node.tagName === "h1") page.headings.push(cleanText(nodeText(node)));
      if (node.tagName === "img") {
        page.images += 1;
        if (!Object.hasOwn(attrs, "alt")) {
          page.missingAlt.push(attrs.src?.startsWith("data:") ? "(inline image)" : attrs.src || "(no src)");
        }
      }
      if (["a", "area"].includes(node.tagName) && Object.hasOwn(attrs, "href")) page.links.add(attrs.href);
      if (node.tagName === "a" && attrs.name) page.anchors.add(attrs.name);
    }
    if (attrs.id) page.anchors.add(attrs.id);
    // Template content is inert. React streaming containers are ordinary markup and are walked.
    for (const child of node.childNodes ?? []) visit(child, inHead);
  }
  visit(parse(html, { scriptingEnabled: false }));
  return page;
}

function checkDuplicates(pages, field, label) {
  const groups = new Map();
  for (const [route, page] of pages) {
    if (!page[field]) continue;
    const key = page[field].toLowerCase();
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(route);
  }
  for (const routes of groups.values()) {
    if (routes.length > 1) warnings.push(`Duplicate ${label}: ${routes.join(", ")}`);
  }
}

function decode(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function checkLinks(pages, pageFiles, files) {
  const broken = new Map();
  let checked = 0;
  for (const [route, { links }] of pages) {
    for (const href of links) {
      const url = URL.parse(href, new URL(route, origin));
      if (!url) {
        errors.push(`${route}: invalid link ${JSON.stringify(href)}`);
        continue;
      }
      // Also check links using HTTP on the production hostname.
      if (!["http:", "https:"].includes(url.protocol) || url.host !== productionHost) continue;
      checked += 1;
      const pathname = decode(url.pathname);
      const file = pageFiles.get(pathname) ?? pageFiles.get(pathname.replace(/\/$/, ""))
        ?? pageFiles.get(pathname + "/") ?? pathname.slice(1);
      const target = file.endsWith(".html") ? pages.get(pagePath(file)) : undefined;
      const fragment = decode(url.hash.slice(1)).split(":~:")[0];
      let issue;
      if (!files.has(file) || generatedErrors.has(file)) {
        issue = `Broken internal link ${url.pathname + url.search + url.hash}`;
      } else if (target && fragment && !target.anchors.has(fragment)) {
        issue = `Missing fragment ${url.pathname + url.hash}`;
      }
      if (issue) {
        if (!broken.has(issue)) broken.set(issue, new Set());
        broken.get(issue).add(route);
      }
    }
  }
  for (const [issue, routes] of broken) errors.push(`${issue} (linked from ${[...routes].join(", ")})`);
  return checked;
}

function sitemapLocations(xml) {
  const entries = [];
  const stack = [];
  const parser = new SaxesParser({ xmlns: true });
  let locations;
  let loc;
  parser.on("opentag", (tag) => {
    stack.push(tag.uri === sitemapNamespace ? tag.local : "");
    if (stack.length === 1 && stack[0] !== "urlset") throw new Error("Expected a sitemap urlset");
    if (stack.join("/") === "urlset/url") locations = [];
    if (stack.join("/") === "urlset/url/loc") loc = "";
  });
  const append = (value) => {
    if (loc !== undefined) loc += value;
  };
  parser.on("text", append);
  parser.on("cdata", append);
  parser.on("closetag", () => {
    const path = stack.join("/");
    if (path === "urlset/url/loc") {
      locations.push(loc.trim());
      loc = undefined;
    }
    if (path === "urlset/url") {
      if (locations.length !== 1 || !locations[0]) {
        errors.push("Sitemap entry must have one nonempty <loc>");
      } else {
        entries.push(locations[0]);
      }
    }
    stack.pop();
  });
  parser.write(xml).close();
  return entries;
}

async function checkSitemap(pages) {
  let entries;
  try {
    entries = sitemapLocations(await readFile(join(output, "sitemap.xml"), "utf8"));
  } catch (error) {
    errors.push(`Cannot read sitemap.xml: ${error.message}`);
    return 0;
  }
  if (!entries.length) errors.push("Sitemap has no URLs");
  const seen = new Set();
  for (const entry of entries) {
    if (seen.has(entry)) errors.push(`Duplicate sitemap URL: ${entry}`);
    seen.add(entry);
    const url = URL.parse(entry);
    const route = url && decode(url.pathname);
    const page = pages.get(route);
    if (!url || !page || entry !== new URL(route, origin).href) {
      errors.push(`Incorrect sitemap URL: ${entry}`);
    } else if (page.noindex || URL.parse(page.canonicals[0])?.href !== entry) {
      errors.push(`Sitemap URL must be indexable and match its canonical: ${entry}`);
    }
  }
  for (const [route, page] of pages) {
    if (!page.noindex && !seen.has(new URL(route, origin).href)) errors.push(`Indexable page missing from sitemap: ${route}`);
  }
  return entries.length;
}

async function audit() {
  const exported = await readdir(output, { recursive: true, withFileTypes: true });
  const files = new Set(exported.filter((entry) => entry.isFile())
    .map((entry) => relative(output, join(entry.parentPath, entry.name)).split(sep).join("/")));
  const pages = new Map();
  const pageFiles = new Map();
  let excluded = 0;
  for (const file of [...files].sort()) {
    if (!file.endsWith(".html")) continue;
    const route = pagePath(file);
    pageFiles.set(route, file);
    const html = await readFile(join(output, file), "utf8");
    if (generatedErrors.has(file) || /^google-site-verification:\s+google[0-9a-f]+\.html\s*$/i.test(html.trim())) {
      excluded += 1;
      continue;
    }
    pages.set(route, inspectPage(html));
  }
  if (!pages.has("/")) errors.push("Missing homepage. Build the static export first with pnpm build:cloudflare.");

  for (const [route, page] of pages) {
    for (const src of page.missingAlt) errors.push(`${route}: image missing alt (${src})`);
    if (page.headings.length !== 1) {
      errors.push(`${route}: expected one H1, found ${page.headings.length}${page.headings.length ? ` (${page.headings.join(" | ")})` : ""}`);
    } else if (!page.headings[0]) {
      errors.push(`${route}: empty H1`);
    }
    if (!page.title) errors.push(`${route}: missing page title`);
    if (!page.description) warnings.push(`${route}: missing meta description`);
    const expected = new URL(route, origin).href;
    if (!page.canonicals.some(Boolean)) errors.push(`${route}: missing canonical URL`);
    else if (page.canonicals.length !== 1 || URL.parse(page.canonicals[0])?.href !== expected) {
      errors.push(`${route}: expected a single canonical of ${expected}, found ${page.canonicals.join(", ")}`);
    }
  }
  checkDuplicates(pages, "title", "page title");
  checkDuplicates(pages, "description", "meta description");
  const links = checkLinks(pages, pageFiles, files);
  const sitemapEntries = await checkSitemap(pages);
  const images = [...pages.values()].reduce((total, page) => total + page.images, 0);
  for (const error of errors) console.error(`ERROR ${error}`);
  for (const warning of warnings) console.warn(`WARN  ${warning}`);
  console.log(`Audited ${pages.size} content pages, ${images} images, ${links} internal links and ${sitemapEntries} sitemap entries (${excluded} non-content HTML files excluded).`);
  console.log(`${errors.length} errors, ${warnings.length} warnings.`);
  process.exitCode = errors.length ? 1 : 0;
}

audit().catch((error) => {
  console.error(`ERROR Unable to audit ${output}: ${error.message}`);
  process.exitCode = 1;
});
