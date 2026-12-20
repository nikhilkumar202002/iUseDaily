"use client";

import { beginToolOperation } from "@/src/lib/analytics";

import { useEffect, useRef, useState } from "react";
import { Wand2 } from "lucide-react";
import type { FormatJob, FormatLanguage, SqlDialect } from "@/src/components/tools/processors/developer/format";
import { formatInWorker } from "@/src/components/tools/processors/developer/workers";
import { CheckField, CodeEditor, CopyButton, DownloadButton, EditorPanel, ImportButton, Notice, ResetButton, SampleButton, Segmented, runButton, type EditorLanguage, type EditorMarker } from "./ui";
import { useDeveloperPrefs } from "./prefs";

type Config = {
  languages: readonly (readonly [FormatLanguage, string])[];
  editorLanguage: (language: FormatLanguage) => EditorLanguage;
  accept: string;
  extension: (language: FormatLanguage) => string;
  samples: Partial<Record<FormatLanguage, string>>;
  sampleLabel?: string;
  minify?: boolean;
  notice: string;
};

export function FormatterWorkspace({ config }: { config: Config }) {
  const { prefs } = useDeveloperPrefs();
  const [language, setLanguage] = useState<FormatLanguage>(config.languages[0][0]);
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [mode, setMode] = useState<"format" | "minify">("format");
  const [indent, setIndent] = useState<"2" | "4" | "tab">(String(prefs.editor.indent) as "2" | "4" | "tab");
  const [width, setWidth] = useState("80");
  const [semicolons, setSemicolons] = useState(true);
  const [singleQuote, setSingleQuote] = useState(false);
  const [dialect, setDialect] = useState<SqlDialect>("sql");
  const [keywordCase, setKeywordCase] = useState<"upper" | "lower" | "preserve">("upper");
  const [error, setError] = useState<{ message: string; markers: EditorMarker[] }>();
  const [busy, setBusy] = useState(false);
  const [auto, setAuto] = useState(true);
  const controller = useRef<AbortController>(null);

  async function run(source = input) {
    controller.current?.abort();
    if (!source.trim()) { setBusy(false); setOutput(""); setError(undefined); return; }
    const current = new AbortController();
    controller.current = current;
    setBusy(true);
    const job: FormatJob = {
      language, code: source, mode, indent: indent === "tab" ? "tab" : Number(indent), printWidth: Number(width),
      semicolons, singleQuote, dialect, keywordCase,
    };
    const tracking = beginToolOperation("format");
    try {
      const result = await formatInWorker(job, current.signal);
      if (current.signal.aborted) return;
      setOutput(result);
      setError(undefined);
      tracking.complete();
    } catch (cause) {
      if (current.signal.aborted) return;
      tracking.error();
      setOutput("");
      const message = (cause as Error).message;
      const position = /line (\d+), column (\d+)/.exec(message);
      setError({ message, markers: position ? [{ line: Number(position[1]), column: Number(position[2]), message }] : [] });
    } finally {
      if (!current.signal.aborted) setBusy(false);
    }
  }

  const runRef = useRef(run);
  useEffect(() => { runRef.current = run; });
  useEffect(() => {
    if (!auto) return;
    const timer = setTimeout(() => void runRef.current(), 400);
    return () => clearTimeout(timer);
  }, [auto, input, language, mode, indent, width, semicolons, singleQuote, dialect, keywordCase]);
  useEffect(() => () => controller.current?.abort(), []);

  const editorLanguage = config.editorLanguage(language);
  const minifyAllowed = config.minify && (language === "css" || language === "xml");

  return (
    <div className="grid min-w-0 gap-5">
      <div className="flex flex-wrap items-end gap-4">
        {config.languages.length > 1 && <Segmented label="Language" value={language} onChange={setLanguage} options={config.languages} />}
        {minifyAllowed && <Segmented label="Mode" value={mode} onChange={setMode} options={[["format", "Format"], ["minify", "Minify"]]} />}
        {mode === "format" && <Segmented label="Indentation" value={indent} onChange={setIndent} size="sm" options={[["2", "2 spaces"], ["4", "4 spaces"], ["tab", "Tabs"]]} />}
        {["html", "css", "javascript", "typescript"].includes(language) && mode === "format" && (
          <Segmented label="Print width" value={width} onChange={setWidth} size="sm" options={[["80", "80"], ["100", "100"], ["120", "120"]]} />
        )}
        {(language === "javascript" || language === "typescript") && (
          <>
            <CheckField label="Semicolons" checked={semicolons} onChange={setSemicolons} />
            <CheckField label="Single quotes" checked={singleQuote} onChange={setSingleQuote} />
          </>
        )}
        {language === "sql" && (
          <>
            <Segmented label="Dialect" value={dialect} onChange={setDialect} size="sm" options={[["sql", "Standard SQL"], ["mysql", "MySQL"], ["postgresql", "PostgreSQL"], ["sqlite", "SQLite"], ["transactsql", "SQL Server"]]} />
            <Segmented label="Keywords" value={keywordCase} onChange={setKeywordCase} size="sm" options={[["upper", "UPPER"], ["lower", "lower"], ["preserve", "Preserve"]]} />
          </>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className={runButton} onClick={() => void run()} disabled={busy || !input.trim()}>
          <Wand2 aria-hidden="true" className="size-4" />{busy ? "Working…" : mode === "minify" ? "Minify" : "Format"}
        </button>
        <CheckField label="Format as I type" checked={auto} onChange={setAuto} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <EditorPanel title="Input" actions={<>
          <ImportButton accept={config.accept} maxBytes={2 * 1024 * 1024} onLoad={(text) => setInput(text)} onError={(message) => setError({ message, markers: [] })} />
          <SampleButton label={config.sampleLabel} onClick={() => setInput(config.samples[language] ?? "")} />
          <ResetButton onClick={() => { setInput(""); void run(""); }} />
        </>} status={`${input.length.toLocaleString("en-US")} characters (max 2 MB)`}>
          <CodeEditor value={input} onChange={setInput} language={editorLanguage} label="Code input" markers={error?.markers} onRun={() => void run()} height="h-[26rem]" />
        </EditorPanel>
        <EditorPanel title={mode === "minify" ? "Minified" : "Formatted"} actions={<>
          <CopyButton text={output} />
          <DownloadButton text={output} filename={`formatted${mode === "minify" ? ".min" : ""}.${config.extension(language)}`} />
        </>} status={output ? `${output.length.toLocaleString("en-US")} characters` : undefined}>
          <CodeEditor value={output} readOnly language={editorLanguage} label="Formatted output" height="h-[26rem]" />
        </EditorPanel>
      </div>
      {error && <Notice tone="error" role="alert">{error.message}</Notice>}
      <Notice tone="info">{config.notice}</Notice>
    </div>
  );
}
