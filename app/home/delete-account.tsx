"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function DeleteAccount() {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);

  async function remove() {
    setBusy(true); setError("");
    const supabase = createClient();
    const { error } = await supabase.rpc("delete_account");
    if (error) {
      setError("Could not delete your account. Try again.");
      return setBusy(false);
    }
    // The account is gone; this clears what this browser still holds.
    await supabase.auth.signOut({ scope: "local" });
    localStorage.clear();
    window.location.assign("/");
  }

  return (
    <>
      <button type="button" className="delete-link" onClick={() => dialog.current!.showModal()}>Delete account</button>
      <dialog ref={dialog} className="sheet" aria-labelledby="delete-title" onClose={() => { setTyped(""); setError(""); }}>
        <div className="stack">
          <h2 id="delete-title">Delete your account?</h2>
          <p>Your books, saved lines, reading days and recaps are erased for good. This cannot be undone.</p>
          <p><Link href="/library">Export your lines first</Link></p>
          <label className="field">Type DELETE to confirm
            <input value={typed} autoComplete="off" autoCapitalize="characters" onChange={(e) => setTyped(e.target.value)} />
          </label>
          {error && <p className="note" role="alert">{error}</p>}
          <button type="button" className="btn" disabled={busy || typed.trim() !== "DELETE"} onClick={remove}>{busy ? "Deleting…" : "Delete my account"}</button>
          <button type="button" className="chip" disabled={busy} onClick={() => dialog.current!.close()}>Keep my account</button>
        </div>
      </dialog>
    </>
  );
}
