# iUseDaily

iUseDaily is a Next.js app for free browser-based PDF, image, text, calculator, and everyday tools. The public site also previews the Personal Life Organizer and AI Assistant.

## Development

Use Node.js 24 and the pnpm version declared in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). The public homepage lives at `app/(marketing)/page.tsx`.

## Phase 1 release

Everyday Tools are available at `/tools`. The public `/organizer` and `/ai-assistant` routes are product previews. Early access stays informational until a subscription service is connected.

Use `pnpm dev` to open the Organizer at `/organizer/workspace`. The workspace and all other Organizer subroutes return 404 in production, including note links. Set `IUSEDAILY_ENABLE_ORGANIZER_WORKSPACE=false` to test the closed workspace in development. The flag cannot open it in production.

Set `IUSEDAILY_SITE_URL` to the public site origin before building if it differs from `https://iusedaily.app`. The support inbox defaults to `app.iusedaily@gmail.com`. For non-Cloudflare builds, set `IUSEDAILY_CONTACT_EMAIL` before building to use a different published inbox.

Run the release checks before shipping:

```sh
pnpm check
pnpm start --port 3100
```

From another terminal, run `pnpm smoke http://localhost:3100` while the production server is running. Use the same `IUSEDAILY_SITE_URL` in the smoke check environment as in the build when testing a custom origin. The checks cover the production build, catalog routes and canonicals, the sitemap, the development-only Organizer gate, and assets used by PDF tools and site branding.

The standard development and production builds use Turbopack. The static export uses Webpack. When updating `pdfjs-dist`, update `public/pdf.worker.min.mjs` from the same installed version and rerun the production smoke check.

## Apache deployment

For static Apache hosting, run `pnpm build:static` and upload the contents of `out/`, including `out/.htaccess`, to the domain's document root. Apache must enable `mod_rewrite`, allow `FileInfo` overrides, and allow per-directory rewrites with `FollowSymLinks` or `SymLinksIfOwnerMatch`. The export includes the public Organizer preview. The development workspace is excluded. Set `IUSEDAILY_SITE_URL` and any public support email before building to generate the matching metadata.

For Apache with a Node.js backend, run `pnpm build:apache` to generate `build/iusedaily-apache.tar.gz`. The [deployment guide](deploy/apache/DEPLOY.md) covers the document root, Node process, and Apache modules.

## Cloudflare deployment

Run `pnpm build:cloudflare` to generate `out/` for Workers Static Assets or Pages. The export includes the public Organizer preview and excludes its development workspace. The Cloudflare build uses the production origin `https://iusedaily.app` and the official support inbox `app.iusedaily@gmail.com`. Run `pnpm deploy` to build, audit, and deploy after review. See [AdSense readiness and launch checks](docs/ADSENSE_READINESS_REPORT.md).

Cloudflare exports enable GA4 on the canonical site after analytics consent. Set `IUSEDAILY_GTM_MEASUREMENT_READY=false` at build time to pause collection. Use `pnpm build:cloudflare --require-analytics` when verifying a release that must have analytics enabled.

- **Workers** — Wrangler uses the Worker name and asset settings in `wrangler.jsonc`. For Workers Builds targeting the production domain, use `pnpm build:cloudflare && pnpm seo:audit` as the build command and `pnpm indexnow:deploy` as the deploy command. IndexNow verifies the live changes after Wrangler succeeds. See the [IndexNow workflow and verification guide](docs/INDEXNOW_IMPLEMENTATION_REPORT.md).
- **Pages** — Upload `out/` through Direct Upload, or use `pnpm build:cloudflare` as the build command and `out` as the output directory for a Git-connected project. Set `NODE_VERSION=24` and `PNPM_VERSION=12.15.0` in the Pages build environment.

## Organizer tasks

In development, open `/organizer/tasks` for the list and board. You can move cards with desktop drag-and-drop or use the status and ordering controls in each card’s actions. Undo restores the most recent task deletion while the task workspace remains open.

Guest tasks, subtasks, and categories are saved in IndexedDB on the current browser. The version 2 upgrade keeps existing task IDs and timestamps, maps `pending` to `todo`, and adds tags, manual ordering, and stores for subtasks and categories. Clearing browser data removes these records.

A recurring task creates its next occurrence when you complete it, using its scheduled due date. Only one successor is created per occurrence, even if you reopen and complete it again. Late completion advances one interval at a time. Weekly rules with selected weekdays use Monday-based weeks. Monthly and yearly rules use the original day when possible and the target month’s last day when needed. End dates are inclusive, and the occurrence limit includes the first task. Due dates and times stay the same on the local calendar when the browser’s time zone changes. The board and task lists reflect changes from the Organizer repository. Other modules can query it for tasks in an inclusive due-date range.

## Organizer notes

In development, open `/organizer/notes` to browse notes, filter by folder and tag, or start with a template. Each note has a direct link that works in the browser where its data is stored. Type `/` at the start of an editor paragraph to insert a block. Select text in the editor to prefill the existing task form.

The version 3 IndexedDB upgrade converts legacy note bodies to structured documents and adds folder and tag stores. Guest records stay in this browser. Autosave checks each note’s revision, keeps unsaved drafts in the open Organizer session, and lets you retry or resolve conflicts. Wait for **Saved** before closing the browser. Notes in trash remain there until you delete them permanently.

Export supports text, Markdown, HTML, and a structured JSON backup. Markdown can lose text alignment, highlights, and merged table cells. JSON backups can be saved as files.

## Product work still needed

1. **Public release operations.** Configure a monitored support inbox and verify it on the production domain. Wire `pnpm check` and the production smoke check into the deployment pipeline. Add error reporting that avoids collecting document contents or search terms.
2. **Browser coverage.** Add repeatable end-to-end fixtures for PDF processing, image uploads and downloads, keyboard navigation, and Organizer persistence across Chrome, Safari, and Firefox. Test large files on lower-memory mobile devices.
3. **Organizer release.** Complete and test Calendar, Reminders, Shopping Lists, Goals, Habits, and Daily Flows. Define workspace backup and restore, and decide how accounts and sync should work before opening production access.
4. **AI Assistant and early access.** Choose the server-side provider and define input retention, usage limits, and abuse controls. Connect a subscription service when early-access signup is ready.
