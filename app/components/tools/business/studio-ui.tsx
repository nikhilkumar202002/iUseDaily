"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Check, ChevronDown, CircleAlert, CircleCheck, Info, TriangleAlert, X, type LucideIcon } from "lucide-react";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/** Numbered step navigation. Steps stay freely clickable; completion is only a visual cue. */
export function Stepper<T extends string>({ label, steps, value, onChange, done = {} }: {
  label: string; steps: readonly { id: T; title: string }[]; value: T; onChange: (value: T) => void; done?: Partial<Record<T, boolean>>;
}) {
  return <nav aria-label={label} className="-mx-1 overflow-x-auto px-1 pb-1">
    <ol className="flex min-w-max gap-1 rounded-2xl bg-muted/70 p-1 sm:min-w-0">
      {steps.map((step, index) => {
        const active = step.id === value;
        return <li key={step.id} className="flex-1">
          <button type="button" aria-current={active ? "step" : undefined} onClick={() => onChange(step.id)}
            className={`flex min-h-11 w-full items-center gap-2 whitespace-nowrap rounded-xl px-3 text-sm font-medium transition-colors ${focus} ${active ? "bg-card text-foreground shadow-sm ring-1 ring-black/5 dark:bg-primary/30 dark:text-white dark:ring-primary/50" : "text-muted-foreground hover:text-foreground"}`}>
            <span className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold ${active ? "bg-primary text-primary-foreground" : done[step.id] ? "bg-primary/15 text-primary dark:text-blue-300" : "bg-background text-muted-foreground"}`}>
              {done[step.id] && !active ? <Check aria-hidden="true" className="size-3.5" /> : index + 1}
            </span>
            {step.title}
            {done[step.id] && <span className="sr-only"> (complete)</span>}
          </button>
        </li>;
      })}
    </ol>
  </nav>;
}

/** A compact group of mutually exclusive toggle buttons. */
export function Segmented<T extends string>({ label, value, options, onChange, hideLabel, size = "md" }: {
  label: string; value: T; options: readonly (readonly [T, ReactNode] | readonly [T, ReactNode, LucideIcon])[]; onChange: (value: T) => void; hideLabel?: boolean; size?: "sm" | "md";
}) {
  const id = useId();
  return <div className="grid min-w-0 gap-1.5">
    <span className={hideLabel ? "sr-only" : "text-sm font-medium"} id={id}>{label}</span>
    <div role="group" aria-labelledby={id} className="flex flex-wrap gap-1 rounded-xl bg-muted/70 p-1">
      {options.map(([key, text, Icon]) => {
        const active = key === value;
        return <button key={key} type="button" aria-pressed={active} onClick={() => onChange(key)}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 font-medium transition-colors ${size === "sm" ? "min-h-9 text-xs" : "min-h-10 text-sm"} ${focus} ${active ? "bg-card text-foreground shadow-sm ring-1 ring-black/5 dark:bg-primary/30 dark:text-white dark:ring-primary/50" : "text-muted-foreground hover:text-foreground"}`}>
          {Icon && <Icon aria-hidden="true" className="size-4" />}{text}
        </button>;
      })}
    </div>
  </div>;
}

/** Large selectable cards for choices that benefit from a description or a visual. */
export function ChoiceCards<T extends string>({ label, value, options, onChange, columns = "sm:grid-cols-2", hideLabel }: {
  label: string; value: T; onChange: (value: T) => void; columns?: string; hideLabel?: boolean;
  options: readonly { id: T; title: string; description?: string; icon?: LucideIcon; visual?: ReactNode }[];
}) {
  return <fieldset className="grid min-w-0 gap-2">
    <legend className={hideLabel ? "sr-only" : "mb-2 text-sm font-medium"}>{label}</legend>
    <div className={`grid grid-cols-1 gap-2 ${columns}`}>
      {options.map(({ id, title, description, icon: Icon, visual }) => {
        const active = id === value;
        return <button key={id} type="button" aria-pressed={active} onClick={() => onChange(id)}
          className={`relative flex min-w-0 items-start gap-3 rounded-xl border p-3 text-left transition-colors ${focus} ${active ? "border-primary bg-primary/5 ring-1 ring-primary dark:bg-primary/10" : "border-border bg-background hover:border-foreground/25"}`}>
          {visual}
          {Icon && !visual && <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}><Icon aria-hidden="true" className="size-4" /></span>}
          <span className="grid min-w-0 gap-0.5">
            <span className="text-sm font-semibold text-foreground">{title}</span>
            {description && <span className="text-xs leading-relaxed text-muted-foreground">{description}</span>}
          </span>
          {active && <Check aria-hidden="true" className="absolute right-2.5 top-2.5 size-4 text-primary dark:text-blue-300" />}
        </button>;
      })}
    </div>
  </fieldset>;
}

