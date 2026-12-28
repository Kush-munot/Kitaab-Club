"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";
import { LANGUAGES, today } from "@/lib/books";
import { Data, JourneyBook, badges, wrap } from "@/lib/journey";
import { createClient } from "@/lib/supabase/client";
import Action, { Icon } from "../action";
import Mic from "../mic";
import Cover from "./cover";
import CoverScan, { CoverDetails } from "./cover-scan";

type Props = { data: Data; onChange: () => void };

const short = (day: string) => new Date(day + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export default function Books({ data, onChange }: Props) {
  const [finishing, setFinishing] = useState<JourneyBook | null>(null);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(0); // a new key clears the cover scan's message
  const addForm = useRef<HTMLFormElement>(null);
  const router = useRouter();

  // Only what the cover gave is filled in; anything already typed stays.
  function fill(details: CoverDetails) {
    for (const [name, value] of Object.entries(details))
      if (value) (addForm.current!.elements.namedItem(name) as HTMLInputElement).value = value;
  }

  async function addBook(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const element = e.currentTarget;
    const form = new FormData(element);
    const finished = String(form.get("finished_on")) || null;
    const { error } = await createClient().from("books").insert({
      title: String(form.get("title")).trim(),
      author: String(form.get("author")).trim() || null,
      language: String(form.get("language")),
      started_on: String(form.get("started_on")) || today(),
      finished_on: finished,
      status: finished ? "finished" : "reading",
    });
    if (error) return setError("Could not add the book.");
    element.reset();
    setAdded((n) => n + 1);
    setError("");
    onChange();
  }

  const groups = [["reading", "Reading now"], ["paused", "Paused"], ["finished", "Finished"]] as const;

  return (
    <div className="progress-list">
      {data.books.length === 0 && <p>No books yet. Add one here, or save a line from a book.</p>}
      {groups.map(([status, label]) => {
        const books = data.books.filter((b) => b.status === status);
        if (!books.length) return null;
        return (
          <section key={status} className="stack">
            <h2 className="label">{label} · {books.length}</h2>
            <ul className="shelf-list">
              {books.map((book) => {
                const count = data.lines.filter((l) => l.book_id === book.id).length;
                return (
                  <li key={book.id}>
                    <Link href={`/journey/${book.id}`} className="book-link">
                      <Cover book={book} />
                      <span>
                        <strong>{book.title}</strong>
                        <small>{book.author ? `${book.author} · ` : ""}{count ? `${count} ${count === 1 ? "line" : "lines"}` : "No lines yet"}</small>
                        <small>{status === "finished" && book.finished_on ? `Finished ${short(book.finished_on)}` : `Started ${short(book.started_on)}`}</small>
                      </span>
                    </Link>
                    {status !== "finished" && <button className="chip" onClick={() => setFinishing(book)}>Mark finished</button>}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      {error && <p className="note" role="alert">{error}</p>}
      <details className="card">
        <summary>Add a past or current book</summary>
        <form ref={addForm} className="stack" onSubmit={addBook}>
          <CoverScan key={added} onFound={fill} />
          <label className="field">Title<input name="title" required pattern=".*\S.*" maxLength={200} /></label>
          <label className="field">Author (optional)<input name="author" maxLength={200} /></label>
          <label className="field">Language
            <select name="language">{Object.entries(LANGUAGES).map(([code, name]) => <option key={code} value={code}>{name}</option>)}</select>
          </label>
          <div className="dates">
            <label className="field">Started<input type="date" name="started_on" max={today()} /></label>
            <label className="field">Finished (if done)<input type="date" name="finished_on" max={today()} /></label>
          </div>
          <button className="btn">Add book</button>
        </form>
      </details>

      {finishing && <FinishSheet data={data} book={finishing} onClose={() => setFinishing(null)} onSaved={() => router.push(`/journey/${finishing.id}/wrapped`)} />}
    </div>
  );
}

function FinishSheet({ data, book, onClose, onSaved }: { data: Data; book: JourneyBook; onClose: () => void; onSaved: () => void }) {
  const [takeaway, setTakeaway] = useState(book.takeaway ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  // Focus the sheet, not the text box, so a phone keyboard does not cover it.
  useEffect(() => { dialog.current!.showModal(); dialog.current!.focus(); }, []);

  // What saving would add, worked out the same way the Progress tab counts it.
  const after: Data = { ...data, books: data.books.map((b) => (b.id === book.id ? { ...b, status: "finished", finished_on: today() } : b)) };
  const all = { from: "0000-01-01", to: "9999-12-31" };
  const points = wrap(after, all).points - wrap(data, all).points;
  const had = new Set(badges(data).filter((b) => b.earned).map((b) => b.name));
  const unlocked = badges(after).filter((b) => b.earned && !had.has(b.name)).map((b) => b.name);

  async function save() {
    setBusy(true);
    const { error } = await createClient().from("books")
      .update({ status: "finished", finished_on: today(), takeaway: takeaway.trim() || null }).eq("id", book.id);
    if (!error) return onSaved();
    setError("Could not save. Try again.");
    setBusy(false);
  }

  return (
    <dialog ref={dialog} className="sheet" tabIndex={-1} onClose={onClose} aria-labelledby="finish-title">
      <div className="stack">
        <div className="book-link">
          <Cover book={book} />
          <span><strong id="finish-title">You finished it</strong><small>{book.title} · today</small></span>
        </div>
        <label className="field">What did you take from it? (optional)
          <textarea rows={3} maxLength={2000} value={takeaway} onChange={(e) => setTakeaway(e.target.value)} />
        </label>
        <p className="unlock">
          <Icon name="book" />
          {unlocked.length ? `Unlocks the ${unlocked.join(" and ")} badge and ${points} points` : `Earns ${points} points`}
        </p>
        {error && <p className="note" role="alert">{error}</p>}
        <div className="actions spread sheet-actions">
          <Mic action onText={(t) => setTakeaway((old) => [old, t].filter(Boolean).join(" "))} />
          <Action icon="copied" label={busy ? "Saving…" : "Save"} className="primary" disabled={busy} onClick={save} />
          <Action icon="later" label="Not yet" onClick={() => dialog.current!.close()} />
        </div>
      </div>
    </dialog>
  );
}
