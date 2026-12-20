"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import { useEffect, useMemo, useState } from "react";
import { ShieldAlert } from "lucide-react";
import { decodeJwt, jwtStatus, relativeTime, sampleJwt } from "@/src/components/tools/processors/developer/jwt";
import { CodeEditor, CopyButton, EditorPanel, Notice, ResetButton, SampleButton, fieldClass, monoBox } from "../ui";

const statusTone = { "valid-window": "ok", expired: "error", "not-yet-valid": "warn", "no-expiry": "info" } as const;
const statusLabel = { "valid-window": "Within its time window", expired: "Expired", "not-yet-valid": "Not yet valid", "no-expiry": "No expiry" };

export default function JwtDecoder() {
  const [token, setToken] = useState("");
  const [now, setNow] = useState<number>();
  useEffect(() => {
    // Clock values are read in the browser only (never during prerendering).
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, 15_000);
    return () => clearInterval(timer);
  }, []);

  const decodedObservation = useMemo(() => measureToolResult(() => {
    if (!token.trim()) return undefined;
    try {
      return { value: decodeJwt(token) };
    } catch (error) {
      return { error: (error as Error).message };
    }
  }), [token]);
  const decoded = decodedObservation.value;
  useToolResult("decode", decodedObservation, decoded ? (Boolean(decoded.value) ? "complete" : "invalid_input") : false);
  const jwt = decoded?.value;
  const status = jwt && now !== undefined ? jwtStatus(jwt, now) : undefined;

  return (
    <div className="grid min-w-0 gap-5">
      <Notice tone="warn">
        <span className="inline-flex items-center gap-1 font-semibold"><ShieldAlert aria-hidden="true" className="size-4" />Decoding is not verification.</span>{" "}
        Anyone can create a token with any claims. Only a signature check with the expected algorithm and key, done by your server, proves a token is authentic.
        The token stays in this page: it is not sent, logged, stored or put in the address bar.
      </Notice>
      <EditorPanel title="Encoded token" actions={<><SampleButton label="Load demo JWT" onClick={() => setToken(sampleJwt)} /><ResetButton onClick={() => setToken("")} label="Clear token" /></>}>
        <label htmlFor="jwt-input" className="sr-only">JWT</label>
        <textarea id="jwt-input" value={token} onChange={(event) => setToken(event.target.value)} rows={4} spellCheck={false} autoComplete="off" maxLength={65536}
          placeholder="eyJhbGciOi… (a leading “Bearer ” is ignored)" className={`${fieldClass} resize-y break-all font-mono text-[13px]`} />
      </EditorPanel>

      {decoded?.error && <Notice tone="error" role="alert">{decoded.error}</Notice>}
      {jwt && (
        <>
          {jwt.warnings.map((warning) => <Notice key={warning} tone="warn">{warning}</Notice>)}
          {status && <Notice tone={statusTone[status.state]} role="status"><strong>{statusLabel[status.state]}.</strong> {status.detail}. Based on this device&apos;s clock.</Notice>}
          <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {([
              ["Algorithm (alg)", jwt.algorithm ?? "—"], ["Type (typ)", jwt.type ?? "—"], ["Key ID (kid)", jwt.keyId ?? "—"],
              ["Issuer (iss)", jwt.issuer ?? "—"], ["Subject (sub)", jwt.subject ?? "—"], ["Audience (aud)", jwt.audience?.join(", ") ?? "—"],
            ] as const).map(([label, value]) => (
              <div key={label} className="min-w-0 rounded-xl border border-border bg-muted/40 px-3 py-2">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="mt-0.5 break-all font-mono text-sm">{value}</dd>
              </div>
            ))}
          </dl>
          {jwt.times.length > 0 && (
            <section aria-labelledby="jwt-times" className="grid gap-2">
              <h3 id="jwt-times" className="text-sm font-semibold">Timestamps</h3>
              <div className="overflow-x-auto rounded-xl border border-border">
                <table className="w-full min-w-[36rem] text-left text-sm">
                  <thead className="bg-muted/60 text-xs text-muted-foreground"><tr><th className="px-3 py-2">Claim</th><th className="px-3 py-2">Value</th><th className="px-3 py-2">UTC</th><th className="px-3 py-2">Local</th><th className="px-3 py-2">Relative</th></tr></thead>
                  <tbody className="divide-y divide-border">
                    {jwt.times.map(({ claim, seconds, iso }) => (
                      <tr key={claim}>
                        <th scope="row" className="px-3 py-2 font-mono">{claim} <span className="font-sans text-xs font-normal text-muted-foreground">{claim === "iat" ? "issued at" : claim === "exp" ? "expires" : "not before"}</span></th>
                        <td className="px-3 py-2 font-mono">{seconds}</td>
                        <td className="px-3 py-2 font-mono text-xs">{iso}</td>
                        <td className="px-3 py-2 text-xs">{now !== undefined ? new Date(seconds * 1000).toLocaleString() : "—"}</td>
                        <td className="px-3 py-2 text-xs">{now !== undefined ? relativeTime(now, seconds * 1000) : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
          <div className="grid gap-4 lg:grid-cols-2">
            <EditorPanel title="Header" actions={<CopyButton text={jwt.headerText} />}><CodeEditor value={jwt.headerText} language="json" readOnly label="Decoded JWT header" height="h-48" /></EditorPanel>
            <EditorPanel title="Payload (claims)" actions={<CopyButton text={jwt.payloadText} />}><CodeEditor value={jwt.payloadText} language="json" readOnly label="Decoded JWT payload" height="h-48" /></EditorPanel>
          </div>
          <EditorPanel title="Signature segment (not verified)">
            <p className={monoBox}>{jwt.signature || "(empty)"}</p>
          </EditorPanel>
        </>
      )}
    </div>
  );
}
