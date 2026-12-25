"use client";

import Link from "next/link";
import { PointerEvent, useRef, useState } from "react";
import { CELL, Grid, bounds, detectHighlights, passageRects, paint } from "@/lib/highlight";

const MAX_SIDE = 1600;

export default function Capture() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const photo = useRef<HTMLCanvasElement | null>(null);
  const grid = useRef<Grid | null>(null);
  const history = useRef<Uint8Array[]>([]);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [hasPhoto, setHasPhoto] = useState(false);
  const [mode, setMode] = useState<"add" | "erase">("add");
  const [passages, setPassages] = useState(0);
  const [language, setLanguage] = useState("en-IN");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [text, setText] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);

  function draw() {
    const canvas = canvasRef.current!, g = grid.current!;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(photo.current!, 0, 0);
    ctx.fillStyle = "rgba(194, 50, 63, 0.28)";
    g.mask.forEach((on, c) => {
      if (on) ctx.fillRect((c % g.cols) * CELL, Math.floor(c / g.cols) * CELL, CELL, CELL);
    });
  }

  async function load(file: File) {
    setNote(""); setText(null);
    let bitmap: ImageBitmap;
    try {
      bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      return setNote("This file could not be opened. Use a JPEG or PNG photo.");
    }
    const scale = MAX_SIDE / Math.max(bitmap.width, bitmap.height);
    const source = document.createElement("canvas");
    source.width = Math.round(bitmap.width * scale);
    source.height = Math.round(bitmap.height * scale);
    const ctx = source.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(bitmap, 0, 0, source.width, source.height);
    photo.current = source;
    grid.current = detectHighlights(ctx.getImageData(0, 0, source.width, source.height).data, source.width, source.height);
    history.current = [];
    canvasRef.current!.width = source.width;
    canvasRef.current!.height = source.height;
    setHasPhoto(true);
    draw();
    const found = passageRects(grid.current).length;
    setPassages(found);
    setNote(found ? `Found ${found} highlighted ${found === 1 ? "passage" : "passages"}. Adjust with your finger if needed.`
      : "No highlight found. Run your finger over the lines you want.");
  }

  function point(e: PointerEvent<HTMLCanvasElement>) {
    const canvas = e.currentTarget, box = canvas.getBoundingClientRect();
    const scale = canvas.width / box.width;
    return { x: (e.clientX - box.left) * scale, y: (e.clientY - box.top) * scale, radius: 12 * scale };
  }

  function stroke(e: PointerEvent<HTMLCanvasElement>) {
    if (!last.current) return;
    const p = point(e), from = last.current;
    const steps = Math.max(1, Math.ceil(Math.hypot(p.x - from.x, p.y - from.y) / CELL));
    for (let i = 1; i <= steps; i++)
      paint(grid.current!, from.x + ((p.x - from.x) * i) / steps, from.y + ((p.y - from.y) * i) / steps, p.radius, mode === "add" ? 1 : 0);
    last.current = p;
    draw();
  }

  function down(e: PointerEvent<HTMLCanvasElement>) {
    if (!grid.current || busy) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    history.current.push(grid.current.mask.slice());
    last.current = point(e);
    stroke(e);
  }

  function up() {
    if (!last.current) return;
    last.current = null;
    setPassages(passageRects(grid.current!).length);
  }

  function undo() {
    const previous = history.current.pop();
    if (!previous) return;
    grid.current!.mask.set(previous);
    draw();
    setPassages(passageRects(grid.current!).length);
  }

  // Only the marked parts leave the device: a white page with those pieces copied in.
  function highlightImage(): Promise<Blob> {
    const source = photo.current!;
    const groups = passageRects(grid.current!);
    const gap = 40, pad = 24;
    const boxes = groups.map(bounds);
    const out = document.createElement("canvas");
    out.width = Math.max(...boxes.map((b) => b.w)) + pad * 2;
    out.height = boxes.reduce((h, b) => h + b.h + gap, pad * 2 - gap);
    const ctx = out.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, out.width, out.height);
    let top = pad;
    groups.forEach((rects, i) => {
      const box = boxes[i];
      for (const r of rects) ctx.drawImage(source, r.x, r.y, r.w, r.h, pad + r.x - box.x, top + r.y - box.y, r.w, r.h);
      top += box.h + gap;
    });
    return new Promise((resolve) => out.toBlob((b) => resolve(b!), "image/jpeg", 0.92));
  }

  async function read() {
    setBusy(true); setText(null); setNote("Reading your lines…");
    const started = Date.now();
    try {
      const form = new FormData();
      form.set("file", await highlightImage(), "highlight.jpg");
      form.set("language", language);
      const submitted = await (await fetch("/api/parse", { method: "POST", body: form })).json();
      if (submitted.error) throw new Error(submitted.error);
      for (let tries = 0; tries < 45; tries++) {
        await new Promise((r) => setTimeout(r, 2000));
        const state = await (await fetch(`/api/parse/${submitted.jobId}`)).json();
        if (state.error) throw new Error(state.error);
        if (!state.done) continue;
        setText(state.text);
        setSeconds(Math.round((Date.now() - started) / 1000));
        setNote(state.text ? "" : "No text came back. Try a sharper photo.");
        return;
      }
      throw new Error("This is taking too long. Try again.");
    } catch (e) {
      setNote((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page">
      <Link href="/" className="back">‹ Back</Link>
      <h1>Highlight the line you liked</h1>

      <div className="capture">
        <div>
          <label className={hasPhoto ? "btn ghost" : "btn"}>
            {hasPhoto ? "Change photo" : "Take or choose a photo"}
            <input type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && load(e.target.files[0])} />
          </label>
          <canvas
            ref={canvasRef} hidden={!hasPhoto} className="photo" aria-label="Book page. Drag to mark lines."
            onPointerDown={down} onPointerMove={stroke} onPointerUp={up} onPointerCancel={up}
          />
        </div>

        {hasPhoto && (
          <div className="side">
            <p className="note" role="status">{note}</p>
            <div className="row">
              <button className="chip" aria-pressed={mode === "add"} onClick={() => setMode("add")}>Highlight</button>
              <button className="chip" aria-pressed={mode === "erase"} onClick={() => setMode("erase")}>Erase</button>
              <button className="chip" onClick={undo}>Undo</button>
            </div>
            <p className="hint">To scroll, swipe outside the photo.</p>
            <label className="field">Language
              <select value={language} onChange={(e) => setLanguage(e.target.value)}>
                <option value="en-IN">English</option>
                <option value="hi-IN">Hindi</option>
                <option value="sa-IN">Sanskrit</option>
              </select>
            </label>
            <button className="btn" disabled={busy || !passages} onClick={read}>{busy ? "Reading…" : "Read my lines"}</button>
            <p className="hint">Only the highlighted parts are sent to Sarvam. Your photo is not stored.</p>
            {text !== null && (
              <label className="field">Your line (edit if needed)
                <textarea value={text} rows={8} onChange={(e) => setText(e.target.value)} />
                <span className="hint">Read in {seconds} seconds. Saving comes with sign in, next.</span>
              </label>
            )}
          </div>
        )}
        {!hasPhoto && note && <p className="note" role="alert">{note}</p>}
      </div>
    </main>
  );
}
