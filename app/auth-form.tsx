"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

// Keep in step with auth.password_requirements in supabase/config.jsonc.
const RULES = [
  { label: "8 or more characters", test: /.{8,}/ },
  { label: "A capital letter", test: /[A-Z]/ },
  { label: "A small letter", test: /[a-z]/ },
  { label: "A number", test: /[0-9]/ },
  { label: "A special symbol", test: /[!@#$%^&*()_+\-=[\]{};'\\:"|<>?,./`~]/ },
];

export default function AuthForm() {
  const router = useRouter();
  const [signUp, setSignUp] = useState(false);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [password, setPassword] = useState("");

  function choose(next: boolean) {
    setSignUp(next);
    setMessage("");
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const credentials = { email: String(form.get("email")), password: String(form.get("password")) };
    if (signUp && !RULES.every((r) => r.test.test(credentials.password)))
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
        <div className="field">
          <label htmlFor="password">Password</label>
          <div className="password">
            <input
              id="password" name="password" type={show ? "text" : "password"} required
              autoComplete={signUp ? "new-password" : "current-password"}
              value={password} onChange={(e) => setPassword(e.target.value)}
              aria-describedby={signUp ? "password-rules" : undefined}
            />
            <button type="button" aria-pressed={show} aria-label="Show password" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>
          </div>
          {signUp && (
            <ul id="password-rules" className="rules">
              {RULES.map((r) => {
                const met = r.test.test(password);
                return <li key={r.label} className={met ? "met" : undefined}>{r.label}<span className="sr">{met ? ", done" : ", needed"}</span></li>;
              })}
            </ul>
          )}
        </div>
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
