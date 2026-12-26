"use client";

import Link from "next/link";
import { ReactNode, useState } from "react";
import { streak } from "@/lib/books";
import { Data, JourneyBook, badges, dayOf } from "@/lib/journey";
import { Icon } from "../action";
import Cover from "./cover";
import Recap from "./recap";

type Event = { date: string; icon: "quote" | "book" | "star" | "flame"; title: string; detail?: string; books?: JourneyBook[] };

const named = (day: string, options: Intl.DateTimeFormatOptions) => new Date(day + "T00:00:00Z").toLocaleDateString("en-IN", { timeZone: "UTC", ...options });
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// Built from saved rows: lines by day, books started and finished, badges and long streaks.
function eventsOf(data: Data) {
  const events: Event[] = [];
  const bookOf = (id: string) => data.books.find((b) => b.id === id);

  const byDay = new Map<string, string[]>();
  for (const line of data.lines) {
    const day = dayOf(line.created_at);
    byDay.set(day, [...(byDay.get(day) ?? []), line.book_id]);
  }
  for (const [date, ids] of byDay) {
    const titles = [...new Set(ids)].map((id) => bookOf(id)?.title).filter(Boolean);
    events.push({ date, icon: "quote", title: `Saved ${plural(ids.length, "line")}`, detail: `From ${titles.join(" and ")}` });
  }

  for (const date of new Set(data.books.map((b) => b.started_on))) {
    const books = data.books.filter((b) => b.started_on === date);
    events.push({ date, icon: "book", title: books.length === 1 ? `Started ${books[0].title}` : `Started ${books.length} books`, books });
  }
  for (const b of data.books) {
    if (b.status === "finished" && b.finished_on) events.push({ date: b.finished_on, icon: "book", title: `Finished ${b.title}`, detail: b.takeaway ? `“${b.takeaway}”` : undefined, books: [b] });
  }
  for (const badge of badges(data)) {
    if (badge.on) events.push({ date: badge.on, icon: "star", title: `Earned ${badge.name}`, detail: badge.how });
  }
  for (const date of data.readDays) {
    if (streak(data.readDays.filter((d) => d <= date), date) === 100) events.push({ date, icon: "flame", title: "100-day streak" });
  }
  return events.sort((a, b) => b.date.localeCompare(a.date));
}

export default function Timeline({ data }: { data: Data }) {
  const [recap, setRecap] = useState("");
  const events = eventsOf(data);
  const months = [...new Set(events.map((e) => e.date.slice(0, 7)))];
  if (!months.length) return <p>Your timeline builds itself as you save lines and finish books.</p>;
  const toggle = (period: string) => setRecap(recap === period ? "" : period);

  return (
    <div className="progress-list">
      {months.map((month, i) => {
        const year = month.slice(0, 4);
        const firstOfYear = months[i - 1]?.slice(0, 4) !== year;
        const name = named(`${month}-01`, { month: "long", year: "numeric" });
        const inMonth = (d: string | null) => !!d && d.startsWith(month);
        const counts: ReactNode = [
          [data.lines.filter((l) => inMonth(dayOf(l.created_at))).length, "lines"],
          [data.books.filter((b) => inMonth(b.started_on)).length, "started"],
          [data.books.filter((b) => b.status === "finished" && inMonth(b.finished_on)).length, "finished"],
        ].map(([n, word]) => <span key={word}><strong>{n}</strong> {word}</span>);
        return (
          <section key={month} className="stack">
            {firstOfYear && <button className="chip" aria-expanded={recap === year} onClick={() => toggle(year)}>Summarise {year}</button>}
            {firstOfYear && recap === year && <Summary data={data} period={year} title={`${year} in books`} />}
            <div className="month-card">
              <div className="between">
                <h2>{name}</h2>
                <button className="chip" aria-expanded={recap === month} onClick={() => toggle(month)}>Summarise</button>
              </div>
              <p>{counts}</p>
            </div>
            {recap === month && <Summary data={data} period={month} title={name} />}
            <ol className="events">
              {events.filter((e) => e.date.startsWith(month)).map((e) => (
                <li key={e.date + e.title}>
                  <span className={`dot ${e.icon === "quote" || e.icon === "star" ? "bright" : ""}`}><Icon name={e.icon} /></span>
                  <div>
                    <small>{named(e.date, { day: "numeric", month: "long" })}</small>
                    <strong>{e.title}</strong>
                    {e.detail && <small>{e.detail}</small>}
                    {e.books && (
                      <span className="covers">
                        {e.books.map((b) => <Link key={b.id} href={`/journey/${b.id}`} aria-label={b.title}><Cover book={b} /></Link>)}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

// Counts come from the database; only the summary text comes from the model.
function Summary({ data, period, title }: { data: Data; period: string; title: string }) {
  const lines = data.lines.filter((l) => dayOf(l.created_at).startsWith(period)).length;
  return <Recap key={period} title={title} lineCount={lines} period={period} auto />;
}
