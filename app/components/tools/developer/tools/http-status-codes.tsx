"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import { useMemo, useState } from "react";
import { httpClasses, searchStatuses } from "@/src/components/tools/processors/developer/http-status";
import { CopyButton, Segmented, fieldClass } from "../ui";

const badge = { standard: "", deprecated: "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200", unofficial: "border-slate-300 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300" };
const classColour: Record<string, string> = { "1": "text-sky-700 dark:text-sky-300", "2": "text-emerald-700 dark:text-emerald-300", "3": "text-violet-700 dark:text-violet-300", "4": "text-amber-700 dark:text-amber-300", "5": "text-red-700 dark:text-red-300" };

export default function HttpStatusCodes() {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("all");
  const [showUnofficial, setShowUnofficial] = useState<"yes" | "no">("yes");
  const resultsObservation = useMemo(() => measureToolResult(() => searchStatuses(query, group).filter((status) => showUnofficial === "yes" || status.status !== "unofficial")), [query, group, showUnofficial]);
  const results = resultsObservation.value;
  useToolResult("search", resultsObservation, query.trim() || group !== "all" || showUnofficial !== "yes" ? "complete" : false);

  return (
    <div className="grid min-w-0 gap-5">
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto]">
        <label className="grid gap-1 text-sm font-medium">Search by code, name or symptom
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} maxLength={100} placeholder="e.g. 429, redirect, timeout" className={fieldClass} />
        </label>
        <Segmented label="Vendor codes" value={showUnofficial} onChange={setShowUnofficial} size="sm" options={[["yes", "Show"], ["no", "Hide"]]} />
      </div>
      <Segmented label="Class" value={group} onChange={setGroup} size="sm" options={[["all", "All"], ...httpClasses.map(({ id, label }) => [id, label] as const)]} />
      <p role="status" className="text-sm text-muted-foreground">{results.length} status code{results.length === 1 ? "" : "s"}</p>
      <ul className="grid gap-3">
        {results.map((status) => (
          <li key={`${status.code}-${status.source}`} className="rounded-2xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`font-mono text-xl font-bold ${classColour[String(status.code)[0]]}`}>{status.code}</span>
              <h3 className="text-base font-semibold">{status.name}</h3>
              {status.status !== "standard" && <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${badge[status.status]}`}>{status.status === "deprecated" ? "Deprecated" : "Unofficial"}</span>}
              <span className="ml-auto text-xs text-muted-foreground">{status.source}</span>
              <CopyButton text={`${status.code} ${status.name}`} label="Copy" />
            </div>
            <p className="mt-2 text-sm">{status.meaning}</p>
            <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
              <div><dt className="font-medium">Common causes</dt><dd className="text-muted-foreground">{status.causes}</dd></div>
              <div><dt className="font-medium">What to do</dt><dd className="text-muted-foreground">{status.guidance}</dd></div>
            </dl>
          </li>
        ))}
      </ul>
    </div>
  );
}
