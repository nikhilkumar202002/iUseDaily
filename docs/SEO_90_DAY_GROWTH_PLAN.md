# iUseDaily 90-day organic growth plan

Start when the revised static export is deployed. Compare Search Console and Bing separately. Record country, device, report date and query filters so comparisons use the same population. Do not use Bing Keyword Research impressions as a traffic baseline.

| Week | Work | Measure |
| --- | --- | --- |
| 1 | Verify the sitemap, inspect the six priority tools and their guides, record the deployment date and capture the first Search Console and Bing snapshots. | Discovered and indexed URLs, canonical mismatches, crawl issues, impressions and clicks by page. |
| 2 | Compare the latest Bing Site Scan with the new static crawl. Check Search Console field performance availability and review the mobile workflows. | Orphan pages, errors, H1 findings, field coverage, mobile lab FCP/LCP/CLS/TBT. |
| 3 | Review priority-tool queries in each engine. Confirm that transactional queries reach tools and instructional ones reach guides. | Queries, impressions, clicks, CTR, position and landing URL by query cohort. |
| 4 | Review the 50 KB and PDF upload workflows using controlled samples. Produce real annotated screenshots for the guides that need a visual step. | Target-size pass or above-target result, readability, screenshots reviewed and guide-to-tool coverage. |
| 5 | Review impressions for JSON validation, JPG to PDF and barcode generation. Choose one metadata change only when the query and landing page evidence supports it. | Matched page/query CTR with position and device distribution alongside it. |
| 6 | Validate the Excel/CSV cleaning and quotation shortlist in keyword research and performance exports. | Validated queries with source, date range, geography and functional fit. |
| 7 | Improve existing guides for recurrent questions such as unreadable label prints or oversized scanned PDFs. | Help topics resolved, related-tool click-through if approved measurement exists. |
| 8 | Share relevant resources in communities where they answer a real question. Prepare vetted product and developer-directory listings for approval. | Relevant placements, referring domains, referral traffic where measured. |
| 9 | Review the first 60 days by cluster. Check for the same query switching between guide, category and tool. | Query-to-URL overlap and canonical selections. |
| 10 | Review usability and privacy-safe funnel measures if authorized. Compare abandonment and fixed failure categories by tool. | Starts per tool open, completions per start, download initiations per completion, failure rate. |
| 11 | Expand successful clusters in existing pages and guides. Create a new page only for an evidenced, distinct workflow. | New supported tasks, related-link depth, indexability and accessibility checks. |
| 12 | Review the effect of one change at a time and retest mobile lab performance with the same profile. | CTR and clicks by cohort, median FCP/LCP/TBT/CLS and field INP if available. |
| 13 | Publish a 90-day review and queue the next work by observed demand and product fit. | Changes versus the first comparable 28-day window, exceptions and open hypotheses. |

Keep crawl errors and broken internal links at zero. Track indexed count against the canonical sitemap and note legitimate exclusions. Use 28-day windows for search metrics when available. Small cohorts and seasonality can make percentage shifts misleading. There are no ranking, traffic, revenue or approval guarantees.

## Measurement architecture and data policy

Start with Search Console and Bing for search performance. Existing application code starts no optional event or recording SDK. Production previously showed a Cloudflare Insights beacon injected at the edge. Confirm the dashboard setup and disclosure with the account owner before changing it. [Current production trace](PRODUCTION_PERFORMANCE_AUDIT.md)

If consent and a vendor configuration are approved later, use one first-party typed event interface with a default no-op transport. Gate the transport on consent where required, apply the allow-list at the collector, strip raw query strings and avoid session replay. Use static registry identifiers and enumerated result categories only. Instrument actual engine and download handlers rather than reading the editor or upload DOM.

| Event | Allowed properties |
| --- | --- |
| Page view | Canonical route ID and page type |
| Tool opened | Tool ID |
| Processing started | Tool ID and fixed operation enum |
| Processing completed | Tool ID and fixed operation enum |
| Download completed | Tool ID and output-format enum when completion is observable. Otherwise label the measure download initiated. |
| Processing failed | Tool ID and fixed error category, with no free-form message |
| Guide viewed | Guide slug |
| Related tool clicked | Source route ID and destination tool ID |
| Returning visitors | Aggregate consented returning-visitor count, with no cross-site identifier |

Exclude files, filenames, document contents, inputs, outputs, code, JSON, tokens, passwords, personal information, customer data and spreadsheet values. Before any rollout, verify denied consent, accepted consent and withdrawal, and inspect network requests with synthetic sensitive test inputs. No analytics SDK, placements, AdSense account settings or consent changes were made in this implementation.
