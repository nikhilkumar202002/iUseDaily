"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { loadBrowserPdf } from "@/src/components/tools/processors/pdf/pdfjs-browser";
import { buttonClass, hintClass, SelectField } from "./controls";

export function PdfPreview({ file }: { file: File }) {
  const [pdf, setPdf] = useState<PDFDocumentProxy>();
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState("100");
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

  return <>
    <div className="flex flex-wrap items-end gap-2">
      <button className={buttonClass} type="button" disabled={!pdf || visible <= 1} onClick={() => setPage(visible - 1)}>Previous</button>
      <button className={buttonClass} type="button" disabled={!pdf || visible >= pdf.numPages} onClick={() => setPage(visible + 1)}>Next</button>
      <SelectField label="Zoom" value={zoom} choices={[["75", "75%"], ["100", "100%"], ["125", "125%"], ["150", "150%"]]} onChange={setZoom} />
      <button className={buttonClass} type="button" onClick={() => dialog.current?.showModal()}>Full screen</button>
    </div>
    <p className={hintClass} role="status">{error || (pdf ? `Page ${visible} of ${pdf.numPages}` : "Opening PDF preview…")}</p>
    <div className="max-h-[75vh] overflow-auto rounded-xl bg-muted p-2">
      <canvas aria-label={`Preview of PDF page ${visible}`} role="img" ref={canvas} className="h-auto bg-white shadow-sm" />
    </div>
    <dialog ref={dialog} className="fixed inset-0 m-auto h-[94dvh] w-[96vw] max-w-5xl rounded-2xl border bg-card p-3 text-foreground backdrop:bg-black/70">
      <div className="flex h-full flex-col gap-2">
        <button className={`self-end ${buttonClass}`} onClick={() => dialog.current?.close()} type="button">Close full-screen preview</button>
        <PdfFrame file={file} />
      </div>
    </dialog>
  </>;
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
