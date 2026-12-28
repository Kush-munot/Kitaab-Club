import "server-only";

// Sarvam Dictate: speech in, finished text out, with fillers dropped and self-corrections applied.
// Only for the reader's own words; a line from a book is never dictated through this.
// `names` are spellings to get right (the reader's book titles and authors).
export async function dictate(file: File, names: string[]): Promise<string> {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new Error("SARVAM_API_KEY is missing.");
  const form = new FormData();
  form.set("file", file, "speech");
  form.set("language_code", "auto");
  form.set("mode", "codemix"); // English words stay in Latin letters inside an Indian-language sentence
  const words = [...new Set(names.map((n) => n.trim()).filter(Boolean))].slice(0, 1000);
  if (words.length) form.set("vocabulary", JSON.stringify(words.map((word) => ({ word }))));
  const res = await fetch("https://api.sarvam.ai/v2/dictate", { method: "POST", cache: "no-store", headers: { "api-subscription-key": key }, body: form });
  const body = await res.json().catch(() => null);
  if (!res.ok || typeof body?.text !== "string") throw new Error(`Sarvam Dictate ${res.status}`);
  return body.text;
}
