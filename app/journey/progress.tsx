"use client";

import Link from "next/link";
import { streak, today } from "@/lib/books";
import { Data, Kind, WEEKLY_GOAL, addDays, badges, level, periodOf, weekStart, wrap } from "@/lib/journey";
import { drawBadge } from "@/lib/share-image";
import { Icon, icons } from "../action";
import ShareButton from "../share-button";
import Recommend from "./recommend";

// Level, streak, what to read next, wraps and badges.
export default function Progress({ data }: { data: Data }) {
  const now = today();
  const points = wrap(data, { from: "0000-01-01", to: "9999-12-31" }).points;
  const rank = level(points);
  const run = streak(data.readDays, now);
  const monday = weekStart(now);
  const week = ["M", "T", "W", "T", "F", "S", "S"].map((letter, i) => ({ letter, day: addDays(monday, i) }));
  const read = week.filter((d) => data.readDays.includes(d.day)).length;
  const left = WEEKLY_GOAL - read;

  return (
    <div className="progress-list">
      <section className="level stack">
        <div className="between"><strong>{rank.name}</strong><span>Level {rank.number}</span></div>
        <progress aria-label="Progress to the next level" max={100} value={rank.percent} />
        <p>{rank.next ? `${points} of ${rank.next.at} points to ${rank.next.name}` : `${points} points. Top level reached.`}</p>
      </section>

      <section className="card stack">
        <h2 className="streak"><Icon name="flame" /> {run}-day streak</h2>
        <ol className="week-dots">
          {week.map((d) => {
            const done = data.readDays.includes(d.day);
            return (
              <li key={d.day}>
                <span className={done ? "done" : ""} aria-label={done ? "read" : "not read"}>{done && <Icon name="copied" />}</span>
                {d.letter}
              </li>
            );
          })}
        </ol>
        <p className="hint">Weekly goal: {read} of {WEEKLY_GOAL} days. {left > 0 ? `${left} more for 50 bonus points.` : "Done, 50 bonus points earned."}</p>
      </section>

      <Recommend data={data} />

      <h2>Your wraps</h2>
      <WrapTile kind="week" title="Weekly wrap" now={now} />
      <WrapTile kind="month" title="Monthly wrap" now={now} />
      <WrapTile kind="year" title="Year in books" now={now} />

      <h2>Badges</h2>
      <ul className="badges">
        {badges(data).map((b) => {
          const face = <><span><Icon name={b.icon} /></span>{b.name}</>;
          return (
            <li key={b.name} className={b.earned ? "" : "off"}>
              {b.earned ? (
                <ShareButton text={`I earned the ${b.name} badge on Kitaab Club`} source="" label={`Share the ${b.name} badge`} className="badge-button" draw={() => drawBadge(icons[b.icon], b.name, b.how)}>
                  {face}
                </ShareButton>
              ) : <>{face}<small>{b.how}</small></>}
            </li>
          );
        })}
      </ul>
      <p className="hint">Tap a badge you have earned to share it.</p>
    </div>
  );
}

// The week is always open; the month and year open near their end.
function WrapTile({ kind, title, now }: { kind: Kind; title: string; now: string }) {
  const period = periodOf(kind, now);
  const open = now >= period.opens;
  const opens = new Date(period.opens + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
  const words = <span><strong>{title}</strong><small>{open ? period.label : `${period.label} · opens ${opens}`}</small></span>;
  return open
    ? <Link className={`wrap-tile ${kind}`} href={`/journey/wrapped/${kind}`}>{words}<Icon name="chevron" /></Link>
    : <div className={`wrap-tile ${kind} locked`}>{words}<Icon name="lock" /></div>;
}
