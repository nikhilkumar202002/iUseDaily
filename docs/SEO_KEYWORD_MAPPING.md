# SEO Keyword Mapping — iUseDaily

**Status of the data:** no Search Console, Google Analytics or keyword-research data was available. Every keyword below is a **hypothesis**, chosen from:

- the language people use to describe the task;
- what each tool actually does, checked against its code;
- the wording of the tool's interface.

No search volumes, difficulty scores or competitor figures are given, because none were measured.

**How to validate:** after 4–8 weeks of Search Console data, export Performance → Queries for each page. Then confirm or replace the primary keyword in the "Primary" column and record the source.

Column key:

- **Intent:** T = transactional (do the task now), I = informational (learn how), P = problem-solving (fix an error or meet a limit).
- **Audience:** S = students, B = small businesses and office staff, D = developers, E = e-commerce sellers, G = general users, IN = India-specific.

## Categories

| URL | Primary (hypothesis) | Secondary / long-tail | Intent | Supporting content |
|---|---|---|---|---|
| /categories/pdf | free online pdf tools | merge, split, compress pdf without software; pdf tools no sign-up | T | merge and compress PDF guides; images-to-PDF guide |
| /categories/image | free online image tools | resize, compress, convert image online; background remover | T | compress to 50 KB; JPG vs PNG vs WebP; product images guide |
| /categories/text | online text tools | word counter, remove duplicate lines, text compare | T | college students guide |
| /categories/calculators | online calculators | percentage, age, discount, EMI, GST calculator | T | GST and EMI guides |
| /categories/other | free utility tools | QR code generator, password generator, time zone converter | T | QR and password guides |
| /categories/data | excel csv data cleaner online | remove duplicate rows, clean csv, validate emails in excel | T/P | remove duplicate records guide |
| /categories/business | free business tools online | invoice generator, quotation maker, barcode label generator | T | quotation, barcode and small business guides |
| /categories/developer | free online developer tools | json formatter, jwt decoder, regex tester, developer utilities | T | developer, JSON, JWT and TypeScript guides |
| /tools/developer/toolkit | developer toolkit online | all-in-one developer tools, coding utilities | T | linked from every developer tool page |
| /tools/india | online tools for india | gst calculator india, emi calculator inr, ist converter | T (IN) | GST, EMI, application photo guides |

## PDF tools

| URL | Primary (hypothesis) | Secondary / long-tail | Intent | Audience | Cannibalisation notes |
|---|---|---|---|---|---|
| /tools/pdf/merge | merge pdf | combine pdf files, merge pdf online free, merge pdf without software | T | S, B, G | Merge guide targets "how to" (I) |
| /tools/pdf/split | split pdf | extract pages from pdf, split pdf by page range | T | S, B | — |
| /tools/pdf/compress | compress pdf | reduce pdf file size, compress pdf to 200 kb | T/P | S, IN | Does not recompress images, so do not promise exact sizes. The application guide covers limits honestly. |
| /tools/pdf/rotate | rotate pdf | rotate pdf pages and save, fix upside down pdf | T | G | — |
| /tools/pdf/from-image | image to pdf | convert multiple jpg to pdf, photos to one pdf, jpg to pdf a4 | T | S, B, IN | The new guide targets "how to convert multiple images into one pdf" (I) |
| /tools/pdf/to-image | pdf to jpg | pdf to png, convert pdf pages to images | T | G | — |
| /tools/pdf/to-text | pdf to text | extract text from pdf, copy text from pdf | T | S | Needs selectable text; scanned PDFs need OCR (stated in the description) |
| /tools/pdf/protect | password protect pdf | encrypt pdf, add password to pdf free | T | B | — |

## Image tools

| URL | Primary (hypothesis) | Secondary / long-tail | Intent | Audience | Notes |
|---|---|---|---|---|---|
| /tools/image/compress | compress image | compress image to 50 kb, 20 kb, 100 kb; reduce photo size in kb; compress jpg | T/P | S, IN, G | Target size is now reported per image, with 20/50/100/200/500 KB presets |
| /tools/image/resize | resize image | resize image to pixels, resize photo for online application | T/P | S, IN | Application guide; no exam-specific presets (requirements vary and change) |
| /tools/image/crop | crop image | crop photo to aspect ratio, crop image online | T | G | — |
| /tools/image/convert | image converter | webp to jpg, png to jpg, convert image to webp | T | G, D | Output is JPG, PNG or WebP only |
| /tools/image/rotate | rotate image | flip image, mirror photo online | T | G | — |
| /tools/image/base64 | image to base64 | image to data uri, base64 encode image | T | D | Overlaps with /tools/developer/base64-converter. Keep this one for **images** and the developer tool for **text and bytes**. |
| /tools/image/background-remover | background remover | remove background from image free, transparent png maker | T | E, G | Product Image Studio also removes backgrounds, but in bulk. This page targets the single-image query. |
| /tools/image/product-image-studio | bulk product image editor | bulk resize product images, ecommerce photo editor, sku rename images | T | E | E-commerce images guide |

