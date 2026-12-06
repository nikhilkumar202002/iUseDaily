# Developer Toolkit — Implementation Report

Status: implemented and verified locally. Nothing has been committed, pushed or deployed.

## 1. What was delivered

- **New category:** Developer Tools at `/categories/developer`, with the `CodeXml` icon, accent `#6366F1`, its own illustration, overview, use cases, steps, privacy note and FAQs. It uses the existing category template, which was not redesigned.
- **28 tools**, each statically generated at `/tools/developer/<slug>`. Each page has metadata, a canonical URL, WebApplication and Breadcrumb structured data, steps, FAQs, an example, a limitation and related tools.
- **Developer Toolkit** at `/tools/developer/toolkit`. It provides grouped navigation with a filter, favourites, recently used tools, a `Ctrl/⌘ K` command palette (arrow keys, Enter, Esc), full-screen mode for each tool and a mobile "Browse tools" panel. CollectionPage and Breadcrumb structured data are included, and every tool is listed with a link to its own page.

| Group | Tools |
| --- | --- |
| JSON & Data | JSON Formatter & Validator, JSON Compare, JSON to TypeScript, JSON ⇄ CSV, JSON ⇄ YAML, XML Formatter & Validator |
| Encoding & Security | Base64, JWT Decoder, URL Encoder/Decoder, Hash Generator, HMAC Generator |
| Code & Formatting | Regex Tester, SQL, HTML, CSS and JavaScript formatters, Code Diff Checker, Markdown Preview |
| API & Frontend | API Response Compare, HTTP Status Codes, cURL Command Builder, CSS Unit Converter, CSS Gradient Generator, CSS Box Shadow Generator |
| Generators | UUID Generator, Mock Data Generator, Cron Expression Builder, Unix Timestamp Converter |

## 2. Architecture

- **Processors** (`src/components/tools/processors/developer/`): pure TypeScript with no React, unit-tested in Node.
- **UI** (`app/components/tools/developer/`): shared controls in `ui.tsx`, a CodeMirror 6 wrapper in `codemirror.ts`, and one component per tool in `tools/`. Each tool is loaded with `next/dynamic`, so a page downloads only its own tool.
- **Registry:** `app/config/developer-tools.ts` is the lightweight catalog (names, slugs, icons, SEO title and description). The long-form copy (steps, FAQs, example, limitation) lives in `app/config/developer-tool-content.ts`. This split keeps about 35 KB of copy out of the shared tool catalog that every page loads.
- **Workers:** regex matching (1.5 s limit) and Prettier/SQL formatting (15 s limit) run in workers that are terminated when the limit is reached.
- **Routing:** a single `app/tools/developer/[slug]/page.tsx` uses `generateStaticParams` and `notFound()`, as `cacheComponents` requires; `dynamicParams` is not allowed under that setting.

New dependencies:

| Package | Licence |
| --- | --- |
| `@codemirror/*`, `@lezer/highlight` | MIT |
| prettier 3.10.2 | MIT |
| sql-formatter 15.10.0 | MIT |
| marked 18.4.0 | MIT |
| yaml 2.9.1 | ISC |

DOMPurify was already a dependency.

## 3. Security and privacy measures

- **No transmission.** No input is sent to analytics, ads or any server. The tools make no network requests; the only exception is remote images in the Markdown preview, which stay blocked until the user opts in.
- **No code execution.** There is no `eval` or `new Function`. JavaScript, SQL and HTML are only parsed and formatted. The cURL builder generates a command and never sends a request.
- **Sanitised output.** Markdown output is sanitised by DOMPurify, which removes scripts, event handlers, iframes, forms, SVG/MathML and inline styles. Links get `rel="noopener noreferrer nofollow"`. The exported HTML is the same sanitised output.
- **Limits.** JSON is capped at 5 MB, 256 levels of nesting and 1 million nodes. YAML allows at most 100 aliases (protection against "billion laughs") and rejects custom tags and duplicate keys. Diff is capped at 1 MB, 20,000 lines and 2 s. Markdown is capped at 1 MB. Mock data is capped at 10,000 rows. Imported files are size-checked, and binary files are rejected.
- **Prototype pollution.** The JSON, CSV and YAML conversions use `defineProperty`, and a test confirms that `__proto__` keys cannot pollute prototypes.
- **Exact numbers.** The JSON tools keep large integers and long decimals exactly as written and warn about values that `JSON.parse` would round. Duplicate keys are reported.
- **CSV safety.** CSV export prefixes cells that start with `=`, `+`, `-` or `@` so spreadsheets do not run them as formulas. Numbers are written unprefixed.
- **Secrets.** HMAC keys and cURL credentials sit in masked fields, live only in memory and are never stored. The cURL builder warns that a command containing credentials ends up in shell history.
- **Storage.** The only key is `iusedaily:developer-prefs`. It holds favourites, recent tool IDs (up to 8) and editor display settings, and it is validated whenever it is read. The toolkit puts only the tool ID in the address (`#json-formatter`), never any input.
- **Policy pages.** The privacy policy and cookie policy now describe this storage key and the opt-in for remote images.

