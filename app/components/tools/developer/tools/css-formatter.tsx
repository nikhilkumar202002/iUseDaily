"use client";

import { FormatterWorkspace } from "../formatter-view";

export default function CssFormatter() {
  return <FormatterWorkspace config={{
    languages: [["css", "CSS"]],
    editorLanguage: () => "css",
    accept: ".css,text/css",
    extension: () => "css",
    minify: true,
    samples: { css: `/* Sample stylesheet */\n:root{--brand:#6366f1;--radius:12px}\n.card{display:grid;gap:1rem;padding:calc(1rem + 2px);border-radius:var(--radius);background:linear-gradient(135deg,#6366f1 0%,#2563eb 100%)}\n.card > h2 , .card h3{margin:0;font:600 1.25rem/1.3 system-ui,sans-serif}\na :hover{color:var(--brand)}\n.quote::before{content:"a  ;  b"}\n@media (max-width:640px){.card{padding:.75rem}}` },
    notice: "Formatting uses Prettier. Minification only removes comments and whitespace CSS never needs; it does not rename, merge or reorder rules, and strings are left untouched.",
  }} />;
}
