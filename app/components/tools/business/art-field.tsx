"use client";

import { useEffect, useRef, useState } from "react";
import { readImageHeader, withDecodedImage } from "@/src/components/tools/processors/image/raster-input";
import { buttonClass, fieldClass, hintClass } from "./controls";

export function ArtField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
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
  return <div className="grid gap-2">
    <label className="grid gap-1 text-sm font-medium">{label}
      <input className={fieldClass} type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={(event) => { void load(event.target.files?.[0]); event.target.value = ""; }} />
    </label>
    {value && <button className={buttonClass} type="button" onClick={() => { request.current++; setBusy(false); onChange(""); }}>Remove {label.toLowerCase()}</button>}
    <span role="status" className={hintClass}>{busy ? "Preparing image…" : status}</span>
  </div>;
}
