/**
 * CodeMirror 6 setup, loaded lazily by CodeEditor. Language support is
 * imported per language on demand so only the needed grammar is downloaded.
 */

import { Compartment, EditorState, type Extension } from "@codemirror/state";
import {
  EditorView, drawSelection, highlightActiveLine, highlightActiveLineGutter, highlightSpecialChars,
  keymap, lineNumbers, placeholder as placeholderExtension,
} from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { highlightSelectionMatches, searchKeymap } from "@codemirror/search";
import { bracketMatching, foldGutter, foldKeymap, HighlightStyle, indentOnInput, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { lintGutter, setDiagnostics, type Diagnostic } from "@codemirror/lint";
import { tags as t } from "@lezer/highlight";

export type EditorLanguage = "json" | "javascript" | "typescript" | "html" | "css" | "xml" | "sql" | "markdown" | "yaml" | "text";

export type EditorMarker = { line: number; column?: number; message: string; severity?: "error" | "warning" };

export type EditorOptions = {
  value: string;
  language: EditorLanguage;
  readOnly: boolean;
  wrap: boolean;
  fontSize: number;
  indent: 2 | 4 | "tab";
  label: string;
  placeholder?: string;
  onChange?: (value: string) => void;
  onRun?: () => void;
};

async function languageExtension(language: EditorLanguage): Promise<Extension> {
  switch (language) {
    case "json": return (await import("@codemirror/lang-json")).json();
    case "javascript": return (await import("@codemirror/lang-javascript")).javascript({ jsx: true });
    case "typescript": return (await import("@codemirror/lang-javascript")).javascript({ typescript: true });
    case "html": return (await import("@codemirror/lang-html")).html();
    case "css": return (await import("@codemirror/lang-css")).css();
    case "xml": return (await import("@codemirror/lang-xml")).xml();
    case "sql": return (await import("@codemirror/lang-sql")).sql();
    case "markdown": return (await import("@codemirror/lang-markdown")).markdown();
    case "yaml": return (await import("@codemirror/lang-yaml")).yaml();
    default: return [];
  }
}

const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.operatorKeyword, t.modifier, t.controlKeyword], color: "var(--cm-keyword)" },
  { tag: [t.string, t.special(t.string), t.regexp], color: "var(--cm-string)" },
  { tag: [t.number, t.bool, t.null, t.atom], color: "var(--cm-number)" },
  { tag: [t.propertyName, t.attributeName], color: "var(--cm-property)" },
  { tag: [t.tagName, t.typeName, t.className], color: "var(--cm-tag)" },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: "var(--cm-function)" },
  { tag: [t.comment, t.meta], color: "var(--cm-comment)", fontStyle: "italic" },
  { tag: [t.heading], fontWeight: "700", color: "var(--cm-keyword)" },
  { tag: [t.emphasis], fontStyle: "italic" },
  { tag: [t.strong], fontWeight: "700" },
  { tag: [t.link, t.url], color: "var(--cm-string)", textDecoration: "underline" },
  { tag: [t.invalid], color: "var(--cm-error)" },
]);

const baseTheme = EditorView.theme({
  "&": { color: "var(--foreground)", backgroundColor: "transparent", height: "100%" },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": { fontFamily: "var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, monospace", lineHeight: "1.6" },
  ".cm-content": { caretColor: "var(--foreground)", padding: "10px 0" },
  ".cm-gutters": { backgroundColor: "var(--muted)", color: "var(--muted-foreground)", border: "none", borderRight: "1px solid var(--border)" },
  ".cm-activeLine": { backgroundColor: "color-mix(in oklab, var(--primary) 6%, transparent)" },
  ".cm-activeLineGutter": { backgroundColor: "color-mix(in oklab, var(--primary) 12%, transparent)", color: "var(--foreground)" },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection": { backgroundColor: "color-mix(in oklab, var(--primary) 25%, transparent) !important" },
  ".cm-cursor": { borderLeftColor: "var(--foreground)" },
  ".cm-panels": { backgroundColor: "var(--card)", color: "var(--foreground)" },
  ".cm-panels-bottom": { borderTop: "1px solid var(--border)" },
  ".cm-search input, .cm-search button": { fontSize: "13px" },
  ".cm-textfield": { border: "1px solid var(--border)", borderRadius: "6px", backgroundColor: "var(--background)", color: "var(--foreground)" },
  ".cm-button": { backgroundImage: "none", backgroundColor: "var(--muted)", border: "1px solid var(--border)", borderRadius: "6px", color: "var(--foreground)" },
  ".cm-tooltip": { backgroundColor: "var(--card)", border: "1px solid var(--border)", color: "var(--foreground)" },
  ".cm-lintRange-error": { backgroundImage: "none", textDecoration: "underline wavy var(--cm-error)" },
  ".cm-placeholder": { color: "var(--muted-foreground)" },
  ".cm-foldPlaceholder": { backgroundColor: "var(--muted)", border: "1px solid var(--border)", color: "var(--muted-foreground)" },
});

