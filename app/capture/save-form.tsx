"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { Book, LANGUAGES, detectLanguage, today } from "@/lib/books";
import { createClient } from "@/lib/supabase/client";

export default function SaveForm({ text }: { text: string }) {
  // Detected from the words, until the reader picks another.
  const [chosen, setChosen] = useState("");
  const language = chosen || detectLanguage(text);
  const [books, setBooks] = useState<Book[]>([]);
  const [bookId, setBookId] = useState("");
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [page, setPage] = useState("");
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    createClient().from("books").select("id, title, language").order("created_at", { ascending: false })
      .then(({ data }) => {
        setBooks(data ?? []);
        setBookId(data?.[0]?.id ?? "");
      });
  }, []);

  async function save(e: FormEvent) {
    e.preventDefault();
    setState("saving"); setError("");
    const supabase = createClient();
    try {
      let id = bookId;
      if (!id) {
        const { data, error } = await supabase.from("books").insert({ title: title.trim(), author: author.trim() || null, language }).select("id, title, language").single();
        if (error) throw error;
        id = data.id;
        setBooks((b) => [data, ...b]);
        setBookId(id);
      }
      // Tags are a bonus: the line is saved even if this call fails.
      const tags: string[] = await fetch("/api/ai", { method: "POST", body: JSON.stringify({ action: "tags", text: text.slice(0, 4000) }) })
        .then((r) => r.json()).then((r) => r.tags ?? []).catch(() => []);
      const { error } = await supabase.from("lines").insert({ book_id: id, body: text.trim(), page: page.trim() || null, note: note.trim() || null, tags });
      if (error) throw error;
      // Saving a line counts as reading today. The line is already saved, so a failure here is not reported.
      await supabase.from("reading_days").upsert({ day: today() }, { onConflict: "user_id,day" });
      setState("saved");
    } catch {
      setError("Could not save. Check your connection and try again.");
      setState("idle");
    }
  }

  if (state === "saved")
    return <p className="note" role="status">Saved. <Link href="/library">See your library</Link></p>;

  return (
    <form className="stack" onSubmit={save}>
      <label className="field">Book
        <select value={bookId} onChange={(e) => setBookId(e.target.value)}>
          {books.map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}
          <option value="">+ New book</option>
        </select>
      </label>
      {!bookId && (
        <>
          <label className="field">Book title
            <input value={title} required pattern=".*\S.*" maxLength={200} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="field">Author (optional)
            <input value={author} maxLength={200} onChange={(e) => setAuthor(e.target.value)} />
          </label>
          <label className="field">Language (detected, change if wrong)
            <select value={language} onChange={(e) => setChosen(e.target.value)}>
              {Object.entries(LANGUAGES).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
            </select>
          </label>
        </>
      )}
      <label className="field">Page (optional)
        <input value={page} maxLength={20} onChange={(e) => setPage(e.target.value)} />
      </label>
      <label className="field">Note (optional)
        <input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
      </label>
      {error && <p className="note" role="alert">{error}</p>}
      <button className="btn" disabled={state === "saving" || !text.trim()}>{state === "saving" ? "Saving…" : "Save line"}</button>
    </form>
  );
}
