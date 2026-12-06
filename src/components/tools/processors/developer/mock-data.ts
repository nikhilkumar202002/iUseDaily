/**
 * Seeded synthetic data. Every record is fictional: names are combined from
 * small built-in lists and emails use reserved example domains (RFC 2606).
 */

export const mockFieldTypes = ["sequence", "uuid", "firstName", "lastName", "fullName", "username", "email", "product", "price", "integer", "decimal", "boolean", "date", "datetime", "text", "pick", "constant"] as const;
export type MockFieldType = (typeof mockFieldTypes)[number];
export type MockField = { id: string; name: string; type: MockFieldType; min?: number; max?: number; options?: string; decimals?: number };
export const mockLimits = { records: 10_000, fields: 40 };

const firstNames = ["Asha", "Ravi", "Mei", "Lucas", "Amara", "Noah", "Priya", "Kenji", "Sofia", "Omar", "Elena", "Tariq", "Hana", "Mateo", "Zara", "Ivan", "Leila", "Arjun", "Chloe", "Kwame", "Nina", "Yusuf", "Freya", "Diego"];
const lastNames = ["Testwell", "Samplesen", "Mockford", "Demoyer", "Placeholt", "Fixturo", "Stubbington", "Exampleton", "Draftley", "Prototyne", "Lorimer", "Quillon"];
const products = ["Desk Lamp", "USB-C Cable", "Laptop Stand", "Notebook", "Water Bottle", "Wireless Mouse", "Backpack", "Coffee Mug", "Headphones", "Phone Case", "Keyboard", "Monitor Arm"];
const adjectives = ["Classic", "Compact", "Eco", "Pro", "Smart", "Ultra", "Mini", "Travel"];
const words = "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua".split(" ");
const domains = ["example.com", "example.org", "example.net"];

/** mulberry32: small, fast, seedable PRNG (not for security). */
export function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hex(random: () => number, length: number) {
  let out = "";
  for (let i = 0; i < length; i++) out += Math.floor(random() * 16).toString(16);
  return out;
}

export function generateMockData(fields: MockField[], count: number, seed: number) {
  if (!fields.length) throw new Error("Add at least one field.");
  if (fields.length > mockLimits.fields) throw new Error(`Up to ${mockLimits.fields} fields.`);
  const names = fields.map(({ name }) => name.trim());
  if (names.some((name) => !name)) throw new Error("Every field needs a name.");
  if (new Set(names).size !== names.length) throw new Error("Field names must be unique.");
  const total = Math.min(Math.max(Math.trunc(count) || 1, 1), mockLimits.records);
  const random = seededRandom(seed);
  const int = (min: number, max: number) => Math.floor(random() * (max - min + 1)) + min;
  const pick = <T,>(list: readonly T[]) => list[Math.floor(random() * list.length)];
  const base = Date.UTC(2024, 0, 1);
  const records: Record<string, string | number | boolean>[] = [];
  for (let i = 0; i < total; i++) {
    const first = pick(firstNames);
    const last = pick(lastNames);
    const record: Record<string, string | number | boolean> = {};
    for (const field of fields) {
      const min = field.min ?? 0;
      const max = field.max ?? 1000;
      let value: string | number | boolean;
      switch (field.type) {
        case "sequence": value = (field.min ?? 1) + i; break;
        case "uuid": {
          // Seeded, RFC 9562-shaped v4 identifiers (deterministic, so not secure randomness).
          const h = hex(random, 32);
          value = `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${"89ab"[int(0, 3)]}${h.slice(17, 20)}-${h.slice(20, 32)}`;
          break;
        }
        case "firstName": value = first; break;
        case "lastName": value = last; break;
        case "fullName": value = `${first} ${last}`; break;
        case "username": value = `${first.toLowerCase()}.${last.toLowerCase()}${int(1, 99)}`; break;
        case "email": value = `${first.toLowerCase()}.${last.toLowerCase()}${i + 1}@${pick(domains)}`; break;
        case "product": value = `${pick(adjectives)} ${pick(products)}`; break;
        case "price": value = Math.round((min + random() * (Math.max(max, min) - min)) * 100) / 100; break;
        case "integer": value = int(Math.min(min, max), Math.max(min, max)); break;
        case "decimal": {
          const d = Math.min(Math.max(field.decimals ?? 2, 0), 8);
          value = Number((min + random() * (Math.max(max, min) - min)).toFixed(d));
          break;
        }
        case "boolean": value = random() < 0.5; break;
        case "date": value = new Date(base + int(0, 365 * 3) * 86400000).toISOString().slice(0, 10); break;
        case "datetime": value = new Date(base + Math.floor(random() * 365 * 3 * 86400) * 1000).toISOString().replace(".000", ""); break;
        case "text": value = Array.from({ length: int(4, 10) }, () => pick(words)).join(" "); break;
        case "pick": {
          const options = (field.options ?? "").split(",").map((option) => option.trim()).filter(Boolean);
          value = options.length ? pick(options) : "";
          break;
        }
        case "constant": value = field.options ?? ""; break;
      }
      record[field.name.trim()] = value;
    }
    records.push(record);
  }
  return records;
}

export function sqlIdentifier(name: string) {
  return `"${name.replace(/"/g, '""')}"`;
}

export function sqlLiteral(value: string | number | boolean) {
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "NULL";
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  return `'${value.replace(/'/g, "''")}'`;
}

export function toSqlInserts(table: string, records: Record<string, string | number | boolean>[]) {
  if (!records.length) return "";
  const columns = Object.keys(records[0]);
  const head = `INSERT INTO ${sqlIdentifier(table || "test_data")} (${columns.map(sqlIdentifier).join(", ")}) VALUES`;
  const lines: string[] = [];
  for (let i = 0; i < records.length; i += 500) {
    const batch = records.slice(i, i + 500).map((record) => `  (${columns.map((column) => sqlLiteral(record[column])).join(", ")})`);
    lines.push(`${head}\n${batch.join(",\n")};`);
  }
  return lines.join("\n\n") + "\n";
}
