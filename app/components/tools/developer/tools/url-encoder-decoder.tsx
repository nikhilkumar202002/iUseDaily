"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import { beginToolOperation } from "@/src/lib/analytics";
import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { buildQuery, parseQuery, urlDecode, urlEncode, type QueryParam, type UrlMode } from "@/src/components/tools/processors/developer/encoding";
import { CheckField, CopyButton, EditorPanel, Notice, ResetButton, SampleButton, Segmented, fieldClass, monoBox, smallButton } from "../ui";

export default function UrlEncoderDecoder() {
  const [tab, setTab] = useState<"text" | "query">("text");
  const [direction, setDirection] = useState<"encode" | "decode">("encode");
  const [mode, setMode] = useState<UrlMode>("component");
  const [plus, setPlus] = useState(false);
  const [input, setInput] = useState("");
  const [base, setBase] = useState("https://api.example.com/search");
  const [params, setParams] = useState<QueryParam[]>([{ key: "q", value: "café & bar" }, { key: "tag", value: "a" }, { key: "tag", value: "b" }]);
  const [hash, setHash] = useState("");
  const [parseInput, setParseInput] = useState("");
  const [parseError, setParseError] = useState<string>();

  const outputObservation = useMemo(() => measureToolResult(() => {
    if (!input) return { text: "" };
    try {
      return { text: direction === "encode" ? urlEncode(input, mode) : urlDecode(input, mode, plus) };
    } catch (error) {
      return { text: "", error: (error as Error).message };
    }
  }), [input, direction, mode, plus]);
  const output = outputObservation.value;
  useToolResult(direction, outputObservation, tab === "text" && input ? (!output.error ? "complete" : "invalid_input") : false);
  const built = buildQuery(base, params, hash);

  function importUrl() {
    const tracking = beginToolOperation("decode");
    try {
      const parsed = parseQuery(parseInput);
      setBase(parsed.base);
      setParams(parsed.params.length ? parsed.params : [{ key: "", value: "" }]);
      setHash(parsed.hash);
      setParseError(undefined);
      tracking.complete();
    } catch (error) {
      tracking.error("invalid_input");
      setParseError((error as Error).message);
    }
  }

  return (
    <div className="grid min-w-0 gap-5">
      <Segmented label="Tool" value={tab} onChange={setTab} options={[["text", "Encode / decode text"], ["query", "Query parameters"]]} />
      {tab === "text" ? (
        <>
          <div className="flex flex-wrap items-end gap-4">
            <Segmented label="Direction" value={direction} onChange={setDirection} size="sm" options={[["encode", "Encode"], ["decode", "Decode"]]} />
            <Segmented label="Rules" value={mode} onChange={setMode} size="sm" options={[["component", "Component (encodeURIComponent)"], ["uri", "Full URL (encodeURI)"]]} />
            {direction === "decode" && <CheckField label="Treat + as space (form data)" checked={plus} onChange={setPlus} />}
          </div>
          <p className="text-xs text-muted-foreground">
            {mode === "component"
              ? "Component rules escape every reserved character, including / ? & = #. Use them for a single query value or path segment."
              : "Full URL rules keep URL syntax (: / ? & = #) so a complete address stays usable. They do not make an unsafe query value safe."}
          </p>
          <div className="grid gap-4 lg:grid-cols-2">
            <EditorPanel title="Input" actions={<>
              <SampleButton onClick={() => setInput(direction === "encode" ? "https://example.com/search?q=café & bar&lang=हिन्दी" : "caf%C3%A9%20%26%20bar%20%E2%9C%93")} />
              <ResetButton onClick={() => setInput("")} />
            </>}>
              <textarea aria-label="Text to convert" value={input} onChange={(event) => setInput(event.target.value)} rows={8} spellCheck={false} className={`${fieldClass} resize-y font-mono text-[13px]`} />
            </EditorPanel>
            <EditorPanel title="Output" actions={<CopyButton text={output.text} />}>
              <textarea aria-label="Converted text" readOnly value={output.text} rows={8} className={`${fieldClass} resize-y bg-muted/40 font-mono text-[13px]`} />
            </EditorPanel>
          </div>
          {output.error && <Notice tone="error" role="alert">{output.error}</Notice>}
        </>
      ) : (
        <>
          <EditorPanel title="Parse an existing URL or query string">
            <div className="flex flex-col gap-2 sm:flex-row">
              <input aria-label="URL or query string to parse" value={parseInput} onChange={(event) => setParseInput(event.target.value)} placeholder="https://example.com/p?tag=a&tag=b#top" className={`${fieldClass} font-mono`} />
              <button type="button" className={smallButton} onClick={importUrl} disabled={!parseInput.trim()}>Parse into editor</button>
            </div>
            {parseError && <Notice tone="error" role="alert">{parseError}</Notice>}
          </EditorPanel>
          <EditorPanel title="Build a URL">
            <label className="grid gap-1 text-sm font-medium">Base URL
              <input value={base} onChange={(event) => setBase(event.target.value)} className={`${fieldClass} font-mono`} />
            </label>
            <div className="grid gap-2" role="group" aria-label="Query parameters">
              {params.map((param, index) => (
                <div key={index} className="grid grid-cols-[1fr_1fr_auto] gap-2">
                  <input aria-label={`Parameter ${index + 1} name`} placeholder="name" value={param.key} onChange={(event) => setParams(params.map((item, i) => i === index ? { ...item, key: event.target.value } : item))} className={`${fieldClass} font-mono`} />
                  <input aria-label={`Parameter ${index + 1} value`} placeholder="value" value={param.value} onChange={(event) => setParams(params.map((item, i) => i === index ? { ...item, value: event.target.value } : item))} className={`${fieldClass} font-mono`} />
                  <button type="button" className={smallButton} aria-label={`Remove parameter ${index + 1}`} onClick={() => setParams(params.filter((_, i) => i !== index))}><Trash2 aria-hidden="true" className="size-3.5" /></button>
                </div>
              ))}
              <button type="button" className={`${smallButton} justify-self-start`} onClick={() => setParams([...params, { key: "", value: "" }])}><Plus aria-hidden="true" className="size-3.5" />Add parameter</button>
            </div>
            <label className="grid gap-1 text-sm font-medium">Fragment
              <input value={hash} onChange={(event) => setHash(event.target.value && !event.target.value.startsWith("#") ? `#${event.target.value}` : event.target.value)} placeholder="#section" className={`${fieldClass} font-mono`} />
            </label>
          </EditorPanel>
          <EditorPanel title="Result" actions={<CopyButton text={built} />} status={`${params.filter(({ key }) => key).length} parameters · repeated names are kept in order · values use encodeURIComponent`}>
            <p className={monoBox}>{built}</p>
          </EditorPanel>
        </>
      )}
    </div>
  );
}
