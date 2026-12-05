"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import { Minus, Plus } from "lucide-react";

const control = "min-h-11 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary aria-pressed:border-primary aria-pressed:text-primary disabled:opacity-40";
const checkerboard: CSSProperties = {
  backgroundColor: "#f0f2f5",
  backgroundImage: "conic-gradient(#d6dbe3 25%, transparent 0 50%, #d6dbe3 0 75%, transparent 0)",
  backgroundSize: "18px 18px",
};

export function Comparison({ original, cutout, width, height, color, background, outputWidth = width, outputHeight = height, outputLabel = "Background removed", allowSlider = true }: {
  original: string;
  cutout?: string;
  width: number;
  height: number;
  color?: string;
  background?: string;
  outputWidth?: number;
  outputHeight?: number;
  outputLabel?: string;
  allowSlider?: boolean;
}) {
  const [zoom, setZoom] = useState(100);
  const [slider, setSlider] = useState(false);
  const [split, setSplit] = useState(50);
  function dimensions(ratio: number) {
    return { width: `min(${zoom}%, ${16 * ratio * zoom / 100}rem)`, aspectRatio: ratio };
  }
  const resultBackground = background
    ? { background: `#fff url("${background}") center / cover` }
    : color ? { backgroundColor: color } : checkerboard;

  function picture(src: string, alt: string) {
    return <Image src={src} alt={alt} fill unoptimized draggable={false} sizes="(min-width: 768px) 520px, 90vw" />;
  }

  function preview(label: string, src: string, appearance: CSSProperties, ratio: number) {
    return (
      <figure className="min-w-0">
        <figcaption className="mb-2 text-sm font-medium">{label}</figcaption>
        <div
          className="max-h-72 overflow-auto rounded-xl border border-border bg-muted/60 p-2"
          tabIndex={zoom > 100 ? 0 : undefined}
          aria-label={zoom > 100 ? `Scroll ${label.toLowerCase()} preview` : undefined}
        >
          <div className="relative mx-auto overflow-hidden rounded-sm" style={{ ...dimensions(ratio), ...appearance }}>
            {picture(src, label)}
          </div>
        </div>
      </figure>
    );
  }

  return (
    <section aria-label="Image comparison" className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {cutout && allowSlider && (
          <div className="flex flex-wrap gap-2" aria-label="Comparison mode" role="group">
            <button type="button" className={control} aria-pressed={!slider} onClick={() => setSlider(false)}>Side by side</button>
            <button type="button" className={control} aria-pressed={slider} onClick={() => setSlider(true)}>Slider</button>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2" aria-label="Zoom controls" role="group">
          <button type="button" className={control} aria-label="Zoom out" disabled={zoom <= 50} onClick={() => setZoom(zoom - 25)}><Minus aria-hidden="true" className="size-4" /></button>
          <span className="min-w-10 text-center text-xs tabular-nums">{zoom}%</span>
          <button type="button" className={control} aria-label="Zoom in" disabled={zoom >= 200} onClick={() => setZoom(zoom + 25)}><Plus aria-hidden="true" className="size-4" /></button>
          <button type="button" className={control} onClick={() => setZoom(100)}>Reset zoom</button>
        </div>
      </div>
      {cutout && allowSlider && slider ? (
        <div>
          <div className="max-h-72 overflow-auto rounded-xl border border-border bg-muted/60 p-2" tabIndex={zoom > 100 ? 0 : undefined} aria-label="Before and after preview">
            <div className="relative mx-auto overflow-hidden rounded-sm" style={{ ...dimensions(width / height), ...resultBackground }}>
              {picture(cutout, "Background removed")}
              <div className="absolute inset-0" style={{ ...checkerboard, clipPath: `inset(0 ${100 - split}% 0 0)` }}>
                {picture(original, "Original image")}
              </div>
              <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_0_1px_#475569]" style={{ left: `${split}%` }} />
            </div>
          </div>
          <label className="mt-3 block text-sm font-medium">
            Comparison slider
            <input
              className="mt-2 block w-full accent-primary focus-visible:outline-2 focus-visible:outline-primary"
              type="range" min={0} max={100} value={split}
              aria-valuetext={`${split}% original image`}
              onChange={(event) => setSplit(Number(event.target.value))}
            />
          </label>
        </div>
      ) : (
        <div className={`grid gap-4 ${cutout ? "sm:grid-cols-2" : ""}`}>
          {preview("Original image", original, checkerboard, width / height)}
          {cutout && preview(outputLabel, cutout, resultBackground, outputWidth / outputHeight)}
        </div>
      )}
    </section>
  );
}
