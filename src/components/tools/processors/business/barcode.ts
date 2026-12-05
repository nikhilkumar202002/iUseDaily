import { z } from "zod";
import { currencies } from "./document";
import { hexRgb, paperSizes } from "./pdf";

export const barcodeFormats = [
  "Code 128",
  "Code 39",
  "EAN-13",
  "EAN-8",
  "UPC-A",
  "ITF-14",
  "QR Code",
] as const;
export type BarcodeFormat = (typeof barcodeFormats)[number];
const encoderNames = {
  "Code 128": "CODE128",
  "Code 39": "CODE39",
  "EAN-13": "EAN13",
  "EAN-8": "EAN8",
  "UPC-A": "UPC",
  "ITF-14": "ITF14",
} as const;
const lengths: Partial<Record<BarcodeFormat, number>> = {
  "EAN-13": 13,
  "EAN-8": 8,
  "UPC-A": 12,
  "ITF-14": 14,
};
export const labelTemplates = [
  "Retail price",
  "Supermarket shelf",
  "Jewellery tag",
  "Warehouse inventory",
  "Asset tracking",
  "Product packaging",
  "Shipping reference",
] as const;
export const dimensionPresets = [
  "40 × 30 mm",
  "50 × 25 mm",
  "50 × 30 mm",
  "60 × 40 mm",
  "70 × 50 mm",
  "100 × 150 mm",
  "Custom",
] as const;
export const labelFields = {
  name: "Product name",
  sku: "SKU",
  price: "Selling price",
  mrp: "MRP",
  batch: "Batch number",
  made: "Manufacturing date",
  expires: "Expiry date",
  description: "Description",
  custom: "Custom text",
} as const;
export const sheetKinds = [
  "A4",
  "A5",
  "US Letter",
  "Custom",
  "Single label",
  "Continuous roll",
] as const;
export const productColumns = [
  "product_name",
  "sku",
  "barcode_value",
  "barcode_type",
  "price",
  "mrp",
  "currency",
  "batch_number",
  "manufacturing_date",
  "expiry_date",
  "copies",
] as const;
const color = z.string().regex(/^#[\da-f]{6}$/i);
const image = z
  .string()
  .max(350_000)
  .regex(/^(?:data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/]+={0,2})?$/);

export const labelSchema = z.object({
  template: z.enum(labelTemplates),
  width: z.number().min(10).max(320),
  height: z.number().min(10).max(420),
  format: z.enum(barcodeFormats),
  module: z.number().min(0.16).max(2),
  bars: z.number().min(4).max(180),
  foreground: color,
  background: color,
  human: z.boolean(),
  quiet: z.number().int().min(0).max(40),
  check: z.boolean(),
  alignment: z.enum(["Left", "Center", "Right"]),
  placement: z.enum(["Top", "Bottom"]),
  font: z.number().min(1.6).max(12),
  spacing: z.number().min(0).max(6),
  bold: z.boolean(),
  symbol: z.boolean(),
  qr: z.boolean(),
  logo: z.boolean(),
  visible: z
    .array(
      z.enum(
        Object.keys(labelFields) as [
          keyof typeof labelFields,
          ...Array<keyof typeof labelFields>,
        ],
      ),
    )
    .max(Object.keys(labelFields).length),
});
export type LabelConfig = z.infer<typeof labelSchema>;
export const baseLabel: LabelConfig = {
  template: "Retail price",
  width: 60,
  height: 40,
  format: "Code 128",
  module: 0.33,
  bars: 12,
  foreground: "#111827",
  background: "#ffffff",
  human: true,
  quiet: 0,
  check: false,
  alignment: "Center",
  placement: "Bottom",
  font: 2.7,
  spacing: 1.3,
  bold: true,
  symbol: true,
  qr: false,
  logo: false,
  visible: ["name", "sku", "price"],
};
const layouts: Record<LabelConfig["template"], Partial<LabelConfig>> = {
  "Retail price": {},
  "Supermarket shelf": {
    width: 70,
    height: 50,
    alignment: "Left",
    font: 3.4,
    visible: ["name", "price", "mrp", "sku"],
  },
  "Jewellery tag": {
    width: 40,
    height: 30,
    bars: 8,
    module: 0.27,
    font: 2,
    visible: ["sku", "price"],
  },
  "Warehouse inventory": {
    width: 70,
    height: 50,
    bars: 18,
    font: 3.2,
    visible: ["name", "sku", "batch"],
  },
  "Asset tracking": {
    width: 50,
    height: 30,
    format: "QR Code",
    bars: 12,
    font: 2.5,
    visible: ["name", "sku"],
  },
  "Product packaging": {
    width: 70,
    height: 50,
    visible: ["name", "sku", "batch", "made", "expires"],
  },
  "Shipping reference": {
    width: 100,
    height: 150,
    bars: 30,
    font: 4,
    spacing: 2.4,
    visible: ["name", "sku", "description", "custom"],
  },
};
export function labelTemplate(template: LabelConfig["template"]): LabelConfig {
  return { ...baseLabel, ...layouts[template], template };
}

