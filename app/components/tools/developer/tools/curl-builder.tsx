"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import { useId, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { buildCurl, validateRequest, type CurlRequest, type KeyValue, type Shell } from "@/src/components/tools/processors/developer/curl";
import { CheckField, CodeEditor, CopyButton, EditorPanel, Field, Notice, ResetButton, SampleButton, Segmented, fieldClass, monoBox, smallButton } from "../ui";

const methods = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"] as const;

const empty = (): CurlRequest => ({
  method: "GET", url: "", query: [], headers: [],
  body: { kind: "none", text: "", form: [] },
  auth: { kind: "none", token: "", username: "", password: "" },
  options: { followRedirects: true, includeHeaders: false, insecure: false, compressed: false, multiline: true },
});

const sample = (): CurlRequest => ({
  ...empty(),
  method: "POST",
  url: "https://api.example.com/v1/orders",
  query: [{ key: "dry_run", value: "true" }],
  headers: [{ key: "Accept", value: "application/json" }],
  body: { kind: "json", text: '{\n  "item": "Desk Lamp",\n  "quantity": 2,\n  "note": "It\'s a gift"\n}', form: [] },
});

function Pairs({ label, pairs, onChange, keyPlaceholder }: { label: string; pairs: KeyValue[]; onChange: (pairs: KeyValue[]) => void; keyPlaceholder: string }) {
  const id = useId();
  const update = (index: number, patch: Partial<KeyValue>) => onChange(pairs.map((pair, i) => (i === index ? { ...pair, ...patch } : pair)));
  return (
    <fieldset className="grid gap-2" aria-labelledby={id}>
      <div className="flex items-center justify-between gap-2">
        <legend id={id} className="text-sm font-semibold">{label}</legend>
        <button type="button" className={smallButton} disabled={pairs.length >= 50} onClick={() => onChange([...pairs, { key: "", value: "" }])}><Plus aria-hidden="true" className="size-3.5" />Add</button>
      </div>
      {pairs.length === 0 && <p className="text-xs text-muted-foreground">None.</p>}
      {pairs.map((pair, index) => (
        <div key={index} className="grid grid-cols-[auto_minmax(0,1fr)_minmax(0,1.4fr)_auto] items-center gap-1.5">
          <input type="checkbox" aria-label={`Include ${label.toLowerCase()} row ${index + 1}`} checked={pair.enabled !== false} onChange={(event) => update(index, { enabled: event.target.checked })} className="size-4 accent-primary" />
          <input aria-label={`${label} name ${index + 1}`} value={pair.key} placeholder={keyPlaceholder} onChange={(event) => update(index, { key: event.target.value })} className={`${fieldClass} font-mono`} />
          <input aria-label={`${label} value ${index + 1}`} value={pair.value} placeholder="value" onChange={(event) => update(index, { value: event.target.value })} className={`${fieldClass} font-mono`} autoComplete="off" />
          <button type="button" className={smallButton} aria-label={`Remove ${label.toLowerCase()} row ${index + 1}`} onClick={() => onChange(pairs.filter((_, i) => i !== index))}><Trash2 aria-hidden="true" className="size-3.5" /></button>
        </div>
      ))}
    </fieldset>
  );
}

