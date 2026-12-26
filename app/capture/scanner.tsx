"use client";

import { PointerEvent, useEffect, useRef, useState } from "react";
import { Point, Quad, flatten } from "@/lib/page";

type Props = { source: HTMLCanvasElement; corners: Quad; onDone: (page: HTMLCanvasElement) => void };

// Shows the photo with four draggable corners, then flattens what is inside them.
export default function Scanner({ source, corners, onDone }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [quad, setQuad] = useState<Point[]>(corners);
  const [dragging, setDragging] = useState<number | null>(null);
  const { width, height } = source;

  useEffect(() => {
    canvas.current!.getContext("2d")!.drawImage(source, 0, 0);
  }, [source]);

  function move(e: PointerEvent<SVGSVGElement>) {
    if (dragging === null) return;
    const box = e.currentTarget.getBoundingClientRect();
    const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v));
    const point = { x: clamp(((e.clientX - box.left) / box.width) * width, width), y: clamp(((e.clientY - box.top) / box.height) * height, height) };
    setQuad((q) => q.map((p, i) => (i === dragging ? point : p)));
  }

  function crop() {
    const rgba = source.getContext("2d")!.getImageData(0, 0, width, height).data;
    const flat = flatten(rgba, width, height, quad as Quad);
    const page = document.createElement("canvas");
    page.width = flat.width;
    page.height = flat.height;
    page.getContext("2d", { willReadFrequently: true })!.putImageData(new ImageData(flat.data, flat.width, flat.height), 0, 0);
    onDone(page);
  }

  return (
    <div className="stack">
      <p className="note">Drag the corners to the edges of the page.</p>
      <div className="scanner">
        <canvas ref={canvas} width={width} height={height} />
        <svg viewBox={`0 0 ${width} ${height}`} onPointerMove={move} onPointerUp={() => setDragging(null)} onPointerCancel={() => setDragging(null)}>
          <polygon points={quad.map((p) => `${p.x},${p.y}`).join(" ")} />
          {quad.map((p, i) => (
            <g key={i} onPointerDown={(e) => { e.currentTarget.ownerSVGElement!.setPointerCapture(e.pointerId); setDragging(i); }}>
              {/* A larger unseen circle makes the corner easy to grab with a finger. */}
              <circle className="grab" cx={p.x} cy={p.y} r={width * 0.08} />
              <circle className="dot" cx={p.x} cy={p.y} r={width * 0.028} />
            </g>
          ))}
        </svg>
      </div>
      <div className="row wrap">
        <button className="btn" onClick={crop}>Crop page</button>
        <button className="btn ghost" onClick={() => onDone(source)}>Use whole photo</button>
      </div>
    </div>
  );
}