## Text tools

| URL | Primary (hypothesis) | Secondary / long-tail | Intent | Audience | Notes |
|---|---|---|---|---|---|
| /tools/text/word-counter | word counter | count words in essay, reading time calculator | T | S | Overlaps with character counter. This page targets **words**, the other targets **characters and limits**. |
| /tools/text/character-counter | character counter | character count with spaces, twitter/sms character limit | T | G | — |
| /tools/text/case-converter | case converter | uppercase to lowercase, title case converter, camelcase converter | T | G, D | — |
| /tools/text/remove-duplicates | remove duplicate lines | remove duplicates from list, dedupe text | T | G | Overlaps with the Data Cleaner. This page is for **lists of lines**; the Data Cleaner is for **spreadsheet rows**. |
| /tools/text/compare | text compare | compare two texts, diff checker online | T | S, G | Overlaps with Code Diff Checker. This page targets **prose and document text**; Code Diff Checker targets **code and patches**. |
| /tools/text/lorem-ipsum | lorem ipsum generator | placeholder text generator, dummy text | T | D | Mock Data Generator targets **structured** test data |

## Calculators

| URL | Primary (hypothesis) | Secondary / long-tail | Intent | Audience | Notes |
|---|---|---|---|---|---|
| /tools/calculators/percentage | percentage calculator | percentage increase calculator, what percent of | T | S, G | — |
| /tools/calculators/age | age calculator | calculate age from date of birth, exact age in days | T | G | — |
| /tools/calculators/bmi | bmi calculator | bmi calculator kg cm, adult bmi | T | G | Screening estimate; no medical claims |
| /tools/calculators/discount | discount calculator | sale price calculator, 20% off plus 10% off | T | G, B | — |
| /tools/calculators/gst | gst calculator | gst calculator india, inclusive gst calculator, cgst sgst igst | T | IN, B | GST guide targets "how to calculate gst" (I) |
| /tools/calculators/loan-emi | emi calculator | loan emi calculator, home loan emi, amortization schedule | T | IN, G | EMI guide targets the formula and worked examples (I) |
| /tools/calculators/date-difference | date difference calculator | days between dates, add days to date | T | G | Overlaps with the Age calculator; that page is for **birth dates** |

## Other

| URL | Primary (hypothesis) | Secondary / long-tail | Intent | Audience | Notes |
|---|---|---|---|---|---|
| /tools/other/qr-generator | qr code generator | wifi qr code, vcard qr code, qr code svg | T | B, G | The barcode studio also makes QR codes for **labels in bulk** |
| /tools/other/password-generator | password generator | strong random password generator | T | G | — |
| /tools/other/password-checker | password strength checker | how strong is my password | T/I | G | — |
| /tools/other/time-converter | time zone converter | ist to utc, ist to est, meeting planner | T | IN, G | Timestamp Converter targets **Unix epoch** queries |

## Data and business

| URL | Primary (hypothesis) | Secondary / long-tail | Intent | Audience | Notes |
|---|---|---|---|---|---|
| /tools/data/excel-csv-cleaner | excel csv data cleaner | remove duplicate rows excel online, clean csv, validate email list | T/P | B | Remove-duplicates guide |
| /tools/business/document-generator | invoice generator | quotation maker, free invoice pdf, proforma invoice, receipt maker | T | B, IN | Quotation guide. GST labels only; no e-invoicing claims. |
| /tools/business/barcode-label-studio | barcode generator | bulk barcode generator from excel, sku label maker, price tag generator | T | B, E | Bulk barcodes guide. No GTIN-assignment claims. |

## Developer tools

Each tool's primary keyword is the head term in its title. Secondary terms are in the registry's `keywords` field, which also feeds the site search.

