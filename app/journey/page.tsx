"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { LANGUAGES, streak, today } from "@/lib/books";
import { createClient } from "@/lib/supabase/client";
import Recap from "./recap";

type Book = { id: string; title: string; status: string; started_on: string; finished_on: string | null; takeaway: string | null };
type Data = { books: Book[]; lineDays: string[]; readDays: string[] };
type Event = { date: string; text: string; href?: string; detail?: string | null };

const indiaDay = (at: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(at));
const monthName = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });

export default function Journey() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [recap, setRecap] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const supabase = createClient();
    Promise.all([
      supabase.from("books").select("id, title, status, started_on, finished_on, takeaway"),
      supabase.from("lines").select("created_at").limit(1000),
      supabase.from("reading_days").select("day").order("day", { ascending: false }).limit(1000),
    ]).then(([books, lines, days]) => {
      if (books.error || lines.error || days.error) return setError("Could not load your journey. Reload to try again.");
      setData({ books: books.data, lineDays: lines.data.map((l) => indiaDay(l.created_at)), readDays: days.data.map((d) => d.day) });
    });
  }, [version]);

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
    setError("");
    setVersion((v) => v + 1);
  }

  const events: Event[] = [];
  const months: Record<string, number> = {};
  if (data) {
    for (const b of data.books) {
      events.push({ date: b.started_on, text: `Started ${b.title}`, href: `/journey/${b.id}` });
      if (b.status === "finished" && b.finished_on) events.push({ date: b.finished_on, text: `Finished ${b.title}`, href: `/journey/${b.id}`, detail: b.takeaway });
    }
    for (const day of data.lineDays) months[day.slice(0, 7)] = (months[day.slice(0, 7)] ?? 0) + 1;
    for (const day of data.readDays) {
      const run = streak(data.readDays.filter((d) => d <= day), day);
      if (run === 7 || run === 30 || run === 100) events.push({ date: day, text: `${run}-day streak` });
    }
  }
  const allMonths = [...new Set([...events.map((e) => e.date.slice(0, 7)), ...Object.keys(months)])].sort().reverse();
  const best = data ? Math.max(0, ...data.readDays.map((d) => streak(data.readDays.filter((x) => x <= d), d))) : 0;
  const badges = data ? [
    { name: "First Line", earned: data.lineDays.length > 0 },
    { name: "7-Day Streak", earned: best >= 7 },
    { name: "Finisher", earned: data.books.some((b) => b.status === "finished") },
  ] : [];
  const paused = data?.books.filter((b) => b.status === "paused") ?? [];

  return (
    <main className="page narrow">
      <h1>Your reading journey</h1>
      {error && <p className="note" role="alert">{error}</p>}
      {!data && !error && <p className="hint">Loading…</p>}
      {data && (
        <>
          <div className="row wrap">
            {badges.map((b) => <span key={b.name} className={b.earned ? "badge" : "badge off"}>{b.earned ? "🏅 " : ""}{b.name}</span>)}
          </div>
          {paused.length > 0 && (
            <p className="hint">Paused: {paused.map((b) => <Link key={b.id} href={`/journey/${b.id}`}>{b.title} </Link>)}</p>
          )}
          {allMonths.length === 0 && <p>Your timeline builds itself as you save lines and finish books.</p>}
          {allMonths.map((month, i) => {
            const year = month.slice(0, 4);
            const firstOfYear = allMonths[i - 1]?.slice(0, 4) !== year;
            return (
              <section key={month} className="stack">
                {firstOfYear && (
                  <div className="row wrap">
                    <h2 className="label">{year}</h2>
                    <button className="chip" aria-pressed={recap === year} onClick={() => setRecap(recap === year ? "" : year)}>Year recap</button>
                  </div>
                )}
                {firstOfYear && recap === year && <YearOrMonth data={data} period={year} title={`${year} in books`} />}
                <div className="row wrap">
                  <h2>{monthName(month)}</h2>
                  <button className="chip" aria-pressed={recap === month} onClick={() => setRecap(recap === month ? "" : month)}>Recap</button>
                </div>
                {recap === month && <YearOrMonth data={data} period={month} title={monthName(month)} />}
                <ul className="timeline">
                  {months[month] > 0 && <li>{months[month]} {months[month] === 1 ? "line" : "lines"} saved</li>}
                  {events.filter((e) => e.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date)).map((e) => (
                    <li key={e.date + e.text}>
                      {e.href ? <Link href={e.href}>{e.text}</Link> : e.text} <span className="hint">{e.date.slice(8)}</span>
                      {e.detail && <p className="hint">“{e.detail}”</p>}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}

          <details className="card">
            <summary>Add a past or current book</summary>
            <form className="stack" onSubmit={addBook}>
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
        </>
      )}
    </main>
  );
}

// Counts come from the database; only the summary text comes from the model.
function YearOrMonth({ data, period, title }: { data: Data; period: string; title: string }) {
  const inPeriod = (d: string | null) => !!d && d.startsWith(period);
  const lines = data.lineDays.filter(inPeriod).length;
  return (
    <div className="stack">
      <p className="hint">
        {data.books.filter((b) => inPeriod(b.started_on)).length} books started · {data.books.filter((b) => b.status === "finished" && inPeriod(b.finished_on)).length} finished · {data.readDays.filter(inPeriod).length} days read · {lines} lines saved
      </p>
      <Recap key={period} title={title} lineCount={lines} period={period} />
    </div>
  );
}
