import "server-only";

// Scores from 0 to 1 by Sarvam Prism (the Decisions API). It returns probabilities and writes no text.
// Each item is one or more ways of asking about it, and the answers are averaged.
export async function score(state: string, items: string[][]): Promise<number[]> {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new Error("SARVAM_API_KEY is missing.");
  const questions = Object.fromEntries(items.flatMap((ways, i) => ways.map((instructions, w) => [`${w}_${i}`, { type: "noul", instructions }])));
  const res = await fetch("https://api.sarvam.ai/v2/systemone", {
    method: "POST",
    cache: "no-store",
    headers: { "api-subscription-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "sarvam-prism", state, questions }),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.answers) throw new Error(`Sarvam Prism ${res.status}`);
  return items.map((ways, i) => ways.reduce((sum, _way, w) => sum + Number(body.answers[`${w}_${i}`]?.noul ?? 0), 0) / ways.length);
}

// How well each line fits a question, for Ask. The first wording is strict about the subject, the second
// catches feelings and situations.
const WORDINGS = [
  "Is this line about, or useful for, what the reader asked? The line and question may be in different languages.",
  "Does the line relate to the reader's topic, feeling or situation?",
];

export function fit(question: string, lines: string[]) {
  return score(`The reader asked: "${question}"`, lines.map((line) => WORDINGS.map((wording) => `A line the reader saved from a book: "${line}"\n${wording}`)));
}
