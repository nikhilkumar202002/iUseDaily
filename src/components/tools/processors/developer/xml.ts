/**
 * XML well-formedness checking, formatting and minification.
 *
 * A small tokenizer is used instead of a browser parser so behaviour is the
 * same everywhere and nothing is ever resolved: DOCTYPE declarations are kept
 * verbatim, entities are never expanded and no external resources load.
 * This checks well-formedness only — not DTD or XML Schema validity.
 */

export const xmlLimits = { characters: 5 * 1024 * 1024, depth: 512 };

type XmlNode =
  | { kind: "element"; name: string; attrs: string; selfClosing: boolean; children: XmlNode[]; preserve: boolean }
  | { kind: "text"; value: string }
  | { kind: "comment" | "cdata" | "pi" | "doctype"; value: string };

export class XmlSyntaxError extends Error {
  readonly line: number;
  readonly column: number;
  constructor(message: string, line: number, column: number) {
    super(`${message} (line ${line}, column ${column})`);
    this.name = "XmlSyntaxError";
    this.line = line;
    this.column = column;
  }
}

const nameStart = "A-Za-z_:\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD";
const nameRe = new RegExp(`^[${nameStart}][${nameStart}\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*`);
const predefined = new Set(["amp", "lt", "gt", "quot", "apos"]);

