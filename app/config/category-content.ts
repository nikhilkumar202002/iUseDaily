import type { ToolCategory } from "./tools";

export const categoryContent = {
  PDF: {
    description: "Prepare assignments, scan packets and office documents with tools to merge, split, rotate, compress and convert PDF files.",
    example: "For one upload, merge a cover sheet and the main report in that order. If a scan is sideways, rotate it before merging. Check the page count and any links in the finished file.",
    question: "Can I extract text from every PDF?",
    answer: "PDF to Text reads the existing text layer. A scan that contains only images needs an OCR workflow before its text can be extracted.",
  },
  Image: {
    description: "Crop images, resize to exact dimensions, change formats and reduce file size for websites, applications and presentations.",
    example: "When a portal specifies an aspect ratio, crop the subject first. Set the requested pixel dimensions next, then choose the required output format and check the file size.",
    question: "Which format should I choose for a transparent image?",
    answer: "PNG is a practical choice when transparency is required. JPEG cannot store transparency. Confirm the receiving site accepts the format you choose.",
  },
  Text: {
    description: "Count words and characters, compare versions and clean lists for writing, editing and development tasks.",
    example: "Before handing over instructions, compare the old and new text line by line. Then check word count separately if the destination has a length limit.",
    question: "Will word and character counts match every editor?",
    answer: "Editors can count whitespace, punctuation and Unicode differently. Check the exact counting rules when a submission has a strict limit.",
  },
  Calculators: {
    description: "Calculate percentages, age, date differences, discounts, BMI, GST and estimated monthly loan payments.",
    example: "To compare loan offers, run both using the same principal and term. Compare total repayment as well as monthly payments, then verify each lender’s fees separately.",
    question: "Does the GST calculator select the applicable rate?",
    answer: "You supply the rate and tax structure. Confirm the applicable rate and place of supply before using an amount on an invoice.",
  },
  Other: {
    description: "Make QR codes, generate passwords and convert meeting times across time zones with everyday browser utilities.",
    example: "Create a QR code for a stable business link, print one proof and scan it before making a batch. For a cross-time-zone meeting, include the date in both locations.",
    question: "Can I edit a QR code’s destination after printing it?",
    answer: "A static QR code keeps the exact value it originally encoded. You can change a page or redirect at an address you control without changing the printed code.",
  },
} satisfies Record<ToolCategory, { description: string; example: string; question: string; answer: string }>;
