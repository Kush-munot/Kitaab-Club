"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { LANGUAGES, LINE_COLUMNS, Line, today } from "@/lib/books";
import { createClient } from "@/lib/supabase/client";
import { Icon } from "../../action";
import LineCard from "../../line-card";
import Mic from "../../mic";
import Recap from "../recap";

type Book = { id: string; title: string; author: string | null; language: string; status: string; started_on: string; finished_on: string | null; takeaway: string | null };

export default function BookStory() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [book, setBook] = useState<Book | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [message, setMessage] = useState("Loading…");
  // The status as saved, which the buttons above can differ from until Save.
  const [saved, setSaved] = useState("");

  useEffect(() => {
    const supabase = createClient();
    Promise.all([
      supabase.from("books").select("id, title, author, language, status, started_on, finished_on, takeaway").eq("id", id).maybeSingle(),
      supabase.from("lines").select(LINE_COLUMNS).eq("book_id", id).order("created_at", { ascending: false }),
    ]).then(([b, l]) => {
      if (b.error || l.error) return setMessage("Could not load this book. Reload to try again.");
      setBook(b.data);
      setSaved(b.data?.status ?? "");
      setLines(l.data as unknown as Line[]);
      setMessage(b.data ? "" : "This book was not found.");
    });
  }, [id]);

  const change = (patch: Partial<Book>) => setBook((b) => ({ ...b!, ...patch }));

  function setStatus(status: string) {
    change({ status, finished_on: status === "finished" ? book!.finished_on ?? today() : null });
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    const { id: _, ...fields } = book!;
    const { error } = await createClient().from("books")
      .update({ ...fields, title: fields.title.trim(), author: fields.author?.trim() || null, takeaway: fields.takeaway?.trim() || null }).eq("id", id);
    if (error) return setMessage("Could not save. Try again.");
    if (book!.status === "finished" && saved !== "finished") return router.push(`/journey/${id}/wrapped`);
    setSaved(book!.status);
    setMessage("Saved.");
  }

  async function remove() {
    if (!confirm(`Delete "${book!.title}" and its ${lines.length} saved lines? This cannot be undone.`)) return;
    const { error } = await createClient().from("books").delete().eq("id", id);
    if (error) setMessage("Could not delete. Try again.");
    else router.replace("/journey#books");
  }

  return (
    <main className="page narrow">
      <Link href="/journey#books" className="back">‹ Journey</Link>
      {!book && <p className="hint">{message}</p>}
      {book && (
        <>
          <h1>{book.title}</h1>
          <form className="card stack" onSubmit={save}>
            <div className="row wrap">
              {["reading", "paused", "finished"].map((s) => (
                <button type="button" key={s} className="chip" aria-pressed={book.status === s} onClick={() => setStatus(s)}>{s[0].toUpperCase() + s.slice(1)}</button>
              ))}
            </div>
            <div className="dates">
              <label className="field">Started
                <input type="date" required value={book.started_on} max={today()} onChange={(e) => change({ started_on: e.target.value })} />
              </label>
              {book.status === "finished" && (
                <label className="field">Finished
                  <input type="date" required value={book.finished_on ?? ""} max={today()} onChange={(e) => change({ finished_on: e.target.value })} />
                </label>
              )}
            </div>
            <label className="field">Title<input required pattern=".*\S.*" maxLength={200} value={book.title} onChange={(e) => change({ title: e.target.value })} /></label>
            <label className="field">Author<input maxLength={200} value={book.author ?? ""} onChange={(e) => change({ author: e.target.value })} /></label>
            <label className="field">Language
              <select value={book.language} onChange={(e) => change({ language: e.target.value })}>
                {Object.entries(LANGUAGES).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
              </select>
            </label>
            {book.status === "finished" && (
              <>
                <label className="field">What did you take from it? (optional)
                  <textarea rows={3} maxLength={2000} value={book.takeaway ?? ""} onChange={(e) => change({ takeaway: e.target.value })} />
                </label>
                <Mic onText={(t) => change({ takeaway: [book.takeaway, t].filter(Boolean).join(" ") })} />
              </>
            )}
            {message && <p className="note" role="status">{message}</p>}
            <button className="btn">Save changes</button>
          </form>

          {saved === "finished" && (
            <Link href={`/journey/${id}/wrapped`} className="wrap-tile year book-wrap">
              <span><strong>Book wrap</strong><small>Your time with this book, to look back on and share</small></span>
              <Icon name="chevron" />
            </Link>
          )}

          <Recap title={`Recap of ${book.title}`} lineCount={lines.length} bookId={id} />

          <h2 className="label">{lines.length} saved {lines.length === 1 ? "line" : "lines"}</h2>
          <ul className="lines">{lines.map((l) => <LineCard key={l.id} line={l} />)}</ul>
          <button className="chip" onClick={remove}>Delete this book</button>
        </>
      )}
    </main>
  );
}
