import type { Note, NoteFolder, NoteNode, NoteTag } from "../../../types/organizer";
import { cleanNoteDocument, notePlainText, safeNoteLink } from "./note-content";

export const exportFormats = [
  ["txt", "Plain text", "Text only, with checklist status."],
  ["md", "Markdown", "Includes lists, checkboxes and tables. Alignment, highlighting, and merged cells may be lost."],
  ["html", "HTML", "A self-contained document with supported formatting."],
  ["json", "JSON backup", "Includes structured content and note metadata."],
] as const;
export type NoteExportFormat = (typeof exportFormats)[number][0];

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
const escapeMarkdown = (text: string) => text.replace(/[&<>]/g, escapeHtml).replace(/[\\`*_{}\[\]()#+.!|~>-]/g, "\\$&");

function toHtml(node: NoteNode): string {
  const children = (node.content ?? []).map(toHtml).join("");
  const wrap = (tag: string, attrs = "", value = children) => `<${tag}${attrs}>${value}</${tag}>`;
  const align = node.attrs?.textAlign ? ` style="text-align:${node.attrs.textAlign}"` : "";
  switch (node.type) {
    case "doc": return children;
    case "text": {
      let value = escapeHtml(node.text ?? "");
      const tags: Record<string, string> = { bold: "strong", italic: "em", underline: "u", strike: "s", code: "code", highlight: "mark" };
      for (const mark of node.marks ?? []) {
        const href = mark.type === "link" ? safeNoteLink(mark.attrs?.href) : undefined;
        if (href) value = wrap("a", ` href="${escapeHtml(href)}" rel="noopener noreferrer"`, value);
        else if (tags[mark.type]) value = wrap(tags[mark.type], "", value);
      }
      return value;
    }
    case "paragraph": return wrap("p", align, children || "<br>");
    case "heading": return wrap(`h${node.attrs?.level ?? 1}`, align);
    case "blockquote": return wrap("blockquote");
    case "codeBlock": return wrap("pre", "", wrap("code"));
    case "bulletList": return wrap("ul");
    case "orderedList": return wrap("ol", ` start="${node.attrs?.start ?? 1}"`);
    case "taskList": return wrap("ul", ' class="checklist"');
    case "taskItem": return wrap("li", "", `<input type="checkbox" disabled${node.attrs?.checked ? " checked" : ""} aria-label="Checklist item">${children}`);
    case "listItem": return wrap("li");
    case "table": return wrap("table", "", wrap("tbody"));
    case "tableRow": return wrap("tr");
    case "tableHeader":
    case "tableCell": return wrap(node.type === "tableHeader" ? "th" : "td",
      ` colspan="${node.attrs?.colspan ?? 1}" rowspan="${node.attrs?.rowspan ?? 1}"`);
    case "horizontalRule": return "<hr>";
    case "hardBreak": return "<br>";
    default: return "";
  }
}

function markdownFence(text: string, min: number) {
  const longest = Math.max(0, ...(text.match(/`+/g) ?? []).map((part) => part.length));
  return "`".repeat(Math.max(min, longest + 1));
}

function toMarkdown(node: NoteNode): string {
  const content = node.content ?? [];
  const children = content.map(toMarkdown);
  switch (node.type) {
    case "doc": return children.join("\n\n");
    case "paragraph": return children.join("");
    case "text": {
      const text = node.text ?? "";
      let value = escapeMarkdown(text);
      for (const mark of node.marks ?? []) {
        if (mark.type === "code") {
          const fence = markdownFence(text, 1);
          const pad = /^`|`$|^ .* $/.test(text) ? " " : "";
          value = `${fence}${pad}${text}${pad}${fence}`;
        }
        if (mark.type === "bold") value = `**${value}**`;
        if (mark.type === "italic") value = `*${value}*`;
        if (mark.type === "strike") value = `~~${value}~~`;
        if (mark.type === "underline") value = `<u>${value}</u>`;
        const href = mark.type === "link" ? safeNoteLink(mark.attrs?.href) : undefined;
        if (href) value = `[${value}](<${href.replace(/</g, "%3C").replace(/>/g, "%3E")}>)`;
      }
      return value;
    }
    case "heading": return `${"#".repeat(Number(node.attrs?.level ?? 1))} ${children.join("")}`;
    case "blockquote": return children.join("\n\n").split("\n").map((line) => `> ${line}`).join("\n");
    case "codeBlock": {
      const text = notePlainText(node);
      const fence = markdownFence(text, 3);
      return `${fence}${node.attrs?.language ?? ""}\n${text}\n${fence}`;
    }
    case "bulletList":
    case "orderedList":
    case "taskList":
      return content.map((item, i) => {
        const prefix = node.type === "orderedList" ? `${Number(node.attrs?.start ?? 1) + i}. `
          : node.type === "taskList" ? `- [${item.attrs?.checked ? "x" : " "}] ` : "- ";
        return prefix + toMarkdown(item).replace(/\n/g, "\n" + " ".repeat(prefix.length));
      }).join("\n");
    case "listItem":
    case "taskItem": return children.join("\n");
    case "table": {
      const width = Math.max(0, ...content.map((row) => row.content?.length ?? 0));
      const rows = content.map((row) => {
        const cells = (row.content ?? []).map((cell) => toMarkdown(cell).replace(/\n+/g, "<br>"));
        return `| ${Array.from({ length: width }, (_, i) => cells[i] ?? "").join(" | ")} |`;
      });
      rows.splice(1, 0, `| ${Array.from({ length: width }, () => "---").join(" | ")} |`);
      return rows.join("\n");
    }
    case "tableCell":
    case "tableHeader": return children.join("\n");
    case "hardBreak": return "  \n";
    case "horizontalRule": return "---";
    default: return children.join("\n");
  }
}

export function exportNote(note: Note, format: NoteExportFormat, folder?: NoteFolder, tags: NoteTag[] = []) {
  const content = cleanNoteDocument(note.content);
  const filename = (note.title.normalize("NFKC").replace(/[^\p{L}\p{N}_ -]+/gu, "-")
    .trim().slice(0, 72).replace(/[- ]+$/, "") || "note") + "." + format;
  switch (format) {
    case "txt": return { filename, mime: "text/plain", text: `${note.title}\n\n${notePlainText(content, true)}\n` };
    case "md": return { filename, mime: "text/markdown", text: `# ${escapeMarkdown(note.title.replace(/\s+/g, " "))}\n\n${toMarkdown(content)}\n` };
    case "html": return {
      filename, mime: "text/html",
      text: `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(note.title)}</title><style>body{font:1rem/1.6 system-ui;max-width:48rem;margin:2rem auto;padding:1rem;overflow-wrap:anywhere}table{border-collapse:collapse}td,th{border:1px solid #888;padding:.4rem}pre{white-space:pre-wrap;background:#eee;padding:1rem}.checklist{list-style:none}.checklist input{float:left;margin:.45rem .5rem .25rem 0}</style><body><h1>${escapeHtml(note.title)}</h1>${toHtml(content)}</body></html>`,
    };
    case "json": return {
      filename, mime: "application/json",
      text: JSON.stringify({ version: 1, note: { ...note, content, plainText: notePlainText(content) }, folder, tags }, null, 2),
    };
  }
}
