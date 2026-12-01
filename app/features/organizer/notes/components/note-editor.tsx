"use client";

import { useEffect, useId, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { TableKit } from "@tiptap/extension-table";
import Highlight from "@tiptap/extension-highlight";
import TextAlign from "@tiptap/extension-text-align";
import DOMPurify from "dompurify";
import { Braces, CheckSquare, Code, Heading1, Heading2, Heading3, Highlighter, Link2, List, ListOrdered, Minus, Quote, Redo2, RemoveFormatting, Table, Undo2 } from "lucide-react";
import { Dialog } from "@base-ui/react/dialog";
import { cn } from "@/lib/utils";
import { DialogClose, DialogSurface, focus, inputClass, primaryButton, quietButton } from "@/app/components/organizer/shared/ui";
import type { NoteDocument } from "@/app/types/organizer";
import { cleanNoteDocument, safeNoteLink } from "../note-content";
import styles from "./note-editor.module.css";

const extensions = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
    link: {
      openOnClick: false,
      autolink: false,
      isAllowedUri: (url) => !!safeNoteLink(url),
      HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" },
    },
  }),
  TaskList, TaskItem.configure({ nested: true }), TableKit,
  TextAlign.configure({ types: ["heading", "paragraph"] }), Highlight,
];

function sanitizePaste(html: string) {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ["p", "div", "span", "br", "strong", "b", "em", "i", "u", "s", "del", "strike",
      "code", "pre", "h1", "h2", "h3", "blockquote", "hr", "ul", "ol", "li", "a", "mark",
      "table", "thead", "tbody", "tr", "td", "th"],
    ALLOWED_ATTR: ["href", "start", "colspan", "rowspan", "data-type", "data-checked"],
    ALLOW_DATA_ATTR: false,
  });
}