export type Product = {
  value: string;
  format?: string;
  name: string;
  sku: string;
  price: string;
  mrp: string;
  currency: string;
  batch: string;
  made: string;
  expires: string;
  description: string;
  custom: string;
  qr: string;
  copies: string;
};
export const blankProduct: Product = {
  value: "",
  name: "",
  sku: "",
  price: "",
  mrp: "",
  currency: "USD",
  batch: "",
  made: "",
  expires: "",
  description: "",
  custom: "",
  qr: "",
  copies: "1",
};
const aliases = new Map(
  barcodeFormats.map((format) => [
    format.toLowerCase().replace(/\W/g, ""),
    format,
  ]),
);
aliases.set("qr", "QR Code");
aliases.set("upc", "UPC-A");
export function readBarcodeFormat(value: string) {
  return aliases.get(value.toLowerCase().replace(/\W/g, ""));
}
export function checkDigit(value: string) {
  return String(
    (10 -
      ([...value]
        .reverse()
        .reduce(
          (sum, digit, index) => sum + Number(digit) * (index % 2 ? 1 : 3),
          0,
        ) %
        10)) %
      10,
  );
}

export function validateBarcode(
  value: string,
  format: BarcodeFormat,
  complete = false,
) {
  if (!value.trim()) throw new Error("Enter a barcode value.");
  const length = lengths[format];
  if (length) {
    if (!/^\d+$/.test(value)) throw new Error(`${format} accepts digits only.`);
    if (complete && value.length === length - 1)
      return value + checkDigit(value);
    if (value.length !== length)
      throw new Error(
        `${format} requires ${length} digits including its check digit.`,
      );
    if (checkDigit(value.slice(0, -1)) !== value.at(-1))
      throw new Error(`The ${format} check digit is incorrect.`);
  } else if (format === "Code 39" && !/^[0-9A-Z .$/+%\-]{1,64}$/.test(value)) {
    throw new Error(
      "Code 39 accepts up to 64 uppercase letters, digits, spaces and . - $ / + %.",
    );
  } else if (format === "Code 128" && !/^[ -~]{1,96}$/.test(value)) {
    throw new Error("Code 128 accepts up to 96 printable ASCII characters.");
  } else if (
    format === "QR Code" &&
    new TextEncoder().encode(value).length > 800
  ) {
    throw new Error("QR values can contain up to 800 UTF-8 bytes.");
  }
  return value;
}

type Encoding = {
  value: string;
  format: BarcodeFormat;
  bits?: string;
  matrix?: { size: number; data: ArrayLike<number> };
};
type Encoder = (
  result: { encodings?: { data: string }[] },
  value: string,
  options: { format: string; flat: boolean; displayValue: boolean },
) => void;
export async function encodeBarcode(
  value: string,
  format: BarcodeFormat,
  complete = false,
): Promise<Encoding> {
  const verified = validateBarcode(value, format, complete);
  if (format === "QR Code") {
    const qr = await import("qrcode");
    return {
      value: verified,
      format,
      matrix: qr.create(verified, { errorCorrectionLevel: "M" }).modules,
    };
  }
  // JsBarcode's element object renderer exposes the same module runs it would paint to SVG.
  const lib = await import("jsbarcode");
  const collect: { encodings?: { data: string }[] } = {};
  (lib.default as Encoder)(collect, verified, {
    format: encoderNames[format],
    flat: true,
    displayValue: false,
  });
  const bits = collect.encodings?.map(({ data }) => data).join("");
  if (!bits || !/^[01]+$/.test(bits))
    throw new Error("The barcode encoder produced an invalid symbol.");
  return { value: verified, format, bits };
}

