import { ArrowLeftRight, Barcode, Braces, BriefcaseBusiness, Calculator, ClipboardList, CodeXml, FileDiff, FileText, Gem, GraduationCap, KeySquare, Mail, Paintbrush, Receipt, Regex, Server, ShoppingCart, Table2, Users, Warehouse } from "lucide-react";
import { developerPath } from "./developer-tools";

const cleaner = "/tools/data/excel-csv-cleaner";
const documents = "/tools/business/document-generator";
const labels = "/tools/business/barcode-label-studio";

export const expansionThemes = {
  Data: { accent: "#0D9488", tint: "#F0FDFA", ink: "#0F766E", line: "#99F6E4", darkTint: "#102D2A", darkInk: "#5EEAD4", darkLine: "#24524C", icon: Table2 },
  Business: { accent: "#0891B2", tint: "#ECFEFF", ink: "#0E7490", line: "#A5F3FC", darkTint: "#122C34", darkInk: "#67E8F9", darkLine: "#2A5360", icon: BriefcaseBusiness },
  Developer: { accent: "#6366F1", tint: "#EEF2FF", ink: "#4338CA", line: "#C7D2FE", darkTint: "#1B1C3A", darkInk: "#A5B4FC", darkLine: "#36386E", icon: CodeXml },
};

