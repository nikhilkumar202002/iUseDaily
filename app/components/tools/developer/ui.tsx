"use client";

import { recordToolAction } from "@/src/lib/analytics";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Check, Copy, Download, FileUp, Maximize2, Minimize2, Minus, Plus, RotateCcw, Sparkles, WrapText, type LucideIcon } from "lucide-react";
import type { EditorController, EditorLanguage, EditorMarker } from "./codemirror";
import { useDeveloperPrefs } from "./prefs";

export { Notice, Segmented } from "@/app/components/tools/business/studio-ui";
export { CheckField, SelectField, TextField, fieldClass, buttonClass, primaryClass, safeFilename } from "@/app/components/tools/business/controls";

export const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
export const smallButton = `inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-muted disabled:pointer-events-none disabled:opacity-45 ${focusRing}`;
export const runButton = `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#6366F1] px-4 text-sm font-semibold text-white hover:bg-[#4F46E5] disabled:opacity-50 ${focusRing}`;
export const labelClass = "text-sm font-medium";
export const monoBox = "rounded-xl border border-border bg-muted/50 px-3 py-2 font-mono text-[13px] leading-relaxed break-all";

/** Token colours for syntax highlighting, light and dark. */
const editorColours = "[--cm-keyword:#7c3aed] [--cm-string:#047857] [--cm-number:#b45309] [--cm-property:#1d4ed8] [--cm-tag:#be123c] [--cm-function:#0e7490] [--cm-comment:#64748b] [--cm-error:#dc2626] dark:[--cm-keyword:#c4b5fd] dark:[--cm-string:#6ee7b7] dark:[--cm-number:#fcd34d] dark:[--cm-property:#93c5fd] dark:[--cm-tag:#fda4af] dark:[--cm-function:#67e8f9] dark:[--cm-comment:#94a3b8] dark:[--cm-error:#f87171]";

export type { EditorLanguage, EditorMarker };

/**
 * Code editor. Renders a plain textarea immediately (and as a fallback if the
 * editor cannot load), then upgrades to CodeMirror loaded on demand.
 */
export function CodeEditor({ value, onChange, language = "text", readOnly = false, label, markers, placeholder, height = "h-80", onRun }: {
  value: string; onChange?: (value: string) => void; language?: EditorLanguage; readOnly?: boolean; label: string;
  markers?: EditorMarker[]; placeholder?: string; height?: string; onRun?: () => void;
}) {
  const { prefs } = useDeveloperPrefs();
  const host = useRef<HTMLDivElement>(null);
  const controller = useRef<EditorController | null>(null);
  const [ready, setReady] = useState(false);
  const latest = useRef({ value, onChange, onRun, language, readOnly, markers, prefs });
  useEffect(() => { latest.current = { value, onChange, onRun, language, readOnly, markers, prefs }; });

  useEffect(() => {
    let cancelled = false;
    import("./codemirror").then(({ createEditor }) => {
      if (cancelled || !host.current) return;
      const current = latest.current;
      controller.current = createEditor(host.current, {
        value: current.value, language: current.language, readOnly: current.readOnly, label, placeholder,
        wrap: current.prefs.editor.wrap, fontSize: current.prefs.editor.fontSize, indent: current.prefs.editor.indent,
        onChange: (next) => latest.current.onChange?.(next), onRun: () => latest.current.onRun?.(),
      });
      controller.current.setMarkers(current.markers ?? []);
      setReady(true);
    }).catch(() => {
      // Keep the textarea fallback when the editor bundle cannot load.
    });
    return () => {
      cancelled = true;
      controller.current?.destroy();
      controller.current = null;
    };
  }, [label, placeholder]);

  useEffect(() => { controller.current?.setValue(value); }, [value, ready]);
  useEffect(() => { void controller.current?.setLanguage(language); }, [language, ready]);
  useEffect(() => { controller.current?.setReadOnly(readOnly); }, [readOnly, ready]);
  useEffect(() => { controller.current?.setMarkers(markers ?? []); }, [markers, ready, value]);
  useEffect(() => {
    controller.current?.setWrap(prefs.editor.wrap);
    controller.current?.setFontSize(prefs.editor.fontSize);
    controller.current?.setIndent(prefs.editor.indent);
  }, [prefs.editor, ready]);

  return (
    <div className={`relative min-w-0 overflow-hidden rounded-xl border border-border bg-background ${editorColours} ${height} resize-y`}>
      <div ref={host} className={`h-full ${ready ? "" : "hidden"}`} />
      {!ready && (
        <textarea
          aria-label={label}
          value={value}
          readOnly={readOnly}
          placeholder={placeholder}
          spellCheck={false}
          wrap={prefs.editor.wrap ? "soft" : "off"}
          style={{ fontSize: prefs.editor.fontSize }}
          onChange={(event) => onChange?.(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              onRun?.();
            }
          }}
          className="h-full w-full resize-none bg-transparent p-3 font-mono leading-relaxed outline-none"
        />
      )}
    </div>
  );
}

