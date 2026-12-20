const cover = { name: "01-application-cover.jpg", type: "image/jpeg" };
const supportingPage = { name: "02-supporting-page.png", type: "image/png" };

export const applicationSamples = {
  images: { label: "Load sample images", files: [cover, supportingPage] },
  image: { label: "Load sample JPG", files: [cover] },
  textPdf: { label: "Load sample text PDF", files: [{ name: "application-text.pdf", type: "application/pdf" }] },
  scannedPdf: { label: "Load sample scan PDF", files: [{ name: "application-scan.pdf", type: "application/pdf" }] },
};
