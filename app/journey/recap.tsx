"use client";

import { useEffect, useRef, useState } from "react";
import { ai } from "@/lib/books";
import { createClient } from "@/lib/supabase/client";
import ShareButton from "../share-button";

// `auto` writes the recap at once when none is saved, for when the reader has already asked for it.
type Props = { title: string; lineCount: number; bookId?: string; period?: string; auto?: boolean };

// An AI summary of the reader's own saved lines. It can be edited or deleted.
export default function Recap({ title, lineCount, bookId, period, auto }: Props) {
  const [id, setId] = useState("");
  const [text, setText] = useState("");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const asked = useRef(false);

  useEffect(() => {
    const query = createClient().from("recaps").select("id, body");
    (bookId ? query.eq("book_id", bookId) : query.eq("period", period!)).order("created_at", { ascending: false }).limit(1)
      .then(({ data, error }) => {
        setId(data?.[0]?.id ?? "");
        setText(data?.[0]?.body ?? "");
        setLoaded(true);
        // Only once, and never when the lookup failed, so a saved recap is not written twice.
        if (auto && !error && !data.length && lineCount >= 3 && !asked.current) {
          asked.current = true;
          write();
        }
      });
    // The write happens once per opening, so later changes must not repeat it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookId, period]);

  async function store(body: string) {
    const supabase = createClient();
    const { data, error } = id
      ? await supabase.from("recaps").update({ body }).eq("id", id).select("id").single()
      : await supabase.from("recaps").insert({ body, book_id: bookId ?? null, period: period ?? null }).select("id").single();
    if (error) throw new Error("Could not save the recap.");
    setId(data.id);
    setText(body);
  }

  async function run(job: () => Promise<void>) {
    setBusy(true); setError("");
    try { await job(); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }

  const write = () => run(async () => store((await ai<{ text: string }>({ action: "recap", bookId, period })).text));

  const remove = () => run(async () => {
    const { error } = await createClient().from("recaps").delete().eq("id", id);
    if (error) throw new Error("Could not delete the recap.");
    setId(""); setText(""); setEditing(false);
  });

  if (lineCount < 3 && !text) return <p className="hint">A recap needs at least 3 saved lines.</p>;
  return (
    <section className="card stack">
      <h2>{title}</h2>
      {editing ? <textarea aria-label="Recap" rows={6} value={text} onChange={(e) => setText(e.target.value)} />
        : text && <p className="translation">{text}</p>}
      {text && <p className="hint">Written by AI from the lines you saved, not from the whole book.</p>}
      {error && <p className="note" role="alert">{error}</p>}
      <div className="row wrap">
        {!text && auto && (busy || !loaded) && <p className="hint" role="status">Writing…</p>}
        {!text && !(auto && (busy || !loaded)) && <button className="chip" disabled={busy} onClick={write}>{busy ? "Writing…" : "Write recap"}</button>}
        {text && !editing && (
          <>
            <ShareButton text={text} source={`${title}, from my saved lines`} />
            <button className="chip" onClick={() => setEditing(true)}>Edit</button>
            <button className="chip" disabled={busy} onClick={write}>{busy ? "Writing…" : "Rewrite"}</button>
            <button className="chip" disabled={busy} onClick={remove}>Delete</button>
          </>
        )}
        {editing && <button className="chip" disabled={busy || !text.trim()} onClick={() => run(async () => { await store(text.trim()); setEditing(false); })}>Save</button>}
      </div>
    </section>
  );
}
