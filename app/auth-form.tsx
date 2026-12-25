"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import PasswordField, { meetsRules } from "./password-field";

export default function AuthForm() {
  const router = useRouter();
  const [signUp, setSignUp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  function choose(next: boolean) {
    setSignUp(next);
    setMessage("");
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const credentials = { email: String(form.get("email")), password: String(form.get("password")) };
    if (signUp && !meetsRules(credentials.password))
      return setMessage("Your password does not meet all the rules yet.");
    setBusy(true); setMessage("");
    const { auth } = createClient();
    const { data, error } = signUp ? await auth.signUp(credentials) : await auth.signInWithPassword(credentials);
    if (error) {
      setBusy(false);
      return setMessage(error.message);
    }
    // No session means the project still asks new users to confirm their email.
    if (!data.session) {
      setBusy(false);
      return setMessage("Check your email to confirm your account, then sign in.");
    }
    router.replace("/home");
    router.refresh();
  }

  return (
    <div className="auth">
      <h1>{signUp ? "Start your shelf" : "Welcome back"}</h1>
      <p className="muted">{signUp ? "Create an account to keep your lines." : "Sign in to get to your lines."}</p>

      <div className="tabs" role="group" aria-label="Sign in or create an account">
        <button type="button" aria-pressed={!signUp} disabled={busy} onClick={() => choose(false)}>Sign in</button>
        <button type="button" aria-pressed={signUp} disabled={busy} onClick={() => choose(true)}>Create account</button>
      </div>

      <form onSubmit={submit}>
        <label className="field">Email
          <input type="email" name="email" autoComplete="email" placeholder="you@example.com" required />
        </label>
        <PasswordField label="Password" isNew={signUp} />
        {!signUp && <Link href="/forgot-password" className="forgot">Forgot password?</Link>}
        {message && <p className="alert" role="alert">{message}</p>}
        <button className="btn" disabled={busy}>{busy ? "Please wait…" : signUp ? "Create account" : "Sign in"}</button>
      </form>

      <p className="switch">
        {signUp ? "Already keeping lines?" : "Read something good lately?"}{" "}
        <button type="button" disabled={busy} onClick={() => choose(!signUp)}>{signUp ? "Sign in" : "Start your free shelf →"}</button>
      </p>
    </div>
  );
}
