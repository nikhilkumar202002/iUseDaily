# iUseDaily tool analytics

The app sends typed tool events to the existing Tag Manager data layer. It uses the existing Google tag, consent controller, and GA4 web stream. The browser only emits analytics when the canonical site and current consent permit it. Events suppressed by consent are dropped. The app keeps the existing page-view tags and SEO metadata.

## Event contract

| Event | Meaning | Parameters in addition to tool metadata |
| --- | --- | --- |
| `tool_open` | First eligible view of a tool on a visit. Changing the active tool inside Developer Toolkit counts as a new open. | — |
| `tool_start` | A processing attempt starts. Live editors report settled computations as a pair after the result is committed, with the measured computation duration. | `operation_type`, optional `file_format` |
| `tool_complete` | The tool produced the requested output or completed its calculation or check. | `operation_type`, `processing_duration_ms`, optional `file_format` |
| `tool_error` | An attempt failed validation or processing, including batches with partial failures. | `operation_type`, `processing_duration_ms`, `error_code`, optional `file_format` |
| `file_download` | A tool's generated download was initiated in the browser. | Optional `file_format` |
| `copy_result` | The browser completed a copy action for a tool's result. | — |
| `tool_search` | A search settled in the Tools directory or Developer Toolkit. | `search_result_count` only. The event has no tool metadata. |
| `share_tool` | A tool share completed through `shareCurrentTool()`. This API is ready for a share control. The site currently has no such control. | — |

Tool metadata consists of the catalog's `tool_id`, `tool_name`, and `tool_category`. The event also supplies a canonical `page_location` and a blank `page_referrer` override. The URL omits the query and fragment. Formats come from an allowlist. The error codes are `invalid_input`, `processing_failed`, and `partial_failure`. The app omits filenames, raw inputs, copied contents, raw error messages, and search text. Cancelling an in-flight operation leaves its start without a terminal event. A search includes zero matches when applicable.

## Google Tag Manager

1. Open container `GTM-WDMGSKW9`. Add the configuration below to a workspace and preserve the existing Google tag and page-view trigger. Keep Enhanced Measurement and overlapping download or search tags off for this stream.
2. Enable the built-in **Event** variable. Create a **Data Layer Variable** with **Version 2** for each key in the table. Leave the default blank. Each application event clears the previous `iusedaily_tool_event` object first so missing fields stay unset.
3. Create a **Custom Event** trigger, enable **Use regex matching**, and enter this anchored pattern. Set it to fire on all events matching the pattern.

   ```text
   ^(tool_open|tool_start|tool_complete|tool_error|file_download|copy_result|tool_search|share_tool)$
   ```

4. Add one **Google Analytics: GA4 Event** tag using measurement ID `G-3MM2JT8N1H`. Set **Event Name** to `{{Event}}`. Map the fields below under **Event Parameters**. Attach the custom event trigger and set **Advanced Settings → Tag firing options** to **Once per event**. Under **Consent Settings**, require `analytics_storage`. Keep `debug_mode` absent from the published tag.
5. Use Preview to validate the new tag on the updated site before submitting the GTM workspace. Inspect the network request as well as the Variables tab. Confirm that missing values are omitted and that the destination has the canonical URL and no raw query string or referrer.

| Event parameter | Data Layer Variable name |
| --- | --- |
| `tool_id` | `iusedaily_tool_event.tool_id` |
| `tool_name` | `iusedaily_tool_event.tool_name` |
| `tool_category` | `iusedaily_tool_event.tool_category` |
| `operation_type` | `iusedaily_tool_event.operation_type` |
| `file_format` | `iusedaily_tool_event.file_format` |
| `processing_duration_ms` | `iusedaily_tool_event.processing_duration_ms` |
| `error_code` | `iusedaily_tool_event.error_code` |
| `search_result_count` | `iusedaily_tool_event.search_result_count` |
| `page_location` | `iusedaily_tool_event.page_location` |
| `page_referrer` | `iusedaily_tool_event.page_referrer` |

