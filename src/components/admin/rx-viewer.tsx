"use client";

import { RotateCw, ZoomIn, ZoomOut } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function RxViewer({ src, pdf }: { src: string; pdf: boolean }) {
  const [zoom, setZoom] = useState(1);
  const [turn, setTurn] = useState(0);
  if (pdf) return <div className="overflow-hidden rounded-lg border border-mist bg-white"><iframe src={src} title="Prescription" className="h-[75vh] w-full" /></div>;
  return (
    <div className="rounded-lg border border-mist bg-white">
      <div className="flex items-center gap-1 border-b border-mist p-2">
        <Button variant="quiet" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => setZoom((z) => Math.max(1, z - 0.5))}><ZoomOut className="size-5" /></Button>
        <output className="price w-14 text-center">{Math.round(zoom * 100)}%</output>
        <Button variant="quiet" aria-label="Zoom in" disabled={zoom >= 4} onClick={() => setZoom((z) => Math.min(4, z + 0.5))}><ZoomIn className="size-5" /></Button>
        <Button variant="quiet" aria-label="Rotate" onClick={() => setTurn((t) => (t + 90) % 360)}><RotateCw className="size-5" /></Button>
        <a className="ml-auto px-3 underline underline-offset-4" href={src} target="_blank" rel="noreferrer">Open full size</a>
      </div>
      <div className="h-[70vh] overflow-auto" role="region" aria-label="Prescription image" tabIndex={0}>
        {/* A plain img: the link lasts a minute and must not pass through an image cache. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="Uploaded prescription" style={{ width: `${zoom * 100}%`, rotate: `${turn}deg` }} className="mx-auto max-w-none object-contain" />
      </div>
    </div>
  );
}
