"use client";

import { beginToolOperation } from "@/src/lib/analytics";

import { useEffect, useState } from "react";
import { markdownDocument, renderMarkdown, sampleMarkdown } from "@/src/components/tools/processors/developer/markdown";
import { CheckField, CodeEditor, CopyButton, DownloadButton, EditorPanel, ImportButton, Notice, ResetButton, SampleButton, Segmented, useDebounced } from "../ui";

/** Sanitises HTML with DOMPurify. Remote images are blocked unless allowed. */
async function sanitize(html: string, allowRemote: boolean) {
  const DOMPurify = (await import("dompurify")).default;
  let blocked = 0;
  DOMPurify.addHook("afterSanitizeAttributes", (node) => {
    if (node.tagName === "A") {
      node.setAttribute("rel", "noopener noreferrer nofollow");
      node.setAttribute("target", "_blank");
    }
    if (node.tagName === "IMG") {
      const src = node.getAttribute("src") ?? "";
      if (!allowRemote && /^(https?:)?\/\//i.test(src)) {
        node.setAttribute("data-blocked-src", src);
        node.removeAttribute("src");
        const alt = node.getAttribute("alt");
        node.setAttribute("alt", alt ? `[Remote image blocked: ${alt}]` : "[Remote image blocked]");
        blocked++;
      }
      if (!node.hasAttribute("alt")) node.setAttribute("alt", "Image preview");
      node.setAttribute("loading", "lazy");
      node.setAttribute("referrerpolicy", "no-referrer");
    }
  });
  const clean = DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ["style", "form", "input", "button", "textarea", "select", "iframe", "object", "embed", "svg", "math"],
    FORBID_ATTR: ["style"],
    ADD_ATTR: ["target"],
    ALLOW_UNKNOWN_PROTOCOLS: false,
  });
  DOMPurify.removeHook("afterSanitizeAttributes");
  return { clean, blocked };
}

export default function MarkdownPreview() {
  const [markdown, setMarkdown] = useState("");
  const [allowRemote, setAllowRemote] = useState(false);
  const [view, setView] = useState<"preview" | "html">("preview");
  const [rendered, setRendered] = useState<{ html: string; blocked: number; error?: string }>({ html: "", blocked: 0 });
  const [importError, setImportError] = useState<string>();
  const source = useDebounced(markdown, 200);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const tracking = source.trim() ? beginToolOperation("render", "html") : undefined;
      try {
        const html = source ? await renderMarkdown(source) : "";
        const { clean, blocked } = await sanitize(html, allowRemote);
        if (!cancelled) {
          setRendered({ html: clean, blocked });
          tracking?.complete();
        }
      } catch (error) {
        if (!cancelled) {
          tracking?.error();
          setRendered({ html: "", blocked: 0, error: (error as Error).message });
        }
      }
    })();
    return () => { cancelled = true; };
  }, [source, allowRemote]);

  return (
    <div className="grid min-w-0 gap-5">
      <div className="flex flex-wrap items-end gap-4">
        <Segmented label="Right panel" value={view} onChange={setView} size="sm" options={[["preview", "Preview"], ["html", "Sanitized HTML"]]} />
        <CheckField label="Load remote images" checked={allowRemote} onChange={setAllowRemote} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <EditorPanel title="Markdown" actions={<>
          <ImportButton accept=".md,.markdown,.txt,text/markdown" maxBytes={1024 * 1024} onLoad={(text) => { setImportError(undefined); setMarkdown(text); }} onError={setImportError} />
          <SampleButton onClick={() => setMarkdown(sampleMarkdown)} />
          <ResetButton onClick={() => setMarkdown("")} />
          <CopyButton text={markdown} />
          <DownloadButton text={markdown} filename="document.md" mime="text/markdown" />
        </>}>
          <CodeEditor value={markdown} onChange={setMarkdown} language="markdown" label="Markdown source" height="h-[30rem]" />
        </EditorPanel>
        <EditorPanel title={view === "preview" ? "Preview" : "Sanitized HTML"} actions={<>
          <CopyButton text={rendered.html} label="Copy HTML" />
          <DownloadButton text={markdownDocument(rendered.html)} filename="document.html" mime="text/html" label="Download HTML" />
        </>} status={rendered.blocked ? `${rendered.blocked} remote image${rendered.blocked === 1 ? "" : "s"} blocked` : undefined}>
          {view === "preview" ? (
            <article
              aria-label="Rendered Markdown"
              className="h-[30rem] overflow-auto rounded-xl border border-border bg-background p-4 text-sm leading-relaxed [&_a]:text-primary [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:font-mono [&_code]:text-[0.9em] [&_h1]:mb-3 [&_h1]:text-2xl [&_h1]:font-semibold [&_h2]:mt-5 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:mt-4 [&_h3]:font-semibold [&_hr]:my-4 [&_img]:max-w-full [&_li]:my-0.5 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-2 [&_pre]:my-3 [&_pre]:overflow-auto [&_pre]:rounded-lg [&_pre]:bg-muted [&_pre]:p-3 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_table]:my-3 [&_table]:border-collapse [&_td]:border [&_td]:border-border [&_td]:px-2 [&_td]:py-1 [&_th]:border [&_th]:border-border [&_th]:bg-muted [&_th]:px-2 [&_th]:py-1 [&_ul]:list-disc [&_ul]:pl-6 [&_input]:mr-1.5"
              // Content is produced by marked and sanitized by DOMPurify immediately above.
              dangerouslySetInnerHTML={{ __html: rendered.html }}
            />
          ) : (
            <CodeEditor value={rendered.html} readOnly language="html" label="Sanitized HTML" height="h-[30rem]" />
          )}
        </EditorPanel>
      </div>
      {importError && <Notice tone="error" role="alert">{importError}</Notice>}
      {rendered.error && <Notice tone="error" role="alert">{rendered.error}</Notice>}
      <Notice tone="info">Scripts, event handlers, iframes, forms, inline styles and other active content are removed before display and export. Remote images stay blocked unless you allow them, because loading them reveals your IP address to the image host.</Notice>
    </div>
  );
}