export function parseXml(source: string) {
  if (source.length > xmlLimits.characters) throw new Error("XML input is limited to 5 MB.");
  const text = source.replace(/^﻿/, "");
  let pos = 0;
  const declaredEntities = new Set<string>();

  function fail(message: string, at = pos): never {
    let line = 1;
    let start = 0;
    for (let i = 0; i < at; i++) if (text.charCodeAt(i) === 10) { line++; start = i + 1; }
    throw new XmlSyntaxError(message, line, at - start + 1);
  }

  function checkReferences(value: string, offset: number) {
    const re = /&([^;\s&<]*)(;?)/g;
    let match: RegExpExecArray | null;
    while ((match = re.exec(value))) {
      const [, name, semi] = match;
      const at = offset + match.index;
      if (!semi) fail("“&” must start an entity reference such as &amp;amp;", at);
      if (/^#x[0-9a-fA-F]+$/.test(name) || /^#\d+$/.test(name)) continue;
      if (predefined.has(name) || declaredEntities.has(name)) continue;
      fail(`Undefined entity “&${name};”`, at);
    }
  }

  function parseAttributes(raw: string, offset: number) {
    const seen = new Set<string>();
    const re = /\s*([^\s=/>]+)\s*=\s*("([^"]*)"|'([^']*)')/y;
    let i = 0;
    const attrs: { name: string; value: string }[] = [];
    while (i < raw.length) {
      if (/^\s*$/.test(raw.slice(i))) break;
      if (!/\s/.test(raw[i])) fail("Attributes must be separated by whitespace", offset + i);
      re.lastIndex = i;
      const match = re.exec(raw);
      if (!match) fail("Malformed attribute: use name=\"value\"", offset + i + (raw.slice(i).length - raw.slice(i).trimStart().length));
      const name = match[1];
      if (!nameRe.test(name) || nameRe.exec(name)![0] !== name) fail(`Invalid attribute name “${name}”`, offset + i);
      if (seen.has(name)) fail(`Duplicate attribute “${name}”`, offset + i);
      seen.add(name);
      const value = match[3] ?? match[4];
      if (value.includes("<")) fail("“<” is not allowed in attribute values", offset + i);
      checkReferences(value, offset + i);
      attrs.push({ name, value });
      i = re.lastIndex;
    }
    return attrs;
  }

  const root: XmlNode[] = [];
  const stack: { node: Extract<XmlNode, { kind: "element" }>; at: number }[] = [];
  let rootElements = 0;
  const current = () => (stack.length ? stack[stack.length - 1].node.children : root);

  while (pos < text.length) {
    if (text[pos] !== "<") {
      const end = text.indexOf("<", pos);
      const value = text.slice(pos, end < 0 ? text.length : end);
      if (!stack.length && value.trim()) fail("Text is not allowed outside the root element");
      if (value.includes("]]>")) fail("“]]>” is not allowed in text", pos + value.indexOf("]]>"));
      checkReferences(value, pos);
      current().push({ kind: "text", value });
      pos = end < 0 ? text.length : end;
      continue;
    }
    if (text.startsWith("<!--", pos)) {
      const end = text.indexOf("-->", pos + 4);
      if (end < 0) fail("Unclosed comment");
      const value = text.slice(pos + 4, end);
      if (value.includes("--")) fail("“--” is not allowed inside comments", pos + 4 + value.indexOf("--"));
      current().push({ kind: "comment", value: text.slice(pos, end + 3) });
      pos = end + 3;
      continue;
    }
    if (text.startsWith("<![CDATA[", pos)) {
      if (!stack.length) fail("CDATA sections must be inside an element");
      const end = text.indexOf("]]>", pos);
      if (end < 0) fail("Unclosed CDATA section");
      current().push({ kind: "cdata", value: text.slice(pos, end + 3) });
      pos = end + 3;
      continue;
    }
    if (text.startsWith("<?", pos)) {
      const end = text.indexOf("?>", pos);
      if (end < 0) fail("Unclosed processing instruction");
      const value = text.slice(pos, end + 2);
      if (/^<\?xml[\s?]/i.test(value) && (pos !== 0 || !/^<\?xml\s/.test(value))) {
        fail(pos === 0 ? "The XML declaration must be written in lowercase" : "The XML declaration must be at the very start of the document");
      }
      current().push({ kind: "pi", value });
      pos = end + 2;
      continue;
    }
    if (text.startsWith("<!DOCTYPE", pos)) {
      if (stack.length || rootElements) fail("DOCTYPE must appear before the root element");
      let i = pos + 9;
      let depth = 0;
      let quote = "";
      for (; i < text.length; i++) {
        const c = text[i];
        if (quote) { if (c === quote) quote = ""; continue; }
        if (c === '"' || c === "'") quote = c;
        else if (c === "[") depth++;
        else if (c === "]") depth--;
        else if (c === ">" && depth === 0) break;
      }
      if (i >= text.length) fail("Unclosed DOCTYPE declaration");
      const value = text.slice(pos, i + 1);
      // Entity names are recorded so references are accepted; values are never expanded.
      for (const match of value.matchAll(/<!ENTITY\s+(?!%)([^\s]+)/g)) declaredEntities.add(match[1]);
      root.push({ kind: "doctype", value });
      pos = i + 1;
      continue;
    }
    if (text.startsWith("</", pos)) {
      const end = text.indexOf(">", pos);
      if (end < 0) fail("Unclosed end tag");
      const name = text.slice(pos + 2, end).trim();
      const open = stack.pop();
      if (!open) fail(`Unexpected end tag </${name}>`);
      if (open.node.name !== name) fail(`End tag </${name}> does not match <${open.node.name}>`);
      pos = end + 1;
      continue;
    }
    // Start tag: find the closing ">" outside quotes.
    let i = pos + 1;
    let quote = "";
    for (; i < text.length; i++) {
      const c = text[i];
      if (quote) { if (c === quote) quote = ""; continue; }
      if (c === '"' || c === "'") quote = c;
      else if (c === "<") fail("“<” is not allowed inside a tag", i);
      else if (c === ">") break;
    }
    if (i >= text.length) fail("Unclosed start tag");
    const inner = text.slice(pos + 1, i);
    const selfClosing = inner.endsWith("/");
    const body = selfClosing ? inner.slice(0, -1) : inner;
    const nameMatch = nameRe.exec(body);
    if (!nameMatch) fail("Invalid element name", pos + 1);
    const name = nameMatch[0];
    const attrText = body.slice(name.length);
    const attrs = parseAttributes(attrText, pos + 1 + name.length);
    if (!stack.length) {
      rootElements++;
      if (rootElements > 1) fail("A document can have only one root element");
    }
    if (stack.length >= xmlLimits.depth) fail(`Nesting is deeper than ${xmlLimits.depth} levels`);
    const parentPreserve = stack.length ? stack[stack.length - 1].node.preserve : false;
    const space = attrs.find((attr) => attr.name === "xml:space")?.value;
    const node: XmlNode = {
      kind: "element", name, attrs: attrs.map(({ name: n, value }) => ` ${n}="${value.replace(/"/g, "&quot;")}"`).join(""),
      selfClosing, children: [], preserve: space === "preserve" || (space !== "default" && parentPreserve),
    };
    // Re-serialising attributes with double quotes is equivalent XML; keep original if it used single quotes containing ".
    if (/'[^']*"[^']*'/.test(attrText)) node.attrs = attrText.replace(/\s+/g, " ").replace(/\s+$/, "");
    current().push(node);
    if (!selfClosing) stack.push({ node, at: pos });
    pos = i + 1;
  }
  if (stack.length) fail(`Element <${stack[stack.length - 1].node.name}> is not closed`, stack[stack.length - 1].at);
  if (!rootElements) fail("The document has no root element", 0);
  return root;
}

