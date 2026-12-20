# iUseDaily IndexNow

IndexNow uses the existing production sitemap and the existing root verification file. Keep the filename and contents identical apart from the `.txt` suffix. The Cloudflare build copies the file from `public/` into the root of `out/`. The script checks that the deployed key matches before notifying the official endpoint. Keep one matching key file in the root. [IndexNow protocol](https://www.indexnow.org/documentation)

## Production deployment

Run `pnpm deploy` to build the static site, audit it, and deploy with Wrangler. A release compares the public sitemap and meaningful page content against the last deployed manifest. On the first release, the command seeds its baseline from the current live site. Once Wrangler succeeds, it saves the pending revisions, checks the live sitemap and pages, and submits only revisions it can verify. A failed deployment sends no notifications. Notification failures remain queued for manual retry and are logged separately from the deployment result.

For Cloudflare Workers Builds targeting `iusedaily.app`, set the build command to `pnpm build:cloudflare && pnpm seo:audit` and the deploy command to `pnpm indexnow:deploy`. Use the Wrangler Worker and custom domain already declared in `wrangler.jsonc`. The deploy command expects the prebuilt `out/` directory. [Cloudflare Workers Builds configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)

The manifest defaults to `build/indexnow-state.json`. Set `IUSEDAILY_INDEXNOW_STATE` or pass `--state /path/to/indexnow-state.json` to use another location. Keep it on a durable release runner or restore and save it across CI runs. An ephemeral runner can compare against the current live site before deployment. Only durable storage retains pending retries and accepted revisions across runs. The lock serializes operations that share the same manifest. If a killed process leaves a stale lock, confirm the process has exited before removing the lock.

## Manual commands

| Command | Effect |
| --- | --- |
| `pnpm indexnow:dry-run` | Compares the existing export with the saved production baseline or the live site and prints the proposed delta. |
| `pnpm indexnow:seed` | Initializes the baseline from the live site and verifies the key. Existing baseline history is retained. |
| `pnpm indexnow:submit` | Retries verified pending revisions after the retry window. |
| `pnpm indexnow:submit --url https://iusedaily.app/tools/pdf/merge` | Checks and queues one explicit URL if eligible. Use `--url` multiple times for several URLs. |
| `pnpm indexnow:submit --urls /path/to/changed-urls.txt` | Checks a batch of one fully qualified production canonical URL per line. |
| `pnpm indexnow:dry-run --url https://iusedaily.app/tools/pdf/merge` | Checks the same explicit submission and prints its queue result without saving state or notifying IndexNow. Also supports `--urls`. |

Use manual submissions for published changes outside the normal Wrangler release workflow. Live pages must be in the public sitemap, return HTTP 200, and declare themselves canonical and indexable. Deletions require a known former public URL absent from the current sitemap and returning HTTP 404 or 410. A first-time manual submission for a currently eligible public URL relies on the operator choosing a recently added or changed page. Unchanged baseline or already accepted revisions are skipped. Existing manifests migrate automatically. A legacy queue entry without a known revision must still appear as a live, indexable sitemap page to be retried.

The fingerprint includes meaningful initial content such as text, headings, links, image alternatives, selected controls, canonical metadata, JSON-LD, title, and description. It ignores build hashes, styles, executable scripts, and variable form values. A change limited to client-side logic with identical rendered content does not change the fingerprint. Organizer and other private or preview routes, API endpoints, non-production hosts, and URLs containing queries or fragments are ineligible.

## Response and retry behavior

One queued URL uses an encoded GET. Multiple URLs use a JSON POST with up to 10,000 unique canonical URLs per batch. HTTP 200 and 202 clear accepted revisions, with 202 indicating that key validation is pending. Neither response guarantees indexing. Invalid requests and permanent failures remain queued for review. Timeouts, rate limits, and temporary server errors receive up to three attempts. Longer `Retry-After` windows are saved in the manifest. Pending URLs that cannot yet be verified live are left for a later run. A process interruption between server acceptance and saving the acknowledgment can cause a repeat notification. [IndexNow response codes](https://www.indexnow.org/documentation#response-format)

## Verification

1. Run `pnpm build:cloudflare && pnpm seo:audit`.
2. Run `pnpm indexnow:dry-run` and review the added, modified, deleted, and queued totals. Test a specific URL with `--url` or a batch with `--urls`.
3. Confirm that the key file exists in `public/`, that its copy in `out/` matches, and that the same file is served from the live HTTPS root.
4. Run `pnpm test`. The IndexNow tests mock deployment and network calls. They cover single and batch formats, private URL rejection, published revisions and deletions, duplicate suppression, failed deployment ordering, and persistent rate-limit handling.
5. During an authorized production release, run `pnpm deploy` and verify that Wrangler reports success before any IndexNow response. Check the queue output and saved manifest afterward.
