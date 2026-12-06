/** Markdown → HTML with marked (GFM). Output must be sanitised before display. */

export const markdownLimits = { characters: 1024 * 1024 };

export async function renderMarkdown(markdown: string) {
  if (markdown.length > markdownLimits.characters) throw new Error("Markdown is limited to 1 MB.");
  const { marked } = await import("marked");
  return marked.parse(markdown, { gfm: true, breaks: false, async: false }) as string;
}

export const sampleMarkdown = `# Project title

A short description of what this project does and **why** it exists.

## Features

| Feature | Status | Notes |
| --- | :---: | --- |
| JSON formatter | ✅ | Keeps large integers exact |
| JWT decoder | ✅ | Decoding only |
| Offline mode | ⏳ | Planned |

## Install

\`\`\`bash
pnpm install
pnpm dev
\`\`\`

## Roadmap

- [x] Developer category
- [x] Shared editor
- [ ] Plugin API

> **Note:** Scripts and unsafe HTML are removed from the preview.

<script>alert("this is removed")</script>
<img src="x" onerror="alert('removed too')">
`;

export const markdownDocument = (body: string, title = "Document") => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title.replace(/[<>&"]/g, "")}</title>
<style>body{font-family:system-ui,sans-serif;line-height:1.6;max-width:48rem;margin:2rem auto;padding:0 1rem;color:#0f172a}pre{background:#f1f5f9;padding:1rem;overflow:auto;border-radius:8px}code{font-family:ui-monospace,monospace}table{border-collapse:collapse}th,td{border:1px solid #cbd5e1;padding:.4rem .7rem}blockquote{border-left:4px solid #cbd5e1;margin:0;padding-left:1rem;color:#475569}img{max-width:100%}</style>
</head>
<body>
${body}
</body>
</html>
`;
