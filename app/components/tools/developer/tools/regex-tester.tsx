"use client";

import { beginToolOperation } from "@/src/lib/analytics";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { regexExamples, regexLimits, sampleRegexText, supportedFlags, type RegexResult } from "@/src/components/tools/processors/developer/regex";
import { runRegexInWorker } from "@/src/components/tools/processors/developer/workers";
import { CheckField, CopyButton, EditorPanel, Notice, ResetButton, StatList, fieldClass, useDebounced } from "../ui";

const flagHelp: Record<string, string> = {
  g: "global — find all matches", i: "ignore case", m: "multiline — ^ and $ match at line breaks", s: "dotAll — . matches line breaks",
  u: "Unicode", v: "Unicode sets (newer browsers)", y: "sticky — match only at lastIndex", d: "indices — capture positions",
};

export default function RegexTester() {
  const [pattern, setPattern] = useState("(?<year>\\d{4})-(?<month>\\d{2})-(?<day>\\d{2})");
  const [flags, setFlags] = useState("g");
  const [text, setText] = useState(sampleRegexText);
  const [replaceOn, setReplaceOn] = useState(false);
  const [replacement, setReplacement] = useState("$<day>/$<month>/$<year>");
  const [state, setState] = useState<{ result?: RegexResult; error?: string; running: boolean }>({ running: false });
  const job = useDebounced(useMemo(() => ({ pattern, flags, text, replacement: replaceOn ? replacement : undefined }), [pattern, flags, text, replaceOn, replacement]), 250);
  const initialJob = useRef(job);

  useEffect(() => {
    if (!job.pattern) return;
    const controller = new AbortController();
    const tracking = job === initialJob.current ? undefined : beginToolOperation("analyze");
    // Mark as running from the async callback so the effect body stays side-effect free.
    const started = setTimeout(() => setState((current) => ({ ...current, running: true })), 0);
    runRegexInWorker(job, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setState({ result, running: false });
        tracking?.complete();
      }).catch((error: Error) => {
        if (controller.signal.aborted) return;
        tracking?.error();
        setState({ error: error.message, running: false });
      });
    return () => { clearTimeout(started); controller.abort(); };
  }, [job]);

  const result = job.pattern ? state.result : undefined;
  const error = job.pattern ? state.error : undefined;

  const highlighted = useMemo(() => {
    if (!result) return null;
    const limit = Math.min(text.length, 100_000);
    const parts: ReactNode[] = [];
    let last = 0;
    result.matches.forEach((match, index) => {
      if (match.index >= limit) return;
      if (match.index > last) parts.push(text.slice(last, match.index));
      parts.push(match.end === match.index
        ? <span key={index} className="mx-px inline-block h-4 w-0.5 translate-y-0.5 bg-[#6366F1]" title="Empty match" />
        : <mark key={index} className={`rounded-sm px-0.5 ${index % 2 ? "bg-indigo-200 dark:bg-indigo-800" : "bg-amber-200 dark:bg-amber-700"} text-foreground`}>{text.slice(match.index, Math.min(match.end, limit))}</mark>);
      last = Math.max(last, Math.min(match.end, limit));
    });
    parts.push(text.slice(last, limit));
    return parts;
  }, [result, text]);

  function toggleFlag(flag: string) {
    setFlags(flags.includes(flag) ? flags.replace(flag, "") : flag === "u" ? flags.replace("v", "") + "u" : flag === "v" ? flags.replace("u", "") + "v" : flags + flag);
  }

  return (
    <div className="grid min-w-0 gap-5">
      <Notice tone="info">Engine: JavaScript (ECMAScript) regular expressions in this browser. Matching runs in a worker that is stopped after 1.5 seconds.</Notice>
      <div className="grid gap-2">
        <label htmlFor="regex-pattern" className="text-sm font-semibold">Pattern</label>
        <div className="flex items-center gap-1 rounded-xl border border-border bg-background px-3 font-mono focus-within:outline-2 focus-within:outline-primary">
          <span aria-hidden="true" className="text-muted-foreground">/</span>
          <input id="regex-pattern" value={pattern} onChange={(event) => setPattern(event.target.value)} maxLength={regexLimits.pattern} spellCheck={false} autoComplete="off"
            className="min-h-11 min-w-0 flex-1 bg-transparent text-sm outline-none" placeholder="\\d+" />
          <span aria-hidden="true" className="text-muted-foreground">/{flags}</span>
        </div>
        <fieldset className="flex flex-wrap gap-x-4">
          <legend className="sr-only">Flags</legend>
          {supportedFlags.map((flag) => (
            <span key={flag} title={flagHelp[flag]}><CheckField label={`${flag} · ${flagHelp[flag].split(" — ")[0]}`} checked={flags.includes(flag)} onChange={() => toggleFlag(flag)} /></span>
          ))}
        </fieldset>
        <label className="grid max-w-md gap-1 text-sm font-medium">Example patterns
          <select className={fieldClass} value="" onChange={(event) => {
            const example = regexExamples[Number(event.target.value)];
            if (example) { setPattern(example.pattern); setFlags(example.flags); }
          }}>
            <option value="">Choose an example…</option>
            {regexExamples.map((example, index) => <option key={example.name} value={index}>{example.name}</option>)}
          </select>
        </label>
      </div>

      {error && <Notice tone="error" role="alert">{error}</Notice>}

      <div className="grid gap-4 lg:grid-cols-2">
        <EditorPanel title="Test text" actions={<ResetButton onClick={() => setText("")} />} status={`${text.length.toLocaleString("en-US")} characters (max 1 MB)`}>
          <textarea aria-label="Test text" value={text} onChange={(event) => setText(event.target.value)} rows={12} spellCheck={false} className={`${fieldClass} resize-y font-mono text-[13px]`} />
        </EditorPanel>
        <EditorPanel title="Matches highlighted" status={state.running ? "Running…" : result ? `${result.matches.length}${result.truncated ? "+" : ""} match${result.matches.length === 1 ? "" : "es"}` : undefined}>
          <div aria-live="polite" className="h-[17.5rem] overflow-auto rounded-xl border border-border bg-muted/30 p-3 font-mono text-[13px] leading-relaxed break-words whitespace-pre-wrap">
            {highlighted ?? <span className="text-muted-foreground">Matches appear here.</span>}
          </div>
        </EditorPanel>
      </div>

      {result && (
        <>
          <StatList items={[["Matches", `${result.matches.length}${result.truncated ? "+" : ""}`], ["Groups", result.matches[0]?.groups.length ?? 0], ["Named groups", result.groupNames.length], ["Flags", flags || "none"]]} />
          {result.truncated && <Notice tone="warn">Only the first {regexLimits.matches.toLocaleString("en-US")} matches are listed.</Notice>}
          {result.matches.length > 0 && (
            <div className="max-h-80 overflow-auto rounded-xl border border-border">
              <table className="w-full min-w-[32rem] text-left text-[13px]">
                <thead className="sticky top-0 bg-muted text-xs text-muted-foreground"><tr><th className="px-3 py-2">#</th><th className="px-3 py-2">Match</th><th className="px-3 py-2">Position</th><th className="px-3 py-2">Groups</th></tr></thead>
                <tbody className="divide-y divide-border font-mono">
                  {result.matches.slice(0, 500).map((match, index) => (
                    <tr key={index} className="align-top">
                      <td className="px-3 py-1.5 text-muted-foreground">{index + 1}</td>
                      <td className="px-3 py-1.5 break-all">{match.value || <span className="text-muted-foreground">(empty)</span>}</td>
                      <td className="px-3 py-1.5 whitespace-nowrap">{match.index}–{match.end}</td>
                      <td className="px-3 py-1.5">{match.groups.map((group, i) => <div key={i} className="break-all"><span className="text-muted-foreground">{group.name ?? `$${i + 1}`}:</span> {group.value ?? <em className="text-muted-foreground">undefined</em>}</div>)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <section aria-labelledby="regex-replace" className="grid gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h3 id="regex-replace" className="text-sm font-semibold">Replace preview</h3>
          <CheckField label="Enable" checked={replaceOn} onChange={setReplaceOn} />
        </div>
        {replaceOn && (
          <>
            <input aria-label="Replacement" value={replacement} onChange={(event) => setReplacement(event.target.value)} maxLength={regexLimits.replacement} className={`${fieldClass} font-mono`} placeholder="$1, $<name>, $&" />
            <EditorPanel title="Result" actions={<CopyButton text={result?.replaced ?? ""} />}>
              <pre className="max-h-72 overflow-auto rounded-xl border border-border bg-muted/30 p-3 font-mono text-[13px] whitespace-pre-wrap break-words">{result?.replaced ?? ""}</pre>
            </EditorPanel>
          </>
        )}
      </section>
    </div>
  );
}
