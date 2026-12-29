"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChangeEvent, PointerEvent, useEffect, useRef, useState } from "react";
import { CELL, Grid, passageRects, paint } from "@/lib/highlight";
import { Quad } from "@/lib/page";
import { analyse, cropHighlights, cropPage, openPhoto, pageCorners, readImage } from "@/lib/read-image";
import Mic from "../mic";
import { Icon } from "../action";
import LastSaved from "./last-saved";
import SaveForm from "./save-form";
import Scanner from "./scanner";

// Joins a passage that runs onto the next page, mending a word split by a hyphen.
const join = (first: string, next: string) => (first.endsWith("-") ? first.slice(0, -1) + next : `${first} ${next}`);
// Adds spoken words after what is already there.
const add = (text: string, said: string) => (text.trim() ? `${text.trimEnd()} ${said}` : said);

export default function Capture() {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const photo = useRef<HTMLCanvasElement | null>(null);
  const grid = useRef<Grid | null>(null);
  const history = useRef<Uint8Array[]>([]);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [hasPhoto, setHasPhoto] = useState(false);
  const [mode, setMode] = useState<"add" | "erase">("add");
  const [passages, setPassages] = useState(0);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [text, setText] = useState<string | null>(null);
  const [firstPage, setFirstPage] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [reads, setReads] = useState(0);
  const [scan, setScan] = useState<{ source: HTMLCanvasElement; corners: Quad } | null>(null);
  // Typing or speaking a line, with no photo. Kept while the reader looks at the photo side.
  const [writing, setWriting] = useState(false);
  const [typed, setTyped] = useState("");

  const original = useRef<HTMLCanvasElement | null>(null); // the photo before cropping

  // Brings the words into view once they are read; on a phone they land below the photo.
  const result = useRef<HTMLLabelElement>(null);
  useEffect(() => { if (reads) result.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [reads]);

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
    setNote(""); setText(null); setScan(null); setWriting(false);
    try {
      const { source } = await openPhoto(file);
      original.current = source;
      const { corners, worthCropping } = pageCorners(source);
      show(worthCropping ? cropPage(source, corners) : source);
    } catch (e) {
      setNote((e as Error).message);
    }
  }

  // Puts a photo or cropped page on screen and marks any highlights in it.
  function show(source: HTMLCanvasElement) {
    const cropped = source !== original.current;
    const opened = analyse(source);
    photo.current = source;
    grid.current = opened.grid;
    history.current = [];
    canvasRef.current!.width = source.width;
    canvasRef.current!.height = source.height;
    setScan(null);
    setText(null);
    setHasPhoto(true);
    draw();
    const found = passageRects(opened.grid).length;
    setPassages(found);
    setNote((cropped ? "Cropped to the page. " : "")
      + (opened.blurry ? "This photo looks blurry. Retake it if the text comes out wrong. " : "")
      + (found ? `Found ${found} highlighted ${found === 1 ? "passage" : "passages"}. Adjust with your finger if needed.`
        : "No highlight found. Run your finger over the lines you want."));
  }

  // Starts again from the whole photo, so a wrong automatic crop loses nothing.
  function recrop() {
    const source = original.current!;
    setHasPhoto(false);
    setText(null);
    setNote("");
    setScan({ source, corners: pageCorners(source).corners });
  }

  function pick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // so the same photo can be picked again
    if (file) load(file);
  }

  function point(e: PointerEvent<HTMLCanvasElement>) {
    const canvas = e.currentTarget, box = canvas.getBoundingClientRect();
    const scale = canvas.width / box.width;
    return { x: (e.clientX - box.left) * scale, y: (e.clientY - box.top) * scale, radius: 9.6 * scale };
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

  // Removes every mark, so only what the reader paints is sent. Undo brings them back.
  function clear() {
    history.current.push(grid.current!.mask.slice());
    grid.current!.mask.fill(0);
    draw();
    setPassages(0);
  }

  async function read() {
    setBusy(true); setText(null); setNote("Reading your lines…");
    const started = Date.now();
    try {
      const result = await readImage(await cropHighlights(photo.current!, grid.current!));
      setText(firstPage && result ? join(firstPage, result) : result);
      setReads((n) => n + 1);
      setSeconds(Math.round((Date.now() - started) / 1000));
      setNote(result ? "" : "No text came back. Try a sharper photo.");
    } catch (e) {
      setNote((e as Error).message);
    }
    setBusy(false);
  }

  function nextPage() {
    setFirstPage(text!.trim());
    setText(null);
    setHasPhoto(false);
    setNote("Now photograph the next page and highlight the rest of the passage.");
  }

  // Nothing picked yet: the ways in are shown large, with a tip and the last lines saved.
  const start = !hasPhoto && !writing && !scan;

  return (
    <main className={start ? "page narrow" : "page"}>
      <Link href="/home" className="back">‹ Back</Link>
      <h1>{writing ? "Type or speak your line" : start ? "Save a line" : "Highlight the line you liked"}</h1>

      <div className="capture">
        <div>
          {/* Two inputs: Android's picker for a plain image input offers no camera. */}
          {start ? (
            <div className="ways">
              {note && <p className="note" role="status">{note}</p>}
              <label className="way main">
                <Icon name="camera" /><strong>Take a photo</strong><span>Snap the page, mark the words</span>
                <input type="file" accept="image/*" capture="environment" className="visually-hidden" onChange={pick} />
              </label>
              <label className="way">
                <Icon name="image" /><strong>Gallery</strong><span>A photo you already have</span>
                <input type="file" accept="image/*" className="visually-hidden" onChange={pick} />
              </label>
              <button type="button" className="way" onClick={() => setWriting(true)}>
                <Icon name="mic" /><strong>Type or speak</strong><span>No photo needed</span>
              </button>
            </div>
          ) : (
            <div className="row wrap">
              <label className={hasPhoto ? "btn ghost" : "btn"}>
                {hasPhoto ? "Retake" : "Take a photo"}
                <input type="file" accept="image/*" capture="environment" hidden disabled={busy} onChange={pick} />
              </label>
              <label className="btn ghost">
                Choose from gallery
                <input type="file" accept="image/*" hidden disabled={busy} onChange={pick} />
              </label>
              {!writing && <button type="button" className="btn ghost" disabled={busy} onClick={() => setWriting(true)}>Type or speak it</button>}
            </div>
          )}
          {start && (
            <>
              <p className="card tip"><mark>Lay the page flat, in good light,</mark> and run your marker over the whole line.</p>
              <LastSaved />
            </>
          )}
          {writing && (
            <div className="stack write">
              <label className="field">Your line
                <textarea dir="auto" rows={6} autoFocus value={typed} onChange={(e) => setTyped(e.target.value)} />
              </label>
              <div><Mic verbatim onText={(said) => setTyped((t) => add(t, said))} /></div>
              <p className="hint">Speak up to 30 seconds at a time, in your language. Check the words before saving.</p>
              <SaveForm text={typed} onSaved={() => router.push("/library")} />
            </div>
          )}
          {!writing && scan && <Scanner source={scan.source} corners={scan.corners} onDone={show} />}
          <canvas
            ref={canvasRef} hidden={!hasPhoto || writing} className="photo" aria-label="Book page. Drag to mark lines."
            onPointerDown={down} onPointerMove={stroke} onPointerUp={up} onPointerCancel={up}
          />
        </div>

        {hasPhoto && !writing && (
          <div className="side">
            <p className="note" role="status">{note}</p>
            <div className="row wrap">
              <button className="chip" aria-pressed={mode === "add"} onClick={() => setMode("add")}>Highlight</button>
              <button className="chip" aria-pressed={mode === "erase"} onClick={() => setMode("erase")}>Erase</button>
              <button className="chip" onClick={undo}>Undo</button>
              <button className="chip" onClick={clear}>Clear</button>
              <button className="chip" disabled={busy} onClick={recrop}>Fix crop</button>
            </div>
            <p className="hint">To scroll, swipe beside or below the photo.</p>
            <button className="btn" disabled={busy || !passages} onClick={read}>{busy ? "Reading…" : "Read my lines"}</button>
            <p className="hint">Works in English and 22 Indian languages. Only the highlighted parts are sent to Sarvam. Your photo is not stored.</p>
            {text !== null && (
              <label ref={result} className="field">Your line (edit if needed)
                <textarea dir="auto" value={text} rows={8} onChange={(e) => setText(e.target.value)} />
                <span className="hint">Read in {seconds} seconds.{firstPage && " Check where the two pages join."}</span>
              </label>
            )}
            {text !== null && <div><Mic verbatim onText={(said) => setText((t) => add(t ?? "", said))} /></div>}
            {!!text && !firstPage && <button className="chip" onClick={nextPage}>Add next page</button>}
            {text !== null && <SaveForm key={reads} text={text} onSaved={() => router.push("/library")} />}
          </div>
        )}
        {!hasPhoto && !writing && !start && note && <p className="note" role="status">{note}</p>}
      </div>
    </main>
  );
}
