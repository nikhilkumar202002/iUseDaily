import { expansionContent, expansionThemes } from "@/app/config/expansion-categories";
import {
  BookOpen, BriefcaseBusiness, Camera, CodeXml, FileCheck, FileText, GraduationCap,
  Image, LayoutGrid, PencilLine, ScanLine, ShoppingBag, Wallet, Wrench, Calculator,
  Type, QrCode, KeyRound, ShieldCheck, Clock, CalendarDays, Receipt, type LucideIcon,
} from "lucide-react";
import type { ToolCategory } from "@/app/config/tools";

const categoryThemes = {
  ...expansionThemes,
  PDF: { accent: "#DC2626", tint: "#FEF2F2", ink: "#B91C1C", line: "#FECACA", darkTint: "#29181E", darkInk: "#FCA5A5", darkLine: "#5D3039", icon: FileText },
  Image: { accent: "#2563EB", tint: "#EFF6FF", ink: "#1D4ED8", line: "#BFDBFE", darkTint: "#152339", darkInk: "#93C5FD", darkLine: "#344D74", icon: Image },
  Text: { accent: "#7C3AED", tint: "#F5F3FF", ink: "#6D28D9", line: "#DDD6FE", darkTint: "#241D39", darkInk: "#C4B5FD", darkLine: "#4C3A70", icon: Type },
  Calculators: { accent: "#059669", tint: "#ECFDF5", ink: "#047857", line: "#A7F3D0", darkTint: "#122B28", darkInk: "#6EE7B7", darkLine: "#2E594E", icon: Calculator },
  Other: { accent: "#D97706", tint: "#FFFBEB", ink: "#92400E", line: "#FDE68A", darkTint: "#302417", darkInk: "#FCD34D", darkLine: "#664D2C", icon: Wrench },
} satisfies Record<ToolCategory, { accent: string; tint: string; ink: string; line: string; darkTint: string; darkInk: string; darkLine: string; icon: LucideIcon }>;

export { categoryThemes };

type CategoryContent = {
  title: string;
  eyebrow: string;
  description: string;
  overviewTitle: string;
  overview: [string, string];
  uses: { title: string; description: string; tool: string; icon: LucideIcon }[];
  steps: [string, string][];
  privacy: string;
  faqs: [string, string][];
};

