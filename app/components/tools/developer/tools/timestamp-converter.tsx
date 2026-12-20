"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import { useEffect, useMemo, useState } from "react";
import { Clock } from "lucide-react";
import {
  commonZones, detectTimestampUnit, formatInZone, formatOffset, timestampToMs, zoneOffsetMinutes, zonedToUtc, type TimestampUnit,
} from "@/src/components/tools/processors/developer/time";
import { CopyButton, EditorPanel, Notice, Segmented, fieldClass, smallButton } from "../ui";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-2 border-b border-border py-2 last:border-0">
      <dt className="shrink-0 text-xs text-muted-foreground">{label}</dt>
      <dd className="flex min-w-0 items-center gap-2"><span className="truncate font-mono text-[13px]">{value}</span><CopyButton text={value} label="Copy" /></dd>
    </div>
  );
}

export default function TimestampConverter() {
  const [raw, setRaw] = useState("");
  const [unit, setUnit] = useState<TimestampUnit | "">("");
  const [zone, setZone] = useState("UTC");
  const [zones, setZones] = useState<string[]>(["UTC"]);
  const [now, setNow] = useState<number>();
  const [wall, setWall] = useState("");
  const [wallZone, setWallZone] = useState("UTC");

  useEffect(() => {
    // Time and timezone are read in the browser only, never during prerendering.
    const local = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    const timer = setTimeout(() => {
      setZones(commonZones());
      setZone(local);
      setWallZone(local);
      setNow(Date.now());
    }, 0);
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => { clearTimeout(timer); clearInterval(interval); };
  }, []);

  const suggestion = detectTimestampUnit(raw);
  const effectiveUnit = unit || undefined;
  const convertedObservation = useMemo(() => measureToolResult(() => {
    if (!raw.trim() || !effectiveUnit) return undefined;
    try {
      return { ms: timestampToMs(raw, effectiveUnit) };
    } catch (error) {
      return { error: (error as Error).message };
    }
  }), [raw, effectiveUnit]);
  const converted = convertedObservation.value;
  useToolResult("convert", convertedObservation, converted ? (converted.ms !== undefined ? "complete" : "invalid_input") : false);

  const fromWallObservation = useMemo(() => measureToolResult(() => {
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(wall);
    if (!match) return undefined;
    const [, y, mo, d, h, mi, s = "0"] = match;
    return zonedToUtc({ year: +y, month: +mo, day: +d, hour: +h, minute: +mi, second: +s }, wallZone);
  }), [wall, wallZone]);
  const fromWall = fromWallObservation.value;
  useToolResult("convert", fromWallObservation, fromWall ? (fromWall.kind === "exact" ? "complete" : "invalid_input") : false);

  const zoneSelect = (value: string, onChange: (zone: string) => void, label: string) => (
    <label className="grid gap-1 text-sm font-medium">{label}
      <select value={value} onChange={(event) => onChange(event.target.value)} className={`${fieldClass} max-w-72`}>
        {zones.includes(value) ? null : <option value={value}>{value}</option>}
        {zones.map((item) => <option key={item} value={item}>{item}</option>)}
      </select>
    </label>
  );

  const results = (ms: number) => [
    ["Unix seconds", String(Math.floor(ms / 1000))],
    ["Unix milliseconds", String(Math.trunc(ms))],
    ["ISO 8601 (UTC)", new Date(ms).toISOString()],
    ["UTC", new Date(ms).toUTCString()],
    [`In ${zone}`, formatInZone(ms, zone)],
  ] as const;

  return (
    <div className="grid min-w-0 gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-muted/40 px-4 py-3">
        <p className="flex items-center gap-2 text-sm"><Clock aria-hidden="true" className="size-4 text-[#6366F1]" />Current Unix time: <span className="font-mono font-semibold tabular-nums">{now === undefined ? "—" : Math.floor(now / 1000)}</span> s</p>
        <div className="flex gap-1.5">
          <CopyButton text={now === undefined ? "" : String(Math.floor(now / 1000))} label="Copy seconds" />
          <CopyButton text={now === undefined ? "" : String(now)} label="Copy ms" />
          <button type="button" className={smallButton} disabled={now === undefined} onClick={() => { setRaw(String(Math.floor(now! / 1000))); setUnit("seconds"); }}>Use now</button>
        </div>
      </div>

      <EditorPanel title="Timestamp → date">
        <div className="flex flex-wrap items-end gap-4">
          <label className="grid gap-1 text-sm font-medium">Unix timestamp
            <input value={raw} onChange={(event) => { setRaw(event.target.value); setUnit(""); }} inputMode="numeric" placeholder="1765000000" className={`${fieldClass} w-56 font-mono`} />
          </label>
          <Segmented label="Unit" value={unit || ("" as never)} onChange={setUnit} size="sm" options={[["seconds", "Seconds"], ["milliseconds", "Milliseconds"], ["microseconds", "µs"], ["nanoseconds", "ns"]]} />
          {zoneSelect(zone, setZone, "Timezone")}
        </div>
        {raw.trim() && !unit && suggestion && (
          <Notice tone="warn" role="status">
            Choose the unit. {suggestion.reason}.{" "}
            <button type="button" className="font-semibold underline" onClick={() => setUnit(suggestion.unit)}>Use {suggestion.unit}</button>
          </Notice>
        )}
        {raw.trim() && !suggestion && <Notice tone="error" role="alert">Enter a number such as 1765000000.</Notice>}
        {converted?.error && <Notice tone="error" role="alert">{converted.error}</Notice>}
        {converted?.ms !== undefined && <dl className="rounded-xl border border-border px-3">{results(converted.ms).map(([label, value]) => <Row key={label} label={label} value={value} />)}</dl>}
      </EditorPanel>

      <EditorPanel title="Date → timestamp">
        <div className="flex flex-wrap items-end gap-4">
          <label className="grid gap-1 text-sm font-medium">Date and time
            <input type="datetime-local" step={1} value={wall} onChange={(event) => setWall(event.target.value)} className={`${fieldClass} w-64`} />
          </label>
          {zoneSelect(wallZone, setWallZone, "Interpret in timezone")}
        </div>
        {fromWall?.kind === "exact" && (
          <>
            <p className="text-xs text-muted-foreground">Offset at that time: UTC{formatOffset(zoneOffsetMinutes(fromWall.ms, wallZone))}</p>
            <dl className="rounded-xl border border-border px-3">{results(fromWall.ms).map(([label, value]) => <Row key={label} label={label} value={value} />)}</dl>
          </>
        )}
        {fromWall?.kind === "ambiguous" && (
          <Notice tone="warn" role="status">
            This local time happens twice in {wallZone} because clocks go back. Earlier: <strong className="font-mono">{Math.floor(fromWall.earlier / 1000)}</strong> ({new Date(fromWall.earlier).toISOString()}),
            later: <strong className="font-mono">{Math.floor(fromWall.later / 1000)}</strong> ({new Date(fromWall.later).toISOString()}). Choose the one you mean.
          </Notice>
        )}
        {fromWall?.kind === "nonexistent" && (
          <Notice tone="warn" role="status">
            This local time does not exist in {wallZone} because clocks go forward. The next valid instant is {new Date(fromWall.next).toISOString()} ({Math.floor(fromWall.next / 1000)}).
          </Notice>
        )}
      </EditorPanel>
    </div>
  );
}
