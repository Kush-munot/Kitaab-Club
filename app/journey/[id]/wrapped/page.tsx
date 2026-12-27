"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { cite } from "@/lib/books";
import { Data, JourneyBook, bookWrap } from "@/lib/journey";
import Story, { Slide, Stats, plural } from "../../story";
import { useJourney } from "../../use-journey";

export default function BookWrapped() {
  const { id } = useParams<{ id: string }>();
  const { data, error } = useJourney();
  if (!data) return <main className="page narrow"><p className="hint" role="status">{error || "Loading…"}</p></main>;
  const book = data.books.find((b) => b.id === id);
  if (book?.status !== "finished" || !book.finished_on) return <main className="page narrow"><p>A book wrap opens once the book is finished.</p><Link href="/journey#books">Back to Journey</Link></main>;
  return <BookStory data={data} book={book} />;
}

function BookStory({ data, book }: { data: Data; book: JourneyBook }) {
  const [picked, setPicked] = useState("");
  return <Story slides={build(data, book, picked, setPicked)} close={`/journey/${book.id}`} />;
}

function build(data: Data, book: JourneyBook, picked: string, pick: (id: string) => void): Slide[] {
  const s = bookWrap(data, book);
  const named = book.title + (book.author ? `\nby ${book.author}` : "");
  const source = `Finished ${s.finishedOn}`;

  const slides: Slide[] = [{
    tone: "red", kicker: "You finished a book",
    body: <>
      <div className="big-cover"><strong>{book.title}</strong><span>{book.author}</span></div>
      <p className="big-text">{s.length ? `${plural(s.length, "day")}, cover to cover.` : source}</p>
    </>,
    share: { text: `I finished\n${named}`, source },
  }];

  if (s.lines.length || s.days) slides.push({
    tone: "green", kicker: book.title,
    body: <>
      <p><span className="huge">{s.lines.length}</span><span className="big-text">{s.lines.length === 1 ? "line you kept" : "lines you kept"}</span></p>
      {s.length > 0 && <Stats items={[[s.days, s.days === 1 ? "day you read" : "days you read"], [s.length, "days from start to finish"]]} />}
      <p className="big-text">Finished on {s.finishedOn}.</p>
    </>,
    share: { text: `${named}\n${plural(s.lines.length, "line")} saved`, source },
  });

  if (s.tags.length) slides.push({
    tone: "blue", kicker: book.title,
    body: <>
      <p className="big-text">What stayed with you</p>
      <p className="theme">{s.tags[0][0]}</p>
      {s.tags.map(([tag, n]) => <label key={tag} className="rank"><span>{tag}</span><span>{plural(n, "line")}</span><progress max={s.tags[0][1]} value={n} /></label>)}
    </>,
    share: { text: `${named}\nWhat stayed with me: ${s.tags.map(([t]) => t).join(", ")}`, source },
  });

  // The reader chooses their own favourite; the newest line is offered first.
  const line = s.lines.find((l) => l.id === picked) ?? s.lines[0];
  if (line) {
    const from = cite({ page: line.page, books: book });
    slides.push({
      tone: "yellow", kicker: "Your line from this book",
      body: <div className="card stack">
        <p className="quote" dir="auto">{line.body}</p>
        <p className="hint">{from}</p>
        {s.lines.length > 1 && (
          <label className="field">Choose your favourite
            <select value={line.id} onChange={(e) => pick(e.target.value)}>
              {s.lines.map((l) => <option key={l.id} value={l.id}>{l.body.slice(0, 60)}</option>)}
            </select>
          </label>
        )}
      </div>,
      share: { text: line.body, source: from },
    });
  }

  if (book.takeaway) slides.push({
    tone: "ink", kicker: "What you took from it",
    body: <div className="card"><p className="quote" dir="auto">{book.takeaway}</p></div>,
    share: { text: book.takeaway, source: `My takeaway from ${book.title}` },
  });

  return slides;
}
