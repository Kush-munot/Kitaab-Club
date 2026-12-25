"use client";

import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ForgotForm({ expired }: { expired: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(expired ? "It was already used, timed out or was replaced by a newer email. Send a new one below." : "");
  const [sent, setSent] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email"));
    setBusy(true); setError("");
    const { error } = await createClient().auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/auth/recover` });
    setBusy(false);
    if (error) return setError(error.message);
    setSent(true);
  }

  return (
    <div className="auth">
      <h1>{expired ? "That link has expired" : "Forgot your password?"}</h1>
      {sent ? (
        <p className="muted" role="status">If an account exists for that address, a reset link is on its way. Open it in this same browser.</p>
      ) : (
        <>
          <p className="muted">Enter your email and we will send you a link.</p>
          <form onSubmit={submit}>
            <label className="field">Email
              <input type="email" name="email" autoComplete="email" placeholder="you@example.com" required />
            </label>
            {error && <p className="alert" role="alert">{error}</p>}
            <button className="btn" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button>
          </form>
        </>
      )}
    </div>
  );
}