function isMixed(children: XmlNode[]) {
  return children.some((child) => (child.kind === "text" && child.value.trim()) || child.kind === "cdata");
}

function serializeVerbatim(node: XmlNode): string {
  if (node.kind !== "element") return node.value;
  if (node.selfClosing) return `<${node.name}${node.attrs}/>`;
  return `<${node.name}${node.attrs}>${node.children.map(serializeVerbatim).join("")}</${node.name}>`;
}

export function formatXml(source: string, indent: number | "\t" = 2) {
  const nodes = parseXml(source);
  const unit = indent === "\t" ? "\t" : " ".repeat(indent);
  const lines: string[] = [];
  function write(node: XmlNode, depth: number) {
    const pad = unit.repeat(depth);
    if (node.kind === "text") {
      if (node.value.trim()) lines.push(pad + node.value.trim());
      return;
    }
    if (node.kind !== "element") {
      lines.push(pad + node.value);
      return;
    }
    if (node.selfClosing) { lines.push(`${pad}<${node.name}${node.attrs}/>`); return; }
    const meaningful = node.children.filter((child) => child.kind !== "text" || child.value.trim());
    if (!meaningful.length) {
      // Keep whitespace-only content inside preserved elements.
      lines.push(`${pad}<${node.name}${node.attrs}>${node.preserve ? node.children.map(serializeVerbatim).join("") : ""}</${node.name}>`);
      return;
    }
    // Mixed content and xml:space="preserve" keep their exact inner text.
    if (node.preserve || isMixed(node.children)) {
      lines.push(pad + serializeVerbatim(node));
      return;
    }
    lines.push(`${pad}<${node.name}${node.attrs}>`);
    for (const child of node.children) write(child, depth + 1);
    lines.push(`${pad}</${node.name}>`);
  }
  for (const node of nodes) write(node, 0);
  return lines.join("\n") + "\n";
}

export function minifyXml(source: string) {
  const nodes = parseXml(source);
  function write(node: XmlNode, parentMixed: boolean, preserve: boolean): string {
    if (node.kind === "text") return parentMixed || preserve || node.value.trim() ? node.value : "";
    if (node.kind !== "element") return node.value;
    if (node.selfClosing) return `<${node.name}${node.attrs}/>`;
    const mixed = isMixed(node.children);
    return `<${node.name}${node.attrs}>${node.children.map((child) => write(child, mixed, node.preserve)).join("")}</${node.name}>`;
  }
  return nodes.map((node) => write(node, false, false)).join("");
}

export function validateXml(source: string): { valid: true } | { valid: false; message: string; line?: number; column?: number } {
  try {
    parseXml(source);
    return { valid: true };
  } catch (error) {
    if (error instanceof XmlSyntaxError) return { valid: false, message: error.message, line: error.line, column: error.column };
    return { valid: false, message: (error as Error).message };
  }
}

export const sampleXml = `<?xml version="1.0" encoding="UTF-8"?>
<catalog xmlns:media="https://example.com/media">
<!-- Synthetic sample -->
<book id="bk101" lang="en"><title>XML Developer's Guide</title><author>Gambardella, Matthew</author>
<price currency="USD">44.95</price><description>An in-depth look at <em>creating applications</em> with XML.</description>
<media:cover href="cover.png"/></book>
<code xml:space="preserve">  indented
    text  </code>
</catalog>`;
