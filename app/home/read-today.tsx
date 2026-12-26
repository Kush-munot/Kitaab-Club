"use client";

import { useEffect, useState } from "react";
import { streak, today } from "@/lib/books";
import { createClient } from "@/lib/supabase/client";

export default function ReadToday() {
  const [days, setDays] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    createClient().from("reading_days").select("day").order("day", { ascending: false }).limit(1000)
      .then(({ data, error }) => {
        if (error) setError("Could not load your streak.");
        else setDays(data.map((d) => d.day));
      });
  }, []);

  async function mark() {
    setBusy(true); setError("");
    const day = today();
    const { error } = await createClient().from("reading_days").upsert({ day }, { onConflict: "user_id,day" });
    if (error) setError("Could not save. Try again.");
    else setDays((d) => [day, ...(d ?? [])]);
    setBusy(false);
  }

  if (!days) return error ? <p className="note" role="alert">{error}</p> : null;
  const done = days.includes(today());
  return (
    <section className="card streak">
      <p><strong>{streak(days)}</strong> day streak</p>
      <button className="btn" disabled={busy || done} onClick={mark}>{done ? "Read today ✓" : "I read today"}</button>
      {error && <p className="note" role="alert">{error}</p>}
    </section>
  );
}
