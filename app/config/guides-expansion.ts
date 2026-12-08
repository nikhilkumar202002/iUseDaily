import type { Guide } from "./guides";

/**
 * Guides for the image, data, business and developer tools added after the
 * first edition. Every step describes behaviour that exists in the linked tool;
 * limits quoted here come from the tool's own validation.
 */
const published = "2026-12-06";
const workflowRevision = "2026-12-08";

export const expansionGuides: Guide[] = [
  {
    slug: "compress-image-to-50kb",
    title: "How to Compress an Image to 50 KB Online",
    seoTitle: "Compress an Image to 50 KB Online – Guide",
    category: "Image editing",
    description: "Set a 50 KB target for a JPG, PNG or WebP photo, check its actual size, and adjust dimensions or format when the first result is too large.",
    published,
    updated: workflowRevision,
    tools: ["/tools/image/compress", "/tools/image/resize", "/tools/image/crop", "/tools/image/convert"],
    sections: [
      {
        title: "Why 50 KB is harder than it sounds",
        body: [
          "File size depends on two things: how many pixels the image has and how much detail each pixel carries. A 4000 × 3000 phone photo has 12 million pixels. Even at low JPEG quality it is usually several hundred kilobytes, so lowering quality alone rarely reaches 50 KB. Reducing the pixel dimensions first is what makes small targets possible.",
          "Check the portal’s pixel dimensions and format as well as its file size. For example, if an application asks for a 200 × 230 JPG and a maximum of 50 KB, crop to that ratio first, then resize and check that the saved file meets both limits.",
        ],
      },
      {
        title: "Step by step",
        body: ["The Image Compressor runs in your browser, so the photo is not uploaded."],
        ordered: true,
        list: [
          "If the form specifies an aspect ratio, crop the photo first with Image Cropper so the subject is framed correctly.",
          "Open Image Compressor and add the photo. JPG, PNG and WebP files are accepted.",
          "Choose JPG or WebP output. PNG is lossless and has no quality setting, so it cannot be squeezed by lowering quality.",
          "Untick Maintain Original Dimensions and enter a maximum width and height. Use the form’s required size if it has one; otherwise try about 800 px on the longest side.",
          "Turn on Target Max Size Limit and select the 50 KB preset (20 KB, 100 KB, 200 KB and 500 KB are also available).",
          "Compress, then read the badge on the result. “Within 50 KB target” means the file fits. “Above 50 KB target” means it did not, even at the lowest quality tried.",
          "Open the preview at 100% zoom and check faces, text and signatures before you download.",
        ],
      },
      {
        title: "If the result is still above the target",
        body: [
          "The compressor searches for the highest quality that fits and then reports honestly when nothing fits. When that happens, lower the maximum width and height and run it again. Halving both dimensions roughly quarters the number of pixels, which usually has a bigger effect than any quality change.",
          "Busy backgrounds, noise from low-light photos and fine patterns compress poorly. A plain, evenly lit background helps. Very small targets such as 10 KB are realistic only for small dimensions.",
        ],
      },
      {
        title: "Common mistakes",
        body: [],
        list: [
          "Keeping PNG output for a photograph. PNG is the right format for screenshots and transparency, but photos are far larger as PNG than as JPG or WebP.",
          "Uploading WebP to a form that accepts only JPG. Check the accepted formats as well as the size.",
          "Confusing KB and MB, or kB (1,000 bytes) with KiB (1,024 bytes). The compressor uses 1 KB = 1,024 bytes; if a portal is strict, aim slightly below its limit.",
          "Overwriting the original. Keep the full-resolution photo in case the requirements change.",
        ],
      },
    ],
    faqs: [
      ["Can every image be compressed to exactly 50 KB?", "No. The tool aims for the largest file that does not exceed the target and tells you when it cannot get there. Reducing the dimensions is the reliable way to reach small sizes."],
      ["Does the compressor upload my photo?", "No. Decoding, resizing and encoding happen in your browser, and the download is created on your device."],
      ["Will the photo look worse?", "At small targets, some softening is unavoidable. Compare the preview at 100% and use the largest dimensions that still fit if detail matters."],
    ],
  },
  {
    slug: "convert-multiple-images-to-pdf",
    title: "How to Convert Multiple Images into One PDF",
    seoTitle: "Convert Multiple Images into One PDF – Guide",
    category: "PDF workflows",
    description: "Combine JPG, PNG and WebP photos or scans into a single PDF in the right order, with a consistent page size and margins.",
    published,
    updated: workflowRevision,
    tools: ["/tools/pdf/from-image", "/tools/image/rotate", "/tools/image/crop", "/tools/pdf/compress", "/tools/pdf/merge"],
    sections: [
      {
        title: "Before you start",
        body: [
          "JPG and JPEG are two filename extensions for the same image format. You can convert either without installing software. For a multi-page upload, name the images 01-front.jpg and 02-back.jpg so Sort by name puts them in the intended order.",
          "Crop away table edges and fingers from phone scans first. Each image becomes one PDF page, so whatever is in the image appears on the page.",
        ],
      },
      {
        title: "Step by step",
        body: [],
        ordered: true,
        list: [
          "Open Image to PDF and add up to 30 JPG, PNG or WebP images (25 MB per file, 60 MB in total). You can mix formats.",
          "Put the pages in order by dragging the handles, using Move up and Move down, sorting by file name or reversing the list.",
          "Rotate any sideways image with the page’s rotate control.",
          "Choose a page size: A4 (the default), A3, A5, US Letter, US Legal or the original image dimensions.",
          "Choose the orientation (Auto per image, Portrait or Landscape), the margins and how each image fits: Fit to page, Fill page (crop) or Original size.",
          "Pick an image quality level, create the PDF and download it.",
          "Open the PDF and check the page count and order before you send it.",
        ],
      },
      {
        title: "Choosing settings for common situations",
        body: [
          "For documents such as certificates or receipts, use A4 or US Letter, Portrait, Fit to page and Small margins. The whole document stays visible and prints at a familiar size.",
          "For photo albums or presentations, Auto orientation keeps landscape photos landscape. Fill page removes white borders but crops the edges, so check that nothing important is cut off.",
          "If the PDF is too large for an upload limit, choose a lower quality level and create it again, or reduce the image dimensions before converting. Compress PDF optimises the PDF structure but does not recompress the images inside it.",
        ],
      },
      {
        title: "Limitations",
        body: ["The PDF contains images of your pages, not searchable text. Very large images are limited to 20 megapixels each, so resize panoramas or high-resolution scans first. To add an existing PDF to the result, create the image PDF first and then combine both files with Merge PDF."],
      },
    ],
    faqs: [
      ["Can I mix JPG and PNG images in one PDF?", "Yes. Select JPG, PNG and WebP files together. Each image becomes one page in the order you set."],
      ["Are my images uploaded?", "No. The PDF is generated in your browser and downloaded to your device."],
      ["How do I make the text in the PDF searchable?", "Image to PDF does not perform OCR. Use OCR software if you need selectable text."],
    ],
  },
  {
    slug: "remove-image-background-free",
    title: "How to Remove an Image Background for Free",
    seoTitle: "Remove an Image Background for Free – Guide",
    category: "Image editing",
    description: "Cut out a product, portrait or logo, download a transparent PNG or add a solid colour, and check the edges before you publish.",
    published,
    updated: workflowRevision,
    tools: ["/tools/image/background-remover", "/tools/image/product-image-studio", "/tools/image/crop", "/tools/image/compress"],
    sections: [
      {
        title: "How the background remover works",
        body: [
          "Background Remover uses an AI segmentation model that runs on your device. The first time you use it, your browser downloads the model and runtime files from iUseDaily. After that, the image is analysed locally and is not uploaded.",
          "The model looks for the main subject. It works best when the subject is clearly separated from the background: a product on a table, a person against a wall or a logo on a plain colour.",
        ],
      },
      {
        title: "Step by step",
        body: [],
        ordered: true,
        list: [
          "Open Background Remover and drop, browse for or paste a JPG, PNG or WebP image (up to 15 MB and 5,000 px on the longest side).",
          "Select Remove background. The first run takes longer while the model loads.",
          "Compare the result with the original, zooming in on edges such as hair, fur and thin parts of a product.",
          "Download the transparent PNG, or choose white, black, brand blue, a custom colour or another image as the new background and download that version.",
        ],
      },
      {
        title: "Getting cleaner edges",
        body: [
          "Start from the largest, sharpest photo you have and crop it so that the subject fills most of the frame. Strong contrast between subject and background helps more than anything else.",
          "Glass, reflections, smoke and fine hair are hard to segment. If you start from a PNG with a solid background, inspect the exported transparent PNG on both a light and a dark surface. A white preview by itself does not tell you whether the background is transparent.",
        ],
      },
      {
        title: "Processing many product photos",
        body: ["For a catalogue, Bulk Product Image Studio can remove backgrounds from up to 20 images, place them on a uniform canvas, add padding and export a ZIP with SKU-based file names."],
      },
    ],
    faqs: [
      ["Is the background remover free?", "Yes. You can remove backgrounds and download PNG files without an account or payment."],
      ["Why is the result a PNG?", "PNG supports transparency. JPG cannot store transparent areas, so it would fill them with a solid colour."],
      ["Is my photo sent to a server?", "No. Only the model and runtime files are downloaded; the image itself is processed on your device."],
    ],
  },
  {
    slug: "format-and-validate-json",
    title: "How to Format and Validate JSON Online",
    seoTitle: "Format and Validate JSON Online – Guide",
    category: "Developer workflows",
    description: "Pretty-print or minify JSON, find the exact line of a syntax error, and avoid silent problems such as duplicate keys and rounded large numbers.",
    published,
    updated: workflowRevision,
    tools: ["/tools/developer/json-formatter", "/tools/developer/json-compare", "/tools/developer/json-to-typescript", "/tools/developer/json-yaml-converter"],
    sections: [
      {
        title: "Step by step",
        body: [],
        ordered: true,
        list: [
          "Open JSON Formatter and paste JSON, import a .json file (up to 5 MB) or load the sample.",
          "Read the status line. Valid JSON is formatted immediately; invalid JSON shows the line and column of the first error, and the editor marks that position.",
          "Choose 2 spaces, 4 spaces, tabs or Minify. Turn on Sort object keys if you want stable, comparable output.",
          "Switch to Tree view to explore nested objects, or search keys and values to find a field by name.",
          "Copy the result or download it as formatted.json or formatted.min.json.",
        ],
      },
      {
        title: "Find and fix invalid JSON",
        body: ["Start at the first reported line and column. For example, change {\"active\": true,} to {\"active\": true}, then validate again. One syntax error can prevent the formatter from reaching later lines."],
        list: [
          "A trailing comma after the last item in an object or array.",
          "Single quotes instead of double quotes around strings or keys.",
          "Comments (// or /* */), which are not part of standard JSON.",
          "Unquoted keys, as in {name: \"Asha\"}.",
          "NaN, Infinity or undefined, which JSON cannot represent.",
        ],
      },
      {
        title: "Problems that validation alone does not catch",
        body: [
          "Duplicate keys are technically allowed by the JSON grammar, but most parsers keep only the last value, so data can disappear silently. The formatter keeps every member and lists the duplicates.",
          "Large integers such as order IDs above 9,007,199,254,740,991 lose precision when parsed by JavaScript’s JSON.parse. The formatter keeps the original digits and warns you, which is useful when an ID looks different in your application than in the raw response.",
        ],
      },
      {
        title: "Privacy",
        body: ["Parsing and formatting run in your browser. The JSON is not uploaded, saved or added to the page address. Still, avoid pasting production secrets into any web page, and remove tokens and personal data from samples you share."],
      },
    ],
    faqs: [
      ["Does the formatter accept JSON5 or comments?", "No. It validates against the JSON standard (RFC 8259) and reports comments and trailing commas as errors."],
      ["Will minifying change my data?", "No. Minifying removes whitespace only. Numbers and strings are kept exactly as written."],
      ["How do I compare two JSON files?", "Use JSON Compare, which compares structure rather than text, so key order and indentation do not count as differences."],
    ],
  },
  {
    slug: "decode-jwt-token-safely",
    title: "How to Decode a JWT Token Safely",
    seoTitle: "Decode a JWT Token Safely – Guide",
    category: "Developer workflows",
    description: "Read a JSON Web Token’s header and claims, check expiry and audience, and understand why decoding a token is not the same as verifying it.",
    published,
    tools: ["/tools/developer/jwt-decoder", "/tools/developer/timestamp-converter", "/tools/developer/base64-converter", "/tools/developer/json-formatter"],
    sections: [
      {
        title: "What a JWT contains",
        body: [
          "A signed JWT has three Base64URL-encoded parts separated by dots: a header (the algorithm and key ID), a payload (the claims) and a signature. The header and payload are encoded, not encrypted, so anyone holding the token can read them.",
          "That is why decoding is useful for debugging and why tokens should never carry secrets in their claims.",
        ],
      },
      {
        title: "Step by step",
        body: [],
        ordered: true,
        list: [
          "Open JWT Decoder and paste the token. A leading “Bearer ” prefix is removed automatically.",
          "Read the header: alg should be the algorithm your server expects, such as RS256 or HS256.",
          "Read the claims. iat, nbf and exp are shown as dates, and the status tells you whether the token is expired or not yet valid.",
          "Check iss (who issued the token), aud (who it is for) and sub (whom it describes) against what your API expects.",
          "Review the warnings, for example alg “none”, or exp values that look like milliseconds instead of seconds.",
        ],
      },
      {
        title: "Decoding is not verification",
        body: [
          "The decoder does not check the signature, and it says so on every result. A token with a convincing payload can still be forged or tampered with. Your server must verify the signature with the correct key, reject the none algorithm and check exp, nbf, iss and aud before trusting any claim.",
          "If a token is encrypted (a JWE, which has five parts), its payload cannot be read without the key; the decoder identifies it instead of guessing.",
        ],
      },
      {
        title: "Handling tokens safely",
        body: ["Tokens are credentials. The decoder runs in your browser and does not store the token or add it to the address bar, but you should still prefer test or expired tokens when debugging, and never paste a live production token into a tool or a chat you do not control."],
      },
    ],
    faqs: [
      ["Why does my token show as expired?", "exp is a Unix time in seconds. Compare it with the current time in the Unix Timestamp Converter, and check that the issuing server’s clock is correct."],
      ["Can the decoder tell me whether the token is valid?", "It can tell you whether it is expired or not yet valid by its claims. Only your server, with the signing key, can tell you whether the signature is genuine."],
    ],
  },
  {
    slug: "convert-json-to-typescript-interfaces",
    title: "How to Convert JSON into TypeScript Interfaces",
    seoTitle: "Convert JSON to TypeScript Interfaces – Guide",
    category: "Developer workflows",
    description: "Generate TypeScript interfaces or type aliases from an API response, understand how optional fields and unions are inferred, and review the output.",
    published,
    tools: ["/tools/developer/json-to-typescript", "/tools/developer/json-formatter", "/tools/developer/api-response-compare", "/tools/developer/mock-data-generator"],
    sections: [
      {
        title: "Choose a good sample",
        body: [
          "The generator can only describe what it sees. Use a real response that includes as many variations as possible: an array with several items, optional fields present in some items and absent in others, and nulls where the API returns them.",
          "If you only have a single object, the generator cannot know which properties are optional, so it marks them all as required.",
        ],
      },
      {
        title: "Step by step",
        body: [],
        ordered: true,
        list: [
          "Open JSON to TypeScript and paste the JSON sample.",
          "Name the root type, for example Order or ProductList.",
          "Choose interfaces or type aliases, and optionally readonly properties, all-optional properties and exported declarations.",
          "Review the output. Nested objects become separate named declarations, arrays of mixed objects are merged, and differing types become unions such as number | null.",
          "Copy the declarations or download them as a .ts file.",
        ],
      },
      {
        title: "Review before committing",
        body: [
          "Treat the output as a first draft. Check it against the API documentation: fields that never appear in your sample are missing, and a field that happens to be a number in the sample might also be a string in other responses.",
          "Empty arrays become unknown[] because the item type cannot be inferred. Large integers are typed as number, so consider string types for IDs that exceed JavaScript’s safe integer range.",
        ],
      },
    ],
    faqs: [
      ["Interface or type alias?", "Both describe object shapes. Interfaces can be extended and merged, while type aliases also support unions and mapped types. Follow your project’s convention."],
      ["Does this validate data at runtime?", "No. TypeScript types disappear when the code is compiled. Use a runtime validation library if you need to check responses as they arrive."],
    ],
  },
  {
    slug: "remove-duplicate-rows-excel",
    title: "How to Remove Duplicate Records from Excel or CSV",
    seoTitle: "Remove Duplicate Rows from Excel or CSV – Guide",
    category: "Business and data",
    description: "Find and remove duplicate rows from an Excel or CSV file using whole rows or key columns, preview the result and keep identifiers such as 00123 intact.",
    published,
    tools: ["/tools/data/excel-csv-cleaner", "/tools/text/remove-duplicates", "/tools/developer/json-csv-converter"],
    sections: [
      {
        title: "Decide what “duplicate” means",
        body: [
          "Two rows can be exact copies, or they can describe the same customer with small differences, such as a different phone number. Decide which columns identify a record. An email address, customer ID or SKU is usually a better key than a name.",
          "Also decide which occurrence to keep: the first (often the oldest) or the last (often the most recent).",
        ],
      },
      {
        title: "Step by step",
        body: [],
        ordered: true,
        list: [
          "Open Excel & CSV Data Cleaner and drop an XLSX, CSV or TSV file, or paste tabular data. Files can be up to 5 MB with up to 10,000 rows and 80 columns.",
          "Select the worksheet and the header row.",
          "Choose duplicate removal and compare entire rows or select key columns such as Email.",
          "Choose which occurrence to keep and review the preview of rows that would be removed.",
          "Apply the change and export all rows, filtered rows or a selection, together with a separate cleaning report if you need an audit trail.",
        ],
      },
      {
        title: "Common mistakes",
        body: [],
        list: [
          "Removing duplicates before trimming spaces or normalising case. “asha@example.com ” and “Asha@example.com” may be the same person; clean those columns first.",
          "Opening a cleaned CSV in a spreadsheet that converts 00123 to 123. Export XLSX, or import the CSV with identifier columns set to text.",
          "Deleting the only copy of the original file. Keep it until you have checked the result.",
        ],
      },
      {
        title: "Limitations",
        body: ["The cleaner works on one worksheet at a time. Formulas, macros and external links are never executed; the importer reads cached values. For a simple pasted list rather than a table, Remove Duplicate Lines is quicker."],
      },
    ],
    faqs: [
      ["Is my spreadsheet uploaded?", "No. The file is read and cleaned in your browser, and the export is created on your device."],
      ["Can it find near-duplicates such as misspelled names?", "It matches values exactly after the cleaning options you apply. It does not perform fuzzy matching."],
    ],
  },
  {
    slug: "create-quotation-online",
    title: "How to Create a Professional Quotation Online",
    seoTitle: "Create a Professional Quotation Online – Guide",
    category: "Business and data",
    description: "Prepare a clear quotation PDF with line items, discounts, taxes and a validity date, then reuse your company details for the next one.",
    published,
    tools: ["/tools/business/document-generator", "/tools/calculators/gst", "/tools/calculators/discount"],
    sections: [
      {
        title: "What a good quotation includes",
        body: ["A quotation is an offer, not a demand for payment. Customers compare quotations, so make it easy to read and hard to misunderstand:"],
        list: [
          "Your business name, contact details and, where applicable, your tax registration number.",
          "The customer’s name and address.",
          "A quotation number, issue date and validity date.",
          "Line items with clear descriptions, quantities, unit prices, discounts and taxes.",
          "Payment and delivery terms, and any assumptions or exclusions.",
        ],
      },
      {
        title: "Step by step",
        body: [],
        ordered: true,
        list: [
          "Open Business Document Generator and choose Quotation.",
          "Enter your company details, logo and optional signature. Save them as a company profile in this browser if you will create more documents.",
          "Add the customer, the quotation number, the issue date and the validity date.",
          "Add line items. Apply line discounts, a document discount and the tax method and rates that apply to you.",
          "Add payment terms, delivery terms and notes.",
          "Choose the Minimal, Modern or Corporate template, a brand colour and A4, A5 or US Letter paper.",
          "Review every page of the preview, then download the PDF or print it.",
        ],
      },
      {
        title: "How totals are calculated",
        body: ["Line discounts apply first. A document discount is then spread across the discounted lines. Tax is either added to exclusive prices or extracted from inclusive prices, depending on the method you choose. Charges and rounding apply after tax. Check one line by hand the first time so you know the totals match your expectations."],
      },
      {
        title: "Limitations",
        body: ["The generator does not decide which tax rates apply or how documents must be numbered in your jurisdiction; confirm those with your accountant. Choosing a currency changes the symbol and decimal places, not the amounts. When the customer accepts, create an invoice from the same details rather than editing the quotation PDF."],
      },
    ],
    faqs: [
      ["Is my business data stored?", "Only if you choose to save a draft or company profile in this browser. You can also export an editable JSON backup. Keep backups private if they contain bank details."],
      ["Can I add GST or VAT?", "Yes. Choose the tax label and rates. The generator applies the rates you enter; it does not classify goods or services."],
    ],
  },
  {
    slug: "generate-bulk-barcodes-from-excel",
    title: "How to Generate Bulk Barcodes from Excel",
    seoTitle: "Generate Bulk Barcodes from Excel – Guide",
    category: "Business and data",
    description: "Turn a spreadsheet of SKUs or product codes into printable barcode labels: map columns, validate rows, choose a sheet layout and print a test page.",
    published,
    updated: workflowRevision,
    tools: ["/tools/business/barcode-label-studio", "/tools/data/excel-csv-cleaner", "/tools/other/qr-generator"],
    sections: [
      {
        title: "Prepare the spreadsheet",
        body: [
          "Put one product per row with a header row, for example SKU, Name, Price and Barcode. Store codes as text so that leading zeros survive; a code such as 0123456789012 must not become 123456789012.",
          "Choose the right symbology. Code 128 suits most internal SKUs and inventory codes. EAN-13, EAN-8, UPC-A and ITF-14 are for GTINs assigned to your products through GS1. Code 39 and QR Code are also available.",
        ],
      },
      {
        title: "Step by step",
        body: [],
        ordered: true,
        list: [
          "Open Smart Barcode & Label Studio and import an XLSX, CSV or TSV file, or paste the rows.",
          "Map the columns: the barcode value, the format (or one format for all rows) and any product details to print.",
          "Read the validation report. Invalid values, such as an EAN-13 with a wrong check digit, are listed with their row so you can fix the source.",
          "Choose a template and the paper and label size, including gaps. If part of a label sheet is used, set the first free position.",
          "Download an actual-size vector PDF, individual SVG or PNG labels, or a ZIP.",
          "Print one page at Actual size or 100% with printer scaling turned off, and scan a few labels before printing the batch.",
        ],
      },
      {
        title: "Check printable barcode labels before a bulk run",
        body: ["Compare the printed label with its preview. If a test scan fails, verify the encoded value, paper dimensions, print scaling, contrast and clear space around the bars before printing the rest."],
      },
      {
        title: "Common mistakes",
        body: [],
        list: [
          "Printing with “fit to page”, which shrinks the barcode bars and the label grid.",
          "Making barcodes too small or too low in contrast for the scanner you use.",
          "Inventing EAN or UPC numbers. A valid check digit does not register the number; retail barcodes must come from GS1.",
        ],
      },
    ],
    faqs: [
      ["Can I print on thermal label rolls?", "Yes. Choose a single label or continuous roll and set the media size to match your printer."],
      ["Is my product data uploaded?", "No. Import, validation and label generation all happen in your browser."],
    ],
  },
  {
    slug: "free-tools-for-small-businesses",
    title: "Best Free Online Tools for Small Businesses",
    seoTitle: "Free Online Tools for Small Businesses",
    category: "Business and data",
    description: "A practical toolkit for quotations, invoices, spreadsheets, product photos, labels and everyday calculations, with the limits worth knowing for each.",
    published,
    tools: ["/tools/business/document-generator", "/tools/business/barcode-label-studio", "/tools/data/excel-csv-cleaner", "/tools/image/product-image-studio", "/tools/calculators/gst", "/tools/calculators/discount", "/tools/other/qr-generator", "/tools/pdf/merge"],
    sections: [
      {
        title: "Sales documents",
        body: ["Business Document Generator creates invoices, quotations, estimates, purchase orders, delivery notes, receipts and proforma invoices as PDFs. Save your company profile once and reuse it. Use GST Calculator or Discount Calculator to check a single line by hand before you send a document."],
      },
      {
        title: "Customer and product data",
        body: ["Excel & CSV Data Cleaner removes duplicate rows, trims and normalises values, validates email and phone formats and compares two lists, for example last month’s customers against this month’s. It flags formatting problems; it cannot confirm that a mailbox or phone number is active."],
      },
      {
        title: "Product photos and labels",
        body: ["Bulk Product Image Studio prepares up to 20 product photos at a time: background removal, uniform canvas sizes for common marketplaces, padding, watermarks and SKU-based file names. Smart Barcode & Label Studio turns a spreadsheet of SKUs into printable labels and price tags."],
      },
      {
        title: "Everyday office tasks",
        body: ["Merge PDF combines a quotation with brochures or terms. QR Code Generator creates a code for your menu, payment page or contact card; test it at its printed size before you order prints."],
      },
      {
        title: "What these tools do not do",
        body: ["None of the tools file taxes, issue official e-invoices, register barcodes or store your records in the cloud. Files stay in your browser, so keep your own backups of saved drafts and exports."],
      },
    ],
  },
  {
    slug: "prepare-product-images-for-ecommerce",
    title: "How to Prepare Product Images for E-commerce",
    seoTitle: "Prepare Product Images for E-commerce – Guide",
    category: "Image editing",
    description: "Create consistent, correctly sized product photos for an online store: backgrounds, canvas size, padding, file names and the marketplace rules to check.",
    published,
    tools: ["/tools/image/product-image-studio", "/tools/image/background-remover", "/tools/image/compress", "/tools/image/resize"],
    sections: [
      {
        title: "Start with consistent photos",
        body: ["Shoot every product from the same angle, under the same light and against a plain background. Automated editing can make a set consistent, but it cannot fix blur or harsh shadows."],
      },
      {
        title: "Step by step",
        body: [],
        ordered: true,
        list: [
          "Open Bulk Product Image Studio and add up to 20 JPG, PNG or WebP photos.",
          "Choose a size preset, such as a 1200 × 1200 square, a 2000 × 2000 high-resolution image or a marketplace starting size, or enter your own dimensions.",
          "Choose Exact canvas to fit each product inside the same canvas, or Fill and crop to fill it. Product proportions are kept either way.",
          "Turn on AI background removal if you want a clean background, and set the padding around the product.",
          "Optionally add a logo watermark and rename the files by SKU, either typed per image or from a mapping CSV.",
          "Process one image first, zoom in to check edges and placement, then process the batch.",
          "Download single images, a ZIP of the results or a CSV report.",
        ],
      },
      {
        title: "Check the marketplace rules",
        body: [
          "Presets are editable starting points based on each platform’s published guidance. For example, Shopify suggests 2048 × 2048 px for square images, WooCommerce recommends at least 800 × 800 px and Etsy recommends at least 2,000 px on each side.",
          "Some marketplaces do not allow added text, borders or watermarks, and some require a pure white background for the main image. Read the current rules for your category and region before uploading, because they change.",
        ],
      },
      {
        title: "Keep pages fast",
        body: ["High-resolution images look sharp when zoomed but can slow down your store. Most platforms resize images for display; if yours does not, use Image Compressor to reduce file size before uploading, and compare the result at 100% zoom."],
      },
    ],
    faqs: [
      ["Are my product photos uploaded?", "No. Processing happens in your browser. If you turn on AI background removal, your browser downloads the model from iUseDaily; the photos themselves stay on your device."],
      ["Can I save my settings for next time?", "Yes. Save named presets in your browser or export them as JSON. Images, logos and SKU mappings are not saved in presets."],
    ],
  },
];