export function useCopy() {
  const [copied, setCopied] = useState<string>();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = useCallback(async (text: string, id = "default") => {
    const reportCopy = recordToolAction("copy_result");
    try {
      await navigator.clipboard.writeText(text);
      reportCopy();
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.append(area);
      area.select();
      if (document.execCommand("copy")) reportCopy();
      area.remove();
    }
    setCopied(id);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(undefined), 1600);
  }, []);
  return { copied, copy };
}

export function CopyButton({ text, label = "Copy", disabled }: { text: string; label?: string; disabled?: boolean }) {
  const { copied, copy } = useCopy();
  return (
    <button type="button" className={smallButton} disabled={disabled || !text} onClick={() => copy(text)} aria-live="polite">
      {copied ? <Check aria-hidden="true" className="size-3.5 text-emerald-600" /> : <Copy aria-hidden="true" className="size-3.5" />}
      {copied ? "Copied" : label}
    </button>
  );
}

/** Triggers a download of in-memory content and releases the object URL afterwards. */
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadText(text: string, filename: string, mime = "text/plain") {
  downloadBlob(new Blob([text], { type: `${mime};charset=utf-8` }), filename);
}

export function DownloadButton({ text, filename, mime, label = "Download", disabled }: { text: string; filename: string; mime?: string; label?: string; disabled?: boolean }) {
  return (
    <button type="button" className={smallButton} disabled={disabled || !text} onClick={() => downloadText(text, filename, mime)}>
      <Download aria-hidden="true" className="size-3.5" />{label}
    </button>
  );
}

/** Reads a local text file after validating its size and content. Nothing is uploaded. */
export function ImportButton({ accept, onLoad, onError, maxBytes = 5 * 1024 * 1024, label = "Import file" }: {
  accept: string; onLoad: (text: string, name: string) => void; onError: (message: string) => void; maxBytes?: number; label?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" className={smallButton} onClick={() => input.current?.click()}>
        <FileUp aria-hidden="true" className="size-3.5" />{label}
      </button>
      <input
        ref={input} type="file" accept={accept} className="sr-only" tabIndex={-1} aria-hidden="true"
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          if (file.size > maxBytes) return onError(`“${file.name}” is larger than ${Math.round(maxBytes / 1024 / 1024)} MB.`);
          try {
            const bytes = new Uint8Array(await file.arrayBuffer());
            if (bytes.subarray(0, 8000).includes(0)) return onError(`“${file.name}” looks like a binary file. Choose a text file.`);
            onLoad(new TextDecoder("utf-8").decode(bytes).replace(/^﻿/, ""), file.name);
          } catch {
            onError(`“${file.name}” could not be read.`);
          }
        }}
      />
    </>
  );
}

export function ActionButton({ icon: Icon, children, onClick, disabled, title }: { icon?: LucideIcon; children: ReactNode; onClick: () => void; disabled?: boolean; title?: string }) {
  return (
    <button type="button" className={smallButton} onClick={onClick} disabled={disabled} title={title}>
      {Icon && <Icon aria-hidden="true" className="size-3.5" />}{children}
    </button>
  );
}

