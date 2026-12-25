"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import PasswordField, { meetsRules } from "../password-field";

export default function ResetForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("password"));
    if (!meetsRules(password)) return setError("Your password does not meet all the rules yet.");
    setBusy(true); setError("");
    const { error } = await createClient().auth.updateUser({ password });
    if (error) {
      setBusy(false);
      return setError(error.message);
    }
    router.replace("/home");
    router.refresh();
  }

  return (
    <div className="auth">
      <h1>Choose a new password</h1>
      <p className="muted">You will go to your shelf once it is saved.</p>
      <form onSubmit={submit}>
        <PasswordField label="New password" isNew />
        {error && <p className="alert" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? "Saving…" : "Save password"}</button>
      </form>
    </div>
  );
}
