"use client";

import { useEffect, useState } from "react";
import { Data } from "@/lib/journey";
import { createClient } from "@/lib/supabase/client";

// Everything the journey and the wraps are counted from.
export function useJourney(version = 0) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const supabase = createClient();
    Promise.all([
      supabase.from("books").select("id, title, author, language, status, started_on, finished_on, takeaway").order("created_at"),
      supabase.from("lines").select("id, book_id, body, page, tags, created_at").order("created_at", { ascending: false }).limit(1000),
      supabase.from("reading_days").select("day").order("day", { ascending: false }).limit(1000),
    ]).then(([books, lines, days]) => {
      if (books.error || lines.error || days.error) return setError("Could not load your journey. Reload to try again.");
      // Covers take turns, so neighbouring books differ.
      setData({ books: books.data.map((b, i) => ({ ...b, colour: i })), lines: lines.data, readDays: days.data.map((d) => d.day) });
    });
  }, [version]);

  return { data, error };
}
