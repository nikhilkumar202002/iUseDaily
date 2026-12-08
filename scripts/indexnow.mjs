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

function canonicalUrl(value) {
  const url = URL.parse(value);
  if (!url || url.origin !== origin || url.search || url.hash || url.username || url.password ||
      (url.pathname !== "/" && url.pathname.endsWith("/"))) {
    throw new Error(`Expected a clean production URL, received ${value}`);
  }
  return url.href;
}

// Use page semantics and metadata. Ignore bundler IDs, theme classes, runtime
// scripts, verification tags and variable form defaults in the static HTML.
export function fingerprint(html) {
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
  visit(parse(html));
  if (!main.length || !metadata.length) throw new Error("Could not fingerprint a content page from its HTML");
  return createHash("sha256").update(JSON.stringify([metadata, main])).digest("hex");
}

export function changedUrls(before, after) {
  return {
    added: Object.keys(after).filter((url) => !Object.hasOwn(before, url)),
    modified: Object.keys(after).filter((url) => Object.hasOwn(before, url) && before[url] !== after[url]),
    deleted: Object.keys(before).filter((url) => !Object.hasOwn(after, url)),
  };
}

async function get(url) {
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`GET ${url} returned HTTP ${response.status}`);
  return response.text();
}

async function snapshot(sitemap, readPage) {
  const urls = [...new Set(sitemapLocations(sitemap).map(canonicalUrl))];
  if (!urls.length || !urls.includes(origin + "/")) throw new Error("Expected a production sitemap containing the homepage");
  const entries = [];
  for (let start = 0; start < urls.length; start += 8) {
    entries.push(...await Promise.all(urls.slice(start, start + 8).map(async (url) => [url, fingerprint(await readPage(url))])));
  }
  return Object.fromEntries(entries);
}

function fromExport(output) {
  return readFile(join(output, "sitemap.xml"), "utf8").then((sitemap) => snapshot(sitemap, (url) => {
    const { pathname } = new URL(url);
    const file = pathname === "/" ? "index.html" : pathname.slice(1) + ".html";
    return readFile(join(output, file), "utf8");
  }));
}

async function verificationKey(output) {
  const files = (await readdir(output)).filter((name) => /^[A-Za-z0-9-]{8,128}\.txt$/.test(name));
  const matches = [];
  for (const file of files) {
    const key = file.slice(0, -4);
    if ((await readFile(join(output, file), "utf8")).trim() === key) matches.push(key);
  }
  if (matches.length !== 1) throw new Error("Expected exactly one IndexNow key file in the export root with contents matching its filename");
  return matches[0];
}

export async function notify(key, urls, { request = fetch, pause = delay } = {}) {
  const urlList = [...new Set(urls.map(canonicalUrl))];
  if (!urlList.length || urlList.length > batchSize) throw new Error(`Expected 1–${batchSize} validated URLs in an IndexNow batch`);
  const payload = { host, key, keyLocation: `${origin}/${key}.txt`, urlList };
  for (let attempt = 0; attempt < 3; attempt += 1) {
    let retryAfter = 2 ** attempt;
    try {
      const response = await request(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify(payload),
        redirect: "error",
        signal: AbortSignal.timeout(15_000),
      });
      await response.body?.cancel();
      const { status } = response;
      console.log(`IndexNow: HTTP ${status} (${responseLabels[status] ?? "unexpected response"}) for ${urlList.length} URLs.`);
      if (accepted.has(status)) return true;
      if (!retryable.has(status)) return false;
      const value = response.headers.get("Retry-After");
      const seconds = Number(value);
      if (value && Number.isFinite(seconds)) retryAfter = Math.max(retryAfter, seconds);
      else if (value && Number.isFinite(Date.parse(value))) retryAfter = Math.max(retryAfter, (Date.parse(value) - Date.now()) / 1000);
      // Leave longer rate limits queued for a later invocation.
      if (retryAfter > 5) return false;
    } catch (error) {
      console.warn(`IndexNow request failed: ${error.message}`);
    }
    if (attempt < 2) await pause(retryAfter * 1000);
  }
  return false;
}

