# SEO 90-Day Growth Plan — iUseDaily

Starts on the day of the next production deployment ("Day 0"). This plan contains no traffic or ranking forecasts. Success is measured against the Day 0 baseline in Search Console.

## Search Console and Bing: manual checklist

None of these have been done. Each needs dashboard access.

**Day 0**

- [ ] Confirm the `iusedaily.app` property is verified. Both the meta tag and `googlee258a0fe878f9b0a.html` are deployed. A **Domain property** (DNS verification) is preferable because it also covers `http://` and any subdomains.
- [ ] Submit `https://iusedaily.app/sitemap.xml` (107 URLs) and check that the "Discovered" count matches.
- [ ] Use URL Inspection → Request indexing for the home page and the 11 new guides. The daily quota is limited, so prioritise.
- [ ] Run the Rich Results Test on `/tools/pdf/merge`, `/guides/compress-image-to-50kb` and `/guides`. Expect valid Breadcrumb and Article markup. WebApplication and CollectionPage are not rich-result types, so the test may not list them; that is fine.
- [ ] Cloudflare: enable **Always Use HTTPS**.
- [ ] Bing Webmaster Tools: import the site from Search Console and submit the same sitemap.

**Week 2**

- [ ] Pages report: check for "Crawled – currently not indexed", "Duplicate without user-selected canonical" and "Alternate page with proper canonical" (for example `http://` or `workers.dev` URLs).
- [ ] Core Web Vitals report: record whether field data exists yet. Low-traffic sites often have none for weeks.

**Week 4 onwards, every month**

- [ ] Performance → Queries for each page. Compare with the hypotheses in `SEO_KEYWORD_MAPPING.md` and record confirmed queries there.

## Measurement proposal (privacy-first; not installed)

**Status:** no analytics are installed today. Do not add tracking until it is authorised and consent is configured for the regions that need it (EEA, UK and Switzerland, through a Google-certified CMP if Google products are used).

**Recommended first step: Cloudflare Web Analytics.** It is cookieless, aggregate-only, and gives page views by URL and referrer, which is enough for organic landing pages.

If event-level measurement is approved later, send **only** these events:

| Event | Properties allowed | Never send |
|---|---|---|
| `tool_view` | tool id | — |
| `tool_run` | tool id, success / error code | file names, inputs, outputs |
| `download` | tool id, output format | file names, sizes tied to a user |
| `guide_to_tool` | guide slug, tool id | — |

The table is the full allow-list. File names, document contents, source code, JWTs, keys, customer data and anything typed by the user must never be transmitted. The developer tools already guarantee they don't store or transmit inputs.

## Timeline

### Days 1–30: indexing and validation

- Complete the Day 0 checklist.
- Watch indexing of the 23 guides and 64 tools. Investigate any page that is excluded and that is linked from at least three others (all are).
- Validate keyword hypotheses for the top 20 pages by impressions, and fix titles where the actual queries differ.
- Small internal-linking additions from `SEO_INTERNAL_LINKING_REPORT.md` (PDF to Text, Image to Base64, Lorem Ipsum, Date Difference).
- Add real, captioned screenshots to the five guides with the most impressions.

### Days 31–60: content depth where data shows demand

Choose from these candidates **only** where Search Console shows impressions:

- a "Compress PDF to 200 KB" troubleshooting section in the existing PDF guide;
- a signature-image guide (crop, JPG, exact pixels, KB limit);
- a "How to create an invoice online" guide to pair with the quotation guide;
- an HTTP status explainer section, if status-code queries appear.

Also:

- Review titles and descriptions of pages with high impressions and a low click-through rate. Test one change per page at a time and note the date.
- Re-run the crawl script and Lighthouse after each batch. Keep 0 duplicates, 0 broken links and CLS at 0.

### Days 61–90: authority and reach

- Consider one audience page **only** if it adds a genuine workflow (see the candidates in `SEO_CONTENT_STRATEGY.md`: accountants, HR, logistics).
- Earn links honestly. Candidates:
  - submit the Developer Toolkit to relevant curated lists of developer tools;
  - share the guides where they answer real questions (with community rules respected);
  - share the barcode and quotation guides with small-business communities.
- Quarterly content review: update `updated:` dates **only** when a guide's content actually changes, and check that the facts are still true (marketplace image rules, tool limits).

## AdSense

The site is under review. Throughout this plan:

- do not add ad units, auto ads or new ad scripts;
- do not create pages to increase ad inventory;
- do not resubmit or cancel the review.

Consent management still needs to be set up before ads serve in regions that require it. Verify that separately; it is not addressed by any SEO change.

## Guardrails

- Do not create per-size or per-keyword doorway pages, for example "compress image to 37 KB".
- Do not add fabricated ratings, reviews, user counts, authors or screenshots.
- Do not claim official or government affiliation, or exam-specific compliance, without a verified, cited source.
- Do not bump `lastmod` or `updated` dates without real changes.