export function SampleButton({ onClick, label = "Sample" }: { onClick: () => void; label?: string }) {
  return <ActionButton icon={Sparkles} onClick={onClick}>{label}</ActionButton>;
}

export function ResetButton({ onClick, label = "Clear" }: { onClick: () => void; label?: string }) {
  return <ActionButton icon={RotateCcw} onClick={onClick}>{label}</ActionButton>;
}

/** Titled panel with an action bar, used for editor input/output areas. */
export function EditorPanel({ title, actions, children, status }: { title: string; actions?: ReactNode; children: ReactNode; status?: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="grid min-w-0 content-start gap-2">
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-2">
        <h3 id={id} className="text-sm font-semibold">{title}</h3>
        {actions && <div className="flex flex-wrap items-center gap-1.5">{actions}</div>}
      </div>
      {children}
      {status && <div className="text-xs text-muted-foreground">{status}</div>}
    </section>
  );
}

/** Editor display settings shared by every developer tool (stored as preferences only). */
export function EditorSettings() {
  const { prefs, setEditor } = useDeveloperPrefs();
  const { fontSize, wrap } = prefs.editor;
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Editor display settings">
      <button type="button" className={smallButton} aria-label="Decrease editor font size" disabled={fontSize <= 11} onClick={() => setEditor({ fontSize: fontSize - 1 })}><Minus aria-hidden="true" className="size-3.5" /></button>
      <span className="min-w-10 text-center text-xs tabular-nums text-muted-foreground" aria-live="polite">{fontSize}px</span>
      <button type="button" className={smallButton} aria-label="Increase editor font size" disabled={fontSize >= 22} onClick={() => setEditor({ fontSize: fontSize + 1 })}><Plus aria-hidden="true" className="size-3.5" /></button>
      <button type="button" className={smallButton} aria-pressed={wrap} onClick={() => setEditor({ wrap: !wrap })}><WrapText aria-hidden="true" className="size-3.5" />Wrap {wrap ? "on" : "off"}</button>
    </div>
  );
}

/**
 * Frame for a developer tool: editor settings, full-screen mode and the
 * keyboard shortcut hint. Escape leaves full screen.
 */
export function ToolFrame({ children, name }: { children: ReactNode; name: string }) {
  const [fullscreen, setFullscreen] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !(event.target as HTMLElement)?.closest?.(".cm-editor")) setFullscreen(false);
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [fullscreen]);

  return (
    <div
      ref={frame}
      role={fullscreen ? "dialog" : undefined}
      aria-modal={fullscreen || undefined}
      aria-label={fullscreen ? `${name} (full screen)` : undefined}
      className={fullscreen ? "fixed inset-0 z-[70] overflow-auto bg-background p-3 sm:p-6" : "min-w-0"}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <p className="text-xs text-muted-foreground">
          <kbd className="rounded border border-border bg-muted px-1 font-mono">Ctrl/⌘ Enter</kbd> runs ·{" "}
          <kbd className="rounded border border-border bg-muted px-1 font-mono">Ctrl/⌘ F</kbd> searches in an editor ·{" "}
          <kbd className="rounded border border-border bg-muted px-1 font-mono">Esc</kbd> then <kbd className="rounded border border-border bg-muted px-1 font-mono">Tab</kbd> leaves an editor
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          <EditorSettings />
          <button type="button" className={smallButton} aria-pressed={fullscreen} onClick={() => setFullscreen(!fullscreen)}>
            {fullscreen ? <Minimize2 aria-hidden="true" className="size-3.5" /> : <Maximize2 aria-hidden="true" className="size-3.5" />}
            {fullscreen ? "Exit full screen" : "Full screen"}
          </button>
        </div>
      </div>
      {children}
    </div>
  );
}

export function StatList({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0 rounded-xl border border-border bg-muted/40 px-3 py-2">
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="mt-0.5 truncate text-sm font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Field({ label, children, hint }: { label: string; children: (id: string) => ReactNode; hint?: string }) {
  const id = useId();
  return (
    <div className="grid min-w-0 content-start gap-1">
      <label htmlFor={id} className={labelClass}>{label}</label>
      {children(id)}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function useDebounced<T>(value: T, delay = 250) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