export type LabelRect = { x: number; y: number; width: number; height: number };
export type LabelText = {
  text: string;
  x: number;
  y: number;
  size: number;
  bold?: boolean;
  align: "Left" | "Center" | "Right";
};
export type Label = {
  width: number;
  height: number;
  foreground: string;
  background: string;
  shapes: LabelRect[];
  text: LabelText[];
  art?: LabelRect & { data: string };
  warnings: string[];
  value: string;
  format: BarcodeFormat;
  module: number;
  copies: number;
};

function contrast(first: string, second: string) {
  const light = (value: string) =>
    hexRgb(value)
      .map((channel) =>
        channel <= 0.04045
          ? channel / 12.92
          : ((channel + 0.055) / 1.055) ** 2.4,
      )
      .reduce(
        (sum, channel, index) =>
          sum + channel * [0.2126, 0.7152, 0.0722][index],
        0,
      );
  return (light(second) + 0.05) / (light(first) + 0.05);
}
function splitText(text: string, max: number) {
  return text
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .reduce<string[]>((lines, word) => {
      const tail = lines.at(-1);
      if (tail && tail.length + word.length + 1 <= max) {
        lines[lines.length - 1] = tail + " " + word;
        return lines;
      }
      const points = Array.from(word);
      for (let start = 0; start < points.length; start += max)
        lines.push(points.slice(start, start + max).join(""));
      return lines;
    }, []);
}
function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}
function minimumQuiet(format: BarcodeFormat) {
  return format === "QR Code"
    ? 4
    : format === "EAN-13" || format === "UPC-A"
      ? 11
      : 10;
}

function renderSymbol(
  encoding: Encoding,
  config: LabelConfig,
  available: number,
  top: number,
) {
  const { matrix, bits, format } = encoding;
  const quiet = Math.max(config.quiet, minimumQuiet(format));
  const bearer = format === "ITF-14" ? 5 : 0;
  const modules = (matrix?.size ?? bits!.length) + 2 * (quiet + bearer);
  const moduleWidth = Math.min(
    config.module,
    available / modules,
    matrix ? config.bars / modules : Infinity,
  );
  if (moduleWidth < 0.16)
    throw new Error("This value needs a wider label or a shorter symbol.");
  const left =
    (config.width - modules * moduleWidth) / 2 + (quiet + bearer) * moduleWidth;
  const height = matrix ? modules * moduleWidth : config.bars + bearer * 2 * moduleWidth;
  const shapes: LabelRect[] = [];
  function bars(
    data: ArrayLike<number> | string,
    y: number,
    barHeight: number,
  ) {
    for (let index = 0; index < data.length; ) {
      if (Number(data[index]) !== 1) {
        index++;
        continue;
      }
      const start = index;
      while (index < data.length && Number(data[index]) === 1) index++;
      shapes.push({
        x: left + start * moduleWidth,
        y,
        width: (index - start) * moduleWidth,
        height: barHeight,
      });
    }
  }
  if (matrix) {
    for (let row = 0; row < matrix.size; row++) {
      const data = Array.from(
        { length: matrix.size },
        (_, col) => matrix.data[row * matrix.size + col],
      );
      bars(data, top + (row + quiet) * moduleWidth, moduleWidth);
    }
  } else {
    bars(bits!, top + bearer * moduleWidth, config.bars);
    if (bearer) {
      const x = left - (quiet + bearer) * moduleWidth,
        width = modules * moduleWidth,
        band = bearer * moduleWidth;
      shapes.push(
        { x, y: top, width, height: band },
        { x, y: top + height - band, width, height: band },
        { x, y: top, width: band, height },
        { x: x + width - band, y: top, width: band, height },
      );
    }
  }
  return { shapes, height, module: moduleWidth };
}

