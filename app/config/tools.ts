
import {
  FileText,
  Table2,
  Barcode,
  BriefcaseBusiness,
  FileImage,
  Type,
  Calculator,
  QrCode,
  ShieldCheck,
  Files,
  Image,
  Scissors,
  Eraser,
  PackageOpen,
  RefreshCw,
  RotateCw,
  FileOutput,
  FileInput,
  FileLock,
  FilePlus,
  FileMinus,
  FilePenLine,
  CaseSensitive,
  Copy,
  GitCompare,
  CalendarDays,
  Percent,
  Cake,
  Scale,
  Tag,
  Receipt,
  Wallet,
  Clock,
  KeyRound,
  CodeXml,
  type LucideIcon,
} from "lucide-react";
import { developerPath, developerTools } from "./developer-tools";
import type { ToolSeo } from "./tool-seo";

export type ToolCategory =
  | "PDF"
  | "Image"
  | "Text"
  | "Calculators"
  | "Other"
  | "Data"
  | "Business"
  | "Developer";

export interface Tool {
  id: string;
  name: string;
  description: string;
  category: ToolCategory;
  href: string;
  icon: LucideIcon;
  popular?: boolean;
  featured?: boolean;
  seo?: ToolSeo;
}

export const categories = [
  {
    id: "all",
    href: "/tools",
    name: "All Tools",
    icon: Files,
  },
  {
    id: "PDF",
    href: "/categories/pdf",
    name: "PDF Tools",
    icon: FileText,
  },
  {
    id: "Image",
    href: "/categories/image",
    name: "Image Tools",
    icon: FileImage,
  },
  {
    id: "Text",
    href: "/categories/text",
    name: "Text Tools",
    icon: Type,
  },
  {
    id: "Calculators",
    href: "/categories/calculators",
    name: "Calculators",
    icon: Calculator,
  },
  {
    id: "Other",
    href: "/categories/everyday",
    name: "Everyday Utilities",
    icon: QrCode,
  },
  { id: "Data", href: "/categories/data", name: "Data Tools", icon: Table2 },
  { id: "Business", href: "/categories/business", name: "Business Tools", icon: BriefcaseBusiness },
  { id: "Developer", href: "/categories/developer", name: "Developer Tools", icon: CodeXml },
] as const;

