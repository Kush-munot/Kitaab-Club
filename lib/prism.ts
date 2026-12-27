import "server-only";

// How well each line fits a question, from 0 to 1, by Sarvam Prism (the Decisions API). It returns
// probabilities and writes no text. Every line is asked about two ways and the two are averaged: the first
// wording is strict about the subject, the second catches feelings and situations.
const WORDINGS = [
  "Is this line about, or useful for, what the reader asked? The line and question may be in different languages.",
  "Does the line relate to the reader's topic, feeling or situation?",
];

export async function fit(question: string, lines: string[]): Promise<number[]> {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new Error("SARVAM_API_KEY is missing.");
  const questions = Object.fromEntries(lines.flatMap((line, i) => WORDINGS.map((wording, w) => [
    `${w}_${i}`, { type: "noul", instructions: `A line the reader saved from a book: "${line}"\n${wording}` },
  ])));
  const res = await fetch("https://api.sarvam.ai/v2/systemone", {
    method: "POST",
    cache: "no-store",
    headers: { "api-subscription-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "sarvam-prism", state: `The reader asked: "${question}"`, questions }),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.answers) throw new Error(`Sarvam Prism ${res.status}`);
  return lines.map((_, i) => WORDINGS.reduce((sum, _wording, w) => sum + Number(body.answers[`${w}_${i}`]?.noul ?? 0), 0) / WORDINGS.length);
}
