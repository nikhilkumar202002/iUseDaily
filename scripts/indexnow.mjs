import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, open, readFile, readdir, rename, unlink, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { parse } from "parse5";
import { site } from "../app/config/site.ts";
import { sitemapLocations } from "./seo-sitemap.mjs";

const origin = site.productionOrigin;
const host = new URL(origin).host;
const endpoint = "https://api.indexnow.org/indexnow";
const batchSize = 10_000;
const accepted = new Set([200, 202]);
const retryable = new Set([408, 429, 500, 502, 503, 504]);
const responseLabels = { 200: "accepted", 202: "key validation pending", 400: "invalid request", 403: "key rejected", 422: "URL or key does not match the host", 429: "rate limited" };
const keyPattern = /^[A-Za-z0-9-]{8,128}$/;
const excludedRoots = new Set(["account", "admin", "ai-assistant", "api", "auth", "dashboard", "dev", "internal", "organizer", "preview", "private", "staging"]);

function canonicalUrl(value) {
  const url = URL.parse(value);
  if (!url || url.origin !== origin || url.href !== value || url.username || url.password ||
      value.includes("?") || value.includes("#") || !/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/.test(url.pathname) ||
      excludedRoots.has(url.pathname.split("/")[1])) {
    throw new Error("Expected a clean production URL for a public content route.");
  }
  return url.href;
}

// Use page semantics and metadata. Ignore bundler IDs, theme classes, runtime
// scripts, verification tags and variable form defaults in the static HTML.
export function fingerprint(html) {
  return pageFingerprint(parse(html));
}

function pageFingerprint(document) {
  const main = [];
  const metadata = [];
  const semanticTags = new Set(["h1", "h2", "h3", "h4", "h5", "h6", "a", "button", "input", "select", "label", "img", "time"]);
  function visit(node, insideMain = false) {
    const tag = node.tagName;
    const attrs = Object.fromEntries((node.attrs ?? []).map(({ name, value }) => [name, value]));
    if (tag === "script" && attrs.type === "application/ld+json") {
      const data = node.childNodes?.map(({ value }) => value).join("");
      metadata.push(JSON.parse(data));
    }
    if (tag === "script" || tag === "style" || tag === "template" || tag === "noscript") return;
    insideMain ||= tag === "main";
    if (tag === "title") metadata.push(node.childNodes?.map(({ value }) => value).join(""));
    if (tag === "link" && attrs.rel === "canonical") metadata.push(attrs.href);
    if (tag === "meta" && ["description", "robots"].includes(attrs.name)) metadata.push(attrs.content);
    if (insideMain && semanticTags.has(tag)) {
      main.push([tag, attrs.href, attrs.alt, attrs["aria-label"], attrs.type, attrs.datetime]);
    }
    if (insideMain && node.nodeName === "#text" && node.value.trim()) main.push(node.value.replace(/\s+/g, " ").trim());
    for (const child of node.childNodes ?? []) visit(child, insideMain);
  }
  visit(document);
  if (!main.length || !metadata.length) throw new Error("Could not fingerprint a content page from its HTML");
  return createHash("sha256").update(JSON.stringify([metadata, main])).digest("hex");
}

function indexableFingerprint(url, html, robotsHeader = "") {
  const document = parse(html);
  const head = document.childNodes.find(({ tagName }) => tagName === "html")?.childNodes.find(({ tagName }) => tagName === "head");
  const attributes = (tag) => (head?.childNodes ?? []).filter(({ tagName }) => tagName === tag)
    .map(({ attrs }) => Object.fromEntries(attrs.map(({ name, value }) => [name, value])));
  const canonicals = attributes("link").filter(({ rel }) => rel?.toLowerCase().split(/\s+/).includes("canonical"));
  const noindex = /\b(?:noindex|none)\b/i;
  if (canonicals.length !== 1 || URL.parse(canonicals[0].href)?.href !== url || noindex.test(robotsHeader) ||
      attributes("meta").some(({ name, content }) => /^(robots|bingbot|googlebot)$/i.test(name ?? "") && noindex.test(content ?? ""))) {
    throw new Error(`Expected an indexable, self-canonical production page at ${url}`);
  }
  return pageFingerprint(document);
}

export function changedUrls(before, after) {
  return {
    added: Object.keys(after).filter((url) => !Object.hasOwn(before, url)),
    modified: Object.keys(after).filter((url) => Object.hasOwn(before, url) && before[url] !== after[url]),
    deleted: Object.keys(before).filter((url) => !Object.hasOwn(after, url)),
  };
}

