import type { NoteDocument, NoteMark, NoteNode } from "../../../types/organizer";
import { countGraphemes } from "../../../../src/components/tools/processors/text/character-count";
import { countWords, READING_WPM } from "../../../../src/components/tools/processors/text/word-count";

export function textDocument(text = ""): NoteDocument {
  const content = text.split(/\r\n|[\r\n]/).map((line): NoteNode =>
    line ? { type: "paragraph", content: [{ type: "text", text: line }] } : { type: "paragraph" },
  );
  return { type: "doc", content };
}

const blockTypes = new Set(["paragraph", "heading", "blockquote", "codeBlock", "bulletList", "orderedList",
  "taskList", "table", "horizontalRule"]);
const inlineTypes = new Set(["text", "hardBreak"]);
const tableCells = new Set(["tableCell", "tableHeader"]);
const blockContainers = new Set(["blockquote", "listItem", "taskItem", "tableCell", "tableHeader"]);
const requiredChildren: Record<string, string> = {
  bulletList: "listItem", orderedList: "listItem", taskList: "taskItem", table: "tableRow",
};

export function safeNoteLink(input: unknown): string | undefined {
  if (typeof input !== "string" || /[\u0000-\u001f\u007f]/.test(input)) return;
  const url = input.trim();
  if (!/^(?:https?:\/\/|mailto:)/i.test(url)) return;
  try {
    const parsed = new URL(url);
    if ((parsed.protocol === "https:" || parsed.protocol === "http:") && parsed.hostname && !parsed.username && !parsed.password) {
      return parsed.href;
    }
    if (parsed.protocol === "mailto:" && parsed.pathname) return parsed.href;
  } catch { /* Invalid links remain ordinary text. */ }
}

export function noteColor(value: unknown): string | undefined {
  return typeof value === "string" && /^#[a-f\d]{6}$/i.test(value) ? value.toLowerCase() : undefined;
}

function allowed(parent: string, child: string) {
  if (parent === "doc" || blockContainers.has(parent)) return blockTypes.has(child);
  if (parent === "tableRow") return tableCells.has(child);
  if (parent === "paragraph" || parent === "heading") return inlineTypes.has(child);
  if (parent === "codeBlock") return child === "text";
  return requiredChildren[parent] === child;
}

const int = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === "number" && Number.isInteger(value) && value >= min && value <= max ? value : fallback;

function cleanMarks(marks: NoteMark[] | undefined): NoteMark[] {
  if (!Array.isArray(marks)) return [];
  const result = new Map<string, NoteMark>();
  for (const mark of marks) {
    if (!mark || typeof mark.type !== "string") continue;
    const { type } = mark;
    if (type === "link") {
      const href = safeNoteLink(mark.attrs?.href);
      if (href) result.set(type, { type, attrs: { href } });
    } else if (["bold", "italic", "underline", "strike", "code", "highlight"].includes(type)) {
      result.set(type, { type });
    }
  }
  // ProseMirror's inline code mark excludes other marks.
  return result.has("code") ? [{ type: "code" }] : Array.from(result.values());
}

function cleanAttrs(node: NoteNode): Record<string, unknown> {
  const attrs = node.attrs;
  const result: Record<string, unknown> = {};
  const { type } = node;
  if (type === "heading") result.level = int(attrs?.level, 1, 3, 1);
  if (type === "paragraph" || type === "heading") {
    const align = attrs?.textAlign;
    if (align === "left" || align === "center" || align === "right" || align === "justify") result.textAlign = align;
  }
  if (type === "orderedList") result.start = int(attrs?.start, 1, 1_000_000, 1);
  if (type === "taskItem") result.checked = attrs?.checked === true;
  if (tableCells.has(type)) {
    result.colspan = int(attrs?.colspan, 1, 100, 1);
    result.rowspan = int(attrs?.rowspan, 1, 100, 1);
  }
  if (type === "codeBlock" && typeof attrs?.language === "string" && /^[\w+-]{1,35}$/.test(attrs.language)) {
    result.language = attrs.language;
  }
  return result;
}

const paragraph: NoteNode = { type: "paragraph" };

function cleanNode(node: NoteNode, parent: string, depth: number): NoteNode | undefined {
  if (!node || !allowed(parent, node.type) || depth > 80) return;
  const { type } = node;
  if (type === "text") {
    if (typeof node.text !== "string" || !node.text) return;
    const marks = parent === "codeBlock" ? [] : cleanMarks(node.marks);
    return marks.length ? { type, text: node.text, marks } : { type, text: node.text };
  }
  const content = Array.isArray(node.content)
    ? node.content.flatMap((child) => cleanNode(child, type, depth + 1) ?? [])
    : [];
  if (blockContainers.has(type) && !content.length) content.push(paragraph);
  if ((type === "listItem" || type === "taskItem") && content[0]?.type !== "paragraph") content.unshift(paragraph);
  if ((type in requiredChildren || type === "tableRow") && !content.length) return;
  const attrs = cleanAttrs(node);
  return { type, ...(Object.keys(attrs).length && { attrs }), ...(content.length && { content }) };
}

export function cleanNoteDocument(input: NoteDocument): NoteDocument {
  const content = input?.type === "doc" && Array.isArray(input.content)
    ? input.content.flatMap((node) => cleanNode(node, "doc", 1) ?? [])
    : [];
  return { type: "doc", content: content.length ? content : [paragraph] };
}

export function notePlainText(node: NoteNode, checklist = false): string {
  if (node.type === "text") return node.text ?? "";
  if (node.type === "hardBreak") return "\n";
  const inline = ["paragraph", "heading", "codeBlock"].includes(node.type);
  const contents = (node.content ?? []).map((child) => notePlainText(child, checklist))
    .join(inline ? "" : node.type === "tableRow" ? "\t" : "\n");
  return checklist && node.type === "taskItem" ? `[${node.attrs?.checked ? "x" : " "}] ${contents}` : contents;
}

export function noteStatistics(content: NoteDocument) {
  const plainText = notePlainText(content);
  const words = countWords(plainText);
  const checklist = { total: 0, completed: 0 };
  function visit(node: NoteNode) {
    if (node.type === "taskItem") {
      checklist.total++;
      if (node.attrs?.checked === true) checklist.completed++;
    }
    node.content?.forEach(visit);
  }
  visit(content);
  return { words, characters: countGraphemes(plainText), readingMinutes: Math.ceil(words / READING_WPM), checklist };
}

export interface NoteAssistantInput {
  action: "summarize" | "improve" | "translate" | "extract-actions" | "task-plan" | "organize" | "ask";
  noteId: string;
  selection?: string;
}
