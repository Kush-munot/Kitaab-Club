"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LINE_COLUMNS, Line, cite } from "@/lib/books";
import { createClient } from "@/lib/supabase/client";

// The two newest lines. Nothing is shown to a reader who has none, or if loading fails.
export default function LastSaved() {
  const [lines, setLines] = useState<Line[]>([]);

  useEffect(() => {
    createClient().from("lines").select(LINE_COLUMNS).order("created_at", { ascending: false }).limit(2)
      .then(({ data }) => setLines((data ?? []) as unknown as Line[]));
  }, []);

  if (!lines.length) return null;
  return (
    <section>
      <h2 className="label">Last saved</h2>
      <ul className="lines last-saved">
        {lines.map((l) => (
          <li key={l.id}>
            <Link href="/library" className="card">
              <p dir="auto">{l.body}</p>
              <span className="hint">{cite(l)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
