import { studioLimits, type StudioConfig } from "./settings";

export type Rect = { x: number; y: number; width: number; height: number };

export function getVisibleBounds(data: Uint8ClampedArray, width: number, height: number): Rect | null {
  let left = width, top = height, right = -1, bottom = -1, count = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] < 24) continue;
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
      count++;
    }
  }
  if (count < Math.max(1, width * height * 0.0005)) return null;
  return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

export function planComposition(sourceWidth: number, sourceHeight: number, bounds: Rect, config: StudioConfig) {
  const original = config.sizing === "original";
  const boxWidth = original ? sourceWidth : config.width;
  const boxHeight = original ? sourceHeight : config.height;
  const paddingRatio = config.padding / 100;
  const available = 1 - paddingRatio * 2;
  const widthScale = boxWidth * available / bounds.width;
  const heightScale = boxHeight * available / bounds.height;

  // Fit shrinks the canvas to the proportional image. Exact and fill keep the configured canvas.
  const fitScale = config.sizing === "fill" ? Math.max(widthScale, heightScale) : Math.min(widthScale, heightScale);
  const scale = Math.min((original ? Math.min(1, fitScale) : fitScale) * config.scale / 100, config.preventUpscale ? 1 : Infinity);
  const width = config.sizing === "fit" ? Math.min(boxWidth, Math.max(1, Math.round(bounds.width * scale / available))) : boxWidth;
  const height = config.sizing === "fit" ? Math.min(boxHeight, Math.max(1, Math.round(bounds.height * scale / available))) : boxHeight;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1
    || Math.max(width, height) > studioLimits.outputEdge || width * height > studioLimits.outputPixels) {
    throw new Error(`The output exceeds ${studioLimits.outputPixels / 1e6} megapixels or ${studioLimits.outputEdge.toLocaleString("en-US")} pixels per side. Choose smaller dimensions.`);
  }

  const inner = { x: width * paddingRatio, y: height * paddingRatio, width: width * available, height: height * available };
  const w = bounds.width * scale;
  const h = bounds.height * scale;
  const xRatio = { left: 0, center: 0.5, right: 1 }[config.alignX];
  const yRatio = { top: 0, center: 0.5, bottom: 1 }[config.alignY];
  return {
    width, height, inner,
    draw: {
      x: inner.x + (inner.width - w) * xRatio + width * config.offsetX / 100,
      y: inner.y + (inner.height - h) * yRatio + height * config.offsetY / 100,
      width: w,
      height: h,
    },
  };
}
