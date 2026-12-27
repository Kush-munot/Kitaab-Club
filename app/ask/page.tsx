"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { LINE_COLUMNS, Line } from "@/lib/books";
import { createClient } from "@/lib/supabase/client";
import { Icon } from "../action";
import LineCard from "../line-card";
import Mic from "../mic";

// `strong` marks the lines Prism is sure of. Theme buttons and Surprise me have no score.
type Found = { lines: Line[]; strong?: Set<string> };
type Turn = Found & { id: number; question: string; message: string };

// A button for each theme, worded the way a reader might ask.
const PHRASES: Record<string, string> = {
  courage: "I need courage", work: "Help with work", love: "About love", hope: "I need hope", loss: "Dealing with loss",
  self: "About myself", wisdom: "Give me wisdom", faith: "I need faith", friendship: "About friendship", family: "About family",
  change: "Things are changing", patience: "I need patience", creativity: "I need ideas", nature: "Take me to nature", humour: "Cheer me up",
};
const RECENT = "asked-before";

export default function Ask() {
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [themes, setThemes] = useState<[string, number][] | null>(null);
  const [total, setTotal] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try { setRecent(JSON.parse(localStorage.getItem(RECENT) ?? "[]")); } catch { /* start with none */ }
    createClient().from("lines").select("tags").limit(1000).then(({ data, error }) => {
      if (error) return setFailed("Could not load your lines. Reload to try again.");
      const counts = new Map<string, number>();
      for (const tag of data.flatMap((l) => l.tags as string[])) counts.set(tag, (counts.get(tag) ?? 0) + 1);
      setThemes([...counts].filter(([tag]) => PHRASES[tag]).sort((a, b) => b[1] - a[1]).slice(0, 6));
      setTotal(data.length);
    });
  }, []);

  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [turns, busy]);

  // Shows the question at once, then its lines when they arrive.
  async function answer(asked: string, find: () => Promise<Found>) {
    const id = Date.now();
    setBusy(true);
    setTurns((t) => [...t, { id, question: asked, lines: [], message: "" }]);
    const finish = (found: Found, message: string) => setTurns((t) => t.map((turn) => (turn.id === id ? { ...turn, ...found, message } : turn)));
    try {
      const found = await find();
      const { lines, strong } = found;
      finish(found, !lines.length ? "Nothing in your saved lines fits that."
        : strong && !strong.size ? "Nothing fits closely. These come nearest."
        : `${lines.length} ${lines.length === 1 ? "line" : "lines"} from your library`);
    } catch (e) {
      finish({ lines: [] }, (e as Error).message);
    }
    setBusy(false);
  }

  async function read(filter: (q: ReturnType<typeof query>) => PromiseLike<{ data: unknown; error: unknown }>) {
    const { data, error } = await filter(query());
    if (error) throw new Error("Could not load your lines.");
    return data as Line[];
  }
  const query = () => createClient().from("lines").select(LINE_COLUMNS);

  // A theme button reads the tags saved with each line. No model, so nothing unrelated slips in.
  const theme = (tag: string) => answer(PHRASES[tag], async () => ({ lines: await read((q) => q.contains("tags", [tag]).order("created_at", { ascending: false }).limit(10)) }));

  const surprise = () => answer("Surprise me", async () => ({ lines: await read((q) => {
    const at = Math.floor(Math.random() * total);
    return q.order("created_at").range(at, at);
  }) }));

  function ask(text: string) {
    const asked = text.trim().slice(0, 500);
    if (!asked || busy) return;
    setQuestion("");
    const next = [asked, ...recent.filter((r) => r !== asked)].slice(0, 3);
    setRecent(next);
    localStorage.setItem(RECENT, JSON.stringify(next));
    answer(asked, async () => {
      const reply = await fetch("/api/ai", { method: "POST", body: JSON.stringify({ action: "ask", text: asked }) }).then((r) => r.json()).catch(() => ({ error: "No connection." }));
      if (reply.error) throw new Error(reply.error);
      const matches: { id: string; strong: boolean }[] = reply.matches;
      if (!matches.length) return { lines: [] };
      const found = await read((q) => q.in("id", matches.map((m) => m.id)));
      return {
        lines: matches.flatMap((m) => found.filter((l) => l.id === m.id)),
        strong: new Set(matches.filter((m) => m.strong).map((m) => m.id)),
      };
    });
  }

  const submit = (e: FormEvent) => { e.preventDefault(); ask(question); };

  const buttons = (themes ?? []).map(([tag, n]) => (
    <button key={tag} type="button" className={`mood`} disabled={busy} onClick={() => theme(tag)}>
      {PHRASES[tag]}<small>{n} {n === 1 ? "line" : "lines"}</small>
    </button>
  ));

  return (
    <main className="page narrow ask">
      {turns.length === 0 ? (
        <div className="progress-list">
          <h1>What&apos;s on your mind?</h1>
          <p className="hint">Ask in your own words. You get back lines you saved.</p>
          {failed && <p className="note" role="alert">{failed}</p>}
          {themes && total === 0 && <p>Save a few lines first, then ask about them here.</p>}
          {buttons.length > 0 && <div className="moods">{buttons}</div>}
          {total > 0 && (
            <button type="button" className="surprise" onClick={surprise}>
              <Icon name="shuffle" />
              <span><strong>Surprise me</strong><small>One line from your library, at random</small></span>
            </button>
          )}
          {recent.length > 0 && <h2 className="label">You asked before</h2>}
          {recent.map((r) => <button key={r} type="button" className="row-ask" onClick={() => ask(r)}>{r}<Icon name="chevron" /></button>)}
        </div>
      ) : (
        <div className="progress-list">
          <button type="button" className="chip" onClick={() => setTurns([])}>Start over</button>
          {turns.map((turn, i) => (
            <section key={turn.id} className="stack">
              <p className="bubble">{turn.question}</p>
              <p className="hint" role="status">{busy && i === turns.length - 1 ? "Looking…" : turn.message}</p>
              <ul className="lines">{turn.lines.map((l) => <LineCard key={l.id} line={l} match={turn.strong && (turn.strong.has(l.id) ? "Strong match" : "Loose match")} />)}</ul>
            </section>
          ))}
          <div ref={end} className="chat-end" />
        </div>
      )}

      <div className="dock">
        {turns.length > 0 && buttons.length > 0 && <div className="mood-row">{buttons}</div>}
        <form className="ask-bar" onSubmit={submit}>
          <input aria-label="Your question" maxLength={500} value={question} enterKeyHint="send"
            placeholder={turns.length ? "Ask something else" : "Type or speak a question"} onChange={(e) => setQuestion(e.target.value)} />
          <Mic round onText={ask} />
          <button className="round send" aria-label="Ask" disabled={busy || !question.trim()}><Icon name="send" /></button>
        </form>
      </div>
    </main>
  );
}