| URL (/tools/developer/…) | Primary (hypothesis) | Long-tail examples | Notes |
|---|---|---|---|
| json-formatter | json formatter | format json online, json validator, json pretty print | Guide: format and validate JSON |
| json-compare | json compare | json diff, compare two json files | API Response Compare targets **breaking changes** |
| json-to-typescript | json to typescript | json to interface, json to ts type | Guide |
| json-csv-converter | json to csv | csv to json, convert json array to csv | — |
| json-yaml-converter | json to yaml | yaml to json converter | — |
| xml-formatter | xml formatter | xml pretty print, validate xml | — |
| base64-converter | base64 decode | base64 encode online, base64url | See the image/base64 note |
| jwt-decoder | jwt decoder | decode jwt token, jwt expiry checker | Guide; never claims verification |
| url-encoder-decoder | url encode | url decode, percent encoding | — |
| hash-generator | sha256 generator | checksum checker, sha256 file hash | — |
| hmac-generator | hmac generator | hmac sha256 online, webhook signature test | — |
| regex-tester | regex tester | javascript regex tester, test regular expression | — |
| sql-formatter | sql formatter | format sql query, sql beautifier | — |
| html-formatter | html formatter | html beautifier | — |
| css-formatter | css formatter | css minifier, beautify css | — |
| javascript-formatter | javascript formatter | js beautifier, prettier online | — |
| code-diff-checker | code diff checker | compare code online, diff two files | See the Text Compare note |
| markdown-preview | markdown preview | markdown editor online, md to html | — |
| api-response-compare | api response compare | detect breaking changes json | — |
| http-status-codes | http status codes | 429 too many requests, 502 bad gateway meaning | Strong informational long tail, one query per code |
| curl-builder | curl command generator | curl post json example, curl bearer token | — |
| css-unit-converter | px to rem | rem to px, vw converter | — |
| css-gradient-generator | css gradient generator | linear gradient css | — |
| css-box-shadow-generator | box shadow generator | css box shadow | — |
| uuid-generator | uuid generator | uuid v4, uuid v7, bulk uuid | — |
| mock-data-generator | mock data generator | fake json data, test data generator sql | Lorem Ipsum covers **prose** placeholders |
| cron-builder | cron expression generator | cron every 5 minutes, crontab explainer | — |
| timestamp-converter | unix timestamp converter | epoch to date, timestamp to date | See the time-converter note |

## Guides (informational intent)

| Guide | Primary (hypothesis) | Supports tool |
|---|---|---|
| compress-image-to-50kb | compress image to 50 kb | image/compress |
| convert-multiple-images-to-pdf | convert multiple images to one pdf | pdf/from-image |
| remove-image-background-free | remove background from image free | image/background-remover |
| format-and-validate-json | how to format json | developer/json-formatter |
| decode-jwt-token-safely | how to decode jwt | developer/jwt-decoder |
| convert-json-to-typescript-interfaces | json to typescript interface | developer/json-to-typescript |
| remove-duplicate-rows-excel | remove duplicates in excel | data/excel-csv-cleaner |
| create-quotation-online | how to make a quotation | business/document-generator |
| generate-bulk-barcodes-from-excel | generate barcodes from excel | business/barcode-label-studio |
| free-tools-for-small-businesses | free tools for small business | business category |
| prepare-product-images-for-ecommerce | product photo size for ecommerce | image/product-image-studio |
| free-tools-for-developers (rewritten) | free online developer tools | developer category / toolkit |
| first-edition guides (merge, compress PDF, resize for applications, JPG vs PNG vs WebP, GST, EMI, QR, passwords, students, teachers, PDF privacy) | unchanged | as before |

## Cannibalisation risks to monitor in Search Console

1. **Category vs guide for the same head term.** "Free online developer tools" could be served by `/categories/developer`, `/tools/developer/toolkit` or the developer guide. Each is aimed at a different intent: browse, use and read. If Search Console shows them swapping for the same query, make the guide's title more specific, for example "…for API debugging".
2. **Image Compressor vs the "compress image to 50 KB" guide.** This is expected: the guide answers "how", the tool answers "do". If the guide outranks the tool for transactional queries, add a prominent "open the tool" link near the top of the guide.
3. **Overlapping tool pairs.** Base64 (image vs developer), Text Compare vs Code Diff, Remove Duplicate Lines vs Data Cleaner, Time Converter vs Timestamp Converter. Titles and descriptions now state each page's scope. Watch for one URL ranking for the other's queries.
4. **GST calculator, GST guide and `/tools/india`.** These three pages share "GST" terms. The page types differ (tool, how-to, hub), which is normally fine.
