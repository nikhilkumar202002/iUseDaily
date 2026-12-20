"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import { useEffect, useMemo, useState } from "react";
import { cronPresets, describeCron, nextRuns, parseCron } from "@/src/components/tools/processors/developer/cron";
import { commonZones, formatInZone, isValidZone } from "@/src/components/tools/processors/developer/time";
import { CopyButton, Notice, fieldClass, monoBox, smallButton } from "../ui";

const fieldNames = [["Minute", "0-59"], ["Hour", "0-23"], ["Day of month", "1-31"], ["Month", "1-12 or JAN-DEC"], ["Day of week", "0-6 or SUN-SAT"]] as const;

export default function CronBuilder() {
  const [expression, setExpression] = useState("0 9 * * 1-5");
  const [zone, setZone] = useState("UTC");
  const [now, setNow] = useState<number>();
  const zones = useMemo(() => commonZones(), []);

  // Time and the local zone are read after mount so the static page renders the same everywhere.
  useEffect(() => {
    const local = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const timer = setTimeout(() => {
      if (local && isValidZone(local)) setZone(local);
      setNow(Date.now());
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const parsed = useMemo(() => {
    try {
      return { schedule: parseCron(expression) };
    } catch (error) {
      return { error: (error as Error).message };
    }
  }, [expression]);
  const runsObservation = useMemo(() => measureToolResult(() => (parsed.schedule && now !== undefined ? nextRuns(parsed.schedule, now, zone, 10) : [])), [parsed, now, zone]);
  const runs = runsObservation.value;
  useToolResult("calculate", runsObservation, runs.length > 0 ? "complete" : parsed.error ? "invalid_input" : false);
  const fields = expression.trim().startsWith("@") ? undefined : expression.trim().split(/\s+/);
  const setField = (index: number, value: string) => {
    const next = [...(fields?.length === 5 ? fields : ["*", "*", "*", "*", "*"])];
    next[index] = value.replace(/\s+/g, "") || "*";
    setExpression(next.join(" "));
  };

  return (
    <div className="grid min-w-0 gap-5">
      <label className="grid gap-1 text-sm font-medium">Cron expression (5 fields)
        <input value={expression} onChange={(event) => setExpression(event.target.value)} spellCheck={false} maxLength={200} className={`${fieldClass} font-mono text-base`} />
      </label>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {fieldNames.map(([name, range], index) => (
          <label key={name} className="grid gap-1 text-xs font-medium">{name}
            <input value={fields?.length === 5 ? fields[index] : ""} onChange={(event) => setField(index, event.target.value)} spellCheck={false} className={`${fieldClass} font-mono`} />
            <span className="font-normal text-muted-foreground">{range}</span>
          </label>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Presets">
        {cronPresets.map(([label, value]) => (
          <button key={value} type="button" className={smallButton} aria-pressed={expression.trim() === value} onClick={() => setExpression(value)}>{label}</button>
        ))}
      </div>

      {parsed.error ? <Notice tone="error" role="alert">{parsed.error}</Notice> : parsed.schedule && (
        <div className="grid gap-2">
          <div className="flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">Meaning</h3><CopyButton text={expression.trim()} label="Copy expression" /></div>
          <p role="status" className={monoBox + " font-sans text-sm"}>{describeCron(parsed.schedule)}</p>
        </div>
      )}

      <label className="grid max-w-md gap-1 text-sm font-medium">Time zone the scheduler uses
        <select value={zone} onChange={(event) => setZone(event.target.value)} className={fieldClass}>
          {!zones.includes(zone) && <option value={zone}>{zone}</option>}
          {zones.map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
      </label>

      {parsed.schedule && (
        <section aria-label="Next runs" className="grid gap-2">
          <h3 className="text-sm font-semibold">Next 10 runs in {zone}</h3>
          {now === undefined ? <p className="text-sm text-muted-foreground">Calculating…</p>
            : runs.length ? (
              <ol className="grid gap-1 font-mono text-sm">
                {runs.map((ms) => <li key={ms} className="rounded-lg border border-border px-3 py-1.5">{formatInZone(ms, zone)}</li>)}
              </ol>
            ) : <Notice tone="warn">No run found in the next 8 years. Check impossible dates such as 31 February.</Notice>}
        </section>
      )}
      <Notice tone="info">Standard 5-field (Vixie) cron. When both day-of-month and day-of-week are restricted, a run happens when either matches. Local times skipped by a daylight-saving change do not run; repeated times run once. Schedulers differ (Quartz, AWS, Kubernetes), so check your platform&apos;s documentation.</Notice>
    </div>
  );
}
