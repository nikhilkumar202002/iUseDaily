import { tools } from "@/app/config/tools";
import type { ToolMetadata } from "@/app/components/tool-detail";

const tool = tools.find(({ id }) => id === "product-image-studio")!;

export const studioMetadata: ToolMetadata = {
  ...tool,
  categoryHref: "/categories/image",
  badge: "",
  instructions: [
    { step: 1, title: "Add a set of product photos", description: "Drop or browse for JPG, PNG or WebP files. Select the images you want to process, then sort them or set the order manually." },
    { step: 2, title: "Set the canvas, background and filenames", description: "Choose product dimensions, padding and export format. Use shared settings, or open a photo to adjust its placement and output separately." },
    { step: 3, title: "Review and download", description: "Process the selection, zoom in to check the result, and download a single image, a ZIP or a CSV report." },
  ],
  features: [],
  privacyNote: "Image processing, SKU mapping, watermarking and downloads happen on your device. When AI is enabled the browser requests the model and runtime files from iUseDaily.",
  relatedTools: ["/tools/image/background-remover", "/tools/image/compress", "/tools/image/resize", "/tools/image/convert", "/tools/image/crop", "/tools/image/rotate", "/tools/pdf/from-image"]
    .flatMap((href) => tools.filter((entry) => entry.href === href)),
  faqs: [
    { question: "Can I edit multiple product images at once?", answer: "Yes. Add up to 20 images within the displayed batch limits, choose the shared settings, and process the selection. You can override settings for any image." },
    { question: "Can I remove backgrounds from multiple images?", answer: "Yes, in a compatible browser. Turn on AI background removal to process your selected images one at a time. Review edges and retry failed images with or without AI." },
    { question: "Can I resize all images to the same dimensions?", answer: "Choose Exact canvas to fit the product inside uniform dimensions, or Fill and crop to fill the uniform canvas. Product proportions are preserved." },
    { question: "Can I add my company logo as a watermark?", answer: "Yes. Choose Logo image, upload your logo and adjust width, opacity, position and padding. Process one image to check it before running the batch." },
    { question: "Can I rename images using product SKU codes?", answer: "Yes. Select SKU filenames and enter an SKU per image or import a mapping CSV. A CSV output_filename field can provide the complete replacement name." },
    { question: "Can I download all processed images as a ZIP?", answer: "Yes. Download the successful outputs together or export only selected results. The originals are included only if you explicitly add them." },
    { question: "Are my product images uploaded to a server?", answer: "Your images and SKU data stay in the browser. If you turn on AI, your browser requests that model and its runtime from iUseDaily." },
    { question: "Can I use the tool on mobile?", answer: "Yes, in a current browser. Start with fewer images when using a phone with limited memory, especially when enabling AI or exporting large PNGs." },
    { question: "Can I save my processing settings?", answer: "Yes. Save and name settings in this browser, or export and import them as JSON. Images, backgrounds, logos and CSV mappings are kept out of saved presets." },
    { question: "Will the processed images meet marketplace requirements?", answer: "Presets are editable starting points based on published guidance. Check the latest rules for your listing type, region and marketplace before uploading." },
  ],
};
