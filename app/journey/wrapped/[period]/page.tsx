"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { LANGUAGES, cite, today } from "@/lib/books";
import { Data, Period, periodOf, wrap } from "@/lib/journey";
import { Icon } from "../../../action";
import Story, { Slide, Stats, plural } from "../../story";
import { useJourney } from "../../use-journey";

const TITLES = { week: "Your week", month: "Your month", year: "Your year" };

export default function Wrapped() {
  const { period: kind } = useParams<{ period: string }>();
  const { data, error } = useJourney();
  if (kind !== "week" && kind !== "month" && kind !== "year") return <main className="page narrow"><p>There is no such wrap.</p><Link href="/journey">Back to Journey</Link></main>;
  if (!data) return <main className="page narrow"><p className="hint" role="status">{error || "Loading…"}</p></main>;
  const period = periodOf(kind, today());
  if (today() < period.opens) return <main className="page narrow"><p>This wrap is not open yet.</p><Link href="/journey">Back to Journey</Link></main>;
  return <PeriodStory data={data} period={period} />;
}

function PeriodStory({ data, period }: { data: Data; period: Period }) {
  const [picked, setPicked] = useState("");
  return <Story slides={build(data, period, wrap(data, period), picked, setPicked)} />;
}

// A week is one screen; a month and a year are a few.
function build(data: Data, period: Period, s: ReturnType<typeof wrap>, picked: string, pick: (id: string) => void): Slide[] {
  const kicker = `${TITLES[period.kind]} · ${period.label}`;
  const source = `${TITLES[period.kind].replace("Your", "My")} on Kitaab Club, ${period.label}`;
  const tone = period.kind === "week" ? "yellow" : period.kind === "month" ? "green" : "red";
  if (!s.lines.length && !s.days) return [{ tone, kicker, body: <p className="big-text">Nothing saved or read in this time. Save a line and it will show up here.</p> }];

  const numbers: Slide = {
    tone, kicker,
    body: <>
      <p><span className="huge">{period.kind === "week" ? s.days : s.lines.length}</span>
        <span className="big-text">{period.kind === "week" ? (s.days === 1 ? "day you read" : "days you read") : (s.lines.length === 1 ? "line you kept" : "lines you kept")}</span></p>
      {s.languages.length > 0 && <p className="big-text">From {plural(s.books, "book")}, in {s.languages.map((l) => LANGUAGES[l]).join(" and ")}.</p>}
      <Stats items={period.kind === "week"
        ? [[s.lines.length, "lines saved"], [s.streak, "best streak"], [`+${s.points}`, "points"], [s.busiestDay || "–", "busiest day"]]
        : [[s.days, s.days === 1 ? "day read" : "days read"], [s.streak, "best streak"], [s.finished, s.finished === 1 ? "book finished" : "books finished"], period.kind === "year" ? [s.busiestMonth || "–", "biggest month"] : [s.busiestDay || "–", "busiest day"]]} />
    </>,
    share: { text: `${plural(s.lines.length, "line")} saved\n${plural(s.days, "day")} read${s.finished ? `\n${plural(s.finished, "book")} finished` : ""}`, source },
  };
  if (period.kind === "week") return [numbers];

  const slides = [numbers];
  if (s.tags.length) slides.push({
    tone: "green", kicker,
    body: <>
      <p className="big-text">You kept coming back to</p>
      <p className="theme">{s.tags[0][0]}</p>
      {s.tags.map(([tag, n]) => <label key={tag} className="rank"><span>{tag}</span><span>{plural(n, "line")}</span><progress max={s.tags[0][1]} value={n} /></label>)}
    </>,
    share: { text: `I kept coming back to ${s.tags.map(([t]) => t).join(", ")}`, source },
  });
  if (s.topBook) slides.push({
    tone: "blue", kicker: period.kind === "year" ? "Your book of the year" : "Your book of the month",
    body: <>
      <div className="big-cover"><strong>{s.topBook.book.title}</strong><span>{s.topBook.book.author}</span></div>
      <p className="big-text">You saved {plural(s.topBook.lines, "line")} from it.</p>
    </>,
    share: { text: s.topBook.book.title + (s.topBook.book.author ? `\nby ${s.topBook.book.author}` : ""), source },
  });
  if (s.readerType) slides.push({
    tone: "ink", kicker: "Your reader type",
    body: <div className="centred">
      <span className="medal"><Icon name="flame" /></span>
      <p className="theme">{s.readerType.name}</p>
      <p className="big-text">{s.readerType.tag} led the way: {s.readerType.lines} of your {plural(s.lines.length, "line")}.</p>
    </div>,
    share: { text: `My reader type: ${s.readerType.name}`, source },
  });

  // The reader chooses their own favourite; the newest line is offered first.
  const line = s.lines.find((l) => l.id === picked) ?? s.lines[0];
  if (line) {
    const book = data.books.find((b) => b.id === line.book_id) ?? null;
    const from = cite({ page: line.page, books: book });
    slides.push({
      tone: "yellow", kicker: `Your line of the ${period.kind}`,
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
  return slides;
}