const commands = [
  { name: "Text", run: (editor: Editor) => editor.chain().focus().setParagraph().run() },
  { name: "Heading 1", run: (editor: Editor) => editor.chain().focus().setHeading({ level: 1 }).run() },
  { name: "Heading 2", run: (editor: Editor) => editor.chain().focus().setHeading({ level: 2 }).run() },
  { name: "Heading 3", run: (editor: Editor) => editor.chain().focus().setHeading({ level: 3 }).run() },
  { name: "Bullet list", run: (editor: Editor) => editor.chain().focus().toggleBulletList().run() },
  { name: "Numbered list", run: (editor: Editor) => editor.chain().focus().toggleOrderedList().run() },
  { name: "Checklist", run: (editor: Editor) => editor.chain().focus().toggleTaskList().run() },
  { name: "Quote", run: (editor: Editor) => editor.chain().focus().setBlockquote().run() },
  { name: "Code block", run: (editor: Editor) => editor.chain().focus().setCodeBlock().run() },
  { name: "Divider", run: (editor: Editor) => editor.chain().focus().setHorizontalRule().run() },
  { name: "Table", run: (editor: Editor) => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
];

interface SlashState {
  from: number;
  to: number;
  term: string;
  left: number;
  top: number;
  index: number;
}

function slashCommands(term: string) {
  return commands.filter(({ name }) => name.toLowerCase().includes(term.toLowerCase().trim()));
}

export function NoteEditor({ content, onChange, readOnly, onTask }: {
  content: NoteDocument; onChange: (content: NoteDocument) => void; readOnly: boolean; onTask: (text: string) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [slash, setSlash] = useState<SlashState | null>(null);
  const activeSlash = useRef<SlashState | null>(null);
  const dismissedAt = useRef<number | null>(null);
  const contents = useRef(content);
  const frame = useRef<number>(0);
  const menuId = useId();

  function updateSlash(value: SlashState | null) {
    activeSlash.current = value;
    setSlash(value);
  }

  function runSlash(editor: Editor, state: SlashState, index: number) {
    const command = slashCommands(state.term)[index];
    if (!command) return;
    updateSlash(null);
    editor.commands.deleteRange({ from: state.from, to: state.to });
    command.run(editor);
  }

  const editor = useEditor({
    extensions, content, immediatelyRender: false, editable: !readOnly, shouldRerenderOnTransaction: false,
    editorProps: {
      attributes: {
        role: "textbox", "aria-label": "Note content", "aria-multiline": "true",
        "aria-autocomplete": "list", "aria-controls": menuId,
      },
      transformPastedHTML: sanitizePaste,
      handleKeyDown(view, event) {
        const state = activeSlash.current;
        if (!state || event.isComposing) return false;
        if (event.key === "Escape") {
          dismissedAt.current = state.from;
          updateSlash(null);
          return true;
        }
        const choices = slashCommands(state.term);
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          if (choices.length) {
            const delta = event.key === "ArrowDown" ? 1 : -1;
            updateSlash({ ...state, index: (state.index + delta + choices.length) % choices.length });
          }
          return true;
        }
        if (event.key === "Enter" && choices.length) {
          view.dom.ownerDocument.getElementById(`${menuId}-${state.index}`)?.click();
          return true;
        }
        return false;
      },
    },
    onUpdate({ editor }) {
      const next = cleanNoteDocument(editor.getJSON() as NoteDocument);
      contents.current = next;
      onChange(next);
    },
    onTransaction({ editor }) {
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        const { from, empty, $from } = editor.state.selection;
        const line = $from.parent.textBetween(0, $from.parentOffset, null, "\uFFFC");
        const match = empty && $from.parent.type.name === "paragraph" && /^\/([\p{L}\d -]*)$/u.exec(line);
        if (!match) {
          dismissedAt.current = null;
          if (activeSlash.current) updateSlash(null);
          return;
        }
        const wrapper = host.current;
        const start = from - line.length;
        if (!wrapper || !editor.isEditable || !editor.isFocused || dismissedAt.current === start) return;
        const cursor = editor.view.coordsAtPos(start);
        const bounds = wrapper.getBoundingClientRect();
        const index = activeSlash.current?.term === match[1] ? activeSlash.current.index : 0;
        updateSlash({ from: start, to: from, term: match[1], index,
          left: Math.min(Math.max(0, cursor.left - bounds.left), Math.max(0, bounds.width - 220)),
          top: cursor.bottom - bounds.top + 4,
        });
      });
    },
    onBlur() { if (activeSlash.current) updateSlash(null); },
  });

  useEffect(() => {
    if (!editor || contents.current === content) return;
    if (JSON.stringify(contents.current) !== JSON.stringify(content)) {
      editor.commands.setContent(content, { emitUpdate: false });
    }
    contents.current = content;
  }, [editor, content]);

  useEffect(() => {
    editor?.setEditable(!readOnly, false);
  }, [editor, readOnly]);

  useEffect(() => {
    if (!editor) return;
    const element = editor.view.dom;
    if (slash && slashCommands(slash.term).length) {
      const id = `${menuId}-${slash.index}`;
      element.setAttribute("aria-activedescendant", id);
      const active = document.getElementById(id);
      const list = active?.parentElement;
      if (active && list) {
        const top = active.offsetTop - list.offsetTop;
        if (top < list.scrollTop) list.scrollTop = top;
        else if (top + active.offsetHeight > list.scrollTop + list.clientHeight) {
          list.scrollTop = top + active.offsetHeight - list.clientHeight;
        }
      }
    } else element.removeAttribute("aria-activedescendant");
  }, [editor, slash, menuId]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  return <>
    {editor && !readOnly && <Toolbar editor={editor} onTask={onTask} />}
    <div ref={host} className={cn(styles.editor, "relative min-w-0")}>
      <EditorContent editor={editor} />
      {editor && slash && (
        <div className="absolute z-10 max-w-full rounded-lg border bg-card p-1 shadow-lg" style={{ top: slash.top, left: slash.left, width: 220 }}>
          <div id={menuId} role="listbox" aria-label="Insert block" className="max-h-56 overflow-y-auto">
            {slashCommands(slash.term).map(({ name }, index) => (
              <button key={name} type="button" role="option" tabIndex={-1} aria-selected={slash.index === index}
                id={`${menuId}-${index}`} onMouseDown={(event) => event.preventDefault()}
                onClick={() => runSlash(editor, slash, index)}
                className={cn("block min-h-9 w-full rounded px-2 text-left text-sm", slash.index === index && "bg-surface-blue text-foreground")}>
                {name}
              </button>
            ))}
          </div>
          {!slashCommands(slash.term).length && <p role="status" className="p-2 text-sm text-muted-foreground">No matching blocks</p>}
        </div>
      )}
    </div>
  </>;
}

