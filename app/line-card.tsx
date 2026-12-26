"use client";

import { useState } from "react";
import { LANGUAGES, Line, SPEAKABLE, ai, cite, detectLanguage } from "@/lib/books";
import Action from "./action";
import ShareButton from "./share-button";

export default function LineCard({ line, onDelete }: { line: Line; onDelete?: () => void }) {
  const [choosing, setChoosing] = useState(false);
  const [busy, setBusy] = useState("");
  const [translated, setTranslated] = useState<{ to: string; text: string } | null>(null);
  const [audio, setAudio] = useState("");
  const [error, setError] = useState("");
  // From the words themselves, so a Tamil line in an English book is still read as Tamil.
  const language = detectLanguage(line.body, line.books?.language);

  async function run(name: string, job: () => Promise<void>) {
    setBusy(name); setError("");
    try { await job(); } catch (e) { setError((e as Error).message); }
    setBusy("");
  }

  const translate = (to: string) => run("translate", async () => {
    setChoosing(false);
    const { text } = await ai<{ text: string }>({ action: "translate", text: line.body, from: language, to });
    setTranslated({ to, text });
  });

  const listen = () => run("listen", async () => {
    const reply = await ai<{ audio: string }>({ action: "listen", text: line.body, from: language });
    setAudio(`data:audio/wav;base64,${reply.audio}`);
  });

  // A shloka card carries its meaning, kept in the note.
  const shareText = language === "sa-IN" && line.note ? `${line.body}\n\n${line.note}` : line.body;

  return (
    <li className="card line">
      <blockquote dir="auto">{line.body}</blockquote>
      <div className="meta">
        <p className="hint">{cite(line)}</p>
        {line.note && <p className="hint memo">{language === "sa-IN" ? "Meaning" : "Note"}: {line.note}</p>}
        {line.tags.length > 0 && <p className="hint tags">{line.tags.map((t) => `#${t}`).join(" ")}</p>}
      </div>
      {translated && (
        <p className="translation" dir="auto">{translated.text}<span className="hint"> · Machine translation, {LANGUAGES[translated.to]}</span></p>
      )}
      {audio && <audio src={audio} controls autoPlay />}
      {error && <p className="note" role="alert">{error}</p>}
      <div className="actions">
        <ShareButton text={shareText} source={cite(line)} icon />
        <Action icon="translate" label={busy === "translate" ? "Working…" : "Translate"} disabled={!!busy} aria-expanded={choosing} onClick={() => setChoosing(!choosing)} />
        {/* Shown only where there is a voice for the language. */}
        {SPEAKABLE.has(language) && <Action icon="listen" label={busy === "listen" ? "Loading…" : "Listen"} disabled={!!busy || !!audio} onClick={listen} />}
        {onDelete && <Action icon="delete" label="Delete" className="danger" onClick={onDelete} />}
      </div>
      {choosing && (
        <div className="languages" role="group" aria-label="Translate to" onKeyDown={(e) => e.key === "Escape" && setChoosing(false)}>
          {Object.entries(LANGUAGES).filter(([code]) => code !== language).map(([code, name]) => (
            <button key={code} type="button" className="chip" onClick={() => translate(code)}>{name}</button>
          ))}
        </div>
      )}
    </li>
  );
}
