"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Download } from "lucide-react";

export const fieldClass = "min-h-11 w-full min-w-0 rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60";
export const buttonClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50";
export const primaryClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50";
export const cardClass = "min-w-0 space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-5";
export const hintClass = "text-sm leading-relaxed text-muted-foreground";

export function TextField({ label, value, onChange, multiline, type = "text", max = 180, placeholder, hint, error, required, mono, compact, rows = 3, inputMode, className = "", tableLabel }: {
  label: string; value: string; onChange: (value: string) => void; multiline?: boolean; type?: string; max?: number;
  placeholder?: string; hint?: string; error?: string; required?: boolean; mono?: boolean; compact?: boolean; rows?: number;
  inputMode?: "decimal" | "numeric" | "text" | "email" | "tel" | "url"; className?: string; tableLabel?: boolean;
}) {
  const id = useId();
  const described = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  const style = `${fieldClass} ${mono ? "font-mono tracking-wide" : ""} ${error ? "border-destructive focus-visible:outline-destructive" : ""} ${compact ? "min-h-10" : ""}`;
  return <div className={`grid min-w-0 content-start gap-1 ${className}`}>
    <label htmlFor={id} className={`${compact ? "text-xs font-medium text-muted-foreground" : "text-sm font-medium"} ${tableLabel ? "sm:sr-only" : ""}`}>
      {label}{required && <span aria-hidden="true" className="text-destructive"> *</span>}
    </label>
    {multiline
      ? <textarea id={id} className={`${style} resize-y`} rows={rows} maxLength={max} value={value} placeholder={placeholder} aria-describedby={described} aria-invalid={Boolean(error) || undefined} aria-required={required || undefined} onChange={(event) => onChange(event.target.value)} />
      : <input id={id} className={style} type={type} inputMode={inputMode} maxLength={max} value={value} placeholder={placeholder} aria-describedby={described} aria-invalid={Boolean(error) || undefined} aria-required={required || undefined} onChange={(event) => onChange(event.target.value)} />}
    {error ? <p id={`${id}-error`} className="text-xs text-destructive">{error}</p> : hint ? <p id={`${id}-hint`} className="text-xs text-muted-foreground">{hint}</p> : null}
  </div>;
}

export function SelectField<T extends string>({ label, value, choices, onChange }: {
  label: string; value: T; choices: readonly (readonly [T, string])[]; onChange: (value: T) => void;
}) {
  const id = useId();
  return <div className="grid min-w-0 gap-1 text-sm font-medium">
    <label htmlFor={id}>{label}</label>
    <select id={id} className={fieldClass} value={value} onChange={(event) => onChange(event.target.value as T)}>
      {choices.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
    </select>
  </div>;
}

export function CheckField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <label className="inline-flex min-h-10 items-center gap-2 rounded text-sm text-foreground">
    <input className="size-4 accent-primary focus-visible:outline-2 focus-visible:outline-primary" type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    {label}
  </label>;
}

export function Section({ title, children, open }: { title: string; children: ReactNode; open?: boolean }) {
  return <details className={cardClass} open={open}>
    <summary className="cursor-pointer rounded text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary">{title}</summary>
    <div className="mt-4 grid min-w-0 gap-3">{children}</div>
  </details>;
}

export function Tabs<T extends string>({ label, tabs, value, onChange }: {
  label: string; tabs: readonly (readonly [T, string])[]; value: T; onChange: (value: T) => void;
}) {
  return <nav aria-label={label} className="flex flex-wrap gap-2">
    {tabs.map(([key, text]) => <button key={key} type="button" className={key === value ? primaryClass : buttonClass} aria-pressed={key === value} onClick={() => onChange(key)}>{text}</button>)}
  </nav>;
}

export function safeFilename(value: string, extension: string, fallback = "iusedaily") {
  const stem = value.normalize("NFC").replace(/[<>:"/\\|?*\p{Cc}\p{Cf}]/gu, "-").trim().replace(/[. ]+$/g, "")
    .replace(/^[. ]+/g, "").replace(/(?:\.(?:xlsx|csv|tsv|json|pdf|png|svg|zip))+$/i, "").replace(/[. ]+$/g, "");
  const limited = Array.from(stem || fallback).slice(0, 54).join("").replace(/[. ]+$/g, "");
  return (/^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i.test(limited) ? "_" : "") + limited + "." + extension;
}

export function useFileResult() {
  const current = useRef<string>(null);
  const [result, setResult] = useState<{ url: string; name: string }>();
  useEffect(() => () => { if (current.current) URL.revokeObjectURL(current.current); }, []);
  function clear() {
    if (current.current) URL.revokeObjectURL(current.current);
    current.current = null;
    setResult(undefined);
  }
  function ready(blob: Blob, name: string) {
    if (current.current) URL.revokeObjectURL(current.current);
    const url = URL.createObjectURL(blob);
    current.current = url;
    setResult({ url, name });
  }
  return { result, clear, ready };
}

export function DownloadLink({ result, label = "Download file" }: { result?: { url: string; name: string }; label?: string }) {
  return result ? <a className={primaryClass} href={result.url} download={result.name}><Download aria-hidden="true" className="size-4" />{label}</a> : null;
}
