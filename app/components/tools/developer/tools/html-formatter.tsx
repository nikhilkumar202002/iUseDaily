"use client";

import { FormatterWorkspace } from "../formatter-view";

export default function HtmlFormatter() {
  return <FormatterWorkspace config={{
    languages: [["html", "HTML"]],
    editorLanguage: () => "html",
    accept: ".html,.htm,text/html",
    extension: () => "html",
    samples: { html: `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Sample page</title><style>body{font-family:system-ui;margin:0}.card{padding:1rem;border-radius:8px}</style></head><body><header class="site-header"><nav><a href="/">Home</a> | <a href="/tools">Tools</a></nav></header><main><h1>Hello <em>world</em></h1><p>This paragraph has <strong>inline</strong> elements whose spacing matters.</p><ul><li>One</li><li>Two</li></ul></main><script>document.querySelector("h1").addEventListener("click",()=>{console.log("clicked")})</script></body></html>` },
    notice: "HTML is formatted with Prettier in a background worker using whitespace-sensitive rules. Markup is treated as text: it is never rendered, inserted into this page or executed.",
  }} />;
}
