import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { register } from "node:module";
import { parseArgs } from "node:util";
import { dirname, join, relative, resolve, sep } from "node:path";
import { parse } from "parse5";
import { sitemapLocations } from "./seo-sitemap.mjs";
import { site } from "../app/config/site.ts";

register("./ts-loader.mjs", import.meta.url);
const { indexableRoutes, previewPaths } = await import("../app/config/public-routes.ts");
const indexablePaths = new Set(indexableRoutes.map(({ path }) => path));
const origin = site.productionOrigin;
const productionHost = new URL(origin).host;
const { positionals, values } = parseArgs({ allowPositionals: true, options: { json: { type: "string" } } });
const output = resolve(positionals[0] ?? "out");
const reportPath = resolve(values.json ?? "build/seo-audit.json");
const generatedErrors = new Set(["404.html", "404/index.html", "_not-found.html", "_not-found/index.html"]);
const errors = [];
const warnings = [];
const notices = [];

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
    images: 0, links: new Map(), anchors: new Set(), noindex: false,
    socialUrls: [], jsonLd: [], adsenseAccounts: [], adsenseScripts: [], outbound: new Set(), inbound: new Set(),
  };
  function visit(node, inHead = false) {
    inHead ||= node.tagName === "head";
    const attrs = Object.fromEntries((node.attrs ?? []).map(({ name, value }) => [name, value]));
    if (node.namespaceURI === "http://www.w3.org/1999/xhtml") {
      if (inHead && node.tagName === "title") page.title ||= cleanText(nodeText(node));
      if (inHead && node.tagName === "meta") {
        const name = attrs.name?.toLowerCase();
        if (name === "description") page.description ||= cleanText(attrs.content);
        if (name === "google-adsense-account") page.adsenseAccounts.push(attrs.content ?? "");
        if (attrs.property === "og:url") page.socialUrls.push(attrs.content ?? "");
        if (["robots", "googlebot", "bingbot"].includes(name) && /(?:^|[,\s])(?:noindex|none)(?:$|[,\s])/i.test(attrs.content ?? "")) {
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
      if (node.tagName === "script" && attrs.type?.toLowerCase() === "application/ld+json") page.jsonLd.push(nodeText(node));
      if (node.tagName === "script" && attrs.src) {
        const url = URL.parse(attrs.src, origin);
        if (url?.hostname === "pagead2.googlesyndication.com" && url.pathname === "/pagead/js/adsbygoogle.js") {
          page.adsenseScripts.push(url.href);
        }
      }
      if (["a", "area"].includes(node.tagName) && Object.hasOwn(attrs, "href")) {
        const follow = !attrs.rel?.toLowerCase().split(/\s+/).includes("nofollow");
        page.links.set(attrs.href, follow || page.links.get(attrs.href));
      }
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
  for (const [route, page] of pages) {
    for (const [href, follow] of page.links) {
      const url = URL.parse(href, new URL(route, origin));
      if (!url) {
        errors.push(`${route}: invalid link ${JSON.stringify(href)}`);
        continue;
      }
      // Also check links using HTTP on the production hostname.
      if (!["http:", "https:"].includes(url.protocol) || url.host !== productionHost) continue;
      checked += 1;
      if (url.origin !== origin) warnings.push(`${route}: internal link uses a noncanonical origin (${url.origin})`);
      const pathname = decode(url.pathname);
      const file = pageFiles.get(pathname) ?? pageFiles.get(pathname.replace(/\/$/, ""))
        ?? pageFiles.get(pathname + "/") ?? pathname.slice(1);
      const target = file.endsWith(".html") ? pages.get(pagePath(file)) : undefined;
      if (target && follow && indexablePaths.has(route) && indexablePaths.has(pagePath(file)) && page !== target) {
        page.outbound.add(pagePath(file));
        target.inbound.add(route);
      }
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
    if (!url || !page || !indexablePaths.has(route) || entry !== new URL(route, origin).href) {
      errors.push(`Incorrect sitemap URL: ${entry}`);
    } else if (page.noindex || URL.parse(page.canonicals[0])?.href !== entry) {
      errors.push(`Sitemap URL must be indexable and match its canonical: ${entry}`);
    }
  }
  for (const route of indexablePaths) {
    if (!seen.has(new URL(route, origin).href)) errors.push(`Indexable page missing from sitemap: ${route}`);
  }
  return entries.length;
}

function checkDiscovery(pages) {
  const reached = new Set(["/"]);
  for (const route of reached) {
    for (const destination of pages.get(route)?.outbound ?? []) reached.add(destination);
  }
  const orphans = [...indexablePaths].filter((route) => !reached.has(route));
  for (const route of orphans) warnings.push(`${route}: no crawlable path from the homepage`);
  return orphans;
}

function validateStructuredData(route, blocks) {
  const types = new Set();
  function inspect(value) {
    if (Array.isArray(value)) {
      value.forEach(inspect);
      return;
    }
    if (!value || typeof value !== "object") return;
    for (const [key, child] of Object.entries(value)) {
      if (["@id", "url", "item", "mainEntityOfPage", "logo", "image"].includes(key) &&
          typeof child === "string" && URL.parse(child)?.origin !== origin) {
        errors.push(`${route}: JSON-LD ${key} must use the production origin (${child})`);
      }
      inspect(child);
    }
  }
  for (const block of blocks) {
    try {
      const data = JSON.parse(block);
      const nodes = Array.isArray(data) ? data : data?.["@graph"] ?? [data];
      if (!Array.isArray(nodes) || !nodes.length) throw new Error("Expected a nonempty JSON-LD graph");
      for (const node of nodes) {
        const type = node?.["@type"];
        if (typeof type !== "string" || !type.trim()) throw new Error("Expected a schema type");
        if (types.has(type)) warnings.push(`${route}: repeated top-level JSON-LD type ${type}`);
        types.add(type);
        if (["Article", "WebApplication", "CollectionPage"].includes(type)) {
          const pageUrl = type === "Article" ? node.mainEntityOfPage : node.url;
          if (URL.parse(pageUrl)?.href !== new URL(route, origin).href) {
            errors.push(`${route}: ${type} JSON-LD URL does not match the page`);
          }
        }
        inspect(node);
      }
    } catch (error) {
      errors.push(`${route}: invalid JSON-LD (${error.message})`);
    }
  }
  return [...types];
}

async function checkRobots() {
  let robots;
  try {
    robots = await readFile(join(output, "robots.txt"), "utf8");
  } catch (error) {
    errors.push(`Cannot read robots.txt: ${error.message}`);
    return;
  }
  const sitemaps = [...robots.matchAll(/^\s*Sitemap:\s*(\S+)/gmi)].map(([, url]) => url);
  if (!sitemaps.includes(new URL("/sitemap.xml", origin).href)) errors.push("robots.txt is missing the production sitemap URL");
  if (sitemaps.some((url) => URL.parse(url)?.origin !== origin)) errors.push("robots.txt references a nonproduction sitemap");
}

async function checkAdSense(pages) {
  const id = site.adsensePublisherId;
  const expectedScript = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${id}`;
  for (const [route, { adsenseAccounts, adsenseScripts }] of pages) {
    if (route === "/") {
      if (adsenseAccounts.length !== 1 || adsenseAccounts[0] !== id) {
        errors.push("/: expected one matching AdSense account meta tag in the document head");
      }
      if (adsenseScripts.length !== 1 || adsenseScripts[0] !== expectedScript) {
        errors.push("/: expected one AdSense script for the configured publisher");
      }
    } else if (adsenseAccounts.length || adsenseScripts.length) {
      errors.push(`${route}: homepage-only AdSense verification leaked into another page`);
    }
  }

  try {
    const ads = await readFile(join(output, "ads.txt"), "utf8");
    const expectedRecord = `google.com, ${id.replace(/^ca-/, "")}, DIRECT, f08c47fec0942fa0`;
    const records = ads.split(/\r?\n/).map((line) => line.split("#", 1)[0].trim()).filter(Boolean);
    if (records.filter((record) => record === expectedRecord).length !== 1) {
      errors.push("ads.txt: expected one matching Google DIRECT seller record");
    }
  } catch (error) {
    errors.push(`Cannot read ads.txt: ${error.message}`);
  }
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
    if (generatedErrors.has(file)) {
      const { adsenseAccounts, adsenseScripts } = inspectPage(html);
      if (adsenseAccounts.length || adsenseScripts.length) errors.push(`${route}: error page contains AdSense verification`);
      excluded += 1;
      continue;
    }
    if (/^google-site-verification:\s+google[0-9a-f]+\.html\s*$/i.test(html.trim())) {
      excluded += 1;
      continue;
    }
    pages.set(route, inspectPage(html));
  }
  if (!pages.has("/")) errors.push("Missing homepage. Build the static export first with pnpm build:cloudflare.");

  for (const path of indexablePaths) {
    if (!pages.has(path)) errors.push(`${path}: expected content page is missing from the export`);
  }
  for (const [route, page] of pages) {
    if (indexablePaths.has(route) && page.noindex) errors.push(`${route}: indexable page declares noindex`);
    if (previewPaths.includes(route) && !page.noindex) errors.push(`${route}: preview is missing noindex`);
    if (!indexablePaths.has(route) && !page.noindex) errors.push(`${route}: indexable export is absent from the route registry`);
    for (const src of page.missingAlt) errors.push(`${route}: image missing alt (${src})`);
    if (page.headings.length !== 1) {
      errors.push(`${route}: expected one H1, found ${page.headings.length}${page.headings.length ? ` (${page.headings.join(" | ")})` : ""}`);
    } else if (!page.headings[0]) {
      errors.push(`${route}: empty H1`);
    }
    if (!page.title) errors.push(`${route}: missing page title`);
    if (!page.description) warnings.push(`${route}: missing meta description`);
    const expected = new URL(route, origin).href;
    if (page.socialUrls.some((url) => URL.parse(url)?.href !== expected)) errors.push(`${route}: Open Graph URL does not match the production canonical`);
    page.structuredTypes = validateStructuredData(route, page.jsonLd);
    if (!page.canonicals.some(Boolean)) errors.push(`${route}: missing canonical URL`);
    else if (page.canonicals.length !== 1 || URL.parse(page.canonicals[0])?.href !== expected) {
      errors.push(`${route}: expected a single canonical of ${expected}, found ${page.canonicals.join(", ")}`);
    }
  }
  checkDuplicates(pages, "title", "page title");
  checkDuplicates(pages, "description", "meta description");
  const links = checkLinks(pages, pageFiles, files);
  const sitemapEntries = await checkSitemap(pages);
  await checkRobots();
  await checkAdSense(pages);
  const orphans = checkDiscovery(pages);
  for (const path of previewPaths) {
    if (pages.get(path)?.noindex) notices.push(`${path}: preview intentionally excluded from indexing`);
  }
  const images = [...pages.values()].reduce((total, page) => total + page.images, 0);
  const summary = { pages: pages.size, images, links, sitemapEntries, excluded, jsonLdBlocks: [...pages.values()].reduce((total, page) => total + page.jsonLd.length, 0) };
  await mkdir(dirname(reportPath), { recursive: true });
  await writeFile(reportPath, JSON.stringify({
    origin, summary, errors, warnings, notices, orphans,
    pages: [...pages].map(([route, page]) => ({
      route, title: page.title, description: page.description, headings: page.headings, canonicals: page.canonicals,
      noindex: page.noindex, inbound: [...page.inbound].sort(), outbound: [...page.outbound].sort(), structuredTypes: page.structuredTypes,
    })),
  }, null, 2) + "\n");
  for (const notice of notices) console.log(`INFO  ${notice}`);
  for (const error of errors) console.error(`ERROR ${error}`);
  for (const warning of warnings) console.warn(`WARN  ${warning}`);
  console.log(`Audited ${pages.size} content pages, ${images} images, ${links} internal links and ${sitemapEntries} sitemap entries (${excluded} non-content HTML files excluded).`);
  console.log(`${errors.length} errors, ${warnings.length} warnings. Report: ${relative(process.cwd(), reportPath)}`);
  process.exitCode = errors.length ? 1 : 0;
}

audit().catch((error) => {
  console.error(`ERROR Unable to audit ${output}: ${error.message}`);
  process.exitCode = 1;
});
