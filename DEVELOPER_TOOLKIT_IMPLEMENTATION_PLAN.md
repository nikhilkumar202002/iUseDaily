# Developer Toolkit — Implementation Plan

Status: in progress · Started 2026-12-06

## 1. Repository investigation

| Item | Finding |
| --- | --- |
| Instructions | `AGENTS.md` only (Next.js 16.4.6 — read bundled docs before using APIs). No `CLAUDE.md`. |
| Working tree | Clean apart from earlier UI work in this session (theme toggle, home search, header). |
| Package manager | pnpm 12, scripts: `lint`, `test` (qa-audit + `node --test scripts/*.test.mjs`), `build`, `build:cloudflare`, `smoke`. |
| Tool registry | `app/config/tools.ts` — **36 tools, 7 categories** (`all` excluded). |
| Sitemap | `app/config/public-routes.ts` → `app/sitemap.ts` — **66 indexable routes**. Pinned in `scripts/business-data-tools.test.mjs`. |
| Category pages | Generic template `app/(marketing)/categories/[slug]` driven by `categoryContent`, `categoryThemes`, `CategoryIllustration`. Data/Business added through `app/config/expansion-categories.ts`. |
| Tool pages | Client pages using `ToolPageLayout`; per-route `layout.tsx` adds `catalogMetadata`, `ToolStructuredData`, `ToolEditorial`. Editorial text in `app/config/tool-editorial.ts` (required — throws if missing). |
| Search | `app/lib/tool-search.ts` (`findTools`, keyword map). |
| Tailwind | `app/tools/tool-utilities.css` scans `app/tools`, `app/components/tool-detail`, `app/components/tools`, `src/components/tools`. New UI must live under those paths. |
| Workers | Pattern in `src/components/tools/processors/tabular/browser.ts` (terminable worker + timeout). |
| Tests | Processors are plain TS with relative imports, loaded by `scripts/ts-loader.mjs` under Node type-stripping. |
| Existing reusable code | `diff` (text compare), `dompurify`, tabular `parseDelimited`/`encodeDelimited` (CSV with formula-injection protection), tabular regex worker, image Base64 (file-oriented, image-specific). |
| Overlap | Existing *Image to Base64* (image data URLs) and *Text Compare* (prose) stay; developer Base64 covers text/Base64URL/files, Code Diff covers code + patches. Password generator not duplicated. |

## 2. Architecture decisions

- **Registry**: developer tools are ordinary `Tool` entries (`category: "Developer"`) so counts, search, sitemap, related tools and structured data work unchanged. Extra developer metadata (group, keywords, instructions, FAQs) lives in `app/config/developer-tools.ts`.
- **Routes**: one statically generated dynamic route `app/tools/developer/[slug]` (`generateStaticParams` + `generateMetadata`) plus a static `app/tools/developer/toolkit` route. No duplicate routes per operation.
- **Code splitting**: every tool UI is its own `next/dynamic` chunk; the toolkit loads the same components on demand. Heavy libraries (`prettier`, `sql-formatter`, `yaml`, `marked`, CodeMirror languages) are imported inside workers or on demand only.
- **Editor**: CodeMirror 6 (smallest modular option; Monaco is several MB and needs workers per language). Lazy-loaded; a plain `<textarea>` renders first and is the fallback.
- **JSON**: custom lossless parser producing an AST that keeps the original number text (no precision loss), detects duplicate keys, reports line/column errors, limits depth and size. Formatter, tree, compare and TypeScript inference all use the AST.
- **Workers**: generic terminable worker runner with timeouts for regex, code formatting (Prettier/SQL/XML) and other heavy work.
- **Mock data / cron / UUID v7 / HTTP status**: small first-party implementations (no faker: too large for the value). UUID v7 per RFC 9562 using `crypto.getRandomValues`, tested.
- **Hashing**: Web Crypto (SHA-1/256/384/512, HMAC). MD5 not offered (not in Web Crypto; a legacy-only extra dependency was judged not worth it).
- **Privacy**: localStorage stores only favourites, recent tool ids and UI preferences. Inputs are never persisted or placed in URLs.

## 3. Dependencies (planned)

| Package | Purpose | License |
| --- | --- | --- |
| `@codemirror/*`, `@lezer/highlight` | Editor | MIT |
| `prettier` (standalone + plugins) | HTML/CSS/JS formatting | MIT |
| `sql-formatter` | SQL formatting | MIT |
| `yaml` | Safe YAML parse/stringify | ISC |
| `marked` | Markdown → HTML (sanitised with existing `dompurify`) | MIT |

## 4. Phase checklist

### Phase 1 — Core
- [ ] Developer category (registry, theme, content, illustration, home styles)
- [ ] Shared editor + tool shell + worker runner + file import/export
- [ ] JSON Formatter · JSON Compare · JSON to TypeScript
- [ ] JWT Decoder · Base64 · URL Encoder/Decoder · UUID · Regex Tester · Timestamp · Hash
- [ ] Tests + lint + typecheck

### Phase 2 — Data and code
- [ ] JSON⇄CSV · JSON⇄YAML · XML · SQL · HTML · CSS · JavaScript formatters
- [ ] Code Diff · Markdown Preview · HMAC
- [ ] Tests + lint + typecheck

### Phase 3 — API and frontend
- [ ] API Response Compare · HTTP Status Codes · cURL Builder · Cron Builder
- [ ] CSS Unit Converter · Gradient · Box Shadow · Mock Data
- [ ] Tests + lint + typecheck

### Phase 4 — Workspace
- [ ] `/tools/developer/toolkit`: search, groups, favourites, recents, command palette, shortcuts, full screen

### Phase 5 — Integration
- [ ] SEO (metadata, editorial, FAQs, structured data), sitemap, counts, search keywords
- [ ] Privacy/cookies copy for new local storage keys
- [ ] `pnpm lint`, `pnpm test`, `pnpm build:cloudflare`, static export route checks, bundle check
- [ ] `DEVELOPER_TOOLKIT_IMPLEMENTATION_REPORT.md`

## 5. Risks

- Prettier standalone is large (~1 MB with plugins) → worker-only, loaded only on formatter pages.
- Catastrophic regex backtracking → worker with hard timeout and termination.
- `cacheComponents` prerendering forbids time/random during render → generate time- or random-based values in effects/events only.
- AdSense review: no ad code, scripts, `ads.txt` or verification changes.
