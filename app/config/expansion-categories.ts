import { Barcode, BriefcaseBusiness, FileText, Table2 } from "lucide-react";

export const expansionThemes = {
  Data: { accent: "#0D9488", tint: "#F0FDFA", ink: "#0F766E", line: "#99F6E4", darkTint: "#102D2A", darkInk: "#5EEAD4", darkLine: "#24524C", icon: Table2 },
  Business: { accent: "#0891B2", tint: "#ECFEFF", ink: "#0E7490", line: "#A5F3FC", darkTint: "#122C34", darkInk: "#67E8F9", darkLine: "#2A5360", icon: BriefcaseBusiness },
};

export const expansionContent = {
  Data: {
    title: "Free Online Data Tools", eyebrow: "Spreadsheet cleanup and validation",
    description: "Clean, validate, organize and transform spreadsheet data with private browser-based tools.",
    overviewTitle: "Prepare clean data for your next import",
    overview: ["Check missing fields and duplicate identifiers before loading reports, contacts or products into another system.", "Compare two versions using stable key columns. Export your cleaned worksheet as XLSX when the receiving spreadsheet needs to preserve identifiers as text."] as [string, string],
    uses: [{ title: "Product catalogues", description: "Keep SKU leading zeros and remove duplicate records.", tool: "/tools/data/excel-csv-cleaner", icon: Table2 }],
    steps: [["Import a worksheet", "Choose a file or paste tabular data."], ["Review changes", "Check the preview and keep the original file."], ["Export cleaned records", "Choose a format that fits the receiving application."]] as [string, string][],
    privacy: "The tools read and process spreadsheet data in your browser. Saved configurations are opt-in.",
    faqs: [["Can I clean Excel and CSV files?", "Yes. The Data Cleaner supports XLSX, CSV and TSV and exports the selected worksheet."], ["How do I compare reports?", "Choose corresponding unique key columns on both sheets to find added, missing and changed records."]] as [string, string][],
  },
  Business: {
    title: "Free Online Business Tools", eyebrow: "Documents, barcodes and labels",
    description: "Create professional business documents, product labels and everyday business assets without installing additional software.",
    overviewTitle: "Prepare documents and labels for everyday business",
    overview: ["Make a quotation, invoice or receipt with your own customer details and prices. Review page breaks and financial totals in the PDF preview.", "Use assigned product identifiers in retail barcodes or create Code 128 symbols for internal inventory references. Print and scan a proof at actual size."] as [string, string],
    uses: [
      { title: "Client documents", description: "Prepare a quotation and export a selectable PDF.", tool: "/tools/business/document-generator", icon: FileText },
      { title: "Inventory labels", description: "Map a product sheet to an actual-size label layout.", tool: "/tools/business/barcode-label-studio", icon: Barcode },
    ],
    steps: [["Choose a tool", "Start with a document type or a label template."], ["Enter your information", "Review line items, product codes and print settings."], ["Review and export", "Check totals or scan a print proof before distributing the result."]] as [string, string][],
    privacy: "Business data, branding and generated files stay in your browser. Saving drafts or presets on the device is optional.",
    faqs: [["Can I make an invoice without an account?", "Yes. Set your currency, prices and tax treatment, then review and export a PDF."], ["Does generating a barcode assign an official GTIN?", "Use an identifier already assigned to your product. The studio encodes the value you supply."]] as [string, string][],
  },
};
