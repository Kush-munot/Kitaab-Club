// Finding books on Open Library, from the reader's browser. It needs no key. It is sent theme words and
// book IDs, never a saved line.
export type Found = { id: string; title: string; author: string; cover: number | null; subjects: string[] };

type Doc = { key: string; title: string; author_name?: string[]; cover_i?: number; subject?: string[] };

// Catalogue labels that say nothing about what a book is about.
const useful = (subject: string) => !/bestseller|best seller|language|materials|reading level|[:/=]|[^\x20-\x7e]/i.test(subject);

export const plain = (title: string) => title.toLowerCase().split(":")[0].replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();

export const coverUrl = (cover: number) => `https://covers.openlibrary.org/b/id/${cover}-M.jpg`;

export const bookUrl = (id: string) => `https://openlibrary.org/works/${id}`;

// The most shelved books under one subject.
export async function booksAbout(subject: string, signal: AbortSignal): Promise<Found[]> {
  const query = new URLSearchParams({ q: `subject:"${subject}"`, sort: "readinglog", limit: "10", fields: "key,title,author_name,cover_i,subject" });
  const res = await fetch(`https://openlibrary.org/search.json?${query}`, { signal });
  if (!res.ok) throw new Error("Open Library did not answer.");
  const { docs } = (await res.json()) as { docs: Doc[] };
  return docs.map((d) => ({
    id: d.key.replace("/works/", ""),
    title: d.title,
    author: d.author_name?.[0] ?? "",
    cover: d.cover_i ?? null,
    subjects: (d.subject ?? []).filter(useful).slice(0, 12),
  }));
}

export async function description(id: string, signal: AbortSignal) {
  const res = await fetch(`${bookUrl(id)}.json`, { signal }).catch(() => null);
  const work = res?.ok ? await res.json().catch(() => null) : null;
  const text = typeof work?.description === "string" ? work.description : work?.description?.value;
  return typeof text === "string" ? text.slice(0, 800) : "";
}
