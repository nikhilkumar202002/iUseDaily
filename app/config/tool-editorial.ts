import { developerToolContent } from "./developer-tool-content";
import { developerPath, developerTools } from "./developer-tools";

type ToolEditorial = {
  example: string;
  limitation: string;
  nextTool?: { href: string; label: string };
  links?: { href: string; label: string }[];
  comparison?: { before: string; after: string };
};

const developerExamples: Record<string, Pick<ToolEditorial, "comparison" | "links">> = {
  "json-formatter": {
    comparison: {
      before: '{"orderId":9007199254740993,"items":[{"sku":"00123","qty":2}],"status":"draft"}',
      after: '{\n  "orderId": 9007199254740993,\n  "items": [\n    {\n      "sku": "00123",\n      "qty": 2\n    }\n  ],\n  "status": "draft"\n}',
    },
    links: [{ href: developerPath("json-compare"), label: "Compare two versions of the JSON response" }],
  },
  "jwt-decoder": {
    comparison: {
      before: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.…",
      after: 'alg: HS256\nsub: demo-user\nexp: 2025-12-06T06:46:40.000Z\nSignature: unverified',
    },
    links: [
      { href: developerPath("timestamp-converter"), label: "Compare an expiry timestamp in two time zones" },
      { href: "/guides/decode-jwt-token-safely", label: "Learn how to read JWT claims safely" },
    ],
  },
  "css-formatter": {
    comparison: {
      before: ".card{display:grid;gap:1rem}",
      after: ".card {\n  display: grid;\n  gap: 1rem;\n}",
    },
    links: [{ href: developerPath("code-diff-checker"), label: "Review the stylesheet changes side by side" }],
  },
};

