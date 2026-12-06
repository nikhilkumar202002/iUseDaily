import { developerTools } from "../config/developer-tools";
import { categories, tools, type ToolCategory } from "../config/tools";

export type CategoryFilter = ToolCategory | "all";

const keywords: Record<string, string> = {
  "excel-csv-cleaner": "xlsx tsv spreadsheet remove duplicates compare worksheet validate records data import",
  "document-generator": "invoice quotation estimate purchase order delivery note receipt proforma gst pdf",
  "barcode-label-studio": "EAN UPC GS1 Code 128 Code 39 ITF QR stickers SKU gtin thermal bulk labels",
  "product-image-studio": "bulk batch ecommerce product photo resizer editor optimizer SKU rename watermark shopify amazon woocommerce",
  "image-background-remover": "remove white background cutout transparent png maker foreground photo product portrait",
  "image-compress": "compress images shrink photo reduce file size jpg jpeg png webp",
  "image-resize": "resize images photo dimensions jpg jpeg png webp",
  "word-counter": "count words characters sentences",
  "character-counter": "count characters letters",
  "qr-generator": "create generate qr code",
  "loan-emi": "monthly loan payment amortization",
  "time-converter": "time zone timezone world clock",
  ...Object.fromEntries(developerTools.map(({ id, keywords, group }) => [id, `${keywords} ${group} developer programming code`])),
};

const normalize = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

const searchableTools = tools.map((tool) => ({
  ...tool,
  normalizedName: normalize(tool.name),
  searchableText: normalize(`${tool.name} ${tool.description} ${tool.category} ${keywords[tool.id] ?? ""}`),
}));

export function readToolCategory(value: string | null): CategoryFilter {
  return categories.find(({ id }) => id.toLowerCase() === value?.toLowerCase())?.id ?? "all";
}

export function findTools(query: string, category: CategoryFilter) {
  const normalizedQuery = normalize(query);
  const terms = normalizedQuery.split(" ").filter(Boolean);
  const matching = searchableTools.filter((tool) =>
    (category === "all" || tool.category === category) &&
    terms.every((term) => tool.searchableText.includes(term)),
  );
  if (!terms.length) return matching;
  return matching.sort((first, second) => {
    const rank = (name: string) => {
      if (name === normalizedQuery) return -1;
      return terms.filter((term) => !name.includes(term)).length;
    };
    return rank(first.normalizedName) - rank(second.normalizedName);
  });
}