export async function makeLabel(
  product: Product,
  config: LabelConfig,
  logo = "",
): Promise<Label> {
  const selected = product.format
    ? readBarcodeFormat(product.format)
    : config.format;
  if (!selected) throw new Error("Choose a supported barcode type.");
  const copies = Number(product.copies || "1");
  if (!/^\d{1,3}$/.test(product.copies || "1") || copies < 1 || copies > 200)
    throw new Error("Copies must be a whole number from 1 through 200.");
  if (
    (product.price || product.mrp) &&
    !currencies.includes(product.currency as (typeof currencies)[number])
  )
    throw new Error("Choose an available currency code.");
  if (
    [product.price, product.mrp].some(
      (price) => price && !/^\d{1,9}(?:\.\d{1,2})?$/.test(price),
    )
  )
    throw new Error(
      "Prices must use a decimal point and at most two decimal places.",
    );
  if (
    [product.made, product.expires].some(
      (date) => date && !validDate(date),
    )
  )
    throw new Error("Use a valid product date in YYYY-MM-DD format.");
  if (!config.symbol && !config.qr)
    throw new Error("Enable a barcode or QR code.");
  if (contrast(config.foreground, config.background) < 4.5)
    throw new Error(
      "Choose a dark foreground and a light background with at least 4.5:1 contrast.",
    );
  const encoding = config.symbol
    ? await encodeBarcode(product.value, selected, config.check)
    : undefined;
  const extra = config.qr
    ? await encodeBarcode(
        product.qr || (encoding ? product.sku || product.value : product.value),
        "QR Code",
      )
    : undefined;
  const warnings: string[] = [];
  const shapes: LabelRect[] = [];
  const text: LabelText[] = [];
  const margin = 2,
    available = config.width - margin * 2;
  let top = margin,
    actualModule = config.module,
    art: Label["art"];
  if (config.logo && logo) {
    const safe = image.parse(logo);
    art = {
      data: safe,
      x: (config.width - 18) / 2,
      y: top,
      width: 18,
      height: 7,
    };
    top += 7 + config.spacing;
  }
  function addText(
    value: string,
    size: number,
    align = config.alignment,
    bold = false,
  ) {
    if (!value.trim()) return;
    const max = Math.floor(available / (size * 0.77));
    const wrapped = splitText(value, Math.max(1, max));
    for (const part of wrapped) {
      text.push({
        text: part,
        x:
          align === "Center"
            ? config.width / 2
            : align === "Left"
              ? margin
              : config.width - margin,
        y: top + size,
        size,
        align,
        bold,
      });
      top += size * 1.2;
    }
    top += config.spacing;
  }
  function fields() {
    const values: Record<keyof typeof labelFields, string> = {
      name: product.name,
      sku: product.sku && `SKU ${product.sku}`,
      price: product.price && `${product.currency} ${product.price}`,
      mrp: product.mrp && `MRP ${product.currency} ${product.mrp}`,
      batch: product.batch && `Batch ${product.batch}`,
      made: product.made && `Mfg ${product.made}`,
      expires: product.expires && `Exp ${product.expires}`,
      description: product.description,
      custom: product.custom,
    };
    for (const key of new Set(config.visible))
      addText(
        values[key],
        config.font,
        config.alignment,
        config.bold && (key === "name" || key === "price"),
      );
  }
  if (config.placement === "Bottom") fields();
  for (const item of [encoding, extra]) {
    if (!item) continue;
    const symbol = renderSymbol(item, config, available, top);
    actualModule = Math.min(actualModule, symbol.module);
    shapes.push(...symbol.shapes);
    top += symbol.height;
    if (config.human && !item.matrix) {
      top += 0.7;
      addText(
        item.value,
        Math.min(config.font, available / (item.value.length * 0.68)),
        "Center",
      );
    } else top += config.spacing;
    if (symbol.module < config.module - 0.0001)
      warnings.push(
        `${item.format} fitted to ${symbol.module.toFixed(3)} mm modules.`,
      );
    if (symbol.module < (item.format === "ITF-14" ? 0.495 : 0.25))
      warnings.push(
        `${item.format} modules are narrow. Print and scan a proof.`,
      );
  }
  if (config.placement === "Top") fields();
  if (top - config.spacing + margin > config.height + 0.001)
    throw new Error(
      "The content is too tall. Use a taller label, fewer fields or shorter bars.",
    );
  if (config.bars < 10 && encoding?.bits)
    warnings.push("Short linear bars may be harder to scan.");
  if (contrast(config.foreground, config.background) < 7)
    warnings.push("Black on white can improve scanner reliability.");
  return {
    width: config.width,
    height: config.height,
    foreground: config.foreground,
    background: config.background,
    shapes,
    text,
    art,
    warnings,
    value: (encoding ?? extra)!.value,
    format: (encoding ?? extra)!.format,
    module: actualModule,
    copies,
  };
}