function Toolbar({ editor, onTask }: { editor: Editor; onTask: (text: string) => void }) {
  const [link, setLink] = useState(false);
  const active = useEditorState({
    editor,
    selector: ({ editor }) => ({
      marks: ["bold", "italic", "underline", "strike", "code", "highlight"].filter((type) => editor.isActive(type)),
      heading: [1, 2, 3].find((level) => editor.isActive("heading", { level })),
      lists: ["bulletList", "orderedList", "taskList", "blockquote", "codeBlock"].filter((type) => editor.isActive(type)),
      table: editor.isActive("table"),
      align: (["left", "center", "right", "justify"].find((textAlign) => editor.isActive({ textAlign })) ?? "") as string,
      undo: editor.can().undo(), redo: editor.can().redo(),
      selected: !editor.state.selection.empty,
    }),
  });
  const alignments = [["left", "Align left"], ["center", "Align center"], ["right", "Align right"], ["justify", "Justify"]] as const;
  const tools = [
    ["Bold", <strong key="b">B</strong>, () => editor.chain().focus().toggleBold().run(), active.marks.includes("bold")],
    ["Italic", <i key="i">I</i>, () => editor.chain().focus().toggleItalic().run(), active.marks.includes("italic")],
    ["Underline", <u key="u">U</u>, () => editor.chain().focus().toggleUnderline().run(), active.marks.includes("underline")],
    ["Strikethrough", <s key="s">S</s>, () => editor.chain().focus().toggleStrike().run(), active.marks.includes("strike")],
    ["Inline code", <Code key="code" />, () => editor.chain().focus().toggleCode().run(), active.marks.includes("code")],
    ["Highlight", <Highlighter key="highlight" />, () => editor.chain().focus().toggleHighlight().run(), active.marks.includes("highlight")],
    ["Heading 1", <Heading1 key="h1" />, () => editor.chain().focus().toggleHeading({ level: 1 }).run(), active.heading === 1],
    ["Heading 2", <Heading2 key="h2" />, () => editor.chain().focus().toggleHeading({ level: 2 }).run(), active.heading === 2],
    ["Heading 3", <Heading3 key="h3" />, () => editor.chain().focus().toggleHeading({ level: 3 }).run(), active.heading === 3],
    ["Bullet list", <List key="bullet" />, () => editor.chain().focus().toggleBulletList().run(), active.lists.includes("bulletList")],
    ["Numbered list", <ListOrdered key="number" />, () => editor.chain().focus().toggleOrderedList().run(), active.lists.includes("orderedList")],
    ["Checklist", <CheckSquare key="check" />, () => editor.chain().focus().toggleTaskList().run(), active.lists.includes("taskList")],
    ["Quote", <Quote key="quote" />, () => editor.chain().focus().toggleBlockquote().run(), active.lists.includes("blockquote")],
    ["Code block", <Braces key="brace" />, () => editor.chain().focus().toggleCodeBlock().run(), active.lists.includes("codeBlock")],
    ["Divider", <Minus key="minus" />, () => editor.chain().focus().setHorizontalRule().run()],
    ["Link", <Link2 key="link" />, () => setLink(true)],
    ["Insert table", <Table key="table" />, () => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()],
    ["Clear formatting", <RemoveFormatting key="clear" />, () => editor.chain().focus().unsetAllMarks().clearNodes().unsetTextAlign().run()],
    ["Undo", <Undo2 key="undo" />, () => editor.chain().focus().undo().run(), undefined, !active.undo],
    ["Redo", <Redo2 key="redo" />, () => editor.chain().focus().redo().run(), undefined, !active.redo],
  ] as const;
  return (
    <div className="space-y-1 border-y py-1">
      <div role="group" aria-label="Text formatting" className="flex flex-wrap items-center gap-0.5">
        {tools.map(([label, icon, run, pressed, disabled]) => (
          <button key={label} type="button" aria-label={label} title={label} aria-pressed={pressed} disabled={disabled}
            onMouseDown={(event) => event.preventDefault()} onClick={() => run()}
            className={cn("grid size-10 shrink-0 place-items-center rounded-md text-sm hover:bg-muted disabled:opacity-45 [&>svg]:size-[17px]", pressed && "bg-surface-blue text-primary dark:text-blue-300", focus)}>
            {icon}
          </button>
        ))}
        <select aria-label="Text alignment" title="Text alignment" value={active.align}
          onChange={(event) => {
            const value = event.target.value;
            if (value) editor.chain().focus().setTextAlign(value).run();
            else editor.chain().focus().unsetTextAlign().run();
          }} className={cn("min-h-10 max-w-full rounded-md border bg-card px-1.5 text-xs", focus)}>
          <option value="">Alignment</option>
          {alignments.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
        </select>
      </div>
      {active.table && <div role="group" aria-label="Table actions" className="flex flex-wrap gap-1">
        <button type="button" className={quietButton} onClick={() => editor.chain().focus().addRowAfter().run()}>Add row</button>
        <button type="button" className={quietButton} onClick={() => editor.chain().focus().addColumnAfter().run()}>Add column</button>
        <button type="button" className={quietButton} onClick={() => editor.chain().focus().deleteRow().run()}>Delete row</button>
        <button type="button" className={quietButton} onClick={() => editor.chain().focus().deleteColumn().run()}>Delete column</button>
        <button type="button" className={quietButton} onClick={() => editor.chain().focus().deleteTable().run()}>Delete table</button>
      </div>}
      {active.selected && <button type="button" className={quietButton} onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          const { from, to } = editor.state.selection;
          const text = editor.state.doc.textBetween(from, to, "\n").trim();
          if (text) onTask(text);
        }}>Create task from selection</button>}
      {link && <LinkDialog editor={editor} close={() => setLink(false)} />}
    </div>
  );
}