export const expansionContent = {
  Data: {
    title: "Free Online Data Tools", eyebrow: "Spreadsheet cleanup and validation",
    description: "Clean and validate spreadsheets in your browser. Use data cleaning tools to remove duplicate records, compare sheets and transform Excel or CSV files.",
    overviewTitle: "Prepare clean data for your next import",
    overview: [
      "Exports from CRMs, payroll systems, point-of-sale terminals and online forms rarely arrive ready to use. Check missing fields, stray spaces and duplicate identifiers before you load contacts, employees or products into another system, and preview each change before it is applied.",
      "Compare two versions of a report using stable key columns to see which records were added, removed or changed. Export the cleaned worksheet as XLSX when the receiving spreadsheet needs to keep identifiers such as 00123 as text, or as CSV, TSV or JSON for other systems.",
    ] as [string, string],
    uses: [
      { title: "Customer contact lists", description: "Trim names, lowercase email addresses and remove repeated contacts before an import.", tool: cleaner, icon: Users },
      { title: "Product catalogues", description: "Keep SKU leading zeros, remove duplicate SKUs and check that prices are numeric.", tool: cleaner, icon: ShoppingCart },
      { title: "HR and payroll records", description: "Flag missing or repeated employee IDs and dates that do not match the expected format.", tool: cleaner, icon: ClipboardList },
      { title: "Accounts and sales reports", description: "Compare this month’s export with last month’s using an invoice or order number as the key.", tool: cleaner, icon: ArrowLeftRight },
      { title: "Email list preparation", description: "Check address syntax and remove duplicate addresses before uploading a list.", tool: cleaner, icon: Mail },
      { title: "School and course records", description: "Split full names, normalize dates and fill blank values in enrolment sheets.", tool: cleaner, icon: GraduationCap },
    ],
    steps: [
      ["Import a worksheet", "Choose an XLSX, CSV or TSV file, or paste a table. Select the worksheet and header row."],
      ["Review the profile", "Check row counts, missing values, duplicates and the type detected for each column."],
      ["Preview and apply changes", "Preview the rows affected by each operation or recipe. Undo or reset at any time."],
      ["Export cleaned records", "Choose a format that fits the receiving application and keep the original file."],
    ] as [string, string][],
    privacy: "The data tools read and process spreadsheet files in your browser, and cleaning operations run in a browser worker. Imported records are not saved automatically. Saved cleaning presets are opt-in and contain settings only. Opening site pages still involves ordinary website requests.",
    faqs: [
      ["Can I clean Excel and CSV files?", "Yes. The Data Cleaner supports XLSX, CSV and TSV files and pasted tables, and exports the selected worksheet as XLSX, CSV, TSV or JSON."],
      ["How do I compare two reports?", "Import the second file and choose corresponding key columns on both sheets. The comparison lists matching, changed and missing records, and reports blank or duplicate keys separately instead of guessing a match."],
      ["Will leading zeros be kept?", "Values stay as text in the workspace and in XLSX exports. Spreadsheet apps can convert CSV values when opening them, so import identifier columns as text in the receiving application."],
      ["Does email validation confirm the address exists?", "No. It checks address syntax only. Phone checks confirm the selected format, not whether a number is active."],
      ["How large can a file be?", "Up to 5 MiB, 10,000 data rows, 80 columns and 240,000 cells per worksheet. Larger files should be split before import."],
      ["Can I remove rows based on one key column?", "Yes. Choose key columns and preview which occurrence will be kept or removed. Use several keys if one does not uniquely identify a record."],
      ["Does the cleaner run formulas and macros?", "It reads cached formula values when available. It does not run formulas, workbook macros or external links."],
      ["How do I keep the result separate from the original?", "Export the cleaned worksheet as a new file and test it in the destination application before replacing the original."],
      ["Can I reuse my checks on another spreadsheet?", "Save a cleaning preset to reuse settings. Review its selected fields when the next import uses different headers."],
      ["Will export include every tab of an Excel workbook?", "The cleaned export contains the selected worksheet. Choose and export other tabs separately if needed."],
    ] as [string, string][],
  },
  Business: {
    title: "Free Online Business Tools", eyebrow: "Documents, barcodes and labels",
    description: "Use free business productivity tools to create invoices, quotations, barcodes and printable product labels directly in your browser.",
    overviewTitle: "Prepare documents and labels for everyday business",
    overview: [
      "Make an invoice, quotation, estimate, purchase order, delivery note, receipt or proforma invoice with your own branding, prices and tax labels. Totals are calculated in exact currency units, and the PDF preview shows each page, including repeated table headings on long item lists.",
      "Use product identifiers already assigned to your goods in retail barcodes, or create Code 128 and QR symbols for internal inventory and asset references. Import a product sheet to print labels in bulk on A4, US Letter or thermal media, then print and scan a proof at actual size.",
    ] as [string, string],
    uses: [
      { title: "Freelancers and agencies", description: "Send a quotation with a validity date, then turn it into an invoice with the same items.", tool: documents, icon: FileText },
      { title: "Shops and supermarkets", description: "Print shelf and price labels with MRP and barcode from your product list.", tool: labels, icon: ShoppingCart },
      { title: "Jewellery stores", description: "Make small tags with a SKU, price and compact barcode on 40 × 30 mm labels.", tool: labels, icon: Gem },
      { title: "Warehouses and manufacturers", description: "Create inventory labels with batch numbers and dates, and delivery notes for dispatch.", tool: labels, icon: Warehouse },
      { title: "Contractors", description: "Prepare estimates with line discounts and record payments with a receipt.", tool: documents, icon: Calculator },
      { title: "E-commerce sellers", description: "Label stock with internal Code 128 SKUs and issue invoices with GST or VAT lines.", tool: documents, icon: Receipt },
      { title: "Asset tracking", description: "Print QR labels for office equipment and tools using your own asset numbers.", tool: labels, icon: Barcode },
    ],
    steps: [
      ["Choose a tool", "Start with a document type or a label template."],
      ["Enter your information", "Add parties, line items and tax settings, or map columns from a product sheet."],
      ["Review the preview", "Check totals and page breaks, or the label layout and sheet positions."],
      ["Export and check", "Download the PDF, PNG, SVG or ZIP and review or scan a proof before distributing it."],
    ] as [string, string][],
    privacy: "Business details, logos, product data and generated files stay in your browser. Saving a company profile, document draft or label preset on this device is optional, and browser storage can be cleared or read by others using the same browser profile.",
    faqs: [
      ["Can I make an invoice without an account?", "Yes. Set your currency, prices and tax treatment, review the preview and download a PDF. No account is needed."],
      ["Does the generator decide which tax applies?", "No. It applies the tax labels and rates you choose, including optional CGST and SGST or IGST lines. Confirm the applicable rates and invoicing rules for your transactions."],
      ["Does generating a barcode assign an official GTIN?", "No. Use an identifier already assigned to your product. For internal stock, Code 128 with your own SKU is a common choice."],
      ["Can I print labels on a partially used sheet?", "Yes. Set the label size, page margins and gaps, then choose the first free position on the sheet."],
      ["Can I print on a thermal label printer?", "Choose Single label or Continuous roll so each PDF page matches the label size, then print at 100% or Actual size with the matching media selected."],
      ["Can I create a quotation before I send an invoice?", "Choose the quotation document type, set the validity period and review the items and totals before downloading the PDF."],
      ["Does a PDF export give me an editable backup?", "Keep an editable JSON backup or save a draft if you will need to revise the document. The PDF is the version ready to share."],
      ["Where are company profiles and document drafts saved?", "They are stored in the browser profile when you choose a save action. Delete saved items from shared devices."],
      ["Can I import a spreadsheet to make multiple labels?", "Import an XLSX or CSV sheet, map the identifier columns, then review any invalid rows before exporting."],
      ["How should I check a label before printing a batch?", "Print a proof at Actual size. Check the placement and scan it with the device you plan to use."],
    ] as [string, string][],
  },
  Developer: {
    title: "Free Online Developer Tools", eyebrow: "Format, inspect, convert and generate",
    description: "Use free coding tools to format code, validate JSON, decode JWTs, test regular expressions and generate identifiers in your browser.",
    overviewTitle: "Everyday developer utilities that keep your data local",
    overview: [
      "Debugging often means pasting a payload, token or query into a website. These tools process input in your browser instead: JSON is parsed without rounding large integers, JWTs are decoded without being sent anywhere, and regular expressions run in a time-limited worker so a runaway pattern cannot freeze the page.",
      "Each tool has its own page, and the Developer Toolkit brings them together in one workspace with search, favourites and keyboard shortcuts. Results are aids, not guarantees: decoding a JWT does not verify it, a formatted SQL query can still fail on your database, and inferred TypeScript types describe only the samples you provide.",
    ] as [string, string],
    uses: [
      { title: "Debugging API responses", description: "Format a payload, find the field that changed between releases and generate types for it.", tool: developerPath("json-formatter"), icon: Braces },
      { title: "Authentication issues", description: "Decode a JWT to check its audience and expiry, then compare times in UTC.", tool: developerPath("jwt-decoder"), icon: KeySquare },
      { title: "API contract reviews", description: "Compare old and new responses and flag removed fields or changed types.", tool: developerPath("api-response-compare"), icon: Server },
      { title: "Code reviews", description: "See changes side by side with indentation changes ignored and export a patch.", tool: developerPath("code-diff-checker"), icon: FileDiff },
      { title: "Validation rules", description: "Test a JavaScript regular expression against sample input with capture groups.", tool: developerPath("regex-tester"), icon: Regex },
      { title: "Frontend styling", description: "Build gradients and layered shadows and copy production-ready CSS.", tool: developerPath("css-gradient-generator"), icon: Paintbrush },
      { title: "Test fixtures", description: "Create fictional records and export them as JSON, CSV or SQL inserts.", tool: developerPath("mock-data-generator"), icon: Users },
    ],
    steps: [
      ["Pick a tool", "Open a tool directly or search the Developer Toolkit with Ctrl/⌘ K."],
      ["Paste or import input", "Paste text or import a local file. Sample inputs show what each tool expects."],
      ["Adjust the options", "Choose indentation, dialects, flags or comparison rules. Errors show the line and column."],
      ["Copy or download", "Copy the output or download it as a file. Nothing is uploaded or saved automatically."],
    ] as [string, string][],
    privacy: "Code, JSON, tokens, keys and files you enter are processed in your browser and are not uploaded, logged or saved. The toolkit stores only your favourite tools, recently opened tool names and editor display settings on this device. Opening site pages still involves ordinary website requests.",
    faqs: [
      ["Are my JWTs, secrets and payloads sent to a server?", "No. Processing happens in your browser. Inputs are not stored, not added to URLs and not sent to analytics. Prefer test credentials anyway, because anything on screen can be seen or captured on your device."],
      ["Does the JWT decoder verify signatures?", "No. It decodes the header and payload only. Verify signatures on your server with the expected algorithm and key before trusting any claim."],
      ["Which regex engine does the tester use?", "Your browser's JavaScript engine. Patterns can behave differently in PCRE, Python or Java."],
      ["Do the formatters run my code?", "No. HTML, CSS, JavaScript and SQL are parsed and reprinted as text in a background worker. Nothing is executed, and markup is never inserted into the page."],
      ["What are the size limits?", "Most tools accept up to 2–5 MB of text. Hashing reads files up to 200 MB. Expensive operations run with time limits so the page stays responsive."],
      ["Can I validate a JSON response before sharing it?", "Use JSON Formatter & Validator to check syntax, then replace confidential values before sharing any sample."],
      ["Which tool identifies changes between two API responses?", "Use API Response Compare for removed fields and type changes, or JSON Compare for general structural differences."],
      ["Do TypeScript types generated from JSON validate incoming responses?", "The generated types help at compile time. Add a runtime validator when the application needs to check incoming data."],
      ["Is Base64 suitable for securing private values?", "No. It represents data as text anyone with the value can decode."],
      ["Can I preview when a scheduled job will run?", "Use Cron Expression Builder for a preview in the selected time zone. Check the production scheduler’s syntax and clock-change behavior."],
    ] as [string, string][],
  },
};
