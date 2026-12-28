"use client";

import { ChangeEvent, useState } from "react";
import { openPhoto, readImage, toJpeg } from "@/lib/read-image";

export type CoverDetails = { title: string; author: string; language: string };

// Reads a book's cover and suggests its details, which the reader checks before adding the book.
// The whole cover is sent, scaled down, and it uses one of the day's scans.
export default function CoverScan({ onFound }: { onFound: (details: CoverDetails) => void }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // so the same photo can be picked again
    if (!file) return;
    setBusy(true);
    setNote("Reading the cover…");
    try {
      const text = await readImage(await toJpeg((await openPhoto(file)).source));
      if (!text) throw new Error("No text was found on the cover. Type the details instead.");
      const found = await (await fetch("/api/ai", { method: "POST", body: JSON.stringify({ action: "cover", text: text.slice(0, 4000) }) })).json();
      if (found.error) throw new Error(found.error);
      if (!found.title) throw new Error("No title could be made out. Type the details instead.");
      onFound(found);
      setNote("Filled in from the cover. Check the details before adding.");
    } catch (e) {
      setNote(e instanceof TypeError ? "No connection." : (e as Error).message);
    }
    setBusy(false);
  }

  return (
    <div className="stack">
      <div className="cover-scan">
        <label className="chip file">
          Photograph the cover
          <input type="file" accept="image/*" capture="environment" hidden disabled={busy} onChange={pick} />
        </label>
        <label className="chip file">
          Choose a photo
          <input type="file" accept="image/*" hidden disabled={busy} onChange={pick} />
        </label>
      </div>
      {note && <p className="note" role="status">{note}</p>}
    </div>
  );
}
