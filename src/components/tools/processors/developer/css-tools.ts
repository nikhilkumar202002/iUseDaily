/** CSS unit conversion and gradient / box-shadow CSS generation. */

export const cssUnits = ["px", "rem", "em", "vw", "vh", "%"] as const;
export type CssUnit = (typeof cssUnits)[number];
export type UnitContext = { rootFontSize: number; parentFontSize: number; viewportWidth: number; viewportHeight: number; reference: number };

export const defaultUnitContext: UnitContext = { rootFontSize: 16, parentFontSize: 16, viewportWidth: 1440, viewportHeight: 900, reference: 1200 };

function pxPerUnit(unit: CssUnit, context: UnitContext) {
  switch (unit) {
    case "px": return 1;
    case "rem": return context.rootFontSize;
    case "em": return context.parentFontSize;
    case "vw": return context.viewportWidth / 100;
    case "vh": return context.viewportHeight / 100;
    case "%": return context.reference / 100;
  }
}

export function convertCssUnit(value: number, from: CssUnit, context: UnitContext) {
  for (const [key, number] of Object.entries(context)) {
    if (!Number.isFinite(number) || number <= 0) throw new Error(`${key} must be a positive number.`);
  }
  if (!Number.isFinite(value)) throw new Error("Enter a number.");
  const px = value * pxPerUnit(from, context);
  return Object.fromEntries(cssUnits.map((unit) => [unit, px / pxPerUnit(unit, context)])) as Record<CssUnit, number>;
}

export function formatCssNumber(value: number, digits = 4) {
  const rounded = Number(value.toFixed(digits));
  return Object.is(rounded, -0) ? "0" : String(rounded);
}

export type ColorStop = { id: string; color: string; alpha: number; position: number };
export type Gradient = {
  type: "linear" | "radial" | "conic";
  angle: number;
  shape: "circle" | "ellipse";
  position: string;
  stops: ColorStop[];
};

export function hexToRgb(hex: string) {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) throw new Error(`“${hex}” is not a hex colour.`);
  const full = match[1].length === 3 ? match[1].split("").map((c) => c + c).join("") : match[1];
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number];
}

export function colorWithAlpha(hex: string, alpha: number) {
  const a = Math.min(1, Math.max(0, alpha));
  if (a >= 1) return hex.toLowerCase();
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${formatCssNumber(a, 3)})`;
}

export function gradientCss(gradient: Gradient) {
  if (gradient.stops.length < 2) throw new Error("A gradient needs at least two colour stops.");
  const stops = [...gradient.stops].sort((a, b) => a.position - b.position)
    .map((stop) => `${colorWithAlpha(stop.color, stop.alpha)} ${formatCssNumber(Math.min(100, Math.max(0, stop.position)), 2)}%`).join(", ");
  const angle = ((gradient.angle % 360) + 360) % 360;
  if (gradient.type === "linear") return `linear-gradient(${angle}deg, ${stops})`;
  if (gradient.type === "radial") return `radial-gradient(${gradient.shape} at ${gradient.position}, ${stops})`;
  return `conic-gradient(from ${angle}deg at ${gradient.position}, ${stops})`;
}

export type ShadowLayer = { id: string; x: number; y: number; blur: number; spread: number; color: string; opacity: number; inset: boolean };

export function shadowCss(layers: ShadowLayer[]) {
  if (!layers.length) return "none";
  return layers.map((layer) => {
    const parts = [layer.inset ? "inset" : "", `${layer.x}px`, `${layer.y}px`, `${Math.max(0, layer.blur)}px`, `${layer.spread}px`, colorWithAlpha(layer.color, layer.opacity)];
    return parts.filter(Boolean).join(" ");
  }).join(",\n    ");
}