export type SheetConfig = {
  kind: (typeof sheetKinds)[number];
  width: number;
  height: number;
  margin: number;
  gapX: number;
  gapY: number;
  columns: number;
  rows: number;
  start: number;
};
export const baseSheet: SheetConfig = {
  kind: "A4",
  width: 210,
  height: 297,
  margin: 7,
  gapX: 3,
  gapY: 3,
  columns: 0,
  rows: 0,
  start: 1,
};
export const maxPrintCopies = 1000;

export function planSheet(
  label: Pick<Label, "width" | "height">,
  options: SheetConfig,
  copies: number,
) {
  if (!Number.isInteger(copies) || copies < 1 || copies > maxPrintCopies)
    throw new Error("Print between 1 and 1,000 labels at a time.");
  const single =
    options.kind === "Single label" || options.kind === "Continuous roll";
  const dims = single
    ? [label.width, label.height]
    : options.kind === "Custom"
      ? [options.width, options.height]
      : paperSizes[options.kind as keyof typeof paperSizes];
  const [width, height] = dims;
  const [margin, gapX, gapY] = single
    ? [0, 0, 0]
    : [options.margin, options.gapX, options.gapY];
  if (
    ![width, height, margin, gapX, gapY].every(Number.isFinite) ||
    width < 10 ||
    height < 10 ||
    width > 1000 ||
    height > 1400 ||
    Math.min(margin, gapX, gapY) < 0
  )
    throw new Error("Enter valid page dimensions, margins and gaps.");
  const maxColumns = Math.floor(
    (width - 2 * margin + gapX + 0.00001) / (label.width + gapX),
  );
  const maxRows = Math.floor(
    (height - 2 * margin + gapY + 0.00001) / (label.height + gapY),
  );
  const columns = single ? 1 : options.columns || maxColumns;
  const rows = single ? 1 : options.rows || maxRows;
  if (
    ![columns, rows].every(Number.isInteger) ||
    columns < 1 ||
    rows < 1 ||
    columns > maxColumns ||
    rows > maxRows
  )
    throw new Error(
      "The label grid does not fit on this page. Check margins, gaps and dimensions.",
    );
  const capacity = columns * rows;
  const start = single ? 1 : options.start;
  if (!Number.isInteger(start) || start < 1 || start > capacity)
    throw new Error(`Start at a position from 1 through ${capacity}.`);
  const pages = Math.ceil((copies + start - 1) / capacity);
  return {
    width,
    height,
    columns,
    rows,
    capacity,
    pages,
    labels: copies,
    // Positions skipped before the start position plus empty positions after the final label.
    skipped: start - 1,
    unused: pages * capacity - copies - (start - 1),
    place: (index: number) => {
      const n = index + start - 1,
        slot = n % capacity;
      return {
        page: Math.floor(n / capacity),
        x: margin + (slot % columns) * (label.width + gapX),
        y: margin + Math.floor(slot / columns) * (label.height + gapY),
      };
    },
  };
}
