"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LANGUAGES, LINE_COLUMNS, Line } from "@/lib/books";
import { createClient } from "@/lib/supabase/client";
import LineCard from "../line-card";
import Export from "./export";

export default function Library() {
  const [lines, setLines] = useState<Line[] | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState("");
  const [book, setBook] = useState("");
  const [language, setLanguage] = useState("");

  useEffect(() => {
    createClient().from("lines").select(LINE_COLUMNS).order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setError("Could not load your lines. Reload to try again.");
        else setLines(data as unknown as Line[]);
      });
  }, []);

  async function remove(id: string) {
    if (!confirm("Delete this line? This cannot be undone.")) return;
    const { error } = await createClient().from("lines").delete().eq("id", id);
    if (error) return setError("Could not delete. Try again.");
    setLines((l) => l!.filter((x) => x.id !== id));
  }

  // Search runs over the loaded rows and uses no AI model.
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = (lines ?? []).filter((l) => {
    const all = `${l.body} ${l.note ?? ""} ${l.books?.title ?? ""} ${l.books?.author ?? ""} ${l.tags.join(" ")}`.toLowerCase();
    return words.every((w) => all.includes(w))
      && (!tag || l.tags.includes(tag))
      && (!book || l.book_id === book)
      && (!language || l.books?.language === language);
  });
  const books = [...new Map((lines ?? []).map((l) => [l.book_id, l.books?.title ?? ""]))];
  const tags = [...new Set((lines ?? []).flatMap((l) => l.tags))].sort();
  const languages = [...new Set((lines ?? []).map((l) => l.books?.language ?? ""))];

  return (
    <main className="page narrow">
      <h1>Your library</h1>
      <div className="row wrap tools">
        <Link href="/library/import" className="chip file">Import old photos</Link>
        <Export />
      </div>
      {error && <p className="note" role="alert">{error}</p>}
      {!lines && !error && <p className="hint">Loading…</p>}
      {lines?.length === 0 && <p>No lines yet. <Link href="/capture">Capture your first one</Link>.</p>}
      {lines && lines.length > 0 && (
        <>
          <div className="stack">
            <input type="search" aria-label="Search" placeholder="Search words, books, tags" value={query} onChange={(e) => setQuery(e.target.value)} />
            <div className="row">
              <select aria-label="Book" value={book} onChange={(e) => setBook(e.target.value)}>
                <option value="">All books</option>
                {books.map(([id, title]) => <option key={id} value={id}>{title}</option>)}
              </select>
              <select aria-label="Language" value={language} onChange={(e) => setLanguage(e.target.value)}>
                <option value="">All languages</option>
                {languages.map((l) => <option key={l} value={l}>{LANGUAGES[l] ?? l}</option>)}
              </select>
            </div>
            <div className="row wrap">
              {tags.map((t) => (
                <button key={t} className="chip" aria-pressed={tag === t} onClick={() => setTag(tag === t ? "" : t)}>#{t}</button>
              ))}
            </div>
          </div>
          <p className="hint">{shown.length} of {lines.length} lines</p>
          <ul className="lines">
            {shown.map((l) => (
              <LineCard key={l.id} line={l} onDelete={() => remove(l.id)} onEdit={(next) => setLines((all) => all!.map((x) => (x.id === next.id ? next : x)))} />
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
