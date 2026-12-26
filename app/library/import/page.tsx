"use client";

import Link from "next/link";
import { ChangeEvent, useState } from "react";
import { LANGUAGES } from "@/lib/books";
import { passageRects } from "@/lib/highlight";
import { cropHighlights, openPhoto, readImage } from "@/lib/read-image";
import SaveForm from "../../capture/save-form";

const MAX_PHOTOS = 10;
type Result = { name: string; preview: string; text: string };

// Camera roll rescue: read up to 10 already-highlighted photos, then review them one by one.
export default function Import() {
  const [language, setLanguage] = useState("en-IN");
  const [results, setResults] = useState<Result[]>([]);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [current, setCurrent] = useState(0);
  const [progress, setProgress] = useState("");

  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    if (!files.length) return;
    setResults([]); setCurrent(0); setSkipped([]);
    const skip = (file: File, why: string) => setSkipped((s) => [...s, `${file.name}: ${why}`]);
    files.slice(MAX_PHOTOS).forEach((f) => skip(f, `only ${MAX_PHOTOS} photos at a time`));

    const batch = files.slice(0, MAX_PHOTOS);
    for (const [i, file] of batch.entries()) {
      setProgress(`Reading photo ${i + 1} of ${batch.length}…`);
      try {
        const { source, grid } = await openPhoto(file);
        if (!passageRects(grid).length) {
          skip(file, "no highlight found. Mark the lines with your phone's editor and upload it again");
          continue;
        }
        const text = await readImage(await cropHighlights(source, grid), language);
        if (!text) { skip(file, "no text came back"); continue; }
        const preview = source.toDataURL("image/jpeg", 0.6);
        setResults((r) => [...r, { name: file.name, preview, text }]);
      } catch (e) {
        skip(file, (e as Error).message);
      }
    }
    setProgress("");
  }

  const item = results[current];
  const edit = (text: string) => setResults((r) => r.map((x, i) => (i === current ? { ...x, text } : x)));

  return (
    <main className="page narrow">
      <Link href="/library" className="back">‹ Library</Link>
      <h1>Import old photos</h1>
      <div className="stack">
        <p>Choose up to {MAX_PHOTOS} page photos with highlighted lines. Each one uses a daily scan.</p>
        <label className="field">Language
          <select value={language} onChange={(e) => setLanguage(e.target.value)}>
            {Object.entries(LANGUAGES).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select>
        </label>
        <label className="btn">
          Choose photos
          <input type="file" accept="image/*" multiple hidden disabled={!!progress} onChange={pick} />
        </label>
        {progress && <p className="note" role="status">{progress}</p>}
        {skipped.length > 0 && <ul className="hint">{skipped.map((s) => <li key={s}>{s}</li>)}</ul>}
      </div>

      {item && (
        <section className="stack">
          <h2 className="label">Line {current + 1} of {results.length}</h2>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="photo" src={item.preview} alt={item.name} />
          <label className="field">Your line (edit if needed)
            <textarea rows={6} value={item.text} onChange={(e) => edit(e.target.value)} />
          </label>
          <SaveForm key={current} text={item.text} language={language} />
          {current < results.length - 1 && <button className="chip" onClick={() => setCurrent(current + 1)}>Next line</button>}
        </section>
      )}
    </main>
  );
}
