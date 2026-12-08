# iUseDaily IndexNow implementation

The existing verification file is preserved at the production site root. The previously reported batch of 107 accepted URLs is treated as user-supplied history. An HTTP acknowledgment confirms receipt and gives no guarantee of indexing. [IndexNow protocol](https://www.indexnow.org/documentation)

## Workflow

| Command | Effect |
| --- | --- |
| `pnpm indexnow:dry-run` | Validates the export key, compares `out/sitemap.xml` and meaningful page content with the saved production manifest, and prints the delta. With no manifest, reads the live sitemap and its pages as the baseline. No POST or state changes. |
| `pnpm indexnow:seed` | Initializes the persistent manifest from the current live site. Existing state is retained. No POST. |
| `pnpm deploy` | Builds and audits the export, computes the delta, runs Wrangler, then queues and submits IndexNow only if Wrangler succeeds. This is an explicit production deployment command. |
| `pnpm indexnow:submit` | Retries the pending queue. |
| `pnpm indexnow:submit --urls /path/to/changed-urls.txt` | Adds and submits an explicit one-URL-per-line list of newly published, changed or deleted URLs. |
| `pnpm indexnow:dry-run --urls /path/to/changed-urls.txt` | Validates the explicit list and prints the queue without submitting it. |

The fingerprint covers initial main content, headings, links, image alternatives, selected controls, canonical metadata, JSON-LD, title and description. It ignores build hashes, styles, runtime scripts and variable input values. Changes that only affect the client engine, decorative assets or fields outside the fingerprint can be notified via the explicit list when they materially affect a published workflow.

The ignored manifest defaults to `build/indexnow-state.json` with an optional `IUSEDAILY_INDEXNOW_STATE` or `--state` override. Keep the manifest and pending queue on a durable runner or restore them from durable storage before deploying on a fresh runner. A first deployment with no state reads the current site before Wrangler runs, so the previously submitted catalog does not get blindly resubmitted. Key or baseline preflight failures prevent the combined command from deploying. Confirm the baseline with `pnpm indexnow:dry-run` before an approved release. The lock file serializes state changes for runners that share the same file. After an interrupted run, remove a stale lock only once the deployment process is confirmed to have stopped.

The command validates HTTPS canonicals on `iusedaily.app`, deduplicates the queue, checks the deployed key and sends batches of at most 10,000 URLs to the global endpoint. HTTP 200 and 202 clear accepted batches. HTTP 400, 403 and 422 retain the batch for review. Rate limits, timeouts and temporary server errors receive up to three attempts. A longer Retry-After leaves the batch queued. The new deployment state and pending queue are saved before the first POST. A failed notification is reported separately from a successful deployment. An interruption immediately after an accepted POST can cause that batch to be retried.

## Verification

Tests inject a mock request function for status handling and make no submission. The production dry run reads only public GET endpoints. No deployment, IndexNow POST or production state change was made during implementation.