function getResponse(url) {
  return fetch(url, { redirect: "manual", headers: { "Cache-Control": "no-cache" }, signal: AbortSignal.timeout(20_000) });
}

async function get(url) {
  const response = await getResponse(url);
  if (!response.ok) throw new Error(`GET ${url} returned HTTP ${response.status}`);
  return response.text();
}

function sitemapUrls(sitemap) {
  const urls = [...new Set(sitemapLocations(sitemap).map(canonicalUrl))];
  if (!urls.length || !urls.includes(origin + "/")) throw new Error("Expected a production sitemap containing the homepage");
  return urls;
}

async function mapPages(urls, readPage) {
  const entries = [];
  for (let start = 0; start < urls.length; start += 8) {
    entries.push(...await Promise.all(urls.slice(start, start + 8).map(readPage)));
  }
  return entries;
}

async function snapshot(urls, readPage) {
  const entries = await mapPages(urls, async (url) => [url, await readPage(url)]);
  return Object.fromEntries(entries);
}

async function fromExport(output) {
  const urls = sitemapUrls(await readFile(join(output, "sitemap.xml"), "utf8"));
  return snapshot(urls, async (url) => {
    const { pathname } = new URL(url);
    const file = pathname === "/" ? "index.html" : pathname.slice(1) + ".html";
    return indexableFingerprint(url, await readFile(join(output, file), "utf8"));
  });
}

async function liveSitemap() {
  return sitemapUrls(await get(origin + "/sitemap.xml"));
}

async function liveRevision(url, listed, wasPublic = false) {
  if (!listed && !wasPublic) throw new Error(`URL is absent from the live public sitemap and has no public history: ${url}`);
  const response = await getResponse(url);
  if (listed && response.status === 200) {
    return indexableFingerprint(url, await response.text(), response.headers.get("x-robots-tag") ?? "");
  }
  await response.body?.cancel();
  if (!listed && [404, 410].includes(response.status)) return null;
  throw new Error(`Cannot verify ${url} as ${listed ? "a live page" : "a deletion"} (HTTP ${response.status})`);
}

async function verificationKey(output) {
  const files = (await readdir(output)).filter((name) => name.endsWith(".txt") && keyPattern.test(name.slice(0, -4)));
  const matches = [];
  for (const file of files) {
    const key = file.slice(0, -4);
    if ((await readFile(join(output, file), "utf8")).trim() === key) matches.push(key);
  }
  if (matches.length !== 1) throw new Error("Expected exactly one IndexNow key file in the export root with contents matching its filename");
  return matches[0];
}

function submission(key, urlList) {
  const keyLocation = `${origin}/${key}.txt`;
  if (urlList.length === 1) {
    const url = new URL(endpoint);
    url.search = new URLSearchParams({ url: urlList[0], key, keyLocation }).toString();
    return { url: url.href, options: { method: "GET" } };
  }
  return {
    url: endpoint,
    options: {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host, key, keyLocation, urlList }),
    },
  };
}

function retryDelay(response, fallback) {
  const header = response.headers.get("Retry-After");
  if (!header) return fallback;
  const seconds = /^\d+$/.test(header) ? Number(header) : (Date.parse(header) - Date.now()) / 1000;
  return Number.isFinite(seconds) ? Math.max(fallback, seconds) : fallback;
}

export async function notify(key, urls, { request = fetch, pause = delay } = {}) {
  if (!keyPattern.test(key)) throw new Error("Invalid IndexNow key format");
  const urlList = [...new Set(urls.map(canonicalUrl))];
  if (!urlList.length || urlList.length > batchSize) throw new Error(`Expected 1–${batchSize} validated URLs in an IndexNow batch`);
  const { url, options } = submission(key, urlList);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    let seconds = 2 ** attempt;
    try {
      const response = await request(url, { ...options, redirect: "error", signal: AbortSignal.timeout(15_000) });
      await response.body?.cancel().catch(() => {});
      const { status } = response;
      console.log(`IndexNow: HTTP ${status} (${responseLabels[status] ?? "unexpected response"}) for ${urlList.length} URLs.`);
      if (accepted.has(status)) return { accepted: true };
      if (!retryable.has(status)) return { accepted: false };
      seconds = retryDelay(response, seconds);
      if (seconds > 5 || (status === 429 && attempt === 2)) {
        const retryAt = Math.min(8_640_000_000_000_000, Date.now() + Math.ceil((seconds > 5 ? seconds : 60) * 1000));
        console.warn(`IndexNow deferred until ${new Date(retryAt).toISOString()}.`);
        return { accepted: false, retryAt };
      }
    } catch (error) {
      console.warn(`IndexNow request failed (${error.name}).`);
    }
    if (attempt < 2) await pause(Math.ceil(seconds * 1000));
  }
  return { accepted: false };
}

