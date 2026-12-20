import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { changedUrls, fingerprint, notify, run } from "./indexnow.mjs";

const origin = "https://iusedaily.app";
const html = (title, main, extra = "") => `<!doctype html><head><title>${title}</title>${extra}</head><body><main>${main}</main></body>`;

test("IndexNow fingerprints ignore build assets and detect metadata or workflow changes", () => {
  const initial = html("Title", '<h1 class="a">Heading</h1><button>Run</button>', '<script src="/_next/a.js"></script>');
  const rebuilt = html("Title", '<h1 class="b">Heading</h1><button>Run</button>', '<script src="/_next/b.js"></script>');
  assert.equal(fingerprint(initial), fingerprint(rebuilt));
  assert.notEqual(fingerprint(initial), fingerprint(html("New title", '<h1>Heading</h1><button>Run</button>')));
  assert.notEqual(fingerprint(initial), fingerprint(html("Title", '<h1>Heading</h1><button>Save</button>')));
  const withSchema = html("Title", '<h1 class="a">Heading</h1><button>Run</button>',
    '<script type="application/ld+json">{"@type": "WebApplication"}</script>');
  assert.notEqual(fingerprint(initial), fingerprint(withSchema));
  assert.throws(() => fingerprint("<h1>Unexpected response</h1>"));
});

test("IndexNow deltas identify additions, edits and deletions without unchanged URLs", () => {
  const before = { "/": "a", "/updated": "b", "/removed": "c" };
  const after = { "/": "a", "/updated": "d", "/new": "e" };
  assert.deepEqual(changedUrls(before, after), { added: ["/new"], modified: ["/updated"], deleted: ["/removed"] });
});

test("IndexNow deduplicates a batch and retries temporary errors before accepting HTTP 202", async () => {
  const replies = [429, 503, 202];
  const waits = [];
  const url = origin + "/guides";
  const second = origin + "/tools";
  const key = "local-test-key";
  const result = await notify(key, [url, url, second], {
    request: async (endpoint, options) => {
      assert.equal(endpoint, "https://api.indexnow.org/indexnow");
      assert.equal(options.method, "POST");
      assert.deepEqual(JSON.parse(options.body), { host: "iusedaily.app", key, keyLocation: origin + "/" + key + ".txt", urlList: [url, second] });
      return new Response(null, { status: replies.shift() });
    },
    pause: async (ms) => waits.push(ms),
  });
  assert.deepEqual(result, { accepted: true });
  assert.deepEqual(waits, [1000, 2000]);
});

test("IndexNow leaves permanent failures and extended rate limits for a later attempt", async () => {
  for (const status of [400, 403, 422, 429]) {
    let attempts = 0;
    const result = await notify("local-test-key", [origin + "/guides"], {
      request: async () => {
        attempts += 1;
        return new Response(null, { status, headers: { "Retry-After": "60" } });
      },
      pause: async () => assert.fail("Unexpected retry"),
    });
    assert.equal(result.accepted, false);
    assert.equal(Boolean(result.retryAt), status === 429);
    assert.equal(attempts, 1);
  }
  await assert.rejects(notify("local-test-key", ["https://example.com/guides"], {
    request: async () => assert.fail("An invalid URL must never be sent"),
  }), /clean production URL/);
});

test("IndexNow uses an encoded GET for an individual URL and rejects non-public paths", async () => {
  const key = "local-test-key";
  const url = origin + "/guides";
  const result = await notify(key, [url, url], {
    request: async (value, options) => {
      const requestUrl = new URL(value);
      assert.equal(requestUrl.origin + requestUrl.pathname, "https://api.indexnow.org/indexnow");
      assert.equal(options.method, "GET");
      assert.equal(requestUrl.searchParams.get("url"), url);
      assert.equal(requestUrl.searchParams.get("key"), key);
      assert.equal(requestUrl.searchParams.get("keyLocation"), origin + "/" + key + ".txt");
      return new Response(null, { status: 200 });
    },
  });
  assert.deepEqual(result, { accepted: true });
  for (const path of ["/organizer", "/organizer/tasks", "/api/health", "/preview/tool", "/tools?x=1", "/tools?", "/tools#section", "/%6frganizer"]) {
    await assert.rejects(notify(key, [origin + path], {
      request: async () => assert.fail("A disallowed URL must never be sent"),
    }), /clean production URL/);
  }
});

const sitemap = (paths) => `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${Object.keys(paths).map((path) => `<url><loc>${origin}${path}</loc></url>`).join("")}</urlset>`;
const page = (path, content, extra = "") => html(content, `<h1>${content}</h1>`, `<link rel="canonical" href="${path === "/" ? origin : origin + path}">${extra}`);
const keyFile = "ed8344c5b730435a835bc8e950937338.txt";

