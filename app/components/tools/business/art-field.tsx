"use client";

import { useEffect, useRef, useState } from "react";
import { readImageHeader, withDecodedImage } from "@/src/components/tools/processors/image/raster-input";
import { ImageUp, Trash2 } from "lucide-react";

export function ArtField({ label, value, onChange, hint }: { label: string; value: string; onChange: (value: string) => void; hint?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const request = useRef(0);
  const change = useRef(onChange);
  useEffect(() => { change.current = onChange; }, [onChange]);
  useEffect(() => () => { request.current++; }, []);
  async function load(file?: File) {
    if (!file) return;
    const id = ++request.current;
    setBusy(true); setStatus("");
    try {
      if (file.size > 2 * 1024 ** 2) throw new Error("Choose an image up to 2 MiB.");
      const header = readImageHeader(await file.arrayBuffer());
      if (header.width * header.height > 8_000_000) throw new Error("Choose an image below 8 megapixels.");
      const image = await withDecodedImage(file, header.format, async (decoded) => {
        const ratio = Math.min(1, 560 / decoded.naturalWidth, 280 / decoded.naturalHeight);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(decoded.naturalWidth * ratio));
        canvas.height = Math.max(1, Math.round(decoded.naturalHeight * ratio));
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("The browser could not prepare the image.");
        ctx.drawImage(decoded, 0, 0, canvas.width, canvas.height);
        const png = canvas.toDataURL("image/png");
        if (png.length <= 350_000) return png;
        ctx.globalCompositeOperation = "destination-over";
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        return canvas.toDataURL("image/jpeg", .85);
      });
      if (request.current === id) change.current(image);
    } catch (error) { if (request.current === id) setStatus((error as Error).message); }
    finally { if (request.current === id) setBusy(false); }
  }
  return <div className="grid min-w-0 gap-1.5">
    <span className="text-sm font-medium">{label}</span>
    <input ref={input} className="sr-only" tabIndex={-1} aria-label={`Upload ${label.toLowerCase()}`} type="file" accept="image/png,image/jpeg,image/webp" disabled={busy}
      onChange={(event) => { void load(event.target.files?.[0]); event.target.value = ""; }} />
    {value ? <div className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-background p-2">
      {/* Data URL produced locally from a decoded, size-checked image. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={value} alt={`${label} preview`} className="h-12 w-20 shrink-0 rounded-md bg-white object-contain p-1 ring-1 ring-border" />
      <div className="flex min-w-0 flex-1 flex-wrap justify-end gap-1">
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary">
          <ImageUp aria-hidden="true" className="size-4" />Replace
        </button>
        <button type="button" onClick={() => { request.current++; setBusy(false); onChange(""); }} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-destructive focus-visible:outline-2 focus-visible:outline-primary">
          <Trash2 aria-hidden="true" className="size-4" />Remove<span className="sr-only"> {label.toLowerCase()}</span>
        </button>
      </div>
    </div> : <button type="button" disabled={busy} onClick={() => input.current?.click()}
      className="flex min-h-16 items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-background px-3 text-sm font-medium text-muted-foreground hover:border-primary hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60">
      <ImageUp aria-hidden="true" className="size-4" />{busy ? "Preparing image…" : `Upload ${label.toLowerCase()}`}
    </button>}
    {(status || hint) && <span role="status" className={`text-xs ${status ? "text-destructive" : "text-muted-foreground"}`}>{status || hint}</span>}
  </div>;
}
