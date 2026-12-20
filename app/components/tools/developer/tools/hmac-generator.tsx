"use client";

import { beginToolOperation } from "@/src/lib/analytics";

import { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { hmac, hmacAlgorithms, keyBytes, normalizeChecksum, timingSafeEqual, type HmacAlgorithm, type KeyFormat } from "@/src/components/tools/processors/developer/crypto";
import { CodeEditor, CopyButton, EditorPanel, Field, Notice, ResetButton, Segmented, fieldClass, monoBox, smallButton, useDebounced } from "../ui";

export default function HmacGenerator() {
  const [message, setMessage] = useState("");
  const [key, setKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [format, setFormat] = useState<KeyFormat>("text");
  const [algorithm, setAlgorithm] = useState<HmacAlgorithm>("SHA-256");
  const [expected, setExpected] = useState("");
  const [result, setResult] = useState<{ hex: string; base64: string; error?: string }>();
  const debouncedMessage = useDebounced(message, 200);
  const debouncedKey = useDebounced(key, 200);

  useEffect(() => {
    let cancelled = false;
    if (!debouncedKey) {
      Promise.resolve().then(() => { if (!cancelled) setResult(undefined); });
      return () => { cancelled = true; };
    }
    (async () => {
      const tracking = beginToolOperation("sign");
      try {
        const digest = await hmac(algorithm, keyBytes(debouncedKey, format), debouncedMessage);
        if (!cancelled) {
          setResult(digest);
          tracking.complete();
        }
      } catch (error) {
        if (!cancelled) {
          tracking.error();
          setResult({ hex: "", base64: "", error: (error as Error).message });
        }
      }
    })();
    return () => { cancelled = true; };
  }, [debouncedMessage, debouncedKey, format, algorithm]);

  const check = expected.trim() && result?.hex
    ? (() => {
      const value = normalizeChecksum(expected.replace(/^sha(256|384|512)=/i, ""));
      return timingSafeEqual(value, result.hex) || timingSafeEqual(value, result.base64);
    })()
    : undefined;

  return (
    <div className="grid min-w-0 gap-5">
      <div className="grid gap-4 lg:grid-cols-2">
        <EditorPanel title="Message" actions={<ResetButton onClick={() => setMessage("")} />} status="The exact bytes matter: trailing newlines and spaces change the signature.">
          <CodeEditor value={message} onChange={setMessage} label="Message to sign" height="h-56" placeholder='{"event":"payment.succeeded"}' />
        </EditorPanel>
        <div className="grid content-start gap-4">
          <Field label="Secret key" hint="Kept only in this page's memory. It is never saved, logged or sent anywhere.">
            {(id) => (
              <div className="flex gap-1.5">
                <input id={id} type={showKey ? "text" : "password"} value={key} onChange={(event) => setKey(event.target.value)}
                  autoComplete="off" spellCheck={false} className={`${fieldClass} min-w-0 flex-1 font-mono`} />
                <button type="button" className={smallButton} aria-pressed={showKey} aria-label={showKey ? "Hide key" : "Show key"} onClick={() => setShowKey(!showKey)}>
                  {showKey ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
                </button>
                <button type="button" className={smallButton} onClick={() => setKey("")}>Clear key</button>
              </div>
            )}
          </Field>
          <Segmented label="Key format" value={format} onChange={setFormat} size="sm" options={[["text", "UTF-8 text"], ["hex", "Hex"], ["base64", "Base64"]]} />
          <Segmented label="Algorithm" value={algorithm} onChange={setAlgorithm} size="sm" options={hmacAlgorithms.map((value) => [value, `HMAC-${value}`] as const)} />
        </div>
      </div>

      {result?.error && <Notice tone="error" role="alert">{result.error}</Notice>}
      {!key && <Notice tone="info">Enter a secret key to calculate the signature.</Notice>}
      {result?.hex && (
        <section aria-label="Signature" className="grid gap-3">
          {([["Hex", result.hex], ["Base64", result.base64]] as const).map(([label, value]) => (
            <div key={label} className="grid gap-1.5">
              <div className="flex items-center justify-between gap-2"><span className="text-sm font-semibold">HMAC-{algorithm} ({label})</span><CopyButton text={value} /></div>
              <output className={monoBox}>{value}</output>
            </div>
          ))}
          <Field label="Compare with an expected signature" hint="Hex (any case), Base64 or a sha256=… header value. Compared in constant time.">
            {(id) => <input id={id} value={expected} onChange={(event) => setExpected(event.target.value)} spellCheck={false} className={`${fieldClass} font-mono`} />}
          </Field>
          {check !== undefined && (check
            ? <Notice tone="ok" role="status">Signatures match.</Notice>
            : <Notice tone="error" role="status">Signatures do not match. Check the key format, the algorithm and that the message bytes are identical.</Notice>)}
        </section>
      )}
    </div>
  );
}