export default function CurlBuilder() {
  const [request, setRequest] = useState<CurlRequest>(empty);
  const [shell, setShell] = useState<Shell>("posix");
  const [showSecrets, setShowSecrets] = useState(false);
  const set = <K extends keyof CurlRequest>(key: K, value: CurlRequest[K]) => setRequest((current) => ({ ...current, [key]: value }));
  const problems = useMemo(() => (request.url ? validateRequest(request) : []), [request]);
  const commandObservation = useMemo(() => measureToolResult(() => (request.url && !problems.length ? buildCurl(request, shell) : "")), [request, shell, problems]);
  const command = commandObservation.value;
  useToolResult("generate", commandObservation, command ? "complete" : problems.length ? "invalid_input" : false);
  const hasSecret = request.auth.kind !== "none" || request.headers.some(({ key }) => /authorization|api[-_]?key|token|cookie|secret/i.test(key));

  return (
    <div className="grid min-w-0 gap-5">
      <div className="grid gap-3 sm:grid-cols-[9rem_minmax(0,1fr)]">
        <label className="grid gap-1 text-sm font-medium">Method
          <select value={request.method} onChange={(event) => set("method", event.target.value)} className={fieldClass}>
            {methods.map((method) => <option key={method}>{method}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium">URL
          <input value={request.url} onChange={(event) => set("url", event.target.value)} placeholder="https://api.example.com/v1/items" spellCheck={false} className={`${fieldClass} font-mono`} />
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <SampleButton onClick={() => setRequest(sample())} />
        <ResetButton onClick={() => setRequest(empty())} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Pairs label="Query parameters" pairs={request.query} onChange={(pairs) => set("query", pairs)} keyPlaceholder="page" />
        <Pairs label="Headers" pairs={request.headers} onChange={(pairs) => set("headers", pairs)} keyPlaceholder="Accept" />
      </div>

      <section className="grid gap-3" aria-label="Body">
        <Segmented label="Body" value={request.body.kind} onChange={(kind) => set("body", { ...request.body, kind })} size="sm"
          options={[["none", "None"], ["json", "JSON"], ["form", "Form (urlencoded)"], ["raw", "Raw text"]]} />
        {(request.body.kind === "json" || request.body.kind === "raw") && (
          <CodeEditor value={request.body.text} onChange={(text) => set("body", { ...request.body, text })} language={request.body.kind === "json" ? "json" : "text"} label="Request body" height="h-40" />
        )}
        {request.body.kind === "form" && <Pairs label="Form fields" pairs={request.body.form} onChange={(form) => set("body", { ...request.body, form })} keyPlaceholder="name" />}
      </section>

      <section className="grid gap-3" aria-label="Authentication">
        <Segmented label="Authentication" value={request.auth.kind} onChange={(kind) => set("auth", { ...request.auth, kind })} size="sm" options={[["none", "None"], ["bearer", "Bearer token"], ["basic", "Basic"]]} />
        {request.auth.kind === "bearer" && (
          <Field label="Token">{(id) => <input id={id} type={showSecrets ? "text" : "password"} autoComplete="off" value={request.auth.token} onChange={(event) => set("auth", { ...request.auth, token: event.target.value })} className={`${fieldClass} font-mono`} />}</Field>
        )}
        {request.auth.kind === "basic" && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Username">{(id) => <input id={id} autoComplete="off" value={request.auth.username} onChange={(event) => set("auth", { ...request.auth, username: event.target.value })} className={`${fieldClass} font-mono`} />}</Field>
            <Field label="Password">{(id) => <input id={id} type={showSecrets ? "text" : "password"} autoComplete="off" value={request.auth.password} onChange={(event) => set("auth", { ...request.auth, password: event.target.value })} className={`${fieldClass} font-mono`} />}</Field>
          </div>
        )}
        {request.auth.kind !== "none" && <CheckField label="Show secrets" checked={showSecrets} onChange={setShowSecrets} />}
      </section>

      <div className="flex flex-wrap gap-x-5">
        {([["followRedirects", "Follow redirects (-L)"], ["includeHeaders", "Include response headers (-i)"], ["compressed", "Request compression (--compressed)"], ["insecure", "Skip TLS verification (-k)"], ["multiline", "One option per line"]] as const).map(([key, label]) => (
          <CheckField key={key} label={label} checked={request.options[key]} onChange={(checked) => set("options", { ...request.options, [key]: checked })} />
        ))}
      </div>
      {request.options.insecure && <Notice tone="warn">-k disables certificate checks. Use it only against test servers you control.</Notice>}

      <Segmented label="Shell" value={shell} onChange={setShell} size="sm" options={[["posix", "Bash / zsh / macOS / Linux"], ["powershell", "Windows PowerShell"]]} />
      {problems.map((problem) => <Notice key={problem} tone="error" role="alert">{problem}</Notice>)}
      <EditorPanel title="cURL command" actions={<CopyButton text={command} disabled={!command} />}
        status="The command is only built here. This page never sends the request, and nothing you enter is saved.">
        <pre className={`${monoBox} min-h-20 whitespace-pre-wrap`}>{command || "Enter a URL to build the command."}</pre>
      </EditorPanel>
      {hasSecret && command && <Notice tone="warn">This command contains credentials. Shell history and screenshots keep them; prefer environment variables (for example $TOKEN) when sharing.</Notice>}
    </div>
  );
}
