import assert from "node:assert/strict";
import { test } from "node:test";
import { changedUrls, fingerprint, notify } from "./indexnow.mjs";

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
  const key = "local-test-key";
  const result = await notify(key, [url, url], {
    request: async (endpoint, options) => {
      assert.equal(endpoint, "https://api.indexnow.org/indexnow");
      assert.equal(options.method, "POST");
      assert.deepEqual(JSON.parse(options.body), { host: "iusedaily.app", key, keyLocation: origin + "/" + key + ".txt", urlList: [url] });
      return new Response(null, { status: replies.shift() });
    },
    pause: async (ms) => waits.push(ms),
  });
  assert.equal(result, true);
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
    assert.equal(result, false);
    assert.equal(attempts, 1);
  }
  await assert.rejects(notify("local-test-key", ["https://example.com/guides"], {
    request: async () => assert.fail("An invalid URL must never be sent"),
  }), /clean production URL/);
});