/** Replacement for the first-edition developer guide, which predates the developer tools. */
export const developerGuide: Guide = {
  slug: "free-tools-for-developers",
  title: "Best Free Online Tools for Software Developers",
  seoTitle: "Best Free Online Tools for Developers",
  category: "Developer workflows",
  description: "Browser-based tools for everyday development: format and compare JSON, decode JWTs, test regex, convert timestamps and build cURL commands.",
  published: "2026-12-05",
  updated: published,
  tools: ["/tools/developer/json-formatter", "/tools/developer/api-response-compare", "/tools/developer/jwt-decoder", "/tools/developer/regex-tester", "/tools/developer/timestamp-converter", "/tools/developer/curl-builder", "/tools/developer/code-diff-checker", "/tools/developer/mock-data-generator"],
  sections: [
    {
      title: "Why browser-based tools",
      body: [
        "Debugging often means pasting a payload, a token or a query into a website. iUseDaily’s developer tools process input in your browser, so it is not uploaded, saved or added to the page address. Regular expressions run in a worker with a time limit, so a runaway pattern cannot freeze the page.",
        "All 28 tools are also available in one workspace, the Developer Toolkit, with search, favourites and a Ctrl/⌘ K command palette.",
      ],
    },
    {
      title: "Working with APIs",
      body: ["Use these when a response looks wrong or a contract changes:"],
      list: [
        "JSON Formatter & Validator: find the line of a syntax error, explore a tree view and keep large IDs exact.",
        "API Response Compare: compare an old and new response and flag removed fields or changed types.",
        "JSON to TypeScript: generate interfaces from a sample response.",
        "cURL Command Builder: build a correctly quoted command for Bash or PowerShell. It never sends the request.",
        "HTTP Status Codes: look up what a status means and what usually causes it.",
      ],
    },
    {
      title: "Authentication and encoding",
      body: [],
      list: [
        "JWT Decoder: read claims and expiry. Decoding does not verify the signature.",
        "Base64 and URL Encoder & Decoder: inspect encoded values with correct UTF-8 handling.",
        "Hash Generator and HMAC Generator: check checksums and test webhook signatures with the Web Crypto API.",
        "Unix Timestamp Converter: convert epoch seconds or milliseconds and see the result in any time zone.",
      ],
    },
    {
      title: "Code and data",
      body: [],
      list: [
        "Regex Tester: test JavaScript patterns with capture groups and a replace preview.",
        "SQL, HTML, CSS, JavaScript and XML formatters for readable code reviews.",
        "Code Diff Checker: compare two versions and export a unified patch.",
        "Mock Data Generator: create seeded, fictional records as JSON, CSV or SQL inserts.",
        "Cron Expression Builder: explain a schedule and preview its next runs in a chosen time zone.",
      ],
    },
    {
      title: "Use them responsibly",
      body: ["Prefer test data and expired tokens when debugging. Formatting SQL or JavaScript does not prove it runs, and a decoded token is not a verified one. For whole repositories, your version control diff and your own linters remain the right tools."],
    },
  ],
};
