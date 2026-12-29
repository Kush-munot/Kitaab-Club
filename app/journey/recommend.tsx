"use client";

import { useEffect, useRef, useState } from "react";
import type { Data } from "@/lib/journey";
import { Found, booksAbout, bookUrl, coverUrl, description, plain } from "@/lib/open-library";

const NEEDS = 3;
const THEMES = 5;

type Pick = Found & { lineId: string | null };
type Result = { picks: Pick[]; summaries: Record<string, string> | null };

// Kept while the app is open, so changing tabs does not search again. Tied to the newest line, so it is
// dropped when a line is saved or someone else signs in.
let kept: { line: string; result: Result } | null = null;

async function post<T>(body: object, signal: AbortSignal): Promise<T> {
  const res = await fetch("/api/recommend", { method: "POST", body: JSON.stringify(body), signal });
  const reply = await res.json().catch(() => null);
  if (!res.ok || !reply) throw new Error(reply?.error ?? "No connection.");
  return reply as T;
}

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

// "What should I read next?": the themes on the reader's lines find books, and Sarvam picks three.
export default function Recommend({ data }: { data: Data }) {
  const newest = data.lines[0]?.id ?? "";
  const saved = kept?.line === newest ? kept.result : null;
  const [stage, setStage] = useState<"idle" | "search" | "rank" | "done">(saved ? "done" : "idle");
  const [themes, setThemes] = useState<string[]>([]);
  const [searched, setSearched] = useState(0);
  const [pool, setPool] = useState<Found[]>([]);
  const [chosen, setChosen] = useState<string[]>([]);
  const [result, setResult] = useState<Result | null>(saved);
  const [error, setError] = useState("");
  const running = useRef<AbortController | null>(null);

  useEffect(() => () => running.current?.abort(), []);

  async function start() {
    const counts = new Map<string, number>();
    for (const tag of data.lines.flatMap((l) => l.tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
    const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, THEMES).map(([tag]) => tag);
    if (!top.length) return setError("Your lines have no themes yet. Add themes to a few lines first.");

    const control = new AbortController();
    running.current = control;
    const { signal } = control;
    setThemes(top); setSearched(0); setPool([]); setChosen([]); setResult(null); setError(""); setStage("search");

    try {
      const owned = new Set(data.books.map((b) => plain(b.title)));
      const lists: Found[][] = [];
      // One from each theme in turn, so that no theme crowds out the rest.
      const mix = () => {
        const books = new Map<string, Found>();
        for (let i = 0; i < 10; i++) {
          for (const book of lists.map((list) => list[i])) {
            if (book && !owned.has(plain(book.title)) && !books.has(plain(book.title))) books.set(plain(book.title), book);
          }
        }
        return [...books.values()].slice(0, 20);
      };
      for (const theme of top) {
        lists.push(await booksAbout(theme, signal));
        setSearched(lists.length);
        setPool(mix());
      }
      const books = mix();
      if (!books.length) throw new Error("Nothing new to suggest yet. Save lines from more books.");

      setStage("rank");
      const { picks } = await post<{ picks: { id: string; lineId: string | null }[] }>({
        action: "rank",
        books: books.map((b) => ({ id: b.id, title: b.title, author: b.author, about: `Subjects: ${b.subjects.join(", ")}` })),
      }, signal);
      setChosen(picks.map((p) => p.id));
      await pause(1400);
      if (signal.aborted) return;

      const full = picks.flatMap((p) => {
        const book = books.find((b) => b.id === p.id);
        return book ? [{ ...book, lineId: p.lineId }] : [];
      });
      setResult({ picks: full, summaries: null });
      setStage("done");

      // The books show at once; their summaries follow.
      const about = await Promise.all(full.map(async (b) => ({ id: b.id, title: b.title, about: await description(b.id, signal) })));
      const { summaries } = await post<{ summaries: Record<string, string> }>({ action: "summarise", books: about }, signal)
        .catch(() => ({ summaries: {} as Record<string, string> }));
      if (signal.aborted) return;
      const done = { picks: full, summaries };
      kept = { line: newest, result: done };
      setResult(done);
    } catch (e) {
      if (signal.aborted) return;
      setError(e instanceof Error && e.message !== "Failed to fetch" ? e.message : "No connection. Try again.");
      setStage("idle");
    }
  }

  const waiting = stage === "search" || stage === "rank";
  const ready = data.lines.length >= NEEDS;

  return (
    <section className={`next-read ${stage}`} aria-labelledby="next-read-title">
      <h2 id="next-read-title">What should I read next?</h2>

      {stage === "idle" && (
        <>
          <div className="fan" aria-hidden="true"><span /><span /><span>?</span></div>
          <p>{ready ? "Three books, picked from what you like to highlight." : `Save ${NEEDS - data.lines.length} more ${NEEDS - data.lines.length === 1 ? "line" : "lines"} to unlock this.`}</p>
          <button type="button" className="btn" disabled={!ready} onClick={start}>Find my next book</button>
        </>
      )}

      {waiting && (
        <>
          <p className="next-step" role="status">
            {stage === "search" ? "Looking through books about your themes…" : chosen.length ? "Found your three!" : `Found ${pool.length} books. Picking 3 for you…`}
          </p>
          <ul className="themes">
            {themes.map((theme, i) => <li key={theme} className={i < searched ? "found" : i === searched ? "looking" : ""}>{theme}</li>)}
          </ul>
          <Shelf books={pool} chosen={chosen} sorting={stage === "rank" && !chosen.length} />
          <Meanwhile data={data} />
        </>
      )}

      {stage === "done" && result && (
        <>
          <p className="next-step">Tap a card to turn it over.</p>
          <ol className="picks">
            {result.picks.map((book, i) => (
              <Reveal key={book.id} book={book} number={i + 1} summary={result.summaries ? result.summaries[book.id] ?? "" : null}
                line={data.lines.find((l) => l.id === book.lineId)?.body} />
            ))}
          </ol>
          <button type="button" className="chip" disabled={!result.summaries} onClick={start}>Search again</button>
          <p className="hint">Book details from <a href="https://openlibrary.org" target="_blank" rel="noreferrer">Open Library</a>.</p>
        </>
      )}

      {error && <p className="note" role="alert">{error}</p>}
    </section>
  );
}

function Cover({ book }: { book: Found }) {
  const [broken, setBroken] = useState(false);
  return book.cover && !broken
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={coverUrl(book.cover)} alt="" onError={() => setBroken(true)} />
    : <span className="no-cover">{book.title}</span>;
}

// The books as they are found. Tapping one shows its name while Sarvam is choosing.
function Shelf({ books, chosen, sorting }: { books: Found[]; chosen: string[]; sorting: boolean }) {
  const [peek, setPeek] = useState<Found | null>(null);
  return (
    <>
      <ul className={`found-shelf${sorting ? " sorting" : ""}${chosen.length ? " picked" : ""}`}>
        {books.map((book, i) => (
          <li key={book.id} className={chosen.includes(book.id) ? "chosen" : ""} style={{ animationDelay: `${(i % 10) * 70}ms` }}>
            <button type="button" aria-label={book.title} aria-pressed={peek?.id === book.id} style={{ animationDelay: `${i * 90}ms` }} onClick={() => setPeek(book)}>
              <Cover book={book} />
            </button>
          </li>
        ))}
      </ul>
      <p className="hint peek">{peek ? `${peek.title}${peek.author ? ` by ${peek.author}` : ""}` : books.length ? "Tap a cover to peek." : ""}</p>
    </>
  );
}

// Something to read while waiting: the reader's own lines.
function Meanwhile({ data }: { data: Data }) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => setAt((n) => n + 1), 5000);
    return () => clearTimeout(timer);
  }, [at]);
  const line = data.lines[at % data.lines.length];
  const book = data.books.find((b) => b.id === line.book_id);
  return (
    <button type="button" className="meanwhile" onClick={() => setAt(at + 1)}>
      <small>Meanwhile, something you liked</small>
      <span key={at}>“{line.body}”</span>
      <small>{book?.title}{data.lines.length > 1 ? " · tap for another" : ""}</small>
    </button>
  );
}

// A card face down until tapped.
function Reveal({ book, number, summary, line }: { book: Found; number: number; summary: string | null; line?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <li className={open ? "open" : ""} style={{ animationDelay: `${(number - 1) * 180}ms` }}>
      {!open ? (
        <button type="button" className="face-down" onClick={() => setOpen(true)}>
          <strong>{number}</strong>
          <span>Tap to reveal</span>
        </button>
      ) : (
        <article className="face-up">
          <div className="pick-head">
            <span className="pick-cover"><Cover book={book} /></span>
            <span><strong>{book.title}</strong>{book.author && <small>{book.author}</small>}<a href={bookUrl(book.id)} target="_blank" rel="noreferrer">About this book</a></span>
          </div>
          {summary === null && <p className="shimmer" role="status"><span className="visually-hidden">Writing a summary</span></p>}
          {summary && <p>{summary} <small>Summary by AI</small></p>}
          {line && <blockquote><small>Because you saved</small>“{line}”</blockquote>}
        </article>
      )}
    </li>
  );
}
