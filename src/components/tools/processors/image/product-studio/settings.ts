export const studioLimits = {
  files: 20, fileMiB: 15, collectionMiB: 60, inputPixels: 20_000_000,
  collectionPixels: 64_000_000, inputEdge: 6000, outputPixels: 16_000_000,
  outputEdge: 5000, outputMiB: 64, archiveMiB: 64, auxiliaryPixels: 8_000_000,
};
export const imageAccept = ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp";

export const formats = { jpeg: "JPG", png: "PNG", webp: "WebP" } as const;
export type StudioFormat = keyof typeof formats;
export type StudioConfig = {
  preset: string;
  width: number;
  height: number;
  lockAspect: boolean;
  sizing: "exact" | "fit" | "fill" | "original";
  preventUpscale: boolean;
  ai: boolean;
  centerForeground: boolean;
  background: "transparent" | "white" | "black" | "color" | "image";
  color: string;
  alignX: "left" | "center" | "right";
  alignY: "top" | "center" | "bottom";
  offsetX: number;
  offsetY: number;
  padding: number;
  scale: number;
  rotation: 0 | 90 | 180 | 270;
  watermark: "none" | "text" | "logo";
  watermarkText: string;
  watermarkColor: string;
  watermarkSize: number;
  watermarkOpacity: number;
  watermarkPosition: "top-left" | "top-right" | "center" | "bottom-left" | "bottom-right";
  watermarkPadding: number;
  watermarkRotation: number;
  logoScale: number;
  format: StudioFormat;
  quality: number;
  originalQuality: boolean;
  stripMetadata: boolean;
  targetKiB: number;
  naming: "original" | "prefix" | "suffix" | "sequence" | "product" | "sku";
  nameText: string;
};
export const defaultStudioConfig: StudioConfig = {
  preset: "square", width: 1200, height: 1200, lockAspect: false, sizing: "exact",
  preventUpscale: false, ai: false, centerForeground: true, background: "transparent",
  color: "#ffffff", alignX: "center", alignY: "center", offsetX: 0, offsetY: 0,
  padding: 0, scale: 100, rotation: 0, watermark: "none", watermarkText: "",
  watermarkColor: "#ffffff", watermarkSize: 36, watermarkOpacity: 60,
  watermarkPosition: "bottom-right", watermarkPadding: 18, watermarkRotation: 0,
  logoScale: 20, format: "png", quality: 90, originalQuality: false,
  stripMetadata: true, targetKiB: 0, naming: "original", nameText: "",
};

type StudioPreset = {
  id: string;
  label: string;
  width: number;
  height: number;
  marketplace?: {
    url: string;
    verified: string;
    guidance: string;
    noWatermark?: boolean;
    white?: boolean;
    jpeg?: boolean;
  };
};

const verified = "2026-12-05";
export const studioPresets: StudioPreset[] = [
  { id: "square", label: "Square product image", width: 1200, height: 1200 },
  { id: "high-res", label: "High-resolution product image", width: 2000, height: 2000 },
  { id: "thumbnail", label: "Website thumbnail", width: 600, height: 600 },
  { id: "social-square", label: "Social media square", width: 1080, height: 1080 },
  { id: "social-portrait", label: "Social media portrait", width: 1080, height: 1350 },
  { id: "shopify", label: "Shopify square", width: 2048, height: 2048, marketplace: {
    url: "https://help.shopify.com/en/manual/products/product-media/product-media-types",
    verified, guidance: "Shopify suggests 2048 × 2048 px for square images.",
  } },
  { id: "woo", label: "WooCommerce square", width: 800, height: 800, marketplace: {
    url: "https://woocommerce.com/document/adding-product-images-and-galleries/",
    verified, guidance: "WooCommerce recommends at least 800 × 800 px. Your theme may use a different crop.",
  } },
  { id: "etsy", label: "Etsy listing starting size", width: 2000, height: 2000, marketplace: {
    url: "https://help.etsy.com/hc/en-us/articles/115015663347-Requirements-and-Best-Practices-for-Images-in-Your-Etsy-Shop",
    verified, guidance: "Etsy recommends at least 2,000 px on each side. Keep an unedited listing photo where Etsy requires one.",
  } },
  { id: "ebay", label: "eBay listing starting size", width: 1600, height: 1600, marketplace: {
    url: "https://www.ebay.com/help/policies/listing-policies/picture-policy?id=4370",
    verified, noWatermark: true, jpeg: true,
    guidance: "eBay bars added borders, text and watermarks. Its seller guide recommends about 1,600 × 1,600 px. Check the finished crop for added borders.",
  } },
  { id: "amazon", label: "Amazon white product photo", width: 2000, height: 2000, marketplace: {
    url: "https://sellercentral.amazon.com/help/hub/reference/external/G1881?locale=en_us",
    verified, noWatermark: true, white: true, jpeg: true,
    guidance: "Pure white is the starting background, and 2,000 px is a studio preset. Review the current main-image requirements for your category.",
  } },
];

export function applyStudioPreset(config: StudioConfig, id: string): StudioConfig {
  const preset = studioPresets.find((entry) => entry.id === id);
  if (!preset) return { ...config, preset: "custom" };
  const market = preset.marketplace;
  return {
    ...config, preset: id, width: preset.width, height: preset.height, sizing: "exact",
    ...(market?.noWatermark && { watermark: "none" }),
    ...(market?.jpeg && { format: "jpeg", background: "white", padding: 0, preventUpscale: true }),
    ...(market?.white && { background: "white" }),
  };
}

export function effectiveConfig(config: StudioConfig, overrides: Partial<StudioConfig>): StudioConfig {
  const merged = { ...config, ...overrides, preset: config.preset };
  if (studioPresets.find(({ id }) => id === config.preset)?.marketplace?.noWatermark) merged.watermark = "none";
  return merged;
}

export function formatExtension(format: StudioFormat) {
  return format === "jpeg" ? "jpg" : format;
}
