"use client";

import { beginToolOperation } from "@/src/lib/analytics";

import { useEffect, useState } from "react";
import { jsonToYaml, yamlToJson, type YamlIssue } from "@/src/components/tools/processors/developer/yaml-json";
import { JsonWarnings, useParsedJson } from "../json-view";
import { CodeEditor, CopyButton, DownloadButton, EditorPanel, ImportButton, Notice, ResetButton, SampleButton, Segmented, useDebounced, type EditorMarker } from "../ui";

const sampleYaml = `# Synthetic docker-compose style sample
version: "3.9"
services:
  web:
    image: example/web:1.4.0
    ports: ["8080:80"]
    environment: &env
      LOG_LEVEL: info
      FEATURE_FLAGS: [beta, dark-mode]
  worker:
    image: example/worker:1.4.0
    environment: *env
    replicas: 2
    timeout: 30.5
    enabled: true
`;
const sampleJsonValue = `{\n  "name": "iusedaily",\n  "version": "1.4.0",\n  "scripts": { "dev": "next dev", "build": "next build" },\n  "ports": [3000, 8080],\n  "id": 123456789012345678901\n}`;

type Output = { text?: string; error?: YamlIssue; issues?: string[]; warnings?: YamlIssue[]; documents?: number };

export default function JsonYamlConverter() {
  const [direction, setDirection] = useState<"yaml-json" | "json-yaml">("yaml-json");
  const [input, setInput] = useState("");
  const [indent, setIndent] = useState<"2" | "4">("2");
  const [output, setOutput] = useState<Output>({});
  const [importError, setImportError] = useState<string>();
  const parsed = useParsedJson(direction === "json-yaml" ? input : "");
  const yamlInput = useDebounced(direction === "yaml-json" ? input : "", 250);

  useEffect(() => {
    let cancelled = false;
    const format = direction === "json-yaml" ? "yaml" : "json";
    const hasInput = direction === "json-yaml" ? Boolean(parsed.result) : Boolean(yamlInput.trim());
    const tracking = hasInput ? beginToolOperation("convert", format) : undefined;
    const run = async (): Promise<Output> => {
      if (direction === "json-yaml") return parsed.result ? { text: await jsonToYaml(parsed.result.root, Number(indent)) } : {};
      if (!yamlInput.trim()) return {};
      const result = await yamlToJson(yamlInput, Number(indent));
      return "error" in result && result.error ? { error: result.error } : { text: result.json, issues: result.issues, warnings: result.warnings, documents: result.documents };
    };
    run().then((value) => {
      if (cancelled) return;
      setOutput(value);
      if (value.error) tracking?.error("invalid_input");
      else if (value.text !== undefined) tracking?.complete();
    }).catch((error: Error) => {
      if (cancelled) return;
      tracking?.error();
      setOutput({ error: { message: error.message } });
    });
    return () => { cancelled = true; };
  }, [direction, parsed.result, yamlInput, indent]);

  const markers: EditorMarker[] = direction === "json-yaml" ? parsed.markers : output.error?.line ? [{ line: output.error.line, column: output.error.column, message: output.error.message }] : [];

  return (
    <div className="grid min-w-0 gap-5">
      <div className="flex flex-wrap items-end gap-4">
        <Segmented label="Direction" value={direction} onChange={(value) => { setDirection(value); setInput(""); setOutput({}); }} options={[["yaml-json", "YAML → JSON"], ["json-yaml", "JSON → YAML"]]} />
        <Segmented label="Indentation" value={indent} onChange={setIndent} size="sm" options={[["2", "2 spaces"], ["4", "4 spaces"]]} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <EditorPanel title={direction === "yaml-json" ? "YAML" : "JSON"} actions={<>
          <ImportButton accept={direction === "yaml-json" ? ".yaml,.yml,text/yaml" : ".json,application/json"} maxBytes={2 * 1024 * 1024} onLoad={(text) => { setImportError(undefined); setInput(text); }} onError={setImportError} />
          <SampleButton onClick={() => setInput(direction === "yaml-json" ? sampleYaml : sampleJsonValue)} />
          <ResetButton onClick={() => setInput("")} />
        </>}>
          <CodeEditor value={input} onChange={setInput} language={direction === "yaml-json" ? "yaml" : "json"} markers={markers} label="Input" height="h-96" />
        </EditorPanel>
        <EditorPanel title={direction === "yaml-json" ? "JSON" : "YAML"} actions={<>
          <CopyButton text={output.text ?? ""} />
          <DownloadButton text={output.text ?? ""} filename={direction === "yaml-json" ? "converted.json" : "converted.yaml"} mime={direction === "yaml-json" ? "application/json" : "application/yaml"} />
        </>} status={output.documents && output.documents > 1 ? `${output.documents} YAML documents → JSON array` : undefined}>
          <CodeEditor value={output.text ?? ""} readOnly language={direction === "yaml-json" ? "json" : "yaml"} label="Output" height="h-96" />
        </EditorPanel>
      </div>
      {importError && <Notice tone="error" role="alert">{importError}</Notice>}
      {parsed.error && <Notice tone="error" role="alert">Invalid JSON: {parsed.error}</Notice>}
      <JsonWarnings result={parsed.result} />
      {output.error && <Notice tone="error" role="alert">Invalid YAML: {output.error.message}{output.error.line ? ` (line ${output.error.line}${output.error.column ? `, column ${output.error.column}` : ""})` : ""}</Notice>}
      {output.issues?.map((issue) => <Notice key={issue} tone="warn">{issue}</Notice>)}
      {output.warnings?.map((warning) => <Notice key={warning.message} tone="warn">{warning.message}</Notice>)}
      <Notice tone="info">YAML is parsed with the YAML 1.2 core schema: custom tags are rejected, nothing is executed, aliases are limited to 100 and nesting to 256 levels. Comments and anchors are not kept in JSON.</Notice>
    </div>
  );
}
