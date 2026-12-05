import { tools } from "@/app/config/tools";
import type { ToolMetadata } from "@/app/components/tool-detail";
import { backgroundImageLimits } from "@/src/components/tools/processors/image/background-remover/settings";

const tool = tools.find(({ id }) => id === "image-background-remover")!;

export const backgroundRemoverMetadata: ToolMetadata = {
  ...tool,
  heading: "Free AI Image Background Remover",
  categoryHref: "/categories/image",
  badge: "",
  instructions: [
    { step: 1, title: "Choose an image", description: "Drop a JPG, PNG or WebP file into the upload area. You can also browse or paste a copied image." },
    { step: 2, title: "Remove the background", description: "Select Remove background. The browser downloads the model on first use, then identifies the main subject on your device." },
    { step: 3, title: "Check and download", description: "Compare the edges with the original. Download the transparent PNG, or select a color or image to create a separate copy with an opaque background." },
  ],
  features: [],
  privacyNote: "The browser requests the model and runtime from iUseDaily. Inference, previews, background replacement and PNG creation happen on your device.",
  relatedTools: ["/tools/image/compress", "/tools/image/resize", "/tools/image/crop", "/tools/image/convert", "/tools/image/rotate", "/tools/pdf/from-image"]
    .flatMap((href) => tools.filter((entry) => entry.href === href)),
  faqs: [
    { question: "How do I remove a background from an image?", answer: "Choose an image, select Remove background, and review the result beside the original. Download the transparent PNG when you are ready." },
    { question: "Is this AI background remover free?", answer: "Yes. You can remove backgrounds and download the PNG without payment or an account." },
    { question: "Can I download a transparent PNG?", answer: "Yes. Download transparent PNG keeps an alpha channel so that the removed background shows whatever is behind the image." },
    { question: "Can I remove the background from a JPG image?", answer: "Yes. JPG, JPEG, PNG and WebP files are supported. The result uses PNG, which can represent transparency." },
    { question: "Are my images uploaded to a server?", answer: "Your images stay in your browser. Your device downloads model and runtime files from iUseDaily on first use and runs the AI locally." },
    { question: "Does background removal reduce image quality?", answer: "The PNG keeps the browser-decoded image dimensions within the limits shown. Segmentation changes pixel transparency and may soften fine edges such as hair or fur." },
    { question: "Why does the first background removal take longer?", answer: "The browser needs to download and initialize the model and inference runtime. Later runs can reuse the session or cached files." },
    { question: "Can I change the image background color?", answer: "Yes. Choose white, black, brand blue or a custom color, or use another image. Download a customized PNG to keep that background." },
    { question: "Can I use the background remover on mobile?", answer: `Yes, in compatible modern mobile browsers. The tool accepts images up to ${backgroundImageLimits.pixels / 1e6} megapixels. Available memory and first-download speed vary by device.` },
    { question: "Can I remove backgrounds from product photos?", answer: "Yes. An isolated product with clear edges works best. Check that transparent items, reflections and thin details still look right before using the PNG in a listing." },
  ],
};
