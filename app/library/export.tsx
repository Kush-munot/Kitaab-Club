"use client";

import { useState } from "react";
import { LINE_COLUMNS, Line, today } from "@/lib/books";
import { toCsv } from "@/lib/export";
import { createClient } from "@/lib/supabase/client";

// Every row the reader owns (row level security), read in pages because one reply stops at 1000.
async function all(table: string, columns: string, order: string) {
  const rows: unknown[] = [];
  for (;;) {
    const { data, error } = await createClient().from(table).select(columns).order(order).range(rows.length, rows.length + 999);
    if (error) throw error;
    if (!data.length) return rows;
    rows.push(...data);
  }
}

function download(name: string, type: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  // Revoked later: some phones have not started reading the file yet.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export default function Export() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(job: () => Promise<void>) {
    setBusy(true); setError("");
    try { await job(); } catch { setError("Could not export. Check your connection and try again."); }
    setBusy(false);
  }

  const spreadsheet = () => run(async () => {
    const lines = (await all("lines", LINE_COLUMNS, "created_at")) as Line[];
    download(`kitaab-club-lines-${today()}.csv`, "text/csv;charset=utf-8", toCsv(lines));
  });

  const backup = () => run(async () => {
    const [books, lines, reading_days, recaps] = await Promise.all([
      all("books", "*", "id"), all("lines", "*", "id"), all("reading_days", "*", "day"), all("recaps", "*", "id"),
    ]);
    const content = JSON.stringify({ exported_on: today(), books, lines, reading_days, recaps }, null, 2);
    download(`kitaab-club-backup-${today()}.json`, "application/json", content);
  });

  return (
    <details className="export">
      <summary className="chip file">Export</summary>
      <div className="card stack">
        <button type="button" className="btn" disabled={busy} onClick={spreadsheet}>Lines as a spreadsheet</button>
        <p className="hint">A CSV file for Excel or Google Sheets.</p>
        <button type="button" className="btn ghost" disabled={busy} onClick={backup}>Full backup</button>
        <p className="hint">Books, lines, reading days and recaps in one JSON file.</p>
        {busy && <p className="hint" role="status">Preparing your file…</p>}
        {error && <p className="note" role="alert">{error}</p>}
      </div>
    </details>
  );
}
