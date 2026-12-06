/**
 * Infers TypeScript declarations from JSON samples (lossless AST).
 * Array element shapes are merged: properties missing from some elements
 * become optional, differing types become unions.
 */

import { objectEntries, type JsonNode } from "./json";

export type TsOptions = {
  rootName: string;
  declaration: "interface" | "type";
  readonly: boolean;
  /** Mark every property optional. */
  allOptional: boolean;
  /** Type name style for generated nested declarations. */
  naming: "PascalCase" | "PascalCaseWithI";
  exportTypes: boolean;
  /** Output large integers as `number` with a comment (default) or as `string`. */
};

export const defaultTsOptions: TsOptions = {
  rootName: "Root",
  declaration: "interface",
  readonly: false,
  allOptional: false,
  naming: "PascalCase",
  exportTypes: true,
};

type Shape =
  | { kind: "primitive"; name: "string" | "number" | "boolean" | "null" }
  | { kind: "array"; element: Shape | undefined }
  | { kind: "object"; fields: Map<string, { shape: Shape; seen: number }>; samples: number; name: string }
  | { kind: "union"; options: Shape[] };

const reserved = new Set(("break case catch class const continue debugger default delete do else enum export extends false finally for function if import in instanceof new null return super switch this throw true try typeof var void while with as implements interface let package private protected public static yield any boolean constructor declare get module require number set string symbol type from of").split(" "));

function words(value: string) {
  return value.replace(/([a-z0-9])([A-Z])/g, "$1 $2").split(/[^A-Za-z0-9]+/).filter(Boolean);
}

export function pascalCase(value: string) {
  const result = words(value).map((word) => word[0].toUpperCase() + word.slice(1)).join("");
  if (!result) return "Item";
  return /^\d/.test(result) ? `T${result}` : result;
}

function singular(value: string) {
  if (/ies$/i.test(value)) return value.slice(0, -3) + "y";
  if (/(ss|us|is)$/i.test(value)) return value;
  if (/(ch|sh|x|z)es$/i.test(value)) return value.slice(0, -2);
  if (/s$/i.test(value) && value.length > 1) return value.slice(0, -1);
  return `${value}Item`;
}

function propertyName(key: string) {
  return /^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key);
}

function infer(node: JsonNode, name: string): Shape {
  switch (node.type) {
    case "string": return { kind: "primitive", name: "string" };
    case "number": return { kind: "primitive", name: "number" };
    case "boolean": return { kind: "primitive", name: "boolean" };
    case "null": return { kind: "primitive", name: "null" };
    case "array": {
      let element: Shape | undefined;
      const itemName = singular(name);
      for (const item of node.items) element = element ? merge(element, infer(item, itemName)) : infer(item, itemName);
      return { kind: "array", element };
    }
    case "object": {
      const fields = new Map<string, { shape: Shape; seen: number }>();
      for (const [key, value] of objectEntries(node)) fields.set(key, { shape: infer(value, pascalCase(key)), seen: 1 });
      return { kind: "object", fields, samples: 1, name };
    }
  }
}

function sameKind(a: Shape, b: Shape) {
  if (a.kind !== b.kind) return false;
  if (a.kind === "primitive") return a.name === (b as typeof a).name;
  return true;
}

function merge(a: Shape, b: Shape): Shape {
  if (a.kind === "union" || b.kind === "union") {
    const options = [...(a.kind === "union" ? a.options : [a])];
    for (const option of b.kind === "union" ? b.options : [b]) {
      const index = options.findIndex((existing) => sameKind(existing, option));
      if (index >= 0) options[index] = merge(options[index], option);
      else options.push(option);
    }
    return options.length === 1 ? options[0] : { kind: "union", options };
  }
  if (!sameKind(a, b)) return { kind: "union", options: [a, b] };
  if (a.kind === "array" && b.kind === "array") {
    if (!a.element) return b;
    if (!b.element) return a;
    return { kind: "array", element: merge(a.element, b.element) };
  }
  if (a.kind === "object" && b.kind === "object") {
    const fields = new Map<string, { shape: Shape; seen: number }>();
    for (const [key, field] of a.fields) {
      const other = b.fields.get(key);
      fields.set(key, other ? { shape: merge(field.shape, other.shape), seen: field.seen + other.seen } : { ...field });
    }
    for (const [key, field] of b.fields) if (!a.fields.has(key)) fields.set(key, { ...field });
    return { kind: "object", fields, samples: a.samples + b.samples, name: a.name };
  }
  return a;
}

export function jsonToTypeScript(root: JsonNode, input: Partial<TsOptions> = {}) {
  const options = { ...defaultTsOptions, ...input };
  const rootName = pascalCase(options.rootName || "Root");
  const declarations: string[] = [];
  const bySignature = new Map<string, string>();
  const usedNames = new Set<string>();

  function typeName(base: string) {
    let name = options.naming === "PascalCaseWithI" ? `I${pascalCase(base)}` : pascalCase(base);
    if (reserved.has(name.toLowerCase()) && !/^[A-Z]/.test(name)) name = `${name}Type`;
    let candidate = name;
    for (let i = 2; usedNames.has(candidate); i++) candidate = `${name}${i}`;
    usedNames.add(candidate);
    return candidate;
  }

  function render(shape: Shape, depth: number): string {
    switch (shape.kind) {
      case "primitive": return shape.name;
      case "union": {
        const parts = [...new Set(shape.options.map((option) => render(option, depth)))];
        // Put null last for readability.
        parts.sort((a, b) => (a === "null" ? 1 : b === "null" ? -1 : 0));
        return parts.join(" | ");
      }
      case "array": {
        if (!shape.element) return "unknown[]";
        const inner = render(shape.element, depth);
        return /[|&]/.test(inner) ? `(${inner})[]` : `${inner}[]`;
      }
      case "object": return declare(shape, shape.name);
    }
  }

  function declare(shape: Extract<Shape, { kind: "object" }>, base: string, forcedName?: string) {
    const prefix = options.readonly ? "readonly " : "";
    const body = [...shape.fields].map(([key, field]) => {
      const optional = options.allOptional || field.seen < shape.samples ? "?" : "";
      return `  ${prefix}${propertyName(key)}${optional}: ${render(field.shape, 1)};`;
    });
    const content = body.length ? `{\n${body.join("\n")}\n}` : "Record<string, never>";
    const existing = !forcedName && bySignature.get(content);
    if (existing) return existing;
    const name = forcedName ?? typeName(base);
    bySignature.set(content, name);
    const exported = options.exportTypes ? "export " : "";
    declarations.push(options.declaration === "interface" && body.length
      ? `${exported}interface ${name} ${content}`
      : `${exported}type ${name} = ${content};`);
    return name;
  }

  const shape = infer(root, rootName);
  if (shape.kind === "object") {
    usedNames.add(rootName);
    declare(shape, rootName, rootName);
  } else {
    usedNames.add(rootName);
    const type = render(shape, 0);
    const exported = options.exportTypes ? "export " : "";
    declarations.push(`${exported}type ${rootName} = ${type};`);
  }
  // Declarations are pushed child-first; show the root first.
  const rootIndex = declarations.findIndex((declaration) => new RegExp(`(interface|type) ${rootName}\\b`).test(declaration));
  if (rootIndex > 0) declarations.unshift(...declarations.splice(rootIndex, 1));
  return declarations.join("\n\n") + "\n";
}
