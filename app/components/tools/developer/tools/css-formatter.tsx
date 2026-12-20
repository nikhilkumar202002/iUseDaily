"use client";

import { FormatterWorkspace } from "../formatter-view";

export default function CssFormatter() {
  return <FormatterWorkspace config={{
    languages: [["css", "CSS"]],
    editorLanguage: () => "css",
    accept: ".css,text/css",
    extension: () => "css",
    minify: true,
    sampleLabel: "Load sample CSS",
    samples: { css: `/* Demo product card */\n.card{display:grid;gap:1rem}\na :hover{color:#2563eb}\n.quote::before{content:"demo  label"}` },
    notice: "Format mode uses Prettier and can report syntax errors. Minify removes comments and unnecessary spacing. Check selector behavior and the cascade in your own browser.",
  }} />;
}
