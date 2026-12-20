import { tools } from "@/app/config/tools";
import type { ToolMetadata } from "@/app/components/tool-detail";

export const metadata: ToolMetadata = {
  ...tools.find(({ id }) => id === "excel-csv-cleaner")!,
  categoryHref: "/categories/data", badge: "", features: [],
  instructions: [
    { step: 1, title: "Open a spreadsheet", description: "Drop an XLSX, CSV or TSV file or paste tabular data. Select the worksheet and header row." },
    { step: 2, title: "Preview duplicate removal", description: "In Clean and transform, compare entire rows or use a key such as SKU. Choose which occurrence to keep and review the preview before applying." },
    { step: 3, title: "Export the cleaned rows", description: "Save all rows, filtered rows or a selection and export a separate cleaning report." },
  ],
  privacyNote: "Spreadsheet values and exports stay on this device. Presets are optional and save configuration only.",
  relatedTools: tools.filter(({ id }) => ["product-image-studio", "remove-duplicates", "barcode-label-studio", "document-generator"].includes(id)),
  faqs: [
    { question: "Can I remove duplicate rows from an Excel or CSV file?", answer: "Yes. Compare entire rows or select key columns, then preview and choose which occurrence to keep." },
    { question: "How can I keep leading zeros?", answer: "Cells use text in the workspace and XLSX export. Spreadsheet applications can auto-detect values when importing CSV, so choose text for identifier columns." },
    { question: "Does it execute spreadsheet formulas?", answer: "The importer reads cached values where available. Formula code, macros and external workbook links are never executed." },
    { question: "Can I check email addresses or phone numbers?", answer: "Yes. The checks cover address syntax and the selected phone format. They cannot verify whether a mailbox or phone is active." },
    { question: "Can I compare two datasets?", answer: "Yes. Select corresponding key columns on both sides. Blank and duplicate keys are reported separately so they can be resolved." },
    { question: "Are all workbook tabs exported?", answer: "The cleaned export contains the selected worksheet. CSV and TSV contain only records and headers, without workbook styles or spreadsheet types." },
    { question: "Which input and export formats are supported?", answer: "Import XLSX, CSV or TSV, or paste a table. Export the selected worksheet as XLSX, CSV, TSV or JSON." },
    { question: "How can I check changes before overwriting a data export?", answer: "Preview the affected rows and save the cleaned result as a new file. Keep the original until the receiving system imports the output correctly." },
    { question: "What limit should I check for a large worksheet?", answer: "The tool supports up to 5 MiB, 10,000 data rows, 80 columns and 240,000 cells per worksheet. Split larger work into smaller imports." },
    { question: "Will a saved cleaning preset include my customer records?", answer: "Saved cleaning presets contain settings. Keep the input data and exported results in their own files." },
  ],
};
