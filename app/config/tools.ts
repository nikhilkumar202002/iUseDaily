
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
      title: "Free Barcode Generator & Bulk Barcode Label Maker",
      description: "Generate Code 128, UPC and other barcodes. Import XLSX or CSV, check each row, and export printable label sheets or individual label images.",
      audience: "Retailers and inventory teams",
      features: ["XLSX and CSV import", "Barcode value validation", "Printable PDF label sheets"],
    },
  },
  {
    id: "document-generator", name: "Instant Business Document Generator", category: "Business", icon: Receipt,
    href: "/tools/business/document-generator",
    description: "Create professional invoices, quotations, estimates, receipts and other business documents with instant PDF export.",
    seo: {
      title: "Free Invoice & Quotation Generator – PDF",
      description: "Create professional invoices, quotations, estimates, purchase orders and receipts online. Customize your branding and download ready-to-use PDFs.",
    },
  },
  {
    id: "excel-csv-cleaner", name: "Excel & CSV Data Cleaner", category: "Data", icon: Table2,
    href: "/tools/data/excel-csv-cleaner",
    description: "Clean spreadsheets, remove duplicates, validate records and transform Excel or CSV data directly in your browser.",
    seo: {
      title: "Free Excel & CSV Data Cleaner Online",
      description: "Remove duplicate records, clean spreadsheet data, validate emails and transform Excel or CSV files securely in your browser.",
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
    seo: { title: "Merge PDF Files Online – Combine PDFs Free", description: "Combine multiple PDF files into one document in your browser. Reorder the files, add optional bookmarks and download the merged PDF without uploading it." },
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
    seo: { title: "Split PDF Online – Extract Pages or Ranges", description: "Extract selected pages, save every page as its own file or divide a PDF into custom page ranges. Free, no sign-up and processed in your browser." },
  },
  {
    id: "pdf-compress",
    name: "Compress PDF",
    description: "Reduce PDF file size with ease.",
    category: "PDF",
    href: "/tools/pdf/compress",
    icon: FileMinus,
    seo: {
      title: "Compress PDF Online Free – Reduce PDF File Size",
      description: "Reduce PDF file size with free browser-based structural optimization. Compare the result before downloading. Photo-heavy PDFs may shrink very little.",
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
    seo: { title: "Rotate PDF Pages Online – Fix Page Orientation", description: "Rotate all pages, odd or even pages, or custom page ranges of a PDF by 90°, 180° or 270°. Existing rotation is respected and quality is unchanged." },
  },
  {
    id: "pdf-to-image",
    name: "PDF to Image",
    description: "Convert PDF pages into image files.",
    category: "PDF",
    href: "/tools/pdf/to-image",
    icon: FileImage,
    seo: { title: "PDF to JPG & PNG – Convert PDF Pages to Images", description: "Convert PDF pages into PNG or JPG images at the resolution you choose, then download single pages or a ZIP. Pages are rendered in your browser." },
  },
  {
    id: "image-to-pdf",
    name: "Image to PDF",
    description: "Convert multiple JPG, PNG and WebP images into one PDF online for free. Reorder images, customize page size and margins, and download your PDF securely.",
    seo: {
      title: "JPG to PDF – Convert Multiple Images to PDF Free",
      description: "Combine JPG, PNG and WebP images into one PDF. Reorder photos, set page size and margins, and download the finished PDF directly from your browser.",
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
    seo: { title: "PDF to Text – Extract Text from PDF Online", description: "Extract selectable text from a PDF with paragraph reconstruction and word counts, then copy it or download a TXT file. Scanned images need OCR first." },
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
    description: "Reduce image size while preserving quality.",
    category: "Image",
    href: "/tools/image/compress",
    icon: FileImage,
    seo: {
      title: "Compress Image to 50KB Online Free",
      description: "Compress JPG, PNG and WebP images in your browser. Set a 50 KB target or another limit, adjust dimensions and check which files meet the target.",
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
    seo: { title: "Resize Image Online – Pixels, Percent or Preset", description: "Resize JPG, PNG and WebP images to exact pixel dimensions, by percentage or with social media presets. Lock the aspect ratio to avoid stretching." },
  },
  {
    id: "image-crop",
    name: "Image Cropper",
    description: "Crop images to the perfect dimensions.",
    category: "Image",
    href: "/tools/image/crop",
    icon: Scissors,
    seo: { title: "Crop Image Online – Exact Size & Aspect Ratio", description: "Crop JPG, PNG and WebP images with an interactive frame, preset or custom aspect ratios, zoom and rotation. Download the crop at its exact pixel size." },
  },
  {
    id: "image-convert",
    name: "Image Converter",
    description: "Convert images between popular formats.",
    category: "Image",
    href: "/tools/image/convert",
    icon: RefreshCw,
    seo: { title: "Image Converter – Convert to JPG, PNG or WebP", description: "Convert JPG, PNG, WebP, BMP and GIF images to JPG, PNG or WebP with quality control and transparency handling. Conversion runs locally in your browser." },
  },
  {
    id: "image-rotate",
    name: "Image Rotator",
    description: "Rotate and flip your images.",
    category: "Image",
    href: "/tools/image/rotate",
    icon: RotateCw,
    seo: { title: "Rotate & Flip Images Online – JPG, PNG, WebP", description: "Rotate images by 90° or 180° and mirror them horizontally or vertically, one by one or in a batch, with a live preview before you download." },
  },
  {
    id: "image-base64",
    name: "Image to Base64",
    description: "Convert images into Base64 encoded text.",
    category: "Image",
    href: "/tools/image/base64",
    icon: FileInput,
    seo: { title: "Image to Base64 Converter – Data URI Online", description: "Convert JPG, PNG, WebP, GIF or SVG images to Base64 text and data URIs ready for HTML, CSS or JSON. Encoding happens in your browser." },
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
    seo: { title: "Word Counter – Count Words & Characters Online", description: "Count words, characters, sentences and paragraphs as you type, with reading and speaking time estimates. Unicode-aware and private to your browser." },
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
    seo: { title: "Character Counter – With and Without Spaces", description: "Count characters with and without spaces, words, lines and UTF-8 bytes, and check length against X, SMS, Instagram and LinkedIn limits." },
  },
  {
    id: "case-converter",
    name: "Case Converter",
    description: "Change text to uppercase, lowercase and more.",
    category: "Text",
    href: "/tools/text/case-converter",
    icon: CaseSensitive,
    seo: { title: "Case Converter – Upper, Lower, Title & camelCase", description: "Convert text to UPPERCASE, lowercase, Title Case, Sentence case, camelCase, snake_case, kebab-case and more in real time. Accents and emoji are kept." },
  },
  {
    id: "duplicate-lines",
    name: "Remove Duplicate Lines",
    description: "Find and remove repeated lines from text.",
    category: "Text",
    href: "/tools/text/remove-duplicates",
    icon: Copy,
    seo: { title: "Remove Duplicate Lines – Clean Lists Online", description: "Remove repeated lines from lists and text. Match exactly or ignore case and extra spaces, and keep the first or last occurrence or only unique lines." },
  },
  {
    id: "text-compare",
    name: "Text Compare",
    description: "Compare two text documents side by side.",
    category: "Text",
    href: "/tools/text/compare",
    icon: GitCompare,
    seo: { title: "Text Compare – Find Differences Between Texts", description: "Compare two texts side by side and highlight line, word or character differences, with a similarity score and an exportable unified patch." },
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
    seo: { title: "Percentage Calculator – Increase & Decrease", description: "Work out a percentage of a number, what percent one value is of another, percentage increase or decrease and reverse percentages, with every step shown." },
    popular: true,
  },
  {
    id: "age",
    name: "Age Calculator",
    description: "Calculate your exact age from your birth date.",
    category: "Calculators",
    href: "/tools/calculators/age",
    icon: Cake,
    seo: { title: "Age Calculator – Exact Age in Years and Days", description: "Calculate exact age in years, months and days from a date of birth, with leap years handled correctly, total days lived and a next-birthday countdown." },
  },
  {
    id: "bmi",
    name: "BMI Calculator",
    description: "Calculate your body mass index.",
    category: "Calculators",
    href: "/tools/calculators/bmi",
    icon: Scale,
    seo: { title: "BMI Calculator for Adults – Metric & Imperial", description: "Calculate adult body mass index in kg and cm or lb, ft and in, and see the WHO category on a visual range. A screening estimate, not a medical diagnosis." },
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
    seo: { title: "Loan EMI Calculator – Monthly Payment & Schedule", description: "Calculate monthly EMI, total interest and a month-by-month amortization schedule for home, car, personal or education loans in INR, USD, EUR and more." },
  },
  {
    id: "date-difference",
    name: "Date Difference Calculator",
    description: "Find the duration between two dates.",
    category: "Calculators",
    href: "/tools/calculators/date-difference",
    icon: CalendarDays,
    seo: { title: "Date Difference Calculator – Days Between Dates", description: "Find the exact years, months and days between two dates, or add and subtract days, weeks, months or years with correct leap-year calendar arithmetic." },
  },

  // OTHER TOOLS
  {
    id: "qr-generator",
    name: "QR Code Generator",
    description: "Create QR codes from text or website links.",
    category: "Other",
    href: "/tools/other/qr-generator",
    icon: QrCode,
    seo: { title: "QR Code Generator – URL, Wi-Fi, vCard, PNG & SVG", description: "Create QR codes for links, text, Wi-Fi, email, phone, SMS and vCard contacts, with custom colours. Download a print-ready SVG or a PNG up to 1024 px." },
    popular: true,
  },
  {
    id: "password-generator",
    name: "Password Generator",
    description: "Generate secure random passwords.",
    category: "Other",
    href: "/tools/other/password-generator",
    icon: ShieldCheck,
    seo: { title: "Strong Password Generator – Random & Secure", description: "Generate random passwords and PINs with the Web Crypto API. Choose length and character sets, exclude look-alike characters and see the entropy estimate." },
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
