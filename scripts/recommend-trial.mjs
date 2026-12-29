// Trial for docs/book-recommendations.md: is a book service's list, re-ranked by Sarvam Prism, any good?
//
//   node --env-file=.env.local scripts/recommend-trial.mjs kitaab-club-backup-YYYY-MM-DD.json [tastedive.json]
//
// TasteDive's security service refuses requests from scripts. Open the address in a browser, save the
// reply, and give that file as the second argument; no TasteDive key is needed then.
// Give the word openlibrary as the second argument to find candidates on Open Library instead (no key).
// Give the word tags to search Open Library by the themes of all saved lines, not by two books.
//
// The file is the JSON backup from Library, Export. The book service gets titles, and Open Library also authors
// and subjects, never lines. Sarvam gets saved lines, tags and the candidate books.
import { readFile } from "node:fs/promises";

const SEEDS = 2;
const LINES_SENT = 40;

const stop = (message) => { console.error(message); process.exit(1); };
const file = process.argv[2] ?? stop("Give the path of your JSON backup.");
const byTags = process.argv[3] === "tags";
const openLibrary = byTags || process.argv[3] === "openlibrary";
const saved = openLibrary ? undefined : process.argv[3];
const service = openLibrary ? "Open Library" : "TasteDive";
const tasteKey = saved || openLibrary ? "" : process.env.TASTEDIVE_API_KEY || stop("TASTEDIVE_API_KEY is missing from .env.local.");
const sarvamKey = process.env.SARVAM_API_KEY || stop("SARVAM_API_KEY is missing from .env.local.");

const { books, lines } = JSON.parse(await readFile(file, "utf8"));
const count = (id) => lines.filter((line) => line.book_id === id).length;
const seeds = [...books].sort((a, b) => count(b.id) - count(a.id)).filter((book) => count(book.id)).slice(0, SEEDS);
if (!seeds.length) stop("The backup has no saved lines.");

// The legacy docs write "Similar" and "Name"; read either capitalisation.
const get = (object, name) => object?.[Object.keys(object).find((key) => key.toLowerCase() === name)];
const plain = (title) => title.toLowerCase().split(":")[0].replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();

async function timed(label, work) {
  const from = Date.now();
  const result = await work();
  console.log(`(${label}: ${((Date.now() - from) / 1000).toFixed(1)} s)`);
  return result;
}

const owned = new Set(books.map((book) => plain(book.title)));
console.log(`Seeds: ${seeds.map((book) => `${book.title} (${count(book.id)} lines)`).join("; ")}`);

// Commas separate the items of q, so a comma inside a title has to go.
// The key travels in the address, as TasteDive requires, so the address is never printed.
async function fromTasteDive() {
  let reply;
  if (saved) reply = JSON.parse(await readFile(saved, "utf8"));
  else {
    const q = seeds.map((book) => `book:${book.title.replaceAll(",", " ")}`).join(", ");
    const query = new URLSearchParams({ q, type: "book", info: "1", limit: "20", slimit: "1", k: tasteKey });
    const res = await fetch(`https://tastedive.com/api/similar?${query}`);
    reply = await res.json().catch(() => null);
    if (!res.ok) stop(`TasteDive ${res.status}: ${get(reply ?? {}, "error") ?? "no list in the reply"}`);
  }
  const similar = get(reply ?? {}, "similar") ?? stop("TasteDive sent no list.");
  return {
    taken: (get(similar, "info") ?? []).map((item) => `${get(item, "name")} [${get(item, "type")}]`),
    found: (get(similar, "results") ?? []).map((item) => ({ name: get(item, "name"), about: get(item, "description") ?? get(item, "wteaser") ?? "" })),
  };
}

// Open Library has no "similar books", so search by each seed's subjects and author and pool the results.
// Requests go one a second, as it asks.
async function search(params) {
  await new Promise((done) => setTimeout(done, 1000));
  const query = new URLSearchParams({ fields: "title,author_name,subject", ...params });
  const res = await fetch(`https://openlibrary.org/search.json?${query}`, { headers: { "User-Agent": "book-app-trial" } });
  if (!res.ok) stop(`Open Library ${res.status}`);
  return (await res.json()).docs ?? [];
}

// Catalogue labels that say nothing about what a book is about.
const usefulSubject = (subject) => !/bestseller|best seller|language|materials|reading level|[:/=]|[^\x20-\x7e]/i.test(subject);