export function createEditor(parent: HTMLElement, options: EditorOptions) {
  const language = new Compartment();
  const readOnly = new Compartment();
  const wrap = new Compartment();
  const font = new Compartment();
  const indent = new Compartment();
  let onChange = options.onChange;
  let onRun = options.onRun;
  let applyingExternal = false;
  let currentLanguage = options.language;

  const fontTheme = (size: number) => EditorView.theme({ "&": { fontSize: `${size}px` } });
  const indentExt = (value: EditorOptions["indent"]) => indentUnit.of(value === "tab" ? "\t" : " ".repeat(value));

  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc: options.value,
      extensions: [
        lineNumbers(), highlightActiveLineGutter(), foldGutter(), lintGutter(), highlightSpecialChars(), history(), drawSelection(),
        indentOnInput(), bracketMatching(), highlightActiveLine(), highlightSelectionMatches(),
        syntaxHighlighting(highlight), baseTheme,
        keymap.of([
          { key: "Mod-Enter", run: () => { onRun?.(); return Boolean(onRun); } },
          ...defaultKeymap, ...historyKeymap, ...searchKeymap, ...foldKeymap, indentWithTab,
        ]),
        EditorView.contentAttributes.of({ "aria-label": options.label, "aria-multiline": "true" }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged && !applyingExternal) onChange?.(update.state.doc.toString());
        }),
        options.placeholder ? placeholderExtension(options.placeholder) : [],
        language.of([]),
        readOnly.of([EditorState.readOnly.of(options.readOnly), EditorView.editable.of(!options.readOnly)]),
        wrap.of(options.wrap ? EditorView.lineWrapping : []),
        font.of(fontTheme(options.fontSize)),
        indent.of(indentExt(options.indent)),
      ],
    }),
  });

  async function setLanguage(next: EditorLanguage) {
    currentLanguage = next;
    const ext = await languageExtension(next);
    if (currentLanguage === next && !destroyed) view.dispatch({ effects: language.reconfigure(ext) });
  }
  let destroyed = false;
  void setLanguage(options.language);

  return {
    view,
    setValue(value: string) {
      if (value === view.state.doc.toString()) return;
      applyingExternal = true;
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: value } });
      applyingExternal = false;
    },
    setLanguage,
    setReadOnly(value: boolean) {
      view.dispatch({ effects: readOnly.reconfigure([EditorState.readOnly.of(value), EditorView.editable.of(!value)]) });
    },
    setWrap(value: boolean) { view.dispatch({ effects: wrap.reconfigure(value ? EditorView.lineWrapping : []) }); },
    setFontSize(value: number) { view.dispatch({ effects: font.reconfigure(fontTheme(value)) }); },
    setIndent(value: EditorOptions["indent"]) { view.dispatch({ effects: indent.reconfigure(indentExt(value)) }); },
    setHandlers(handlers: Pick<EditorOptions, "onChange" | "onRun">) {
      onChange = handlers.onChange;
      onRun = handlers.onRun;
    },
    setMarkers(markers: EditorMarker[]) {
      const doc = view.state.doc;
      const diagnostics: Diagnostic[] = markers.filter(({ line }) => line >= 1 && line <= doc.lines).map(({ line, column, message, severity = "error" }) => {
        const info = doc.line(line);
        const from = Math.min(info.from + Math.max((column ?? 1) - 1, 0), info.to);
        return { from, to: Math.min(Math.max(from + 1, info.to), doc.length), severity, message };
      });
      view.dispatch(setDiagnostics(view.state, diagnostics));
    },
    focus() { view.focus(); },
    destroy() {
      destroyed = true;
      view.destroy();
    },
  };
}

export type EditorController = ReturnType<typeof createEditor>;