[Google Tag Manager custom event triggers](https://support.google.com/tagmanager/answer/7679219) · [Google Analytics in Tag Manager](https://support.google.com/tagmanager/answer/9442095)

## GA4 reporting and key event

Open **Admin → Data display → Custom definitions** in the iUseDaily GA4 property. Create event-scoped custom dimensions for **Tool ID**, **Tool name**, **Tool category**, **Operation type**, **File format**, and **Error code**. Set each event parameter to its exact lowercase name from the mapping table. Register `processing_duration_ms` as an event-scoped custom metric measured in milliseconds and `search_result_count` as a standard numeric custom metric. Search result count is per search. Use the event count when reporting the number of searches. [GA4 custom definitions](https://support.google.com/analytics/answer/14240153) · [GA4 custom metrics](https://support.google.com/analytics/answer/14239619)

In **Admin → Data display → Events**, find `tool_complete` after it is collected and toggle **Mark as key event**. If it has not reached the Events table yet, add `tool_complete` by name from **Admin → Data display → Key events** if that control is available. Use **Once per event** to count every completed operation, or **Once per session** if the property should count sessions with a successful tool use. This setting applies going forward. Avoid also creating a derived event with the same name. [Mark events as key events](https://support.google.com/analytics/answer/13128484)

## DebugView verification

1. Open the production-origin site with the updated app build from **GTM → Preview**, then open **GA4 → Admin → Data display → DebugView** and select that debug browser. The existing origin restriction keeps the real stream quiet on localhost and the Workers preview hostname. Tag Assistant enables debug for the selected browser. [GA4 DebugView](https://support.google.com/analytics/answer/7201382)
2. With no analytics consent, open a tool and run it. Reject optional cookies and repeat. Confirm no custom events in the data layer and no custom GA4 requests. Enable only Analytics cookies and repeat in the same tab. The first eligible tool open should appear once.
3. On a PDF or image tool, process a synthetic file, then download it. Check that start precedes complete, the duration is numeric, the file format is allowlisted, and download occurs after the result exists. Test an invalid operation such as a malformed token in JWT Decoder. Check for `tool_error` with a fixed error code and zero completion events for that attempt.
4. Copy a generated result. Search in the directory and Developer Toolkit, including a search with zero results. Check that only the count is passed for searches and that the previous event's metadata does not carry over. Switch between tools in the Toolkit and change only a query string or fragment on a standalone tool. Check that deduplication works.
5. Withdraw analytics consent. Confirm that further activity does not queue events or send GA4 requests. Check the GTM preview's Event Data and GA4 network request parameters for sensitive fixture values. The existing `page_view` should still fire once per canonical navigation after the visitor opts in.
6. After a share control is added, test one completed share and one dismissed share. Only the completed share should produce `share_tool`.

## Release checklist

- [x] The application passes lint, TypeScript checking, analytics regression tests, and the Cloudflare static build.
- [x] The static preview passes the public route smoke and SEO audits.
- [ ] GTM Preview shows one GA4 Event tag per custom event and no second page-view or download tag.
- [ ] DebugView shows the intended event parameters, with no contents, filenames, input text, raw errors, or unsanitized URLs.
- [ ] No events are emitted before consent, after rejection or withdrawal, or from preview hosts.
- [ ] The intended custom definitions and `tool_complete` key-event counting method are saved in GA4.
- [ ] The GTM workspace is published after verification. Standard reports can take longer to reflect newly configured dimensions. [GA4 data freshness](https://support.google.com/analytics/answer/11198161)

## Files changed

The core contract and consent integration are in `src/lib/analytics.ts`, `src/lib/use-tool-analytics.ts`, `app/layout.tsx`, and `app/components/layout/analytics-tag-manager.tsx`. The shared developer formatter and comparison views cover six formatter tools and two JSON comparison tools. The existing tool pages and Developer Toolkit keep their current interfaces.

- `app/components/layout/analytics-tag-manager.tsx`
- `app/components/tools/developer/compare-view.tsx`
- `app/components/tools/developer/formatter-view.tsx`
- `app/components/tools/developer/toolkit-workspace.tsx`
- `app/components/tools/developer/tools/base64-converter.tsx`
- `app/components/tools/developer/tools/code-diff-checker.tsx`
- `app/components/tools/developer/tools/cron-builder.tsx`
- `app/components/tools/developer/tools/css-box-shadow-generator.tsx`
- `app/components/tools/developer/tools/css-gradient-generator.tsx`
- `app/components/tools/developer/tools/css-unit-converter.tsx`
- `app/components/tools/developer/tools/curl-builder.tsx`
- `app/components/tools/developer/tools/hash-generator.tsx`
- `app/components/tools/developer/tools/hmac-generator.tsx`
- `app/components/tools/developer/tools/http-status-codes.tsx`
- `app/components/tools/developer/tools/json-csv-converter.tsx`
- `app/components/tools/developer/tools/json-formatter.tsx`
- `app/components/tools/developer/tools/json-to-typescript.tsx`
- `app/components/tools/developer/tools/json-yaml-converter.tsx`
- `app/components/tools/developer/tools/jwt-decoder.tsx`
- `app/components/tools/developer/tools/markdown-preview.tsx`
- `app/components/tools/developer/tools/mock-data-generator.tsx`
- `app/components/tools/developer/tools/regex-tester.tsx`
- `app/components/tools/developer/tools/timestamp-converter.tsx`
- `app/components/tools/developer/tools/url-encoder-decoder.tsx`
- `app/components/tools/developer/tools/uuid-generator.tsx`
- `app/components/tools/developer/ui.tsx`
- `app/layout.tsx`
- `app/tools/business/barcode-label-studio/page.tsx`
- `app/tools/business/document-generator/page.tsx`
- `app/tools/calculators/age/page.tsx`
- `app/tools/calculators/bmi/page.tsx`
- `app/tools/calculators/date-difference/page.tsx`
- `app/tools/calculators/discount/page.tsx`
- `app/tools/calculators/gst/page.tsx`
- `app/tools/calculators/loan-emi/page.tsx`
- `app/tools/calculators/percentage/page.tsx`
- `app/tools/data/excel-csv-cleaner/page.tsx`
- `app/tools/image/background-remover/page.tsx`
- `app/tools/image/base64/page.tsx`
- `app/tools/image/compress/page.tsx`
- `app/tools/image/convert/page.tsx`
- `app/tools/image/crop/page.tsx`
- `app/tools/image/product-image-studio/use-studio.ts`
- `app/tools/image/resize/page.tsx`
- `app/tools/image/rotate/page.tsx`
- `app/tools/other/password-checker/page.tsx`
- `app/tools/other/password-generator/page.tsx`
- `app/tools/other/qr-generator/page.tsx`
- `app/tools/other/time-converter/page.tsx`
- `app/tools/pdf/compress/page.tsx`
- `app/tools/pdf/from-image/page.tsx`
- `app/tools/pdf/merge/page.tsx`
- `app/tools/pdf/protect/page.tsx`
- `app/tools/pdf/rotate/page.tsx`
- `app/tools/pdf/split/page.tsx`
- `app/tools/pdf/to-image/page.tsx`
- `app/tools/pdf/to-text/page.tsx`
- `app/tools/text/case-converter/page.tsx`
- `app/tools/text/character-counter/page.tsx`
- `app/tools/text/compare/page.tsx`
- `app/tools/text/lorem-ipsum/page.tsx`
- `app/tools/text/remove-duplicates/page.tsx`
- `app/tools/text/word-counter/page.tsx`
- `app/tools/tools-directory.tsx`
- `docs/TOOL_ANALYTICS_SETUP.md`
- `scripts/tool-analytics.test.mjs`
- `src/components/tools/shared/result-panel.tsx`
- `src/lib/analytics.ts`
- `src/lib/use-tool-analytics.ts`
