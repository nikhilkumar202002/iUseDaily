"use client";

import { beginToolOperation } from "@/src/lib/analytics";

import { useEffect, useRef, useState } from "react";
import { FileUp } from "lucide-react";
import { cryptoLimits, hashAlgorithms, hashBytes, hashText, normalizeChecksum, timingSafeEqual, type Digest, type HashAlgorithm } from "@/src/components/tools/processors/developer/crypto";
import { CopyButton, EditorPanel, Notice, ResetButton, Segmented, fieldClass, monoBox, smallButton } from "../ui";

export default function HashGenerator() {
  const [source, setSource] = useState<"text" | "file">("text");
  const [text, setText] = useState("");
  const [file, setFile] = useState<File>();
  const [algorithm, setAlgorithm] = useState<HashAlgorithm>("SHA-256");
  const [format, setFormat] = useState<"hex" | "base64">("hex");
  const [digest, setDigest] = useState<{ value: Digest; algorithm: HashAlgorithm }>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [expected, setExpected] = useState("");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (source === "text" && text.length > cryptoLimits.textCharacters) throw new Error("Text is limited to 10 MB.");
      if (source === "file" && !file) return undefined;
      return source === "text" ? hashText(algorithm, text) : hashBytes(algorithm, await file!.arrayBuffer());
    };
    const timer = setTimeout(() => {
      const tracking = (source === "text" ? text.length > 0 : Boolean(file)) ? beginToolOperation("hash") : undefined;
      setBusy(true);
      run().then((value) => {
        if (cancelled) return;
        setDigest(value ? { value, algorithm } : undefined);
        setError(undefined);
        if (value) tracking?.complete();
      }).catch((cause: Error) => {
        if (cancelled) return;
        tracking?.error();
        setError(cause.message);
      })
        .finally(() => { if (!cancelled) setBusy(false); });
    }, source === "text" ? 150 : 0);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [source, text, file, algorithm]);

  const output = digest ? digest.value[format] : "";
  const comparison = expected.trim() && output ? timingSafeEqual(normalizeChecksum(expected), format === "hex" ? output.toLowerCase() : output) : undefined;

  return (
    <div className="grid min-w-0 gap-5">
      <div className="flex flex-wrap items-end gap-4">
        <Segmented label="Input" value={source} onChange={setSource} options={[["text", "Text"], ["file", "File"]]} />
        <Segmented label="Algorithm" value={algorithm} onChange={setAlgorithm} size="sm" options={hashAlgorithms.map((name) => [name, name === "SHA-1" ? "SHA-1 (legacy)" : name] as const)} />
        <Segmented label="Output" value={format} onChange={setFormat} size="sm" options={[["hex", "Hex"], ["base64", "Base64"]]} />
      </div>
      {algorithm === "SHA-1" && <Notice tone="warn">SHA-1 is broken for collision resistance and must not be used for signatures or security decisions. Use it only to check legacy checksums.</Notice>}

      {source === "text" ? (
        <EditorPanel title="Text (hashed as UTF-8)" actions={<ResetButton onClick={() => setText("")} />} status="Line endings and trailing spaces change the hash.">
          <textarea aria-label="Text to hash" value={text} onChange={(event) => setText(event.target.value)} rows={7} spellCheck={false} className={`${fieldClass} resize-y font-mono text-[13px]`} />
        </EditorPanel>
      ) : (
        <EditorPanel title="File" actions={<button type="button" className={smallButton} onClick={() => input.current?.click()}><FileUp aria-hidden="true" className="size-3.5" />Choose file</button>}
          status={file ? `${file.name} · ${file.size.toLocaleString("en-US")} bytes` : "Up to 200 MB. The file is read on this device and not uploaded."}>
          <input ref={input} type="file" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(event) => {
            const selected = event.target.files?.[0];
            event.target.value = "";
            if (!selected) return;
            if (selected.size > cryptoLimits.fileBytes) { setError(`“${selected.name}” is larger than 200 MB.`); return; }
            setFile(selected);
          }} />
        </EditorPanel>
      )}

      {error && <Notice tone="error" role="alert">{error}</Notice>}
      <EditorPanel title={`${digest?.algorithm ?? algorithm} ${format === "hex" ? "hex" : "Base64"} digest`} actions={<CopyButton text={output} />} status={busy ? "Hashing…" : undefined}>
        <p className={monoBox} aria-live="polite">{output || <span className="text-muted-foreground">{source === "file" ? "Choose a file." : "The hash of the empty string is shown when the field is empty."}</span>}</p>
      </EditorPanel>

      <EditorPanel title="Compare with an expected checksum">
        <input aria-label="Expected checksum" value={expected} onChange={(event) => setExpected(event.target.value)} placeholder="Paste a published checksum (a trailing file name is ignored)" className={`${fieldClass} font-mono`} />
        {comparison !== undefined && (comparison
          ? <Notice tone="ok" role="status">Match: the checksum equals the {digest?.algorithm} digest.</Notice>
          : <Notice tone="error" role="status">No match. Check the algorithm, the output format and that you hashed the right file.</Notice>)}
      </EditorPanel>
      <Notice tone="info">Hashes check integrity, not authenticity: anyone can hash a modified file. A plain SHA hash is not suitable for storing passwords — use Argon2, scrypt or bcrypt on a server. MD5 is not offered.</Notice>
    </div>
  );
}