async function fixture(t, before, after, collectorStatus = 200) {
  const temp = await mkdtemp(join(tmpdir(), "iusedaily-indexnow-"));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const key = (await readFile(join("public", keyFile), "utf8")).trim();
  if (after) {
    await writeFile(join(temp, keyFile), key);
    await writeFile(join(temp, "sitemap.xml"), sitemap(after));
    for (const [path, content] of Object.entries(after)) {
      await writeFile(join(temp, path === "/" ? "index.html" : path.slice(1) + ".html"), page(path, content));
    }
  }
  let live = before;
  const requests = [];
  t.mock.method(globalThis, "fetch", async (address, options) => {
    const url = new URL(address);
    if (url.hostname === "api.indexnow.org") {
      const urls = options.method === "GET" ? [url.searchParams.get("url")] : JSON.parse(options.body).urlList;
      requests.push(urls);
      return new Response(null, { status: collectorStatus, headers: collectorStatus === 429 ? { "Retry-After": "60" } : undefined });
    }
    assert.equal(url.origin, origin);
    if (url.pathname === "/" + keyFile) return new Response(key);
    if (url.pathname === "/sitemap.xml") return new Response(sitemap(live));
    const content = live[url.pathname];
    if (!content) return new Response(null, { status: 404 });
    return new Response(content.startsWith("<!") ? content : page(url.pathname, content));
  });
  const state = join(temp, "state.json");
  return {
    args: ["--state", state, "--out", temp],
    deploy: () => { live = after; },
    requests,
    readState: async () => JSON.parse(await readFile(state, "utf8")),
    state,
  };
}

test("IndexNow sends changed live revisions only after a successful deploy", async (t) => {
  const { args, deploy, requests, readState } = await fixture(t,
    { "/": "Home", "/updated": "Before", "/removed": "Removed" },
    { "/": "Home", "/updated": "After", "/new": "New" });
  await assert.rejects(run(["--deploy", ...args], { deploy: () => { throw new Error("Deployment failed"); } }), /Deployment failed/);
  assert.deepEqual(requests, []);
  assert.deepEqual((await readState()).pending, {});

  await run(["--deploy", ...args], { deploy });
  assert.deepEqual(requests, [[origin + "/new", origin + "/updated", origin + "/removed"]]);
  assert.deepEqual((await readState()).pending, {});
  assert.equal((await readState()).notified[origin + "/removed"], null);
  await run(["--deploy", ...args], { deploy });
  assert.equal(requests.length, 1);
});

test("manual submissions require an indexable live URL or a verified former public page", async (t) => {
  const { args, requests } = await fixture(t, {
    "/": "Home",
    "/tools": "Tools",
    "/hidden": page("/hidden", "Hidden", '<meta name="robots" content="noindex,follow">'),
  });
  await assert.rejects(run(["--submit", ...args, "--url", origin + "/unlisted"]), /no public history/);
  await assert.rejects(run(["--submit", ...args, "--url", origin + "/hidden"]), /indexable, self-canonical/);
  assert.equal(requests.length, 0);
  await run(["--submit", ...args, "--url", origin + "/tools"]);
  await run(["--submit", ...args, "--url", origin + "/tools"]);
  assert.deepEqual(requests, [[origin + "/tools"]]);
});

test("a long Retry-After survives between CLI runs and preserves the queue", async (t) => {
  const { args, requests, readState } = await fixture(t, { "/": "Home", "/tools": "Tools" }, undefined, 429);
  await assert.rejects(run(["--submit", ...args, "--url", origin + "/tools"]), /remain queued/);
  const state = await readState();
  assert.ok(state.retryAt > Date.now());
  assert.ok(state.pending[origin + "/tools"]);
  await assert.rejects(run(["--submit", ...args]), /is deferred until/);
  assert.deepEqual(requests, [[origin + "/tools"]]);
});

test("a successful deploy with stale live content queues the revision for later verification", async (t) => {
  const { args, deploy, requests, readState } = await fixture(t, { "/": "Before" }, { "/": "After" });
  await run(["--deploy", ...args], { deploy: () => {} });
  assert.deepEqual(requests, []);
  assert.ok((await readState()).pending[origin + "/"]);
  deploy();
  await run(["--submit", ...args]);
  assert.deepEqual(requests, [[origin + "/"]]);
});

test("a dry run leaves the manifest untouched and never calls the collector", async (t) => {
  const { args, requests, deploy, readState } = await fixture(t, { "/": "Home", "/tools": "Tools" });
  await run(["--dry-run", ...args, "--url", origin + "/tools"], { deploy });
  await assert.rejects(readState(), { code: "ENOENT" });
  assert.deepEqual(requests, []);
});
