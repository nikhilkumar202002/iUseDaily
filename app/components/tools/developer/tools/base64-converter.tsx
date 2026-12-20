"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import { beginToolOperation } from "@/src/lib/analytics";
import { useMemo, useRef, useState } from "react";
import { Download, FileUp } from "lucide-react";
import { base64ToBytes, bytesToBase64, bytesToText, encodingLimits, sniffBytes, textToBase64, type Base64Variant } from "@/src/components/tools/processors/developer/encoding";
import { CheckField, CodeEditor, CopyButton, EditorPanel, Notice, ResetButton, SampleButton, Segmented, downloadBlob, smallButton } from "../ui";

export default function Base64Converter() {
  const [direction, setDirection] = useState<"encode" | "decode">("encode");
  const [variant, setVariant] = useState<Base64Variant>("auto");
  const [urlSafe, setUrlSafe] = useState(false);
  const [input, setInput] = useState("");
  const [file, setFile] = useState<{ name: string; base64: string; size: number }>();
  const [fileError, setFileError] = useState<string>();
  const [reading, setReading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const resultObservation = useMemo(() => measureToolResult(() => {
    if (!input) return undefined;
    if (input.length > encodingLimits.characters) return { error: "Input is limited to 10 MB." };
    try {
      if (direction === "encode") return { text: textToBase64(input, urlSafe) };
      const bytes = base64ToBytes(input, variant);
      const decoded = bytesToText(bytes);
      return { text: decoded.validUtf8 ? decoded.text : "", bytes, validUtf8: decoded.validUtf8, kind: sniffBytes(bytes) };
    } catch (error) {
      return { error: (error as Error).message };
    }
  }), [input, direction, variant, urlSafe]);
  const result = resultObservation.value;
  useToolResult(direction, resultObservation, result ? (!result.error ? "complete" : "invalid_input") : false);

  async function encodeFile(selected: File) {
    setFileError(undefined);
    if (selected.size > encodingLimits.fileBytes) return setFileError(`“${selected.name}” is larger than 10 MB.`);
    setReading(true);
    const tracking = beginToolOperation("encode");
    try {
      const bytes = new Uint8Array(await selected.arrayBuffer());
      setFile({ name: selected.name, size: selected.size, base64: bytesToBase64(bytes, urlSafe) });
      tracking.complete();
    } catch {
      tracking.error();
      setFileError(`“${selected.name}” could not be read.`);
    } finally {
      setReading(false);
    }
  }

  return (
    <div className="grid min-w-0 gap-5">
      <div className="flex flex-wrap items-end gap-4">
        <Segmented label="Direction" value={direction} onChange={(value) => { setDirection(value); setInput(""); }} options={[["encode", "Encode"], ["decode", "Decode"]]} />
        {direction === "encode"
          ? <CheckField label="Base64URL (- _ , no padding)" checked={urlSafe} onChange={setUrlSafe} />
          : <Segmented label="Alphabet" value={variant} onChange={setVariant} size="sm" options={[["auto", "Auto"], ["standard", "Base64"], ["url", "Base64URL"]]} />}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <EditorPanel title={direction === "encode" ? "Text (UTF-8)" : "Base64 input"} actions={<>
          <SampleButton onClick={() => setInput(direction === "encode" ? "Hello, iUseDaily! héllo ✓ — 你好" : "SGVsbG8sIGlVc2VEYWlseSEgaMOpbGxvIOKckyDigJQg5L2g5aW9")} />
          <ResetButton onClick={() => setInput("")} />
        </>} status={`${input.length.toLocaleString("en-US")} characters`}>
          <CodeEditor value={input} onChange={setInput} label={direction === "encode" ? "Text to encode" : "Base64 to decode"} height="h-64" />
        </EditorPanel>
        <EditorPanel title={direction === "encode" ? "Base64 output" : "Decoded text"} actions={<>
          <CopyButton text={result?.text ?? ""} />
          {direction === "decode" && result?.bytes && result.bytes.length > 0 && (
            <button type="button" className={smallButton} onClick={() => downloadBlob(new Blob([result.bytes as BlobPart], { type: result.kind!.mime }), `decoded.${result.validUtf8 ? "txt" : result.kind!.extension}`)}>
              <Download aria-hidden="true" className="size-3.5" />Download bytes
            </button>
          )}
        </>} status={result?.bytes ? `${result.bytes.length.toLocaleString("en-US")} bytes${result.validUtf8 ? "" : ` · ${result.kind?.label}`}` : undefined}>
          <CodeEditor value={result?.text ?? ""} readOnly label="Result" height="h-64" />
        </EditorPanel>
      </div>
      {result?.error && <Notice tone="error" role="alert">{result.error}</Notice>}
      {result && "validUtf8" in result && !result.validUtf8 && (
        <Notice tone="warn">The decoded bytes are not valid UTF-8 text (detected: {result.kind?.label}). Use Download bytes to save them as a file. Decoded content is never opened or run.</Notice>
      )}

      <section aria-labelledby="b64-file" className="grid gap-3 rounded-2xl border border-border p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="b64-file" className="text-sm font-semibold">File to Base64</h3>
          <div className="flex gap-1.5">
            <button type="button" className={smallButton} onClick={() => fileInput.current?.click()} disabled={reading}><FileUp aria-hidden="true" className="size-3.5" />{reading ? "Reading…" : "Choose file"}</button>
            <CopyButton text={file?.base64 ?? ""} />
          </div>
          <input ref={fileInput} type="file" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(event) => { const selected = event.target.files?.[0]; event.target.value = ""; if (selected) void encodeFile(selected); }} />
        </div>
        {fileError && <Notice tone="error" role="alert">{fileError}</Notice>}
        {file ? (
          <>
            <p className="text-xs text-muted-foreground">{file.name} · {file.size.toLocaleString("en-US")} bytes → {file.base64.length.toLocaleString("en-US")} characters ({urlSafe ? "Base64URL" : "Base64"})</p>
            <textarea readOnly value={file.base64.length > 200_000 ? file.base64.slice(0, 200_000) + "…" : file.base64} rows={5} aria-label="File as Base64" className="w-full resize-y rounded-xl border border-border bg-muted/40 p-3 font-mono text-xs break-all" />
            {file.base64.length > 200_000 && <p className="text-xs text-muted-foreground">Preview truncated. Copy includes the full value.</p>}
          </>
        ) : <p className="text-xs text-muted-foreground">Up to 10 MB. The file is read on this device and not uploaded.</p>}
      </section>
      <Notice tone="info">Base64 is an encoding, not encryption: anyone can decode it. Never rely on it to protect secrets.</Notice>
    </div>
  );
}
