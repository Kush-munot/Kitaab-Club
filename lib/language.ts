// English and the 22 scheduled Indian languages: what Sarvam reads and translates.
export const LANGUAGES: Record<string, string> = {
  "en-IN": "English", "hi-IN": "Hindi", "bn-IN": "Bengali", "mr-IN": "Marathi", "te-IN": "Telugu", "ta-IN": "Tamil",
  "gu-IN": "Gujarati", "ur-IN": "Urdu", "kn-IN": "Kannada", "od-IN": "Odia", "ml-IN": "Malayalam", "pa-IN": "Punjabi",
  "as-IN": "Assamese", "mai-IN": "Maithili", "sa-IN": "Sanskrit", "sat-IN": "Santali", "ks-IN": "Kashmiri", "ne-IN": "Nepali",
  "sd-IN": "Sindhi", "kok-IN": "Konkani", "doi-IN": "Dogri", "mni-IN": "Manipuri", "brx-IN": "Bodo",
};

// The languages Bulbul has a voice for.
export const SPEAKABLE = new Set(["en-IN", "hi-IN", "bn-IN", "mr-IN", "te-IN", "ta-IN", "gu-IN", "kn-IN", "od-IN", "ml-IN", "pa-IN"]);

// Each script, with the languages written in it. The first is the guess when nothing else tells them apart.
const SCRIPTS: [RegExp, string[]][] = [
  [/\p{Script=Devanagari}/gu, ["hi-IN", "mr-IN", "sa-IN", "ne-IN", "mai-IN", "kok-IN", "doi-IN", "brx-IN", "ks-IN", "sd-IN"]],
  [/\p{Script=Bengali}/gu, ["bn-IN", "as-IN", "mni-IN"]],
  [/\p{Script=Arabic}/gu, ["ur-IN", "ks-IN", "sd-IN"]],
  [/\p{Script=Tamil}/gu, ["ta-IN"]],
  [/\p{Script=Telugu}/gu, ["te-IN"]],
  [/\p{Script=Kannada}/gu, ["kn-IN"]],
  [/\p{Script=Malayalam}/gu, ["ml-IN"]],
  [/\p{Script=Gujarati}/gu, ["gu-IN"]],
  [/\p{Script=Gurmukhi}/gu, ["pa-IN"]],
  [/\p{Script=Oriya}/gu, ["od-IN"]],
  [/\p{Script=Ol_Chiki}/gu, ["sat-IN"]],
  [/\p{Script=Meetei_Mayek}/gu, ["mni-IN"]],
  [/\p{Script=Latin}/gu, ["en-IN"]],
];

// Words and letters that separate languages sharing a script.
function refine(text: string, guess: string) {
  const has = (...words: string[]) => text.split(/[^\p{L}\p{M}]+/u).some((w) => words.includes(w));
  if (guess === "hi-IN") {
    if (has("आहे", "आहेत", "आणि", "नाही") || text.includes("ळ")) return "mr-IN";
    if (has("छ", "छन्", "हुन्छ", "पनि", "गर्न")) return "ne-IN";
    // Sanskrit: verse marks or endings that Hindi does not use, and none of Hindi's common words.
    if (/॥|म्(?![\p{L}\p{M}])|ः(?![\p{L}\p{M}])/u.test(text) && !has("है", "हैं", "का", "के", "की", "में", "से", "को")) return "sa-IN";
  }
  if (guess === "bn-IN" && /[ৰৱ]/.test(text)) return "as-IN";
  if (guess === "ur-IN" && /[ڄڃڳڱٻ]/.test(text)) return "sd-IN";
  return guess;
}

// The language of a piece of text, from its script. `hint` is the book's language, kept
// whenever it is written in the same script, since the reader may have corrected it.
export function detectLanguage(text: string, hint?: string) {
  let best: string[] = ["en-IN"], most = 0;
  for (const [script, languages] of SCRIPTS) {
    const count = text.match(script)?.length ?? 0;
    if (count > most) { most = count; best = languages; }
  }
  if (!most) return hint ?? "en-IN";
  return hint && best.includes(hint) ? hint : refine(text, best[0]);
}
