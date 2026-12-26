"use client";

import { FormEvent, useState } from "react";
import { LINE_COLUMNS, Line } from "@/lib/books";
import { createClient } from "@/lib/supabase/client";
import LineCard from "../line-card";
import Mic from "../mic";

export default function Ask() {
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [lines, setLines] = useState<Line[]>([]);

  async function ask(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setMessage(""); setLines([]);
    try {
      const reply = await (await fetch("/api/ai", { method: "POST", body: JSON.stringify({ action: "ask", text: question }) })).json();
      if (reply.error) throw new Error(reply.error);
      if (!reply.ids.length) return setMessage("Nothing in your saved lines fits that.");
      const { data, error } = await createClient().from("lines").select(LINE_COLUMNS).in("id", reply.ids);
      if (error) throw new Error("Could not load your lines.");
      const found = data as unknown as Line[];
      setLines(reply.ids.flatMap((id: string) => found.filter((l) => l.id === id)));
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page narrow">
      <h1>What&apos;s on your mind?</h1>
      <form className="stack" onSubmit={ask}>
        <textarea aria-label="Your question" rows={3} required maxLength={500} value={question}
          placeholder="I'm nervous about my new job. What did I save?" onChange={(e) => setQuestion(e.target.value)} />
        <Mic onText={setQuestion} />
        <button className="btn" disabled={busy}>{busy ? "Looking…" : "Find my lines"}</button>
      </form>
      {message && <p className="note" role="status">{message}</p>}
      <ul className="lines">{lines.map((l) => <LineCard key={l.id} line={l} />)}</ul>
    </main>
  );
}
