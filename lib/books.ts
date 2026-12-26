export const TAGS = [
  "courage", "work", "love", "hope", "loss", "self", "wisdom", "faith",
  "friendship", "family", "change", "patience", "creativity", "nature", "humour",
];

export const LANGUAGES: Record<string, string> = { "en-IN": "English", "hi-IN": "Hindi", "sa-IN": "Sanskrit" };

export type Book = { id: string; title: string; language: string };
export type Line = {
  id: string; book_id: string; body: string; page: string | null; note: string | null;
  tags: string[]; created_at: string; books: { title: string; author: string | null; language: string } | null;
};

export const LINE_COLUMNS = "id, book_id, body, page, note, tags, created_at, books(title, author, language)";

export const TRANSLATE_TO: Record<string, string> = {
  "en-IN": "English", "hi-IN": "Hindi", "bn-IN": "Bengali", "gu-IN": "Gujarati", "kn-IN": "Kannada", "ml-IN": "Malayalam",
  "mr-IN": "Marathi", "od-IN": "Odia", "pa-IN": "Punjabi", "ta-IN": "Tamil", "te-IN": "Telugu",
};

// Where a line comes from. Sanskrit books are cited by chapter and verse, not page.
export function cite(line: Pick<Line, "page" | "books">) {
  const b = line.books;
  if (!b) return "";
  return b.title + (b.author ? ` by ${b.author}` : "") + (line.page ? `, ${b.language === "sa-IN" ? "" : "p. "}${line.page}` : "");
}

export async function ai<T>(body: object): Promise<T> {
  const reply = await fetch("/api/ai", { method: "POST", body: JSON.stringify(body) }).then((r) => r.json()).catch(() => ({ error: "No connection." }));
  if (reply.error) throw new Error(reply.error);
  return reply as T;
}

// Today's date in India, as YYYY-MM-DD.
export function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

// Days read in the current run. One missed day in any 7 is forgiven (the streak freeze),
// and today not being marked yet does not break it.
export function streak(days: string[], now = today()) {
  const read = new Set(days);
  const day = new Date(now + "T00:00:00Z");
  if (!read.has(now)) day.setUTCDate(day.getUTCDate() - 1);
  let count = 0, sinceFreeze = 7;
  for (;;) {
    if (read.has(day.toISOString().slice(0, 10))) count++;
    else {
      const before = new Date(day.getTime() - 86_400_000).toISOString().slice(0, 10);
      if (sinceFreeze < 7 || !read.has(before)) return count;
      sinceFreeze = 0;
    }
    sinceFreeze++;
    day.setUTCDate(day.getUTCDate() - 1);
  }
}