const isFingerprint = (value) => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const isRevision = (value) => value === null || isFingerprint(value);

function readRevisions(entries, isValid) {
  if (!entries || typeof entries !== "object" || Array.isArray(entries)) throw new Error("Invalid IndexNow manifest entries");
  const result = {};
  for (const [url, revision] of Object.entries(entries)) {
    if (!isValid(revision)) throw new Error("Invalid IndexNow manifest revision");
    result[canonicalUrl(url)] = revision;
  }
  return result;
}

async function loadState(path) {
  let stored;
  try {
    stored = JSON.parse(await readFile(path, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return { version: 2, origin, deployed: {}, pending: {}, notified: {}, retryAt: 0 };
    throw error;
  }
  if (![1, 2].includes(stored?.version) || stored.origin !== origin) throw new Error("Unrecognized production manifest");
  const deployed = readRevisions(stored.deployed, isFingerprint);
  if (stored.version === 1) {
    if (!Array.isArray(stored.pending)) throw new Error("Invalid IndexNow pending list");
    const pending = {};
    for (const value of stored.pending) {
      try {
        const url = canonicalUrl(value);
        pending[url] = deployed[url] ?? "unknown";
      } catch {
        console.warn("Dropped a non-public URL from the legacy IndexNow queue.");
      }
    }
    return { version: 2, origin, deployed, pending, notified: {}, retryAt: 0 };
  }
  if (!Number.isSafeInteger(stored.retryAt) || stored.retryAt < 0) throw new Error("Invalid IndexNow retry timestamp");
  return {
    version: 2,
    origin,
    deployed,
    pending: readRevisions(stored.pending, (value) => value === "unknown" || isRevision(value)),
    notified: readRevisions(stored.notified, isRevision),
    retryAt: stored.retryAt,
  };
}

async function saveState(path, state) {
  const temp = `${path}.${process.pid}.tmp`;
  await writeFile(temp, JSON.stringify(state, null, 2) + "\n");
  await rename(temp, path);
}

function enqueue(state, url, revision) {
  if (state.notified[url] === revision) delete state.pending[url];
  else state.pending[url] = revision;
}

async function queueManual(state, urls, listed) {
  // Validate the entire explicit request before writing any edits to the queue.
  const revisions = await mapPages(urls, async (url) => {
    const known = Object.hasOwn(state.deployed, url) || Object.hasOwn(state.notified, url) || state.pending[url] === null;
    return [url, await liveRevision(url, listed.has(url), known)];
  });
  for (const [url, revision] of revisions) {
    if (!Object.hasOwn(state.pending, url) && (state.notified[url] === revision || state.deployed[url] === revision)) {
      console.log(`IndexNow unchanged: ${url}`);
      continue;
    }
    enqueue(state, url, revision);
  }
}

async function flushQueue(statePath, state, key, listed) {
  if (!Object.keys(state.pending).length) return;
  if (Date.now() < state.retryAt) throw new Error(`IndexNow is deferred until ${new Date(state.retryAt).toISOString()}`);
  if ((await get(`${origin}/${key}.txt`)).trim() !== key) throw new Error("Deployed IndexNow key contents do not match the local key");
  const verified = await mapPages(Object.keys(state.pending), async (url) => {
    const expected = state.pending[url];
    if (expected === "unknown" && !listed.has(url)) {
      console.warn(`Dropped an unverified legacy queue entry: ${url}`);
      delete state.pending[url];
      return;
    }
    try {
      const revision = await liveRevision(url, listed.has(url), expected === null);
      if (expected !== "unknown" && expected !== revision) {
        console.warn(`Retained ${url}: the expected revision is not live yet.`);
        return;
      }
      if (state.notified[url] === revision) delete state.pending[url];
      else return { url, revision };
    } catch (error) {
      console.warn(`Retained a pending IndexNow URL: ${error.message}`);
    }
  });
  const ready = verified.filter(Boolean);

  for (let offset = 0; offset < ready.length; offset += batchSize) {
    const batch = ready.slice(offset, offset + batchSize);
    const result = await notify(key, batch.map(({ url }) => url));
    if (!result.accepted) {
      state.retryAt = result.retryAt ?? 0;
      await saveState(statePath, state);
      break;
    }
    state.retryAt = 0;
    for (const { url, revision } of batch) {
      state.notified[url] = revision;
      delete state.pending[url];
    }
    await saveState(statePath, state);
  }
  await saveState(statePath, state);
  const remaining = Object.keys(state.pending).length;
  if (remaining) throw new Error(`${remaining} IndexNow URLs remain queued`);
}

function deployProduction(output) {
  if (output !== resolve("out")) throw new Error("The deployment uses the Cloudflare out/ directory");
  const deployment = spawnSync("pnpm", ["exec", "wrangler", "deploy"], { stdio: "inherit" });
  if (deployment.error) throw deployment.error;
  if (deployment.status !== 0) throw new Error("Cloudflare deployment failed. IndexNow was skipped.");
}

export async function run(args = process.argv.slice(2), { deploy = deployProduction } = {}) {
  const { values } = parseArgs({
    args,
    options: {
      "dry-run": { type: "boolean" }, deploy: { type: "boolean" }, submit: { type: "boolean" },
      seed: { type: "boolean" }, url: { type: "string", multiple: true }, urls: { type: "string" },
      state: { type: "string" }, out: { type: "string" },
    },
  });
  const manual = values.url || values.urls;
  const dry = !values.deploy && !values.submit && !values.seed;
  if ([values.deploy, values.submit, values.seed].filter(Boolean).length > 1 ||
      (values["dry-run"] && !dry) || (manual && !(values.submit || dry))) {
    throw new Error("Choose one of --dry-run, --seed, --deploy or --submit. --url and --urls are available for submission and dry runs.");
  }
  const fileUrls = values.urls ? (await readFile(values.urls, "utf8")).split(/\r?\n/).map((line) => line.trim()).filter(Boolean) : [];
  const explicit = [...new Set([...(values.url ?? []), ...fileUrls].map(canonicalUrl))];
  if (manual && !explicit.length) throw new Error("Provide at least one URL to check.");
  const output = resolve(values.out ?? "out");
  const release = values.deploy || (dry && !manual);
  const key = await verificationKey(release ? output : resolve("public"));
  const statePath = resolve(values.state ?? process.env.IUSEDAILY_INDEXNOW_STATE ?? "build/indexnow-state.json");
  let lock;
  try {
    if (!dry) {
      await mkdir(dirname(statePath), { recursive: true });
      try {
        lock = await open(statePath + ".lock", "wx");
      } catch (error) {
        if (error.code === "EEXIST") throw new Error("An IndexNow run already holds the manifest lock.");
        throw error;
      }
    }
    const state = await loadState(statePath);
    if (!Object.keys(state.deployed).length && (release || values.seed)) {
      console.log("Reading the current production sitemap and public pages as the first deployment baseline.");
      state.deployed = await snapshot(await liveSitemap(), (url) => liveRevision(url, true));
      if (values.deploy) await saveState(statePath, state);
    }
    if (values.seed) {
      if ((await get(`${origin}/${key}.txt`)).trim() !== key) throw new Error("The production IndexNow key does not match public/");
      await saveState(statePath, state);
      console.log(`Manifest contains ${Object.keys(state.deployed).length} baseline URLs. No URLs submitted.`);
      return;
    }
    if (release) {
      const next = await fromExport(output);
      const delta = changedUrls(state.deployed, next);
      for (const [kind, items] of Object.entries(delta)) {
        console.log(`IndexNow ${kind}: ${items.length}`);
        if (dry) for (const url of items) console.log(`  ${url}`);
      }
      if (values.deploy) {
        await deploy(output);
        state.deployed = next;
      }
      for (const url of [...delta.added, ...delta.modified, ...delta.deleted]) enqueue(state, url, next[url] ?? null);
    }
    const listed = explicit.length ? new Set(await liveSitemap()) : undefined;
    if (listed) await queueManual(state, explicit, listed);
    console.log(`IndexNow queue: ${Object.keys(state.pending).length} URLs.`);
    if (dry) {
      if (manual) for (const url of Object.keys(state.pending)) console.log(`  ${url}`);
      console.log("Dry run. No URLs submitted and manifest left untouched.");
      return;
    }
    try {
      await saveState(statePath, state);
      if (Object.keys(state.pending).length) {
        await flushQueue(statePath, state, key, listed ?? new Set(await liveSitemap()));
      }
      console.log("IndexNow queue is empty.");
    } catch (error) {
      if (!values.deploy) throw error;
      console.warn(`Cloudflare deployment succeeded. IndexNow follow-up needed: ${error.message}. See ${statePath}.`);
    }
  } finally {
    if (lock) {
      await lock.close();
      await unlink(statePath + ".lock");
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  run().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
