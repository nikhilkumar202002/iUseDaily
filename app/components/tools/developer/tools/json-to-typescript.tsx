"use client";

import { measureToolResult, useToolResult } from "@/src/lib/use-tool-analytics";
import { useMemo, useState } from "react";
import { sampleJson } from "@/src/components/tools/processors/developer/json";
import { jsonToTypeScript, type TsOptions } from "@/src/components/tools/processors/developer/json-to-typescript";
import { JsonWarnings, useParsedJson } from "../json-view";
import { CheckField, CodeEditor, CopyButton, DownloadButton, EditorPanel, ImportButton, Notice, ResetButton, SampleButton, Segmented, fieldClass } from "../ui";

export default function JsonToTypeScript() {
  const [input, setInput] = useState("");
  const [rootName, setRootName] = useState("Root");
  const [declaration, setDeclaration] = useState<TsOptions["declaration"]>("interface");
  const [naming, setNaming] = useState<TsOptions["naming"]>("PascalCase");
  const [readonly, setReadonly] = useState(false);
  const [allOptional, setAllOptional] = useState(false);
  const [exportTypes, setExportTypes] = useState(true);
  const [importError, setImportError] = useState<string>();
  const parsed = useParsedJson(input);
  const outputObservation = useMemo(() => measureToolResult(() => parsed.result
    ? jsonToTypeScript(parsed.result.root, { rootName: rootName.trim() || "Root", declaration, naming, readonly, allOptional, exportTypes })
    : ""), [parsed.result, rootName, declaration, naming, readonly, allOptional, exportTypes]);
  const output = outputObservation.value;
  useToolResult("convert", outputObservation, output ? "complete" : parsed.error ? "invalid_input" : false);

  return (
    <div className="grid min-w-0 gap-5">
      <div className="grid gap-4 lg:grid-cols-2">
        <EditorPanel title="JSON sample" actions={<>
          <ImportButton accept=".json,application/json,text/plain" onLoad={(text) => { setImportError(undefined); setInput(text); }} onError={setImportError} />
          <SampleButton onClick={() => setInput(sampleJson)} />
          <ResetButton onClick={() => setInput("")} />
        </>}>
          <CodeEditor value={input} onChange={setInput} language="json" label="JSON sample" markers={parsed.markers} height="h-[26rem]" placeholder="Paste a JSON response" />
        </EditorPanel>
        <EditorPanel title="TypeScript" actions={<>
          <CopyButton text={output} />
          <DownloadButton text={output} filename={`${(rootName.trim() || "types").replace(/[^\w-]+/g, "-")}.ts`} mime="text/typescript" />
        </>}>
          <CodeEditor value={output} language="typescript" readOnly label="Generated TypeScript" height="h-[26rem]" />
        </EditorPanel>
      </div>
      <div className="flex flex-wrap items-end gap-4">
        <label className="grid gap-1 text-sm font-medium">Root type name
          <input value={rootName} maxLength={60} onChange={(event) => setRootName(event.target.value)} className={`${fieldClass} w-48 font-mono`} />
        </label>
        <Segmented label="Declarations" value={declaration} onChange={setDeclaration} size="sm" options={[["interface", "interface"], ["type", "type alias"]]} />
        <Segmented label="Type names" value={naming} onChange={setNaming} size="sm" options={[["PascalCase", "PascalCase"], ["PascalCaseWithI", "IPascalCase"]]} />
        <CheckField label="readonly properties" checked={readonly} onChange={setReadonly} />
        <CheckField label="All properties optional" checked={allOptional} onChange={setAllOptional} />
        <CheckField label="export" checked={exportTypes} onChange={setExportTypes} />
      </div>
      {importError && <Notice tone="error" role="alert">{importError}</Notice>}
      {parsed.error && <Notice tone="error" role="alert">Invalid JSON: {parsed.error}</Notice>}
      <JsonWarnings result={parsed.result} />
      <Notice tone="info">
        Types are inferred from this sample only. Properties missing from some array items become optional, and differing values become unions.
        Fields the sample does not contain, or values it does not show, are unknown to the generator, so check the result against your API documentation.
      </Notice>
    </div>
  );
}
