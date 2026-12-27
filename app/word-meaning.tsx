"use client";

import { useState } from "react";
import { LANGUAGES, ai } from "@/lib/books";

const KEY = "meaning-language";
// Answers already paid for, until the page is reloaded.
const seen = new Map<string, string>();
// Punctuation around a word is not part of it. Vowel signs (\p{M}) are.
const bare = (word: string) => word.replace(/^[^\p{L}\p{M}\p{N}]+|[^\p{L}\p{M}\p{N}]+$/gu, "");

// The line with every word tappable. The whole line goes with the word, so "bank" by a river is not read as money.
export default function WordMeaning({ text, onDone }: { text: string; onDone: () => void }) {
  // Only ever rendered after a tap, so the browser's storage is there.
  const [to, setTo] = useState(() => localStorage.getItem(KEY) ?? "");
  const [picked, setPicked] = useState<{ at: number; word: string; meaning: string; error: string } | null>(null);
  // Words and the spaces between them, so line breaks stay as saved.
  const parts = text.split(/(\s+)/);

  async function look(at: number, language: string) {
    const word = bare(parts[at]);
    // Marked in place, which tells apart a word that appears twice.
    const marked = parts.map((p, i) => (i === at ? p.replace(word, `[[${word}]]`) : p)).join("");
    const key = `${language}|${marked}`;
    setPicked({ at, word, meaning: seen.get(key) ?? "", error: "" });
    if (seen.has(key)) return;
    try {
      const { text: meaning } = await ai<{ text: string }>({ action: "meaning", text: marked, to: language });
      seen.set(key, meaning);
      // A slower answer must not replace a word tapped since.
      setPicked((p) => (p?.at === at ? { ...p, meaning } : p));
    } catch (e) {
      setPicked((p) => (p?.at === at ? { ...p, error: (e as Error).message } : p));
    }
  }

  function choose(language: string) {
    setTo(language);
    localStorage.setItem(KEY, language);
    if (picked) look(picked.at, language);
  }

  return (
    <>
      <blockquote dir="auto">
        {parts.map((part, i) => (bare(part)
          ? <button key={i} type="button" className="word" disabled={!to} aria-pressed={picked?.at === i} onClick={() => look(i, to)}>{part}</button>
          : part))}
      </blockquote>
      <div className="define">
        <label className="field">Meanings in
          <select value={to} onChange={(e) => choose(e.target.value)}>
            {!to && <option value="">Choose a language</option>}
            {Object.entries(LANGUAGES).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select>
        </label>
        <div role="status">
          {!picked && <p className="hint">{to ? "Tap a word you want explained." : "Choose a language, then tap a word."}</p>}
          {picked && !picked.error && (
            <p className="translation" dir="auto">
              <strong>{picked.word}</strong>: {picked.meaning || "Looking it up…"}
              {picked.meaning && <span className="hint"> · Written by AI, can be wrong</span>}
            </p>
          )}
          {picked?.error && <p className="note">{picked.error}</p>}
        </div>
        <button type="button" className="chip" onClick={onDone}>Done</button>
      </div>
    </>
  );
}
