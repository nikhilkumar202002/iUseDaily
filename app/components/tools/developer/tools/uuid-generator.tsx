"use client";

import { beginToolOperation } from "@/src/lib/analytics";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { generateUuids, uuidV7Time } from "@/src/components/tools/processors/developer/crypto";
import { CopyButton, DownloadButton, Notice, Segmented, fieldClass, runButton, useCopy } from "../ui";

export default function UuidGenerator() {
  const [version, setVersion] = useState<"4" | "7">("4");
  const [count, setCount] = useState(10);
  const [upper, setUpper] = useState<"lower" | "upper">("lower");
  const [hyphens, setHyphens] = useState<"yes" | "no">("yes");
  const [ids, setIds] = useState<string[]>([]);
  const [error, setError] = useState<string>();
  const { copied, copy } = useCopy();

  function generate() {
    const tracking = beginToolOperation("generate");
    try {
      setIds(generateUuids(Number(version) as 4 | 7, count));
      setError(undefined);
      tracking.complete();
    } catch (cause) {
      tracking.error();
      setError((cause as Error).message);
    }
  }
  const shown = ids.map((id) => {
    const value = hyphens === "no" ? id.replace(/-/g, "") : id;
    return upper === "upper" ? value.toUpperCase() : value;
  });
  const all = shown.join("\n");

  return (
    <div className="grid min-w-0 gap-5">
      <div className="flex flex-wrap items-end gap-4">
        <Segmented label="Version" value={version} onChange={setVersion} options={[["4", "v4 (random)"], ["7", "v7 (time-ordered)"]]} />
        <label className="grid gap-1 text-sm font-medium">Quantity (1–10,000)
          <input type="number" min={1} max={10000} value={count} onChange={(event) => setCount(Math.min(10000, Math.max(1, Number(event.target.value) || 1)))} className={`${fieldClass} w-32`} />
        </label>
        <Segmented label="Case" value={upper} onChange={setUpper} size="sm" options={[["lower", "lowercase"], ["upper", "UPPERCASE"]]} />
        <Segmented label="Hyphens" value={hyphens} onChange={setHyphens} size="sm" options={[["yes", "With"], ["no", "Without"]]} />
        <button type="button" className={runButton} onClick={generate}><RefreshCw aria-hidden="true" className="size-4" />Generate</button>
      </div>
      {error && <Notice tone="error" role="alert">{error}</Notice>}
      {shown.length > 0 && (
        <section aria-labelledby="uuid-results" className="grid gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 id="uuid-results" className="text-sm font-semibold" role="status">{shown.length.toLocaleString("en-US")} UUID v{version}{shown.length === 1 ? "" : "s"}</h3>
            <div className="flex flex-wrap gap-1.5">
              <CopyButton text={all} label="Copy all" />
              <DownloadButton text={all + "\n"} filename={`uuid-v${version}.txt`} label="TXT" />
              <DownloadButton text={"uuid\n" + all + "\n"} filename={`uuid-v${version}.csv`} mime="text/csv" label="CSV" />
            </div>
          </div>
          <ol className="max-h-[28rem] divide-y divide-border overflow-auto rounded-xl border border-border font-mono text-[13px]">
            {shown.slice(0, 1000).map((id, index) => (
              <li key={ids[index]} className="flex items-center justify-between gap-2 px-3 py-1.5">
                <span className="break-all">{id}</span>
                <span className="flex shrink-0 items-center gap-2">
                  {version === "7" && <span className="hidden text-xs text-muted-foreground sm:inline">{new Date(uuidV7Time(ids[index])!).toISOString()}</span>}
                  <button type="button" onClick={() => copy(id, ids[index])} className="min-h-8 rounded-md px-2 text-xs font-medium text-primary hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary" aria-label={`Copy ${id}`}>
                    {copied === ids[index] ? "Copied" : "Copy"}
                  </button>
                </span>
              </li>
            ))}
          </ol>
          {shown.length > 1000 && <p className="text-xs text-muted-foreground">Showing the first 1,000. Copy and download include all {shown.length.toLocaleString("en-US")}.</p>}
        </section>
      )}
      <Notice tone="info">
        IDs come from the browser&apos;s cryptographically secure generator (crypto.randomUUID / getRandomValues), never Math.random. Collisions are extremely unlikely but not impossible, so keep unique constraints.
        {version === "7" && " A UUID v7 starts with its creation time in milliseconds, so it reveals roughly when it was made."}
      </Notice>
    </div>
  );
}
