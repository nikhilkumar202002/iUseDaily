import { z } from "zod";
import { studioPresets, type StudioConfig } from "./settings";

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const whole = (min: number, max: number) => z.number().int().min(min).max(max);
const text = z.string().max(180);
const studioSchema: z.ZodType<StudioConfig> = z.object({
  preset: z.string().refine((id) => id === "custom" || studioPresets.some((preset) => preset.id === id)),
  width: whole(1, 5000), height: whole(1, 5000), lockAspect: z.boolean(),
  sizing: z.enum(["exact", "fit", "fill", "original"]), preventUpscale: z.boolean(),
  ai: z.boolean(), centerForeground: z.boolean(),
  background: z.enum(["transparent", "white", "black", "color", "image"]), color,
  alignX: z.enum(["left", "center", "right"]), alignY: z.enum(["top", "center", "bottom"]),
  offsetX: whole(-50, 50), offsetY: whole(-50, 50), padding: whole(0, 40), scale: whole(25, 200),
  rotation: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]),
  watermark: z.enum(["none", "text", "logo"]), watermarkText: text, watermarkColor: color,
  watermarkSize: whole(6, 500), watermarkOpacity: whole(0, 100),
  watermarkPosition: z.enum(["top-left", "top-right", "center", "bottom-left", "bottom-right"]),
  watermarkPadding: whole(0, 500), watermarkRotation: whole(-180, 180), logoScale: whole(5, 100),
  format: z.enum(["jpeg", "png", "webp"]), quality: whole(10, 100),
  originalQuality: z.boolean(), stripMetadata: z.boolean(), targetKiB: whole(0, 15000),
  naming: z.enum(["original", "prefix", "suffix", "sequence", "product", "sku"]), nameText: text,
});

export type SavedPreset = { name: string; config: StudioConfig };
const savedPreset = z.object({ name: z.string().trim().min(1).max(64), config: studioSchema });
const presetFile = z.object({
  version: z.literal(1),
  presets: z.array(savedPreset).max(30).refine((presets) =>
    new Set(presets.map(({ name }) => name.toLowerCase())).size === presets.length),
});
const storageKey = "iusedaily-product-studio-presets-v1";

export function parsePresets(text: string): SavedPreset[] {
  try {
    return presetFile.parse(JSON.parse(text)).presets;
  } catch {
    throw new Error("The file does not contain valid version 1 studio presets.");
  }
}

export function serializePresets(presets: SavedPreset[]) {
  return JSON.stringify(presetFile.parse({ version: 1, presets }), null, 2);
}

export function loadPresets() {
  const stored = localStorage.getItem(storageKey);
  return stored ? parsePresets(stored) : [];
}

export function storePresets(presets: SavedPreset[]) {
  localStorage.setItem(storageKey, serializePresets(presets));
}
