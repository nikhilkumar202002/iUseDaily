import { ArrowLeftRight, Barcode, BriefcaseBusiness, Calculator, ClipboardList, FileText, Gem, GraduationCap, Mail, Receipt, ShoppingCart, Table2, Users, Warehouse } from "lucide-react";

const cleaner = "/tools/data/excel-csv-cleaner";
const documents = "/tools/business/document-generator";
const labels = "/tools/business/barcode-label-studio";

export const expansionThemes = {
  Data: { accent: "#0D9488", tint: "#F0FDFA", ink: "#0F766E", line: "#99F6E4", darkTint: "#102D2A", darkInk: "#5EEAD4", darkLine: "#24524C", icon: Table2 },
  Business: { accent: "#0891B2", tint: "#ECFEFF", ink: "#0E7490", line: "#A5F3FC", darkTint: "#122C34", darkInk: "#67E8F9", darkLine: "#2A5360", icon: BriefcaseBusiness },
};

export const expansionContent = {
  Data: {
    title: "Free Online Data Tools", eyebrow: "Spreadsheet cleanup and validation",
    description: "Clean, validate, organize and transform spreadsheet data with private browser-based tools.",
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
    ] as [string, string][],
  },
  Business: {
    title: "Free Online Business Tools", eyebrow: "Documents, barcodes and labels",
    description: "Create professional business documents, product labels and everyday business assets without installing additional software.",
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
    ] as [string, string][],
  },
};