async function loadState(path) {
  try {
    const state = JSON.parse(await readFile(path, "utf8"));
    if (state.version !== 1 || state.origin !== origin || !state.deployed ||
        typeof state.deployed !== "object" || Array.isArray(state.deployed) || !Array.isArray(state.pending)) {
      throw new Error("Unrecognized production manifest");
    }
    for (const [url, hash] of Object.entries(state.deployed)) {
      if (canonicalUrl(url) !== url || !/^[a-f0-9]{64}$/.test(hash)) throw new Error(`Invalid manifest entry: ${url}`);
    }
    state.pending = [...new Set(state.pending.map(canonicalUrl))];
    return state;
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

async function saveState(path, state) {
  const temp = `${path}.${process.pid}.tmp`;
  await writeFile(temp, JSON.stringify(state, null, 2) + "\n");
  await rename(temp, path);
}

async function run() {
  const { values } = parseArgs({
    options: {
      "dry-run": { type: "boolean" }, deploy: { type: "boolean" }, submit: { type: "boolean" },
      seed: { type: "boolean" }, urls: { type: "string" }, state: { type: "string" }, out: { type: "string" },
    },
  });
  if ([values.deploy, values.submit, values.seed].filter(Boolean).length > 1 ||
      (values["dry-run"] && (values.deploy || values.submit || values.seed)) ||
      (values.urls && !(values.submit || values["dry-run"]))) {
    throw new Error("Choose one of --dry-run, --seed, --deploy or --submit. --urls is supported with --dry-run and --submit.");
  }
  const dry = !values.deploy && !values.submit && !values.seed;
  const output = resolve(values.out ?? "out");
  const statePath = resolve(values.state ?? process.env.IUSEDAILY_INDEXNOW_STATE ?? "build/indexnow-state.json");
  const key = await verificationKey(output);
  let lock;
  try {
    if (!dry) {
      await mkdir(dirname(statePath), { recursive: true });
      lock = await open(statePath + ".lock", "wx");
    }
    let state = await loadState(statePath);
    const explicit = values.urls ? (await readFile(values.urls, "utf8")).split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map(canonicalUrl) : [];
    if (!Object.keys(state?.deployed ?? {}).length && (values.deploy || values.seed || (dry && !values.urls))) {
      console.log("Reading the current production sitemap and public pages as the first deployment baseline.");
      state = {
        version: 1, origin,
        deployed: await snapshot(await get(origin + "/sitemap.xml"), get),
        pending: state?.pending ?? [],
      };
      if (!dry) await saveState(statePath, state);
    }
    state ??= { version: 1, origin, deployed: {}, pending: [] };
    if (values.seed) {
      console.log(`Manifest contains ${Object.keys(state.deployed).length} baseline URLs. No URLs submitted.`);
      return;
    }
    if (values.deploy || (dry && !values.urls)) {
      const next = await fromExport(output);
      const delta = changedUrls(state.deployed, next);
      for (const [kind, items] of Object.entries(delta)) {
        console.log(`IndexNow ${kind}: ${items.length}`);
        if (dry) for (const url of items) console.log(`  ${url}`);
      }
      if (values.deploy) {
        if (output !== resolve("out")) throw new Error("The deployment uses the Cloudflare out/ directory");
        const deployment = spawnSync("pnpm", ["exec", "wrangler", "deploy"], { stdio: "inherit" });
        if (deployment.error) throw deployment.error;
        if (deployment.status !== 0) throw new Error("Cloudflare deployment failed. IndexNow was skipped.");
        state.deployed = next;
      }
      state.pending = [...new Set([...state.pending, ...Object.values(delta).flat()])];
    }
    state.pending = [...new Set([...state.pending, ...explicit])];
    console.log(`IndexNow queue: ${state.pending.length} URLs.`);
    if (dry) {
      if (values.urls) for (const url of state.pending) console.log(`  ${url}`);
      console.log("Dry run. No URLs submitted and manifest left untouched.");
      return;
    }
    try {
      await saveState(statePath, state);
      if (state.pending.length && (await get(`${origin}/${key}.txt`)).trim() !== key) throw new Error("Deployed IndexNow key contents do not match the export");
      while (state.pending.length) {
        if (!await notify(key, state.pending.slice(0, batchSize))) throw new Error("IndexNow did not accept the batch");
        state.pending = state.pending.slice(batchSize);
        await saveState(statePath, state);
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