export const tools: Tool[] = [
  {
    id: "barcode-label-studio", name: "Smart Barcode & Label Studio", category: "Business", icon: Barcode,
    href: "/tools/business/barcode-label-studio",
    description: "Generate product barcodes, QR codes, price tags and printable labels individually or in bulk.",
    seo: {
      title: "Bulk Barcode Label Maker – Excel, CSV & PDF",
      description: "Create product barcode labels from Excel or CSV. Map SKUs, validate Code 128 or retail codes and export printable PDF sheets or individual label images.",
      audience: "Retailers and inventory teams",
      features: ["XLSX and CSV import", "Barcode value validation", "Printable PDF label sheets"],
    },
  },
  {
    id: "document-generator", name: "Instant Business Document Generator", category: "Business", icon: Receipt,
    href: "/tools/business/document-generator",
    description: "Create professional invoices, quotations, estimates, receipts and other business documents with instant PDF export.",
    seo: {
      title: "Invoice & Quotation Generator – Free PDF",
      description: "Create an invoice or quotation online. Add items, taxes and discounts, choose a template and review your PDF before downloading it from your browser.",
    },
  },
  {
    id: "excel-csv-cleaner", name: "Excel & CSV Data Cleaner", category: "Data", icon: Table2,
    href: "/tools/data/excel-csv-cleaner",
    description: "Clean spreadsheets, remove duplicates, validate records and transform Excel or CSV data directly in your browser.",
    seo: {
      title: "Excel & CSV Cleaner – Remove Duplicate Rows",
      description: "Clean Excel and CSV files in your browser. Preview duplicate rows by SKU or full row, validate worksheet data and export while keeping leading zeros.",
    },
  },
  // PDF TOOLS
  {
    id: "pdf-merge",
    name: "Merge PDF",
    description: "Combine multiple PDF files into one document.",
    category: "PDF",
    href: "/tools/pdf/merge",
    icon: Files,
    seo: { title: "Merge PDF Online – Combine PDF Files Free", description: "Use this free PDF merger to combine multiple PDF files in your browser. Reorder files, add optional bookmarks and download one combined PDF." },
    popular: true,
    featured: true,
  },
  {
    id: "pdf-split",
    name: "Split PDF",
    description: "Separate pages from a PDF document.",
    category: "PDF",
    href: "/tools/pdf/split",
    icon: Scissors,
    seo: { title: "Split PDF Online – Extract Pages or Ranges", description: "Use this free PDF splitter to extract selected PDF pages, save each page separately or split a document into custom ranges in your browser." },
  },
  {
    id: "pdf-compress",
    name: "Compress PDF",
    description: "Reduce PDF file size with ease.",
    category: "PDF",
    href: "/tools/pdf/compress",
    icon: FileMinus,
    seo: {
      title: "Compress PDF Online – Reduce PDF File Size",
      description: "Compress a PDF online with browser-based structural optimization. Compare the original and output sizes before downloading. Results vary for scans.",
      audience: "Students, applicants and office professionals",
      features: ["PDF structural optimization", "Original and output size comparison"],
    },
    popular: true,
  },
  {
    id: "pdf-rotate",
    name: "Rotate PDF",
    description: "Rotate PDF pages to the correct orientation.",
    category: "PDF",
    href: "/tools/pdf/rotate",
    icon: RotateCw,
    seo: { title: "Rotate PDF Online – Change Page Orientation", description: "Rotate PDF pages by 90°, 180° or 270° to correct sideways scans. Apply the change to every page, odd or even pages, or a custom page range." },
  },
  {
    id: "pdf-to-image",
    name: "PDF to Image",
    description: "Convert PDF pages into image files.",
    category: "PDF",
    href: "/tools/pdf/to-image",
    icon: FileImage,
    seo: { title: "PDF to Image Converter – PDF to JPG or PNG", description: "Convert PDF pages to JPG or PNG images at your chosen resolution. Download single pages or a ZIP. Pages are rendered in your browser." },
  },
  {
    id: "image-to-pdf",
    name: "Image to PDF",
    description: "Convert multiple JPG, PNG and WebP images into one PDF online for free. Reorder images, customize page size and margins, and download your PDF securely.",
    seo: {
      title: "JPG to PDF – Combine Multiple Images Online",
      description: "Convert JPG, PNG and WebP into one PDF in your browser. Reorder pages, set page size and margins, and check the download before submitting.",
      audience: "Students and office professionals",
      features: ["JPG, PNG and WebP input", "Image reordering", "Page size, orientation and margins"],
    },
    category: "PDF",
    href: "/tools/pdf/from-image",
    icon: FilePlus,
  },
  {
    id: "pdf-to-text",
    name: "PDF to Text",
    description: "Extract readable text from PDF files.",
    category: "PDF",
    href: "/tools/pdf/to-text",
    icon: FileOutput,
    seo: { title: "PDF to Text Converter – Extract PDF Text", description: "Extract selectable text from a PDF and copy it or download a TXT file. Review paragraph breaks and word counts. Scanned pages need OCR first." },
  },
  {
    id: "pdf-protect",
    name: "Protect PDF",
    description: "Add password protection to your PDF.",
    category: "PDF",
    href: "/tools/pdf/protect",
    icon: FileLock,
    seo: { title: "Password Protect PDF – AES-256 Encryption", description: "Add an open password to a PDF with AES-256 encryption and optional restrictions on printing, copying and editing. Encryption happens in your browser." },
  },

  // IMAGE TOOLS
  {
    id: "image-compress",
    name: "Image Compressor",
    description: "Reduce the file size of JPG, PNG and WebP images and check the output against your upload limit.",
    category: "Image",
    href: "/tools/image/compress",
    icon: FileImage,
    seo: {
      title: "Compress Image Online – Try a 50 KB Target",
      description: "Compress JPG, PNG and WebP images in your browser. Try a 50 KB target or another limit, adjust dimensions and compare the actual result.",
      audience: "Applicants and designers",
      features: ["JPG, PNG and WebP compression", "Target file size presets", "Maximum width and height"],
    },
    popular: true,
    featured: true,
  },
  {
    id: "image-resize",
    name: "Image Resizer",
    description: "Resize images to your preferred dimensions.",
    category: "Image",
    href: "/tools/image/resize",
    icon: Image,
    seo: { title: "Resize Image Online – Pixels, Percent or Preset", description: "Change image dimensions with a free photo resizer. Resize JPG, PNG or WebP by exact pixels, percentage or preset and keep the aspect ratio." },
  },
  {
    id: "image-crop",
    name: "Image Cropper",
    description: "Crop images to the perfect dimensions.",
    category: "Image",
    href: "/tools/image/crop",
    icon: Scissors,
    seo: { title: "Crop Image Online – Free Photo Cropper", description: "Crop JPG, PNG or WebP pictures to exact dimensions using a free image cropper with custom aspect ratios, zoom and rotation. Download the cropped image." },
  },
  {
    id: "image-convert",
    name: "Image Converter",
    description: "Convert images between popular formats.",
    category: "Image",
    href: "/tools/image/convert",
    icon: RefreshCw,
    seo: { title: "Image Converter Online – JPG, PNG & WebP", description: "Convert JPG to PNG, PNG to JPG or other supported image formats in your browser. Adjust output quality and choose how to handle transparency." },
  },
  {
    id: "image-rotate",
    name: "Image Rotator",
    description: "Rotate and flip your images.",
    category: "Image",
    href: "/tools/image/rotate",
    icon: RotateCw,
    seo: { title: "Rotate Image Online – Rotate & Flip Photos", description: "Change image orientation by rotating photos 90° or 180° or flipping them horizontally or vertically. Preview a single image or process a batch." },
  },
  {
    id: "image-base64",
    name: "Image to Base64",
    description: "Convert images into Base64 encoded text.",
    category: "Image",
    href: "/tools/image/base64",
    icon: FileInput,
    seo: { title: "Image to Base64 Converter – Encode a Data URI", description: "Convert JPG, PNG, WebP, GIF or SVG images to Base64 text and data URIs for HTML, CSS or JSON. The Base64 image encoder runs in your browser." },
  },

  {
    id: "image-background-remover",
    name: "Background Remover",
    description: "Remove image backgrounds automatically with our free AI background remover. Create transparent PNG images from JPG, PNG and WebP directly in your browser.",
    category: "Image",
    href: "/tools/image/background-remover",
    icon: Eraser,
    seo: {
      title: "Free AI Background Remover – Transparent PNG",
      description: "Remove the background from a JPG, PNG or WebP image in your browser. Inspect the edges and download a transparent PNG or add a new background.",
      audience: "Designers and online sellers",
      features: ["Local image segmentation", "Transparent PNG export", "Solid or image replacement background"],
    },
  },

  {
    id: "product-image-studio",
    name: "Bulk Product Image Studio",
    description: "Remove backgrounds, resize, compress, watermark and rename multiple product images in one workspace.",
    category: "Image",
    href: "/tools/image/product-image-studio",
    icon: PackageOpen,
    seo: {
      title: "Free Bulk Product Image Editor & Studio",
      description: "Prepare multiple product images at once. Remove backgrounds, resize, compress, watermark and rename e-commerce photos in one free browser-based workspace.",
    },
  },

  // TEXT TOOLS
  {
    id: "word-counter",
    name: "Word Counter",
    description: "Count words, characters and sentences.",
    category: "Text",
    href: "/tools/text/word-counter",
    icon: Type,
    seo: { title: "Word Counter Online – Count Words in Real Time", description: "Count words, characters, sentences and paragraphs as you type. This online word counter also estimates reading and speaking time in your browser." },
    popular: true,
    featured: true,
  },
  {
    id: "character-counter",
    name: "Character Counter",
    description: "Count characters with and without spaces.",
    category: "Text",
    href: "/tools/text/character-counter",
    icon: FileText,
    seo: { title: "Character Counter Online – With & Without Spaces", description: "Count characters with and without spaces, letters, words, lines and UTF-8 bytes. Check your text against limits for SMS and social platforms." },
  },
  {
    id: "case-converter",
    name: "Case Converter",
    description: "Change text to uppercase, lowercase and more.",
    category: "Text",
    href: "/tools/text/case-converter",
    icon: CaseSensitive,
    seo: { title: "Text Case Converter – Upper, Lower & Title Case", description: "Convert text to uppercase, lowercase, title case, sentence case, camelCase and more. Paste your text for instant results, with accents and emoji kept." },
  },
  {
    id: "duplicate-lines",
    name: "Remove Duplicate Lines",
    description: "Find and remove repeated lines from text.",
    category: "Text",
    href: "/tools/text/remove-duplicates",
    icon: Copy,
    seo: { title: "Remove Duplicate Lines – Clean Text Lists Online", description: "Remove repeated lines from your text or keep only unique lines. Match exactly or ignore case and outer spaces, then copy your cleaned list." },
  },
  {
    id: "text-compare",
    name: "Text Compare",
    description: "Compare two text documents side by side.",
    category: "Text",
    href: "/tools/text/compare",
    icon: GitCompare,
    seo: { title: "Text Comparison Tool – Compare Text Online", description: "Compare text online with a side-by-side difference checker. Highlight line, word or character changes, check similarity and export a unified patch." },
  },
  {
    id: "lorem-ipsum",
    name: "Lorem Ipsum Generator",
    description: "Generate placeholder text for your projects.",
    category: "Text",
    href: "/tools/text/lorem-ipsum",
    icon: FilePenLine,
    seo: { title: "Lorem Ipsum Generator – Placeholder Text", description: "Generate classic lorem ipsum placeholder text by paragraphs, sentences or words, with presets for blog posts, hero sections and cards and optional HTML tags." },
  },

  // CALCULATORS
  {
    id: "percentage",
    name: "Percentage Calculator",
    description: "Calculate percentages quickly and easily.",
    category: "Calculators",
    href: "/tools/calculators/percentage",
    icon: Percent,
    seo: { title: "Percentage Calculator Online – Change & Reverse", description: "Calculate a percentage of a number, work out what percent one value is of another, and find percentage increase, decrease or an original value." },
    popular: true,
  },
  {
    id: "age",
    name: "Age Calculator",
    description: "Calculate your exact age from your birth date.",
    category: "Calculators",
    href: "/tools/calculators/age",
    icon: Cake,
    seo: { title: "Age Calculator Online – From Date of Birth", description: "Calculate your exact age from your date of birth in years, months and days. See your total days lived and how long you have until your next birthday." },
  },
  {
    id: "bmi",
    name: "BMI Calculator",
    description: "Calculate your body mass index.",
    category: "Calculators",
    href: "/tools/calculators/bmi",
    icon: Scale,
    seo: { title: "BMI Calculator Online – Metric & Imperial", description: "Calculate adult body mass index with a BMI calculator that supports metric and imperial units. View the WHO category as a screening estimate." },
  },
  {
    id: "discount",
    name: "Discount Calculator",
    description: "Calculate discounts and final prices.",
    category: "Calculators",
    href: "/tools/calculators/discount",
    icon: Tag,
    seo: { title: "Discount Calculator – Sale Price & Stacked Deals", description: "Calculate a sale price, the discount percentage, the original price or stacked discounts such as 20% plus an extra 10% off, with a savings breakdown." },
  },
  {
    id: "gst",
    name: "GST Calculator",
    description: "Calculate Indian GST in rupees. Add GST to a base amount or find the tax included in a total using a rate you enter.",
    category: "Calculators",
    href: "/tools/calculators/gst",
    icon: Receipt,
    seo: { title: "India GST Calculator – Add or Remove GST in INR", locale: "en-IN" },
  },
  {
    id: "loan-emi",
    name: "Loan EMI Calculator",
    description: "Estimate monthly loan payments, total interest, and your repayment schedule in INR, USD, EUR, and other supported currencies.",
    category: "Calculators",
    href: "/tools/calculators/loan-emi",
    icon: Wallet,
    seo: { title: "EMI Calculator Online – Monthly Loan Payments", description: "Use the loan EMI calculator to estimate monthly payments, total interest and an amortization schedule for home, car, personal or education loans." },
  },
  {
    id: "date-difference",
    name: "Date Difference Calculator",
    description: "Find the duration between two dates.",
    category: "Calculators",
    href: "/tools/calculators/date-difference",
    icon: CalendarDays,
    seo: { title: "Online Date Calculator – Days Between Dates", description: "Calculate the difference between two dates in years, months and days, or add and subtract days, weeks, months and years from a starting date." },
  },

  // OTHER TOOLS
  {
    id: "qr-generator",
    name: "QR Code Generator",
    description: "Create QR codes from text or website links.",
    category: "Other",
    href: "/tools/other/qr-generator",
    icon: QrCode,
    seo: { title: "Free QR Code Generator – PNG & SVG", description: "Create QR codes online for links, text, Wi-Fi and vCard contacts. Customize colours and download your code as a PNG or print-ready SVG." },
    popular: true,
  },
  {
    id: "password-generator",
    name: "Password Generator",
    description: "Generate secure random passwords.",
    category: "Other",
    href: "/tools/other/password-generator",
    icon: ShieldCheck,
    seo: { title: "Strong Password Generator – Random & Secure", description: "Generate strong random passwords or PINs in your browser with Web Crypto. Choose the length and character sets, then check the estimated entropy." },
  },
  {
    id: "time-converter",
    name: "Time Converter",
    description: "Convert between India Standard Time (IST), UTC, and other time zones for a selected date and time.",
    category: "Other",
    href: "/tools/other/time-converter",
    icon: Clock,
    seo: { title: "Time Zone Converter – IST, UTC & World Time", description: "Convert a date and time between IST, UTC and other time zones, compare up to 8 cities at once and plan meetings with daylight saving time handled." },
  },
  {
    id: "password-checker",
    name: "Password Strength Checker",
    description: "Check the strength of a password.",
    category: "Other",
    href: "/tools/other/password-checker",
    icon: KeyRound,
    seo: { title: "Password Strength Checker – Test Entropy", description: "Estimate password strength from length, character variety and patterns such as sequences, keyboard walks and common passwords. Checked in your browser." },
  },
  // DEVELOPER TOOLS
  ...developerTools.map(({ id, name, description, slug, icon, seoTitle, seoDescription, seoDetails }): Tool => ({
    id, name, description, category: "Developer", href: developerPath(slug), icon,
    seo: { title: seoTitle, description: seoDescription, ...seoDetails },
  })),
];