async function fromOpenLibrary() {
  const taken = [];
  const lists = [];
  for (const seed of seeds) {
    const [match] = await search({ q: [seed.title, seed.author].filter(Boolean).join(" "), limit: "1" });
    if (!match) { taken.push(`${seed.title}: not found`); continue; }
    const subjects = (match.subject ?? []).filter(usefulSubject).slice(0, 3);
    taken.push(`${match.title}: ${subjects.join(", ") || "no subjects"}`);
    for (const subject of subjects) lists.push(await search({ q: `subject:"${subject.replaceAll('"', "")}"`, sort: "readinglog", limit: "10" }));
    const author = match.author_name?.[0];
    if (author) lists.push(await search({ author, sort: "readinglog", limit: "4" }));
  }
  return { taken, found: pooled(lists) };
}

// The themes on the reader's lines, most used first. They are there whatever language the book is in.
async function fromTags() {
  const uses = new Map();
  for (const tag of lines.flatMap((line) => line.tags ?? [])) uses.set(tag, (uses.get(tag) ?? 0) + 1);
  const themes = [...uses].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const lists = [];
  for (const [tag] of themes) lists.push(await search({ q: `subject:"${tag}"`, sort: "readinglog", limit: "10" }));
  return { taken: themes.map(([tag, n]) => `${tag} (${n} lines)`), found: pooled(lists) };
}

// One from each list in turn, so that no subject crowds out the rest.
function pooled(lists) {
  const pool = new Map();
  for (let i = 0; i < 10; i++) {
    for (const doc of lists.map((list) => list[i]).filter(Boolean)) {
      if (owned.has(plain(doc.title)) || pool.has(plain(doc.title))) continue;
      const about = [
        doc.author_name?.length ? `By ${doc.author_name[0]}.` : "",
        `Subjects: ${(doc.subject ?? []).filter(usefulSubject).slice(0, 12).join(", ")}`,
      ].join(" ");
      pool.set(plain(doc.title), { name: doc.title, about });
    }
  }
  return [...pool.values()].slice(0, 20);
}

const { taken, found } = await timed(service, byTags ? fromTags : openLibrary ? fromOpenLibrary : fromTasteDive);

console.log(`\nWhat ${service} took your books to be:`);
for (const item of taken) console.log(`  ${item}`);

const candidates = found
  .filter((book) => book.name && !owned.has(plain(book.name)))
  .map((book) => ({ name: book.name, about: book.about.slice(0, 600) }));
if (!candidates.length) stop(`\n${service} had no new books to suggest.`);

const described = candidates.filter((book) => book.about).length;
console.log(`\n${candidates.length} new books, ${described} with a description.`);
console.log(`\n${service}'s own first 3:`);
for (const book of candidates.slice(0, 3)) console.log(`  ${book.name}`);

const recent = [...lines].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, LINES_SENT);
const themes = [...new Set(recent.flatMap((line) => line.tags ?? []))].join(", ");
const state = `Lines this reader saved from books:\n${recent.map((line) => `- ${line.body.slice(0, 300)}`).join("\n")}\nThemes: ${themes || "none"}`;

// Two wordings averaged, as lib/prism.ts does for Ask.
const WORDINGS = [
  "Would this reader, judging by the lines they saved, enjoy this book?",
  "Does this book deal with the subjects, feelings or situations in the reader's saved lines?",
];
const scores = await timed("Prism", async () => {
  const questions = Object.fromEntries(candidates.flatMap((book, i) => WORDINGS.map((wording, w) => [
    `${w}_${i}`, { type: "noul", instructions: `A book: "${book.name}". ${book.about}\n${wording}` },
  ])));
  const res = await fetch("https://api.sarvam.ai/v2/systemone", {
    method: "POST",
    headers: { "api-subscription-key": sarvamKey, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "sarvam-prism", state, questions }),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.answers) stop(`Sarvam Prism ${res.status}`);
  return candidates.map((_, i) => WORDINGS.reduce((sum, _wording, w) => sum + Number(body.answers[`${w}_${i}`]?.noul ?? 0), 0) / WORDINGS.length);
});

console.log("\nPrism's top 3:");
for (const { book, score } of candidates.map((book, i) => ({ book, score: scores[i] })).sort((a, b) => b.score - a.score).slice(0, 3)) {
  console.log(`  ${book.name}  ${score.toFixed(2)}`);
}
