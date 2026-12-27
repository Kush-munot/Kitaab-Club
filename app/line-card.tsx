"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { LANGUAGES, Line, SPEAKABLE, ai, cite, detectLanguage } from "@/lib/books";
import { createClient } from "@/lib/supabase/client";
import Action, { Icon } from "./action";
import ShareButton from "./share-button";
import WordMeaning from "./word-meaning";

type Props = { line: Line; onDelete?: () => void; onEdit?: (line: Line) => void; match?: string };

export default function LineCard({ line: initial, onDelete, onEdit, match }: Props) {
  const [line, setLine] = useState(initial);
  const [draft, setDraft] = useState<{ body: string; page: string; note: string } | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [busy, setBusy] = useState("");
  const [translated, setTranslated] = useState<{ to: string; text: string } | null>(null);
  const [audio, setAudio] = useState("");
  const [error, setError] = useState("");
  const [defining, setDefining] = useState(false);
  const [menu, setMenu] = useState<"" | "down" | "up">("");
  const corner = useRef<HTMLDivElement>(null);

  // The menu closes on a tap anywhere else, or on Escape.
  useEffect(() => {
    if (!menu) return;
    const away = (e: Event) => { if (!corner.current?.contains(e.target as Node)) setMenu(""); };
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(""); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", escape);
    };
  }, [menu]);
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

  // Fixing a misread word, the page or the note. Tags stay as they were: no model call.
  const save = (e: FormEvent) => {
    e.preventDefault();
    run("save", async () => {
      const changes = { body: draft!.body.trim(), page: draft!.page.trim() || null, note: draft!.note.trim() || null };
      const { error } = await createClient().from("lines").update(changes).eq("id", line.id).select("id").single();
      if (error) throw new Error("Could not save. Check your connection and try again.");
      const next = { ...line, ...changes };
      // The old translation and audio belong to the old words.
      if (next.body !== line.body) { setTranslated(null); setAudio(""); }
      setLine(next); setDraft(null);
      onEdit?.(next);
    });
  };

  if (draft) {
    const field = (name: keyof typeof draft) => ({ value: draft[name], onChange: (e: { target: { value: string } }) => setDraft({ ...draft, [name]: e.target.value }) });
    return (
      <li className="card line">
        <form className="stack" onSubmit={save}>
          <label className="field">Line
            <textarea dir="auto" rows={6} required autoFocus {...field("body")} />
          </label>
          <label className="field">Page (optional)
            <input maxLength={20} {...field("page")} />
          </label>
          <label className="field">{language === "sa-IN" ? "Meaning" : "Note"} (optional)
            <input dir="auto" maxLength={500} {...field("note")} />
          </label>
          {error && <p className="note" role="alert">{error}</p>}
          <div className="row wrap">
            <button className="btn" disabled={!!busy || !draft.body.trim()}>{busy === "save" ? "Saving…" : "Save changes"}</button>
            <button type="button" className="btn ghost" disabled={!!busy} onClick={() => { setDraft(null); setError(""); }}>Cancel</button>
          </div>
        </form>
      </li>
    );
  }

  // A shloka card carries its meaning, kept in the note.
  const shareText = language === "sa-IN" && line.note ? `${line.body}\n\n${line.note}` : line.body;

  return (
    <li className="card line">
      <div className="corner" ref={corner}>
        <button
          type="button" className="dots" aria-label="Line options" aria-expanded={!!menu}
          onClick={(e) => {
            // Opens upwards when the bottom bar would cover it.
            const { top, bottom } = e.currentTarget.getBoundingClientRect();
            setMenu(menu ? "" : window.innerHeight - bottom < 420 && top > 300 ? "up" : "down");
          }}
        >
          <Icon name="more" />
        </button>
        {/* Hidden rather than removed, so the share dialog inside it survives the menu closing. */}
        <div className={`menu ${menu || "closed"}`} onClick={() => setMenu("")}>
          <ShareButton text={shareText} source={cite(line)} icon />
          <Action icon="book" label="Word meaning" onClick={() => setDefining(true)} />
          <Action icon="translate" label="Translate" disabled={!!busy} onClick={() => setChoosing(!choosing)} />
          {/* Shown only where there is a voice for the language. */}
          {SPEAKABLE.has(language) && <Action icon="listen" label="Listen" disabled={!!busy || !!audio} onClick={listen} />}
          <Action icon="edit" label="Edit" disabled={!!busy} onClick={() => { setChoosing(false); setError(""); setDraft({ body: line.body, page: line.page ?? "", note: line.note ?? "" }); }} />
          {onDelete && <Action icon="delete" label="Delete" className="danger" onClick={onDelete} />}
        </div>
      </div>
      {match && <p className={match === "Strong match" ? "match strong" : "match"}>{match}</p>}
      {defining
        ? <WordMeaning text={line.body} onDone={() => setDefining(false)} />
        : <blockquote dir="auto">{line.body}</blockquote>}
      <div className="meta">
        <p className="hint">{cite(line)}</p>
        {line.note && <p className="hint memo">{language === "sa-IN" ? "Meaning" : "Note"}: {line.note}</p>}
        {line.tags.length > 0 && <p className="hint tags">{line.tags.map((t) => `#${t}`).join(" ")}</p>}
      </div>
      {translated && (
        <p className="translation" dir="auto">{translated.text}<span className="hint"> · Machine translation, {LANGUAGES[translated.to]}</span></p>
      )}
      {(busy === "translate" || busy === "listen") && <p className="hint" role="status">{busy === "translate" ? "Translating…" : "Loading audio…"}</p>}
      {audio && <audio src={audio} controls autoPlay />}
      {error && <p className="note" role="alert">{error}</p>}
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