function LinkDialog({ editor, close }: { editor: Editor; close: () => void }) {
  const initial = editor.getAttributes("link").href as string | undefined;
  const [error, setError] = useState("");
  return <Dialog.Root open onOpenChange={(open) => { if (!open) close(); }}>
    <DialogSurface className="p-4 font-sans">
      <div className="flex items-center justify-between">
        <Dialog.Title className="font-semibold">Link</Dialog.Title><DialogClose />
      </div>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const href = safeNoteLink(new FormData(event.currentTarget).get("href"));
        if (!href) { setError("Enter an HTTP, HTTPS, or email link."); return; }
        const { empty } = editor.state.selection;
        if (empty && !initial) editor.chain().focus().insertContent({ type: "text", text: href, marks: [{ type: "link", attrs: { href } }] }).run();
        else editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
        close();
      }}>
        <label className="block space-y-1 text-sm"><span>Link address</span><input name="href" required defaultValue={initial} className={inputClass} /></label>
        {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          {initial && <button type="button" className={quietButton} onClick={() => {
            editor.chain().focus().extendMarkRange("link").unsetLink().run(); close();
          }}>Remove link</button>}
          <button type="submit" className={primaryButton}>Save link</button>
        </div>
      </form>
    </DialogSurface>
  </Dialog.Root>;
}