export const categoryContent = {
  ...expansionContent,
  PDF: {
    title: "Free Online PDF Tools",
    eyebrow: "Your digital PDF toolkit",
    description: "Use browser-based PDF utilities to merge, split, compress, rotate and convert documents. Get assignments, applications and office files ready to share.",
    overviewTitle: "Manage PDFs from first page to final submission",
    overview: [
      "Combine separate files into one submission, pull out just the pages a recipient needs, or correct a sideways scan. Choose PDF to Image for a visual preview, Image to PDF to arrange and combine photos or scans, and PDF to Text when you need to reuse selectable text.",
      "Start with a copy if a document contains forms, links, signatures, or bookmarks you need to preserve. Open the result before sending it, especially after combining documents or rewriting a PDF to reduce its size.",
    ],
    uses: [
      { title: "College assignments", description: "Put a cover sheet, report, and appendices into one file in the required order.", tool: "/tools/pdf/merge", icon: GraduationCap },
      { title: "Business reports", description: "Extract the pages relevant to a meeting instead of distributing the entire report.", tool: "/tools/pdf/split", icon: BriefcaseBusiness },
      { title: "Invoices and records", description: "Combine photos of paper receipts into a PDF for your records.", tool: "/tools/pdf/from-image", icon: Receipt },
      { title: "Online applications", description: "Try an optimized copy and compare the result with the portal’s size limit.", tool: "/tools/pdf/compress", icon: FileCheck },
      { title: "Teaching resources", description: "Fix the orientation of scanned worksheet pages before sharing them with students.", tool: "/tools/pdf/rotate", icon: BookOpen },
    ],
    steps: [
      ["Choose an operation", "Pick a tool for combining, editing, or converting your document."],
      ["Select your files", "Add the source PDFs or images. Keep the originals as backups."],
      ["Set the options", "Check the file order, page range, or output settings before processing."],
      ["Review your result", "Download the file or copy the extracted text, then check the result."],
    ],
    privacy: "The PDF tools read selected files and generate results in your browser. You can use them without an account. Opening site pages and loading assets still involves ordinary website requests.",
    faqs: [
      ["Do I need an account to edit a PDF?", "The PDF tools are free to use without an account or installation. Open the tool in a current browser and select a local file."],
      ["Can I extract text from a scanned PDF?", "PDF to Text reads an existing text layer. A scan consisting only of page images needs a separate OCR workflow to make its words selectable."],
      ["Will every PDF get smaller?", "Results depend on the document structure. The optimizer rewrites PDF objects without downsampling embedded photos, so an already optimized file may stay the same size or get larger."],
      ["Can I process PDFs on my phone?", "Yes, in a current mobile browser. Large scans and multi-file jobs can hit device memory limits. Try smaller batches and keep the source files."],
      ["How do I handle a password-protected input?", "Many PDF tools require an unencrypted copy. If you are authorized to edit it, open and export an unlocked copy in an appropriate PDF reader before using the tool."],
      ["Can I create one PDF from photos or screenshots?", "Use Images to PDF to put the supported pictures in order and select the page size. The result contains image pages without a searchable text layer."],
      ["How can I keep only pages 2–4 and 7?", "Enter 2-4,7 in Split PDF. Check whether you need one combined extract or separate downloads."],
      ["Can I correct a single sideways page?", "Select that page in Rotate PDF and preview it before downloading the result."],
      ["Should I export a page as an image or extract its text?", "Use PDF to Image to preserve how the page looks. Use PDF to Text if you need editable text from an existing text layer."],
      ["Can I add a password to a PDF before sharing it?", "Use Protect PDF on an authorized unencrypted copy. Verify that the downloaded file opens in the recipient’s reader and share the password separately."],
    ],
  },
  Image: {
    title: "Free Online Image Tools",
    eyebrow: "Your image editing toolkit",
    description: "Use photo editing tools to resize, crop, compress and convert images or remove backgrounds for websites, profiles and product listings.",
    overviewTitle: "Prepare images for the place they’ll be used",
    overview: [
      "Dimensions, file size, and format are separate decisions. Crop to frame the subject, resize to meet pixel requirements, then choose a format and quality setting. For front-end work, Image to Base64 can encode a small asset as text.",
      "Choose the output for the destination. JPEG can suit photographs but cannot retain transparency. PNG is useful for screenshots and transparent graphics. A large source image can take more browser memory than its file size suggests.",
    ],
    uses: [
      { title: "Product photo batches", description: "Apply shared dimensions and filenames to a catalogue, then export the batch as a ZIP.", tool: "/tools/image/product-image-studio", icon: Camera },
      { title: "Website images", description: "Compare compressed versions before replacing a heavy image on a page.", tool: "/tools/image/compress", icon: CodeXml },
      { title: "Social media", description: "Crop a photo around the subject to fit your intended post or profile frame.", tool: "/tools/image/crop", icon: LayoutGrid },
      { title: "Application photos", description: "Set the pixel dimensions requested by the form and check the exported size.", tool: "/tools/image/resize", icon: ScanLine },
      { title: "Design handoff", description: "Export a graphic in the format your collaborator’s workflow accepts.", tool: "/tools/image/convert", icon: PencilLine },
      { title: "Product photography", description: "Isolate a product on a transparent background before adding it to a listing.", tool: "/tools/image/background-remover", icon: Camera },
    ],
    steps: [
      ["Decide what to change", "Check the destination’s dimensions, file format, and size limit."],
      ["Choose the source image", "Open the right tool and select your file from your device."],
      ["Set and review", "Adjust the frame, dimensions, format, or quality as needed."],
      ["Save the result", "Download a new copy and inspect it at the size it will be used."],
    ],
    privacy: "Image files are read and processed in your browser. The tools do not require an account. Downloads and copies you create are handled by your device, while ordinary website requests still reach the host.",
    faqs: [
      ["Should I crop or resize first?", "Crop first if the source has a different aspect ratio from the target. Resize the crop afterward so the subject keeps its proportions."],
      ["Which export formats can I use?", "Image Converter exports JPEG, PNG, or WebP where the browser supports the encoder. Other tools may offer a different set of options, so check the tool’s output settings."],
      ["Which format is best for a transparent graphic?", "Choose PNG when the recipient accepts it and transparency is required. WebP can also retain transparency. JPEG replaces transparent areas with a background."],
      ["Can I use the image tools without installing anything?", "Yes. The tools work in a current browser and do not require a sign-up. Large images may need more memory than a phone can provide."],
      ["Will a converted GIF stay animated?", "Image Converter exports a still image from an animated GIF. Use an animation-aware workflow when you need to preserve movement."],
      ["Can I resize an image for a form with exact pixel requirements?", "Yes. Set the required aspect ratio and use Image Resizer for the target width and height. Check the download against the form’s limits."],
      ["Can I guarantee an image will come out below 50 KB?", "Target-size compression is best effort. If your export is still too large, reduce the dimensions if the destination allows it and check readability."],
      ["What can I do when the background remover misses fine detail?", "Use a source with a clear subject and inspect hair, fur and transparent material at full size before exporting."],
      ["Can I apply the same canvas size to a batch of product photos?", "Product Image Studio can process a batch using common settings. Preview a few representative photos before exporting the whole set."],
      ["Does converting a compressed image to PNG restore its quality?", "No. PNG can preserve the pixels it receives, but it cannot restore detail lost during earlier compression."],
    ],
  },
  Text: {
    title: "Free Online Text Tools",
    eyebrow: "Your writing and editing toolkit",
    description: "Use text processing tools to count words and characters, compare revisions, change letter case, remove duplicate lines and generate placeholder copy.",
    overviewTitle: "Handle small text edits with confidence",
    overview: [
      "Use Word Counter for assignment limits, Character Counter for short fields, and Text Compare to see what changed between drafts. Case Converter adjusts capitalization, while Remove Duplicate Lines helps clean one-entry-per-line lists.",
      "Check your output against the destination’s rules. Word, character, and emoji counts can differ by editor. Compare highlights text differences, and case conversion still needs a review for names, acronyms, and code.",
    ],
    uses: [
      { title: "Academic assignments", description: "Count the main text separately when references are excluded from the limit.", tool: "/tools/text/word-counter", icon: GraduationCap },
      { title: "Content writing", description: "Check the length of captions and short fields before publishing.", tool: "/tools/text/character-counter", icon: PencilLine },
      { title: "Software development", description: "Generate placeholder copy to test wrapping in a prototype.", tool: "/tools/text/lorem-ipsum", icon: CodeXml },
      { title: "Editing and proofreading", description: "Compare two versions of instructions to spot changed wording.", tool: "/tools/text/compare", icon: BookOpen },
      { title: "Document preparation", description: "Clean a repeated list while keeping useful entries in their original order.", tool: "/tools/text/remove-duplicates", icon: FileCheck },
    ],
    steps: [
      ["Pick the task", "Choose counting, comparison, formatting, cleanup, or placeholder copy."],
      ["Enter your text", "Type or paste the relevant passage. For a comparison, enter both versions."],
      ["Check the options", "Choose a case style or matching rule where the tool offers one."],
      ["Use the output", "Review the result, then copy or download it where available."],
    ],
    privacy: "Text operations run in the browser without an account. Text you copy or save is then managed by your device or by the service you choose to paste it into. Website page and asset requests are separate from text processing.",
    faqs: [
      ["Why does my word count differ from my editor’s?", "Editors can treat hyphenation, punctuation, and different languages differently. Use the rules of the final submission system for strict limits."],
      ["Do spaces and emoji count as characters?", "The tool shows several counts, including with and without spaces. A destination may count emoji, line breaks, or bytes using different rules."],
      ["Can I remove duplicates without sorting the list?", "Yes. Keep the original ordering setting and review the first or last occurrence option. Check whether case and spaces should matter before processing."],
      ["Can I use the text tools on a phone without an account?", "Yes. Open the tool in a current browser and paste or enter your text. Large documents may be easier to inspect on a larger screen."],
      ["Where does the text get processed?", "The tools compare, count, and convert inputs in your browser. Choosing to copy or download output creates a separate copy on your device."],
      ["How can I check whether a draft fits a character limit?", "Paste the final text into Character Counter. Check the count required by the destination, including how it counts spaces, emoji and line breaks."],
      ["Which tool should I use to compare two revisions?", "Use Text Compare. Choose line mode for structural edits, word mode for phrases or character mode for small spelling changes."],
      ["Can I convert a list of labels to a consistent case?", "Use Case Converter, then review abbreviations, brand names and words with language-specific capitalization."],
      ["Can I generate text to test a layout?", "Use Lorem Ipsum Generator for placeholder copy. Test long headings, URLs and real content before publishing."],
      ["How do I count words in a PDF?", "Extract selectable text with PDF to Text first, then paste the relevant passage into Word Counter. Image-only pages require OCR."],
    ],
  },
  Calculators: {
    title: "Free Online Calculators",
    eyebrow: "Your everyday calculation toolkit",
    description: "Calculate percentages, discounts, age, BMI, date differences, GST and loan payments with free online calculators for everyday decisions.",
    overviewTitle: "Check the numbers behind an everyday decision",
    overview: [
      "Find a percentage for a score, compare the price after a discount, or check the days between two dates. Use GST Calculator with the applicable rate and Loan EMI Calculator to compare estimated repayments based on entered assumptions.",
      "Use the estimates to understand how an input affects the result. Check official tax treatment and lender terms before acting on financial figures. BMI is a general screening measure and cannot diagnose a health condition.",
    ],
    uses: [
      { title: "Academic calculations", description: "Convert a score to a percentage before applying any course weighting.", tool: "/tools/calculators/percentage", icon: GraduationCap },
      { title: "Shopping discounts", description: "Compare final prices when multiple discounts apply one after another.", tool: "/tools/calculators/discount", icon: ShoppingBag },
      { title: "Business GST estimates", description: "Separate taxable value and tax using a rate you have verified.", tool: "/tools/calculators/gst", icon: Receipt },
      { title: "Loan repayment estimates", description: "Compare monthly payments for different terms using the same stated rate.", tool: "/tools/calculators/loan-emi", icon: Wallet },
      { title: "Everyday planning", description: "Check elapsed days or count both dates when a schedule calls for it.", tool: "/tools/calculators/date-difference", icon: CalendarDays },
    ],
    steps: [
      ["Choose a calculator", "Find the calculator that matches the question you’re trying to answer."],
      ["Set units and inputs", "Enter amounts, rates, or dates using the correct units and mode."],
      ["Read the breakdown", "Review the result and any rounding, date, or calculation assumptions."],
      ["Verify before relying on it", "Confirm important figures against the original quote, rules, or source."],
    ],
    privacy: "The calculators process values in the browser and work without registration. Page and asset requests still reach the host. Use only the values needed for the calculation and avoid including private details in a site search.",
    faqs: [
      ["How do I choose the GST rate?", "Use the applicable official rate and place-of-supply treatment for the transaction. The calculator applies the inputs you choose and does not classify the supply."],
      ["Will the EMI match a lender’s quote?", "The calculator estimates monthly payments from your principal, rate, and term. Fees, payment dates, rate changes, and lender rounding can change the actual result."],
      ["When should I count the end date?", "Use the inclusive option when both dates count, such as an event covering its first and last day. Use the default elapsed interval to measure time between dates."],
      ["Can I use BMI for a diagnosis?", "No. Adult BMI is a screening measure based on height and weight. It does not directly measure body fat or diagnose a condition."],
      ["Are the calculators available on mobile?", "Yes, in a current browser without a sign-up. Check the units and rounding shown when you copy a number into another document."],
      ["How can I check a price with two discounts?", "Use Discount Calculator and enter both discounts in order. Each one applies to the remaining price."],
      ["How are percentage points different from a percentage change?", "A rise from 20% to 25% is 5 percentage points and a relative increase of 25%."],
      ["Can I calculate my age as of a specific application date?", "Use Age Calculator and set the reference date to the stated cutoff. Follow the application’s rules for exceptions."],
      ["Which calculator should I use to remove GST from a total?", "Use GST Calculator’s inclusive mode and enter the tax-inclusive amount and the applicable rate."],
      ["Do I need to enter currencies or units?", "Use the same currency for price or loan inputs, as the tools do not convert currencies. Choose the displayed measurement units for height and weight."],
    ],
  },
  Other: {
    title: "Everyday Online Tools",
    eyebrow: "Your everyday digital toolkit",
    description: "Use free everyday utilities to make a QR code, generate a strong password, check a sample password or find a meeting time across time zones.",
    overviewTitle: "Get everyday digital tasks done in a few steps",
    overview: [
      "Create a QR code for a public link, generate a password that meets an account’s length and character rules, or convert a meeting time on the actual meeting date. Each utility focuses on one task and gives you an output you can review before using it.",
      "Scan a QR code before printing it, treat strength scores as approximate, and share destination dates as well as times. Clock changes can cause a local time to occur twice or be skipped entirely.",
    ],
    uses: [
      { title: "Business QR codes", description: "Turn a menu or booking link into a QR code and test a print before distributing it.", tool: "/tools/other/qr-generator", icon: QrCode },
      { title: "Unique passwords", description: "Generate a password that meets a site’s requirements and store it in your manager.", tool: "/tools/other/password-generator", icon: KeyRound },
      { title: "Strength estimates", description: "Compare made-up passwords to learn how predictable patterns affect a score.", tool: "/tools/other/password-checker", icon: ShieldCheck },
      { title: "Time conversions", description: "Set the meeting date and compare the time in each participant’s location.", tool: "/tools/other/time-converter", icon: Clock },
    ],
    steps: [
      ["Select a utility", "Pick the tool for a code, a password, a strength estimate, or a meeting time."],
      ["Set the relevant inputs", "Use the destination link, password options, an invented sample, or the date and time."],
      ["Check the result", "Scan a QR preview, check password rules, or confirm the resulting date and zone."],
      ["Save or share carefully", "Download or copy where offered, keeping passwords and private QR data out of public posts."],
    ],
    privacy: "Passwords and QR inputs are processed in your browser without an account. Anyone who scans a shared QR code can read its encoded information. Keep private credentials out of public codes and use invented samples in the password checker. As on other pages, loading the site still makes ordinary requests to its host.",
    faqs: [
      ["Can I change a printed QR code’s destination?", "A static code keeps the value it originally encoded. You can update a destination page or set a redirect at a URL you control."],
      ["What file types are available for QR codes?", "QR Code Generator exports PNG and SVG. Scan the exported file or a print proof before you distribute it."],
      ["How is a new password generated?", "The generator uses the browser’s Web Crypto random number generator. Choose a unique password that meets the service’s requirements and store it in a password manager."],
      ["Can the strength checker tell whether a password has leaked?", "The result is a heuristic estimate. It does not check breach history or predict how long a real attacker would take. Use a made-up example in the checker."],
      ["Why does the meeting date matter?", "Time-zone offsets can change during the year. Enter the actual meeting date to account for those changes and check whether the destination falls on another day."],
      ["Can I turn a public menu link into a QR code?", "Select the website URL option, enter the public address, then test the code with a second device."],
      ["Does sharing a Wi-Fi QR code share the password?", "People with the code can read or use the credentials it encodes. Share it only with the intended audience."],
      ["What should I do if a service rejects a generated password?", "Check its accepted length and symbols, then adjust the generator settings and create a new password for that account."],
      ["Why did another city show tomorrow’s date?", "Time-zone differences can cross midnight. Check the local date along with the clock time."],
      ["Do I need software to use these utilities?", "Use a current browser. The utilities process the text and settings you enter on your device."],
    ],
  },
} satisfies Record<ToolCategory, CategoryContent>;