/** On/off chips for choosing several items. */
export function ToggleChips<T extends string>({ label, options, selected, onToggle, hint }: {
  label: string; options: readonly (readonly [T, string])[]; selected: readonly T[]; onToggle: (value: T, on: boolean) => void; hint?: string;
}) {
  return <fieldset className="grid min-w-0 gap-2">
    <legend className="mb-1 text-sm font-medium">{label}</legend>
    <div className="flex flex-wrap gap-2">
      {options.map(([key, text]) => {
        const on = selected.includes(key);
        return <button key={key} type="button" aria-pressed={on} onClick={() => onToggle(key, !on)}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors ${focus} ${on ? "border-primary bg-primary/10 font-medium text-primary dark:text-blue-300" : "border-border bg-background text-muted-foreground hover:text-foreground"}`}>
          {on && <Check aria-hidden="true" className="size-3.5" />}{text}
        </button>;
      })}
    </div>
    {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
  </fieldset>;
}

/** Section heading inside a step. */
export function Panel({ title, description, action, children }: { title: string; description?: string; action?: ReactNode; children: ReactNode }) {
  return <section className="grid min-w-0 gap-4">
    <header className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <h3 className="text-base font-semibold text-foreground">{title}</h3>
        {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </header>
    {children}
  </section>;
}

/** Borderless disclosure for secondary fields: a text toggle, not another box. */
export function MoreOptions({ title, children, open, count }: { title: string; children: ReactNode; open?: boolean; count?: number }) {
  return <details className="group min-w-0" open={open}>
    <summary className={`inline-flex min-h-9 cursor-pointer list-none items-center gap-1.5 rounded-lg text-sm font-medium text-primary hover:underline dark:text-blue-300 [&::-webkit-details-marker]:hidden ${focus}`}>
      <ChevronDown aria-hidden="true" className="size-4 transition-transform group-open:rotate-180" />
      {title}{count ? <span className="text-muted-foreground no-underline">· {count} filled</span> : null}
    </summary>
    <div className="mt-3 grid min-w-0 gap-4 border-l-2 border-border pl-4">{children}</div>
  </details>;
}

/** Single-select pill row. */
export function Pills<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string, LucideIcon?])[]; onChange: (value: T) => void }) {
  const id = useId();
  return <div className="grid min-w-0 gap-2">
    <span id={id} className="text-sm font-medium">{label}</span>
    <div role="group" aria-labelledby={id} className="flex flex-wrap gap-2">
      {options.map(([key, text, Icon]) => {
        const active = key === value;
        return <button key={key} type="button" aria-pressed={active} onClick={() => onChange(key)}
          className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors ${focus} ${active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:border-foreground/30"}`}>
          {Icon && <Icon aria-hidden="true" className="size-4" />}{text}
        </button>;
      })}
    </div>
  </div>;
}

export function IconButton({ label, icon: Icon, onClick, disabled, tone = "default" }: { label: string; icon: LucideIcon; onClick: () => void; disabled?: boolean; tone?: "default" | "danger" }) {
  return <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick}
    className={`inline-grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-35 ${tone === "danger" ? "hover:text-destructive" : "hover:text-foreground"} ${focus}`}>
    <Icon aria-hidden="true" className="size-4" />
  </button>;
}

const tones = {
  ok: ["border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200", CircleCheck],
  warn: ["border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200", TriangleAlert],
  error: ["border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200", CircleAlert],
  info: ["border-border bg-muted/50 text-muted-foreground", Info],
} as const;

export function Notice({ tone = "info", children, role }: { tone?: keyof typeof tones; children: ReactNode; role?: "status" | "alert" }) {
  const [style, Icon] = tones[tone];
  return <div role={role} className={`flex min-w-0 items-start gap-2 rounded-xl border px-3 py-2.5 text-sm leading-relaxed ${style}`}>
    <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" /><div className="min-w-0 wrap-anywhere">{children}</div>
  </div>;
}

/** Footer navigation between steps. */
export function StepFooter({ back, next, onBack, onNext }: { back?: string; next?: string; onBack?: () => void; onNext?: () => void }) {
  return <div className="flex items-center justify-between gap-2 border-t border-border pt-4">
    {back ? <button type="button" onClick={onBack} className={`inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground ${focus}`}>← {back}</button> : <span />}
    {next && <button type="button" onClick={onNext} className={`inline-flex min-h-11 items-center rounded-xl bg-foreground px-4 text-sm font-semibold text-background hover:opacity-90 ${focus}`}>{next} →</button>}
  </div>;
}

/** Modal dialog built on the native element so focus and Escape are handled by the browser. */
export function Modal({ open, onClose, title, description, children }: { open: boolean; onClose: () => void; title: string; description?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return <dialog ref={ref} onClose={onClose} aria-labelledby={titleId}
    className="fixed inset-0 m-auto max-h-[90dvh] w-[min(42rem,94vw)] overflow-y-auto rounded-2xl border border-border bg-card p-0 text-foreground shadow-xl backdrop:bg-black/60">
    <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-border bg-card px-5 py-4">
      <div><h2 id={titleId} className="text-lg font-semibold">{title}</h2>{description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}</div>
      <IconButton label="Close" icon={X} onClick={onClose} />
    </div>
    <div className="grid gap-4 p-5">{open && children}</div>
  </dialog>;
}

/** One numbered form section. Sections are separated by a rule, not wrapped in boxes. */
export function FormSection({ id, number, title, description, action, children }: { id: string; number: number; title: string; description?: string; action?: ReactNode; children: ReactNode }) {
  return <section id={id} aria-labelledby={`${id}-title`} className="grid min-w-0 scroll-mt-24 gap-5 border-t border-border pt-8 first:border-t-0 first:pt-0">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        <span aria-hidden="true" className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary dark:text-blue-300">{number}</span>
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="text-lg font-semibold text-foreground">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        </div>
      </div>
      {action}
    </header>
    <div className="grid min-w-0 gap-5 sm:pl-10">{children}</div>
  </section>;
}

