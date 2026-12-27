// Points, levels, badges and wrap figures. All counted from saved data, never by the model.
import { streak } from "./books";

export type JourneyBook = {
  id: string; title: string; author: string | null; language: string; status: string;
  started_on: string; finished_on: string | null; takeaway: string | null; colour: number;
};
export type JourneyLine = { id: string; book_id: string; body: string; page: string | null; tags: string[]; created_at: string };
export type Data = { books: JourneyBook[]; lines: JourneyLine[]; readDays: string[] };
export type Kind = "week" | "month" | "year";
export type Period = { kind: Kind; from: string; to: string; label: string; opens: string };

export const WEEKLY_GOAL = 5;
const POINTS = { line: 10, day: 5, finish: 50, goal: 50 };
const LEVELS: [number, string][] = [[0, "Naya Paathak"], [100, "Panna Premi"], [250, "Kitaabi Keeda"], [500, "Granth Guru"], [1000, "Gyaan Sagar"]];
const READER_TYPES: Record<string, string> = {
  courage: "The Brave Heart", work: "The Builder", love: "The Romantic", hope: "The Optimist", loss: "The Deep Feeler",
  self: "The Seeker", wisdom: "The Sage", faith: "The Believer", friendship: "The Companion", family: "The Homebody",
  change: "The Shape-shifter", patience: "The Still Water", creativity: "The Maker", nature: "The Wanderer", humour: "The Wit",
};

export function addDays(day: string, n: number) {
  const d = new Date(day + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const india = (at: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", ...options }).format(new Date(at));
export const dayOf = (at: string) => india(at, {});

const named = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Date(day + "T00:00:00Z").toLocaleDateString("en-IN", { timeZone: "UTC", ...options });

// Weeks run Monday to Sunday.
export const weekStart = (day: string) => addDays(day, -((new Date(day + "T00:00:00Z").getUTCDay() + 6) % 7));

export function periodOf(kind: Kind, day: string): Period {
  if (kind === "week") {
    const from = weekStart(day), to = addDays(from, 6);
    const short = { day: "numeric", month: "short" } as const;
    return { kind, from, to, label: `${named(from, short)} to ${named(to, short)}`, opens: from };
  }
  if (kind === "month") {
    const month = day.slice(0, 7), from = `${month}-01`;
    const to = addDays(`${addDays(from, 31).slice(0, 7)}-01`, -1);
    return { kind, from, to, label: named(from, { month: "long", year: "numeric" }), opens: `${month}-25` };
  }
  const year = day.slice(0, 4);
  return { kind, from: `${year}-01-01`, to: `${year}-12-31`, label: year, opens: `${year}-12-18` };
}

function counted<T>(items: T[]) {
  const map = new Map<T, number>();
  for (const item of items) map.set(item, (map.get(item) ?? 0) + 1);
  return [...map].sort((a, b) => b[1] - a[1]);
}

export function bestStreak(days: string[]) {
  return Math.max(0, ...days.map((d) => streak(days.filter((x) => x <= d), d)));
}

const goalsMet = (days: string[]) => counted(days.map(weekStart)).filter(([, n]) => n >= WEEKLY_GOAL).length;

export function wrap(data: Data, { from, to }: Pick<Period, "from" | "to">) {
  const inside = (d: string | null) => !!d && d >= from && d <= to;
  const lines = data.lines.filter((l) => inside(dayOf(l.created_at)));
  const days = data.readDays.filter(inside);
  const finished = data.books.filter((b) => b.status === "finished" && inside(b.finished_on)).length;
  const tags = counted(lines.flatMap((l) => l.tags)).slice(0, 3);
  const top = counted(lines.map((l) => l.book_id))[0];
  const dates = lines.map((l) => dayOf(l.created_at));
  const busiestDay = counted(dates.map((d) => named(d, { weekday: "long" })))[0]?.[0] ?? "";
  const busiestMonth = counted(dates.map((d) => named(d, { month: "long" })))[0]?.[0] ?? "";
  const languages = [...new Set(lines.map((l) => data.books.find((b) => b.id === l.book_id)?.language).filter(Boolean))] as string[];
  return {
    lines, days: days.length, finished, tags, languages, busiestDay, busiestMonth,
    books: new Set(lines.map((l) => l.book_id)).size,
    streak: bestStreak(days),
    topBook: top ? { book: data.books.find((b) => b.id === top[0])!, lines: top[1] } : null,
    readerType: tags[0] ? { name: READER_TYPES[tags[0][0]] ?? "The Reader", tag: tags[0][0], lines: tags[0][1] } : null,
    points: lines.length * POINTS.line + days.length * POINTS.day + finished * POINTS.finish + goalsMet(days) * POINTS.goal,
  };
}

// One finished book. Days are not logged per book, so these are the days read between its two dates.
export function bookWrap(data: Data, book: JourneyBook) {
  const lines = data.lines.filter((l) => l.book_id === book.id);
  const end = book.finished_on!;
  // A past book added later can carry a start date after its finish date: no length is claimed then.
  const length = book.started_on < end ? (Date.parse(end) - Date.parse(book.started_on)) / 86_400_000 + 1 : 0;
  return {
    lines, length,
    days: length ? data.readDays.filter((d) => d >= book.started_on && d <= end).length : 0,
    tags: counted(lines.flatMap((l) => l.tags)).slice(0, 3),
    finishedOn: named(end, { day: "numeric", month: "long", year: "numeric" }),
  };
}

export function level(points: number) {
  const i = LEVELS.filter(([at]) => points >= at).length - 1;
  const [from, name] = LEVELS[i];
  const next = LEVELS[i + 1];
  return {
    number: i + 1, name, next: next ? { name: next[1], at: next[0] } : null,
    percent: next ? Math.round(((points - from) / (next[0] - from)) * 100) : 100,
  };
}

// Each badge with the day it was earned, or null.
export function badges(data: Data) {
  const lines = [...data.lines].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const days = [...data.readDays].sort();
  const finished = data.books.filter((b) => b.status === "finished" && b.finished_on).map((b) => b.finished_on!).sort();
  const lineDay = (line?: JourneyLine) => (line ? dayOf(line.created_at) : null);
  const streakDay = (n: number) => days.find((d) => streak(days.filter((x) => x <= d), d) >= n) ?? null;
  const night = lines.find((l) => {
    const hour = Number(india(l.created_at, { hour: "2-digit", hourCycle: "h23" }));
    return hour >= 22 || hour < 4;
  });
  const languages = new Set<string>();
  const second = lines.find((l) => {
    const language = data.books.find((b) => b.id === l.book_id)?.language;
    if (language) languages.add(language);
    return languages.size >= 2;
  });
  return ([
    { name: "First Line", icon: "quote", how: "Save a line", on: lineDay(lines[0]) },
    { name: "7 days", icon: "flame", how: "Read 7 days in a row", on: streakDay(7) },
    { name: "Finisher", icon: "book", how: "Finish a book", on: finished[0] ?? null },
    { name: "Night Owl", icon: "moon", how: "Save a line after 10 pm", on: lineDay(night) },
    { name: "30 days", icon: "flame", how: "Read 30 days in a row", on: streakDay(30) },
    { name: "100 lines", icon: "quote", how: "Save 100 lines", on: lineDay(lines[99]) },
    { name: "5 books", icon: "book", how: "Finish 5 books", on: finished[4] ?? null },
    { name: "Polyglot", icon: "star", how: "Save lines in 2 languages", on: lineDay(second) },
  ] as const).map((b) => ({ ...b, earned: b.on !== null }));
}
