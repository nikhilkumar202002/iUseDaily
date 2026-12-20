"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { loadBrowserPdf } from "@/src/components/tools/processors/pdf/pdfjs-browser";
import { ChevronLeft, ChevronRight, Maximize2, Minus, Plus } from "lucide-react";
import { buttonClass } from "./controls";
import { IconButton } from "./studio-ui";

export function PdfPreview({ file }: { file: File }) {
  const [pdf, setPdf] = useState<PDFDocumentProxy>();
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState("100");
  const [full, setFull] = useState(false);
  const [error, setError] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let stopped = false;
    let destroy: (() => Promise<void>) | undefined;
    void loadBrowserPdf(file, "previewing").then((loaded) => {
      destroy = () => loaded.loadingTask.destroy();
      if (stopped) void destroy().catch(() => {});
      else { setPdf(loaded.document); setError(""); }
    }).catch((cause: Error) => { if (!stopped) setError(cause.message); });
    return () => { stopped = true; void destroy?.().catch(() => {}); };
  }, [file]);

  const visible = Math.min(page, pdf?.numPages ?? 1);
  useEffect(() => {
    let stopped = false;
    let task: RenderTask | undefined;
    const element = canvas.current;
    if (!pdf || !element) return;
    void pdf.getPage(visible).then(async (source) => {
      if (stopped) return;
      const viewport = source.getViewport({ scale: 1.2 * Number(zoom) / 100 });
      // Detached canvas prevents overlapping render jobs during navigation or zoom.
      const buffer = document.createElement("canvas");
      buffer.width = Math.ceil(viewport.width);
      buffer.height = Math.ceil(viewport.height);
      task = source.render({ canvas: buffer, viewport });
      await task.promise;
      if (stopped) return;
      element.width = buffer.width; element.height = buffer.height;
      element.style.width = `${Number(zoom)}%`;
      element.getContext("2d")?.drawImage(buffer, 0, 0);
    }).catch(() => { if (!stopped) setError("The page could not be drawn. Download the PDF to open it in a viewer."); });
    return () => { stopped = true; task?.cancel(); };
  }, [pdf, visible, zoom]);

  const zooms = ["75", "100", "125", "150"];
  const level = zooms.indexOf(zoom);
  return <div className="grid min-w-0 gap-2">
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background px-1.5 py-1">
      <div className="flex items-center gap-0.5">
        <IconButton label="Previous page" icon={ChevronLeft} disabled={!pdf || visible <= 1} onClick={() => setPage(visible - 1)} />
        <span className="min-w-20 text-center text-xs font-medium tabular-nums text-muted-foreground" role="status">{error ? "Preview unavailable" : pdf ? `Page ${visible} of ${pdf.numPages}` : "Opening…"}</span>
        <IconButton label="Next page" icon={ChevronRight} disabled={!pdf || visible >= pdf.numPages} onClick={() => setPage(visible + 1)} />
      </div>
      <div className="flex items-center gap-0.5">
        <IconButton label="Zoom out" icon={Minus} disabled={level <= 0} onClick={() => setZoom(zooms[level - 1])} />
        <span className="w-11 text-center text-xs tabular-nums text-muted-foreground" aria-label={`Zoom ${zoom}%`}>{zoom}%</span>
        <IconButton label="Zoom in" icon={Plus} disabled={level >= zooms.length - 1} onClick={() => setZoom(zooms[level + 1])} />
        <IconButton label="Open full-screen preview" icon={Maximize2} onClick={() => { setFull(true); dialog.current?.showModal(); }} />
      </div>
    </div>
    {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
    <div className="max-h-[70vh] overflow-auto rounded-xl bg-muted/70 p-3">
      <canvas aria-label={`Preview of PDF page ${visible}`} role="img" ref={canvas} className="mx-auto h-auto bg-white shadow-md ring-1 ring-black/5" />
    </div>
    <dialog ref={dialog} onClose={() => setFull(false)} className="fixed inset-0 m-auto h-[94dvh] w-[96vw] max-w-5xl rounded-2xl border bg-card p-3 text-foreground backdrop:bg-black/70">
      <div className="flex h-full flex-col gap-2">
        <button className={`self-end ${buttonClass}`} onClick={() => dialog.current?.close()} type="button">Close full-screen preview</button>
        {full && <PdfFrame file={file} />}
      </div>
    </dialog>
  </div>;
}

function PdfFrame({ file }: { file: File }) {
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const next = URL.createObjectURL(file);
    if (frame.current) frame.current.src = next;
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return <iframe ref={frame} title="Full-screen PDF preview" className="min-h-0 w-full flex-1 rounded border" />;
}
