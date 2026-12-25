"use client";

import { useState } from "react";

// Keep in step with auth.password_requirements in supabase/config.jsonc.
const RULES = [
  { label: "8 or more characters", test: /.{8,}/ },
  { label: "A capital letter", test: /[A-Z]/ },
  { label: "A small letter", test: /[a-z]/ },
  { label: "A number", test: /[0-9]/ },
  { label: "A special symbol", test: /[!@#$%^&*()_+\-=[\]{};'\\:"|<>?,./`~]/ },
];

export const meetsRules = (password: string) => RULES.every((r) => r.test.test(password));

// A password input with Show/Hide. A new password also gets the live checklist.
export default function PasswordField({ label, isNew }: { label: string; isNew: boolean }) {
  const [value, setValue] = useState("");
  const [show, setShow] = useState(false);
  return (
    <div className="field">
      <label htmlFor="password">{label}</label>
      <div className="password">
        <input
          id="password" name="password" type={show ? "text" : "password"} required
          autoComplete={isNew ? "new-password" : "current-password"}
          value={value} onChange={(e) => setValue(e.target.value)}
          aria-describedby={isNew ? "password-rules" : undefined}
        />
        <button type="button" aria-pressed={show} aria-label="Show password" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>
      </div>
      {isNew && (
        <ul id="password-rules" className="rules">
          {RULES.map((r) => {
            const met = r.test.test(value);
            return <li key={r.label} className={met ? "met" : undefined}>{r.label}<span className="sr">{met ? ", done" : ", needed"}</span></li>;
          })}
        </ul>
      )}
    </div>
  );
}