## 4. Verification

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Pass, no errors |
| `pnpm lint` | Pass, no warnings |
| `pnpm test` | 86 / 86 pass |
| `pnpm build:cloudflare` | Pass; 28 developer routes plus the toolkit prerendered; no build warnings |
| `scripts/smoke.mjs --static` against `out/` | Pass: 96 public routes, one H1 each, unique titles and descriptions, canonicals, sitemap (96 entries), robots, ads.txt, 404 handling, assets |

**New tests** (`scripts/developer-tools.test.mjs`, 26 tests in total) cover:

- JSON precision, errors, limits and pollution resistance
- structural compare
- TypeScript generation
- Base64 and URL encoding
- JWT decoding
- hash and HMAC against published test vectors
- UUID v4 and v7
- timezone DST gaps and overlaps
- timestamp units
- regex
- XML
- CSS minify
- CSV formula protection and round trip
- YAML custom tags, alias bombs and big integers
- cron: the Vixie day-of-month/day-of-week OR rule, Quartz rejection, DST skip and repeat, impossible dates
- code diff and patch
- cURL quoting for POSIX and PowerShell
- CSS units, gradients and shadows
- mock data determinism and SQL escaping
- HTTP status data
- registry completeness and related-tool links

**Changed tests:**

- `business-data-tools.test.mjs`: the expected counts went from 7 → 8 categories, 36 → 64 tools and 66 → 96 indexable routes.
- `launch.test.mjs`: it assumed every tool has its own folder. It now also checks that the shared developer route covers every slug and uses `catalogMetadata`.

**Bundle check**, initial JavaScript for each page in the static export (uncompressed / gzip):

| Page | Uncompressed | Gzip |
| --- | --- | --- |
| Home | 583 KB | 183 KB |
| /tools | 649 KB | 202 KB |
| Word Counter | 669 KB | 208 KB |
| JSON Formatter | 712 KB | 224 KB |
| Toolkit | 656 KB | 205 KB |

CodeMirror, Prettier, sql-formatter, marked, yaml and DOMPurify are not in the initial chunks of any of these pages; they load on demand. I did not measure a baseline from before this work.

**Bugs the tests found and fixed during this work:**

- JSON → YAML wrote `yes`, `on` and `n` unquoted. YAML 1.1 parsers such as PyYAML read those as booleans. The output now uses the YAML 1.1 schema, which quotes them and reads the same in YAML 1.2.
- The "ignore whitespace" option in the diff tool only ignores leading and trailing spaces. The label, description and FAQ now say so.
- Two SEO descriptions were longer than 170 characters and have been shortened.

## 5. AdSense and existing configuration

None of the following were changed: publisher ID `ca-pub-6182975591756557`, the verification script, `ads.txt`, ads environment variables, consent configuration, activation flags, legal routes, robots.txt and canonical URL logic. The smoke test confirms that the AdSense script is present only on `/` and that `ads.txt` is byte-identical. No ad slots or ad scripts were added. This work does not touch the consent issue, so it is **not** resolved, and nothing here guarantees AdSense approval.

## 6. Known limitations and follow-ups

1. **No manual browser testing.** Typing, the command palette, full screen, mobile layout, dark mode and screen readers have not been checked by hand. Automated checks cover the processors and the build output only. Recommended next step: run `pnpm dev`, open `/tools/developer/toolkit`, try each tool with its sample, and run an accessibility pass.
2. **Privacy and cookie policy dates.** Their text changed, but I did not change any "last updated" date. Update it if your policy process requires it.
3. **No toolkit link on the category page.** The shared category template requires every use-case link to point to a catalog tool, so the toolkit could not be added as a card without changing the template. The overview text mentions the toolkit, and every developer tool page links to it.
4. **Smoke test against `pnpm dev`.** It fails at the "organizer workspace returns 404" step because development mode turns that workspace on on purpose. This is expected behaviour, not a regression. Run the smoke test against the static export instead.
5. **Home page.** The category grid now shows 9 items, and its layout was left as it was. Developer tools have no "Popular" badge, because there is no usage data to support one.
6. **Scope.** Cron supports standard 5-field (Vixie) syntax only; Quartz, AWS and other formats are rejected with an explanation. The JWT decoder decodes tokens but does not verify signatures, and the page says so.