export const toolEditorial: Record<string, ToolEditorial> = {
  "/tools/business/barcode-label-studio": {
    example: "In Bulk from spreadsheet, load the two sample products. Their Code 128 barcode values match SKUs 00123 and 00456. Confirm the column mapping, generate three label copies and review the PDF sheet. Print it at Actual size to check spacing and scan a proof.",
    limitation: "A valid check digit does not assign or confirm GTIN ownership. Scan results depend on the printer, media, dimensions and scanner. A shipping reference label serves internal workflows.",
    nextTool: { href: "/tools/data/excel-csv-cleaner", label: "Clean duplicate inventory rows before importing" },
    links: [{ href: "/guides/generate-bulk-barcodes-from-excel", label: "Walk through a bulk label print job" }],
  },
  "/tools/business/document-generator": {
    example: "Load the sample quotation for two notebooks and one pack of cable ties. The sample line items total $11.25 before any adjustments. Download the quotation PDF and check its validity date. For a practice invoice, switch the document type, give it a different number and check the due date before exporting again.",
    limitation: "Confirm document numbering, tax rates, shipping treatment and required fields for your jurisdiction. Currency selection does not convert amounts. PDF font coverage focuses on Latin and Devanagari.",
    links: [
      { href: "/tools/data/excel-csv-cleaner", label: "Clean product rows before importing line items" },
      { href: "/tools/pdf/compress", label: "Compare sizes if a finished PDF exceeds an attachment limit" },
      { href: "/guides/create-quotation-online", label: "Follow the quotation-to-invoice workflow" },
    ],
  },
  "/tools/data/excel-csv-cleaner": {
    example: "Load the synthetic inventory. SKU 00123 appears at two prices, so whole-row matching keeps both rows. Use Remove duplicate rows with SKU as the key and keep the first occurrence to retain the $4.50 record. Preview the change and export two product rows. XLSX keeps 00123 as text.",
    limitation: "Select one worksheet to clean and export. CSV and TSV contain plain text. Check date formats and ambiguous comparison keys before using the result.",
    links: [
      { href: "/tools/business/barcode-label-studio", label: "Turn cleaned SKUs into printable product labels" },
      { href: developerPath("json-csv-converter"), label: "Convert tabular data between CSV and JSON" },
      { href: "/guides/remove-duplicate-rows-excel", label: "Choose the right worksheet duplicate rule" },
    ],
  },
  "/tools/pdf/merge": {
    example: "For a submission with a one-page cover, eight-page report and two-page appendix, arrange the three files in that order. The combined PDF should contain 11 pages, with the appendix starting on page 10. Optional bookmarks point to the first page of each source.",
    limitation: "Supply readable, unencrypted PDFs. The tool copies pages. Open the download and verify any links, forms and accessibility features that you need.",
  },
  "/tools/pdf/split": {
    example: "If an assignment requires pages 2–4 and page 7, enter 2-4,7 in the page selection field. Check the preview and choose the splitting mode that matches whether the recipient expects a combined extract or separate files.",
    limitation: "Page numbers refer to their position in the file. Printed page labels can differ. The source PDF must be readable and unencrypted.",
  },
  "/tools/pdf/compress": {
    example: "Optimize the sample text PDF and then the sample scan PDF with the Basic profile. Both contain the same two pages, but the scan stores the text as images. Compare the original and output sizes for each. Open the results at full size and check the reference code and small print before choosing which file to keep.",
    limitation: "The optimizer packs PDF objects into compressed streams. It does not recompress or downsample embedded images. A PDF can get larger, especially when the input is already optimized.",
    nextTool: { href: "/tools/pdf/split", label: "Extract the required PDF pages" },
    links: [
      { href: "/tools/image/compress", label: "Reduce the size of the original scan images" },
      { href: "/tools/pdf/from-image", label: "Rebuild the PDF from the smaller images" },
      { href: "/guides/compress-pdf-for-applications", label: "Check a PDF against an application size limit" },
    ],
  },
  "/tools/pdf/rotate": {
    example: "For a portrait scan with sideways pages 3 and 7, rotate only those pages by 90° in the appropriate direction. Reopen the download and confirm the remaining pages still face the right way.",
    limitation: "Rotation changes a page’s orientation. It does not straighten a skewed scan, recognize text or improve scan resolution.",
  },
  "/tools/pdf/to-image": {
    example: "Export one selected page as PNG when you need a slide preview with sharp text. For several photographic pages, compare a JPEG export at a modest resolution before rendering the entire PDF.",
    limitation: "Each exported image is a raster rendering. Interactive fields, hyperlinks and selectable text do not become interactive in PNG or JPG. High resolution raises memory use.",
  },
  "/tools/pdf/from-image": {
    example: "Load the sample JPG cover and PNG supporting page. Reverse the order, then sort by filename to put the cover first again. Use A4 and Fit to page. Open the two-page PDF and verify the DEMO-042 reference and small print before checking the download size.",
    limitation: "This creates image-only pages without searchable text. Animated PNG or WebP is treated as a still image. Large batches use more memory, especially when several images need re-encoding.",
    nextTool: { href: "/tools/pdf/merge", label: "Merge the new PDF with existing documents" },
    links: [
      { href: "/tools/image/compress", label: "Compress source images before building the PDF" },
      { href: "/tools/pdf/compress", label: "Compare the PDF size after structural optimization" },
      { href: "/guides/convert-multiple-images-to-pdf", label: "Follow the multiple-image PDF guide" },
    ],
  },
  "/tools/pdf/to-text": {
    example: "Select only the pages of a digital report that contain the passage you need. Compare the extracted text against the original, especially where columns, footnotes or hyphenated words meet.",
    limitation: "Extraction reads existing PDF text. Image-only scans need OCR. Reading order and line breaks depend on how the PDF encodes its text.",
  },
  "/tools/pdf/protect": {
    example: "Set an opening password on an authorized unencrypted copy and choose AES-256 when the destination reader supports it. Open the downloaded PDF to verify the password prompt and keep the original separately.",
    limitation: "Legacy RC4 is for compatibility and is weaker than AES-256. PDF reader support for permissions varies. Share opening passwords through a separate approved channel.",
  },
  "/tools/image/product-image-studio": {
    example: "Prepare four photos for one shoe listing. Set a 1,200 px square canvas, choose common padding and name each angle in the CSV. Process one photo to check the crop, then process your selection and download the ZIP.",
    limitation: "Review every export for edge detail, measured size and the rules for its destination. Large batches use more browser memory, especially when they contain high-resolution PNGs or use AI.",
  },
  "/tools/image/background-remover": {
    example: "For a product listing, photograph a shoe against a plain background with room around the edges. Remove the background, zoom in around the laces and download the transparent PNG to place it over the listing design. Choose white if the marketplace requires an opaque background.",
    limitation: "The first run downloads model and runtime assets. Compatible browsers preserve image dimensions within the displayed upload limits. The model can miss or soften fine details in hair, fur and transparent materials.",
    nextTool: { href: "/tools/image/product-image-studio", label: "Prepare a batch of product photos" },
  },
  "/tools/image/compress": {
    example: "Load the sample JPG cover and make a 50 KB practice export. Record the original and resulting sizes and inspect the reference code and small print. If the output is above target, try smaller maximum dimensions and repeat the readability check.",
    limitation: "The target is best effort. PNG uses lossless encoding, so lowering quality only helps lossy outputs. Size depends on the image, dimensions and browser support.",
    nextTool: { href: "/tools/image/resize", label: "Set the exact pixel dimensions first" },
    links: [
      { href: "/tools/pdf/from-image", label: "Combine the prepared images into one PDF" },
      { href: "/tools/pdf/compress", label: "Optimize a finished PDF and compare sizes" },
      { href: "/guides/compress-image-to-50kb", label: "Work through a 50 KB application example" },
    ],
  },
  "/tools/image/resize": {
    example: "A 2400 × 1600 image scales to 1200 × 800 with aspect-ratio lock. For a 400 × 400 profile image, crop a square first if you want to avoid stretching.",
    limitation: "Upscaling adds pixels without restoring detail. Large decoded images can exceed browser memory even when the source file is small.",
  },
  "/tools/image/crop": {
    example: "For a square avatar, choose the square aspect ratio and move the crop to center the subject. Inspect the crop preview before selecting a PNG, WebP or JPEG export.",
    limitation: "Cropping removes areas outside the selection. JPEG fills transparent areas with a background. Keep the source if you might need a different composition.",
  },
  "/tools/image/convert": {
    example: "Convert a transparent logo to PNG or WebP, or export a photograph to JPEG for a destination that requires it. For JPEG, choose a background color when converting a transparent image.",
    limitation: "Supported input types include JPG, PNG, WebP, BMP and GIF. Exports are JPEG, PNG or WebP where supported. GIF conversion produces a still image.",
  },
  "/tools/image/rotate": {
    example: "Rotate a sideways photo by 90° and inspect its new width and height. Flip it only if the content is actually mirrored. Read any visible lettering before you save.",
    limitation: "Canvas re-encodes the output. Arbitrary angles can create empty edges or change output dimensions, depending on the canvas setting.",
  },
  "/tools/image/base64": {
    example: "Encode a small sample icon as a data URL to test a standalone HTML fixture. Use the raw Base64 option when the consuming API expects the data without a MIME prefix.",
    limitation: "Base64 represents binary bytes as text and usually makes the payload around one third larger before transport compression. Use separate image files for larger assets.",
  },
  "/tools/text/word-counter": {
    example: "For a 500-word assignment, paste the main text first and count the bibliography separately if your institution excludes it. Compare the total with the final submission editor.",
    limitation: "Hyphenation, punctuation and languages without spaces can produce counts that differ from other applications.",
  },
  "/tools/text/character-counter": {
    example: "Paste a draft caption, compare the counts with and without spaces, and check the final copy in the destination field. Emoji and line breaks are good test cases for a strict limit.",
    limitation: "A destination may count Unicode characters, code units, graphemes or bytes differently. Verify the number that the receiving platform uses.",
  },
  "/tools/text/case-converter": {
    example: "Use sentence case for a short note or snake case for a sample identifier. Copy the output into a new location and review any names or acronyms before replacing the original.",
    limitation: "Case rules for product names, abbreviations and some languages depend on context. Check those parts by hand after conversion.",
  },
  "/tools/text/remove-duplicates": {
    example: "Paste a list of labels with one entry per line and leave the original ordering option on if the order matters. For labels that differ only by casing or spaces, choose whether the matcher should treat them as equivalent.",
    limitation: "Matching settings can collapse entries that have different meanings. Review the removed and retained items before replacing a source list.",
  },
  "/tools/text/compare": {
    example: "Compare two paragraphs with word-level highlighting when you need to spot an altered phrase. Use line-level comparison for structured text, keeping whitespace significant when it affects the format.",
    limitation: "The tool compares text differences. It does not decide whether two documents mean the same thing or validate a file format.",
  },
  "/tools/text/lorem-ipsum": {
    example: "Generate three paragraphs for a draft article layout, then generate a short sentence for the mobile preview. Check the design again with actual content before release.",
    limitation: "Placeholder text does not test the longest real titles, names or URLs. Use representative editable content to check wrapping and overflow.",
  },
  "/tools/calculators/age": {
    example: "From 15 June 2000 to 15 December 2026, the calendar age is 26 years and 6 months. Use an explicit reference date when comparing records instead of relying on today’s date.",
    limitation: "A program may apply its own eligibility cutoff or leap-day convention. Confirm the rules of the authority using the result.",
  },
  "/tools/calculators/bmi": {
    example: "A weight of 70 kg and a height of 1.75 m give 70 ÷ 1.75² ≈ 22.9 kg/m², displayed to one decimal place.",
    limitation: "BMI is a general screening measure and is not a medical diagnosis. Adult categories have limited applicability to children, pregnancy and some individuals.",
  },
  "/tools/calculators/date-difference": {
    example: "From 1 June to 8 June is a seven-day elapsed interval. If you need to count both dates on a booking or event list, use the inclusive option where appropriate.",
    limitation: "This is calendar arithmetic. Rules for working days, regional holidays and exact elapsed hours may differ.",
  },
  "/tools/calculators/discount": {
    example: "An item priced at ₹2,000 discounted by 15% costs ₹1,700 before any other charges. An additional 10% off the reduced price gives ₹1,530, which is a 23.5% total discount.",
    limitation: "Sequential discounts apply to the new price each time. Check the seller’s tax, shipping and currency rounding separately.",
  },
  "/tools/calculators/gst": {
    example: "For an illustrative 18% rate, ₹1,000 before tax becomes ₹1,180. To find the pre-tax value from an inclusive ₹1,180, divide by 1.18 and subtract the result from the total to get the tax.",
    limitation: "Verify the applicable GST rate and place of supply. The calculator applies your chosen rate and structure and does not determine tax treatment.",
  },
  "/tools/calculators/loan-emi": {
    example: "A fixed ₹120,000 loan at 12% per year over 12 months gives approximately ₹10,662 per month before fees. The calculation applies the monthly rate of 0.01 to a reducing principal balance.",
    limitation: "Payments are estimates. Actual amounts can differ because of lender fees, rate changes, dates and rounding. Check the lender’s repayment schedule.",
  },
  "/tools/calculators/percentage": {
    example: "A score of 42 out of 50 is (42 ÷ 50) × 100 = 84%. Use change mode to compare two amounts instead. A rise from 80 to 100 is 25% because the starting amount is 80.",
    limitation: "Percentage change needs a nonzero starting value. Calculate before rounding if the result will feed another calculation.",
  },
  "/tools/other/password-checker": {
    example: "Compare invented samples to see how a longer, less predictable composition can change the score. Leave active account passwords out of the exercise.",
    limitation: "An estimate depends on heuristics and assumptions about guessing. It cannot confirm breach history or predict an actual time to compromise.",
  },
  "/tools/other/password-generator": {
    example: "Check an account’s accepted length and character rules, generate one unique password and save it in your password manager. Avoid using the same exported password for multiple accounts.",
    limitation: "Generation uses Web Crypto when supported. A strong password still needs safe storage, and an account can benefit from a second factor.",
  },
  "/tools/other/qr-generator": {
    example: "Choose Website URL for a public menu, generate the code and check that a phone scanner opens the intended address. Download PNG for a raster asset or SVG for a design workflow that supports it.",
    limitation: "Static codes encode their contents directly. Scan a printed proof, and keep private Wi‑Fi credentials and contact data out of codes meant for public distribution.",
  },
  "/tools/other/time-converter": {
    example: "Use the actual meeting date when converting 9:00 a.m. between cities. A destination may be on the next day, and the offset can change if either location observes daylight saving time.",
    limitation: "Some local times are skipped or occur twice during clock changes. Review the tool’s ambiguity message, then share the destination date, time and zone together.",
  },
  ...Object.fromEntries(developerTools.map(({ id, slug }) => [developerPath(slug), {
    example: developerToolContent[id].example, limitation: developerToolContent[id].limitation, ...developerExamples[id],
  }])),
};
